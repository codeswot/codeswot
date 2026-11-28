package push

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/core"

	"github.com/codeswot/codeswot/internal/hooks"
)

const (
	dispatchTimeout = 15 * time.Second
	previewMaxRunes = 120
)

type Options struct {
	Async bool
}

func Bind(app core.App, sender Sender) {
	BindWithOptions(app, sender, Options{Async: true})
}

func BindWithOptions(app core.App, sender Sender, options Options) {
	if sender == nil || !sender.Enabled() {
		return
	}

	dispatch := func(note Notification) {
		run := func() {
			ctx, cancel := context.WithTimeout(context.Background(), dispatchTimeout)
			defer cancel()
			sendToAllTokens(ctx, app, sender, note)
		}
		if options.Async {
			go run()
			return
		}
		run()
	}

	app.OnRecordAfterCreateSuccess("messages").BindFunc(func(event *core.RecordEvent) error {
		if hooks.IsImport(event.Context) {
			return event.Next()
		}
		if event.Record.GetString("sender") != "visitor" || event.Record.GetString("kind") != "text" {
			return event.Next()
		}
		chatID := event.Record.GetString("chat")
		senderName := chatDisplayName(app, chatID)
		body := truncateRunes(event.Record.GetString("content"), previewMaxRunes)
		title := "New message from " + senderName
		dispatch(Notification{
			Title:   title,
			Body:    body,
			Channel: "chats",
			Data: map[string]string{
				"type":   "chat",
				"chatId": chatID,
				"title":  title,
				"body":   body,
			},
		})
		return event.Next()
	})

	app.OnRecordAfterCreateSuccess("calls").BindFunc(func(event *core.RecordEvent) error {
		if event.Record.GetString("caller") != "visitor" || event.Record.GetString("status") != "ringing" {
			return event.Next()
		}
		chatID := event.Record.GetString("chat")
		callID := event.Record.Id
		title := "Incoming voice call"
		body := chatDisplayName(app, chatID) + " is calling"
		dispatch(Notification{
			Title:        title,
			Body:         body,
			Channel:      "calls",
			HighPriority: true,
			TTLSeconds:   60,
			Data: map[string]string{
				"type":   "call",
				"callId": callID,
				"chatId": chatID,
				"title":  title,
				"body":   body,
			},
		})
		return event.Next()
	})

	app.OnRecordAfterCreateSuccess("contacts").BindFunc(func(event *core.RecordEvent) error {
		if hooks.IsImport(event.Context) {
			return event.Next()
		}
		name := strings.TrimSpace(event.Record.GetString("name"))
		if name == "" {
			name = "Someone"
		}
		body := truncateRunes(event.Record.GetString("message"), previewMaxRunes)
		title := "New contact message from " + name
		dispatch(Notification{
			Title:   title,
			Body:    body,
			Channel: "chats",
			Data: map[string]string{
				"type":      "inbox",
				"contactId": event.Record.Id,
				"title":     title,
				"body":      body,
			},
		})
		return event.Next()
	})
}

func sendToAllTokens(ctx context.Context, app core.App, sender Sender, base Notification) {
	records, err := app.FindAllRecords("device_tokens")
	if err != nil {
		app.Logger().Error("load device tokens", "error", err)
		return
	}
	for _, record := range records {
		token := strings.TrimSpace(record.GetString("token"))
		if token == "" {
			continue
		}
		note := base
		note.Token = token
		err := sender.Send(ctx, note)
		if err == nil {
			continue
		}
		if errors.Is(err, ErrInvalidToken) {
			if delErr := app.Delete(record); delErr != nil {
				app.Logger().Error("delete invalid device token", "error", delErr)
			}
			continue
		}
		app.Logger().Error("send push notification", "platform", record.GetString("platform"), "error", err)
	}
}

func chatDisplayName(app core.App, chatID string) string {
	if chatID != "" {
		if chat, err := app.FindRecordById("chats", chatID); err == nil {
			if name := strings.TrimSpace(chat.GetString("name")); name != "" {
				return name
			}
		}
	}
	return shortChatName(chatID)
}

func shortChatName(chatID string) string {
	if len(chatID) > 6 {
		return "Visitor " + chatID[:6]
	}
	if chatID == "" {
		return "Visitor"
	}
	return "Visitor " + chatID
}

func truncateRunes(text string, limit int) string {
	runes := []rune(strings.TrimSpace(text))
	if len(runes) <= limit {
		return string(runes)
	}
	return string(runes[:limit-1]) + "…"
}
