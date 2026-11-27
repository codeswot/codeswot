package calls

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"

	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
)

const (
	StartPath        = "/api/codeswot/calls"
	maxSignalingBody = 256 * 1024
	statusRinging    = "ringing"
	statusActive     = "active"
	statusEnded      = "ended"
	sideOwner        = "owner"
	sideVisitor      = "visitor"
)

var errCallEnded = errors.New("call has ended")

type participant struct {
	side string
	id   string
}

func participantFor(event *core.RequestEvent) participant {
	if event.Auth.IsSuperuser() {
		return participant{side: sideOwner, id: event.Auth.Id}
	}
	return participant{side: sideVisitor, id: event.Auth.Id}
}

func (who participant) otherSide() string {
	if who.side == sideOwner {
		return sideVisitor
	}
	return sideOwner
}

func (who participant) canUse(chat *core.Record) bool {
	return who.side == sideOwner || chat.GetString("visitor") == who.id
}

func Bind(app core.App, sfu SFU) {
	handlers := handlers{sfu: sfu}
	app.OnServe().BindFunc(func(serve *core.ServeEvent) error {
		calls := serve.Router.Group(StartPath)
		calls.Bind(apis.RequireAuth("visitors", core.CollectionNameSuperusers))
		calls.POST("", handlers.start)
		calls.GET("/{call}/ice", handlers.ice)
		calls.POST("/{call}/session", handlers.session)
		calls.POST("/{call}/tracks", handlers.tracks)
		calls.PUT("/{call}/renegotiate", handlers.renegotiate)
		calls.POST("/{call}/end", handlers.end)
		return serve.Next()
	})
}

type handlers struct {
	sfu SFU
}

func (handlers handlers) unavailable(event *core.RequestEvent) error {
	return event.Error(http.StatusServiceUnavailable, "Calls are not available right now.", nil)
}

func (handlers handlers) start(event *core.RequestEvent) error {
	var request struct {
		Chat string `json:"chat"`
	}
	if err := event.BindBody(&request); err != nil || request.Chat == "" {
		return event.BadRequestError("A chat is required.", err)
	}
	who := participantFor(event)
	chat, err := event.App.FindRecordById("chats", request.Chat)
	if err != nil || !who.canUse(chat) {
		return event.NotFoundError("Chat not found.", err)
	}
	if !handlers.sfu.config.Enabled() {
		return handlers.unavailable(event)
	}
	call, err := openCall(event.App, chat.Id, who)
	if err != nil {
		return event.InternalServerError("Could not start the call.", err)
	}
	return event.JSON(http.StatusOK, map[string]string{"id": call.Id})
}

func openCall(app core.App, chatID string, who participant) (*core.Record, error) {
	existing, err := app.FindFirstRecordByFilter(
		"calls",
		"chat = {:chat} && status != {:ended}",
		map[string]any{"chat": chatID, "ended": statusEnded},
	)
	if err == nil {
		return existing, nil
	}
	calls, err := app.FindCollectionByNameOrId("calls")
	if err != nil {
		return nil, fmt.Errorf("find calls: %w", err)
	}
	call := core.NewRecord(calls)
	call.Set("chat", chatID)
	call.Set("status", statusRinging)
	call.Set("caller", who.side)
	if err := app.Save(call); err != nil {
		return nil, fmt.Errorf("save call: %w", err)
	}
	return call, recordCallMessage(app, chatID, who.side)
}

func recordCallMessage(app core.App, chatID, sender string) error {
	messages, err := app.FindCollectionByNameOrId("messages")
	if err != nil {
		return fmt.Errorf("find messages: %w", err)
	}
	entry := core.NewRecord(messages)
	entry.Set("chat", chatID)
	entry.Set("sender", sender)
	entry.Set("kind", "call")
	if err := app.Save(entry); err != nil {
		return fmt.Errorf("record call: %w", err)
	}
	return nil
}

func loadCall(event *core.RequestEvent) (*core.Record, participant, error) {
	who := participantFor(event)
	call, err := event.App.FindRecordById("calls", event.Request.PathValue("call"))
	if err != nil {
		return nil, who, err
	}
	chat, err := event.App.FindRecordById("chats", call.GetString("chat"))
	if err != nil {
		return nil, who, err
	}
	if !who.canUse(chat) {
		return nil, who, errors.New("call belongs to another chat")
	}
	return call, who, nil
}

func (handlers handlers) withCall(event *core.RequestEvent, action func(*core.Record, participant) error) error {
	call, who, err := loadCall(event)
	if err != nil {
		return event.NotFoundError("Call not found.", err)
	}
	if !handlers.sfu.config.Enabled() {
		return handlers.unavailable(event)
	}
	if call.GetString("status") == statusEnded {
		return event.Error(http.StatusConflict, "This call has ended.", errCallEnded)
	}
	return action(call, who)
}

func (handlers handlers) ice(event *core.RequestEvent) error {
	return handlers.withCall(event, func(*core.Record, participant) error {
		servers, err := handlers.sfu.IceServers(event.Request.Context())
		if err != nil {
			return event.Error(http.StatusBadGateway, "Could not prepare the call.", err)
		}
		return event.JSON(http.StatusOK, map[string]json.RawMessage{"iceServers": servers})
	})
}

func (handlers handlers) session(event *core.RequestEvent) error {
	return handlers.withCall(event, func(call *core.Record, who participant) error {
		sessionID, err := handlers.sfu.NewSession(event.Request.Context())
		if err != nil {
			return event.Error(http.StatusBadGateway, "Could not prepare the call.", err)
		}
		call.Set(who.side+"Session", sessionID)
		call.Set(who.side+"Track", "")
		if call.GetString(who.otherSide()+"Session") != "" {
			call.Set("status", statusActive)
		}
		if err := event.App.Save(call); err != nil {
			return event.InternalServerError("Could not save the call.", err)
		}
		return event.JSON(http.StatusOK, map[string]string{"sessionId": sessionID})
	})
}

type trackRequest struct {
	Tracks []struct {
		Location  string `json:"location"`
		SessionID string `json:"sessionId"`
		TrackName string `json:"trackName"`
	} `json:"tracks"`
}

func readBody(event *core.RequestEvent) ([]byte, error) {
	return io.ReadAll(io.LimitReader(event.Request.Body, maxSignalingBody))
}

func allowedTracks(request trackRequest, call *core.Record, who participant) (string, error) {
	published := ""
	for _, track := range request.Tracks {
		switch track.Location {
		case "local":
			if track.TrackName == "" {
				return "", errors.New("a published track needs a name")
			}
			published = track.TrackName
		case "remote":
			other := who.otherSide()
			if track.SessionID != call.GetString(other+"Session") || track.TrackName != call.GetString(other+"Track") {
				return "", errors.New("only the other participant's audio can be received")
			}
		default:
			return "", errors.New("unknown track location")
		}
	}
	return published, nil
}

func (handlers handlers) tracks(event *core.RequestEvent) error {
	return handlers.withCall(event, func(call *core.Record, who participant) error {
		sessionID := call.GetString(who.side + "Session")
		if sessionID == "" {
			return event.BadRequestError("Create a session first.", nil)
		}
		body, err := readBody(event)
		if err != nil {
			return event.BadRequestError("Could not read the request.", err)
		}
		var request trackRequest
		if err := json.Unmarshal(body, &request); err != nil || len(request.Tracks) == 0 {
			return event.BadRequestError("Tracks are required.", err)
		}
		published, err := allowedTracks(request, call, who)
		if err != nil {
			return event.ForbiddenError(err.Error(), nil)
		}
		answer, err := handlers.sfu.Tracks(event.Request.Context(), sessionID, body)
		if err != nil {
			return event.Error(http.StatusBadGateway, "Could not connect the audio.", err)
		}
		if published != "" {
			call.Set(who.side+"Track", published)
			if err := event.App.Save(call); err != nil {
				return event.InternalServerError("Could not save the call.", err)
			}
		}
		return event.Blob(http.StatusOK, "application/json", answer)
	})
}

func (handlers handlers) renegotiate(event *core.RequestEvent) error {
	return handlers.withCall(event, func(call *core.Record, who participant) error {
		sessionID := call.GetString(who.side + "Session")
		if sessionID == "" {
			return event.BadRequestError("Create a session first.", nil)
		}
		body, err := readBody(event)
		if err != nil {
			return event.BadRequestError("Could not read the request.", err)
		}
		answer, err := handlers.sfu.Renegotiate(event.Request.Context(), sessionID, body)
		if err != nil {
			return event.Error(http.StatusBadGateway, "Could not connect the audio.", err)
		}
		return event.Blob(http.StatusOK, "application/json", answer)
	})
}

func (handlers handlers) end(event *core.RequestEvent) error {
	call, _, err := loadCall(event)
	if err != nil {
		return event.NotFoundError("Call not found.", err)
	}
	if call.GetString("status") != statusEnded {
		call.Set("status", statusEnded)
		if err := event.App.Save(call); err != nil {
			return event.InternalServerError("Could not end the call.", err)
		}
	}
	return event.NoContent(http.StatusNoContent)
}
