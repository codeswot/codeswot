package calls

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tests"

	_ "github.com/codeswot/codeswot/migrations"
)

type sfuRequest struct {
	method string
	path   string
	body   string
}

type fakeSFU struct {
	mutex    sync.Mutex
	requests []sfuRequest
	sessions int
	server   *httptest.Server
}

func newFakeSFU(t testing.TB) *fakeSFU {
	fake := &fakeSFU{}
	fake.server = httptest.NewServer(http.HandlerFunc(fake.handle))
	t.Cleanup(fake.server.Close)
	return fake
}

func (fake *fakeSFU) handle(writer http.ResponseWriter, request *http.Request) {
	fake.mutex.Lock()
	defer fake.mutex.Unlock()
	body, _ := io.ReadAll(request.Body)
	fake.requests = append(fake.requests, sfuRequest{method: request.Method, path: request.URL.Path, body: string(body)})
	writer.Header().Set("Content-Type", "application/json")
	switch {
	case strings.HasPrefix(request.URL.Path, "/turn/") && request.Header.Get("Authorization") == "Bearer turn-token":
		_, _ = writer.Write([]byte(`{"iceServers":[{"urls":["turn:turn.cloudflare.com:3478"],"username":"u","credential":"c"}]}`))
	case request.Header.Get("Authorization") != "Bearer app-secret":
		writer.WriteHeader(http.StatusUnauthorized)
	case strings.HasSuffix(request.URL.Path, "/sessions/new"):
		fake.sessions++
		_, _ = writer.Write([]byte(`{"sessionId":"session-` + string(rune('0'+fake.sessions)) + `"}`))
	case strings.HasSuffix(request.URL.Path, "/tracks/new"):
		_, _ = writer.Write([]byte(`{"requiresImmediateRenegotiation":false,"sessionDescription":{"type":"answer","sdp":"v=0"},"tracks":[{"trackName":"audio","mid":"0"}]}`))
	case strings.HasSuffix(request.URL.Path, "/renegotiate"):
		_, _ = writer.Write([]byte(`{}`))
	default:
		writer.WriteHeader(http.StatusNotFound)
	}
}

func (fake *fakeSFU) last() sfuRequest {
	fake.mutex.Lock()
	defer fake.mutex.Unlock()
	return fake.requests[len(fake.requests)-1]
}

func (fake *fakeSFU) config(withTurn bool) Config {
	config := Config{AppID: "app", AppSecret: "app-secret", BaseURL: fake.server.URL}
	if withTurn {
		config.TurnKeyID = "turn-key"
		config.TurnKeyToken = "turn-token"
	}
	return config
}

type fixture struct {
	app          *tests.TestApp
	visitorToken string
	otherToken   string
	ownerToken   string
	chatID       string
}

func authRecord(t testing.TB, app core.App, collection, email string) (*core.Record, string) {
	t.Helper()
	target, err := app.FindCollectionByNameOrId(collection)
	if err != nil {
		t.Fatal(err)
	}
	record := core.NewRecord(target)
	record.SetEmail(email)
	record.SetPassword("correct-horse-battery-staple")
	if err := app.Save(record); err != nil {
		t.Fatal(err)
	}
	token, err := record.NewAuthToken()
	if err != nil {
		t.Fatal(err)
	}
	return record, token
}

func newFixture(t testing.TB, config Config) *fixture {
	t.Helper()
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(app.Cleanup)
	Bind(app, NewSFU(config))
	visitor, visitorToken := authRecord(t, app, "visitors", "alice@visitors.test")
	_, otherToken := authRecord(t, app, "visitors", "bob@visitors.test")
	_, ownerToken := authRecord(t, app, core.CollectionNameSuperusers, "owner@codeswot.test")
	chats, err := app.FindCollectionByNameOrId("chats")
	if err != nil {
		t.Fatal(err)
	}
	chat := core.NewRecord(chats)
	chat.Set("visitor", visitor.Id)
	if err := app.Save(chat); err != nil {
		t.Fatal(err)
	}
	return &fixture{app: app, visitorToken: visitorToken, otherToken: otherToken, ownerToken: ownerToken, chatID: chat.Id}
}

type call struct {
	method string
	path   string
	token  string
	body   string
}

func (f *fixture) do(t *testing.T, request call, status int, expected ...string) string {
	t.Helper()
	headers := map[string]string{}
	if request.token != "" {
		headers["Authorization"] = request.token
	}
	var body string
	scenario := tests.ApiScenario{
		Name:                  request.method + " " + request.path,
		Method:                request.method,
		URL:                   request.path,
		Headers:               headers,
		Body:                  strings.NewReader(request.body),
		ExpectedStatus:        status,
		ExpectedContent:       expected,
		TestAppFactory:        func(testing.TB) *tests.TestApp { return f.app },
		DisableTestAppCleanup: true,
		AfterTestFunc: func(_ testing.TB, _ *tests.TestApp, response *http.Response) {
			payload, _ := io.ReadAll(response.Body)
			body = string(payload)
		},
	}
	if len(expected) == 0 && status == http.StatusNoContent {
		scenario.ExpectedContent = nil
	}
	scenario.Test(t)
	return body
}

func (f *fixture) start(t *testing.T, token string) string {
	t.Helper()
	body := f.do(t, call{method: http.MethodPost, path: StartPath, token: token, body: `{"chat":"` + f.chatID + `"}`}, http.StatusOK, `"id"`)
	var started struct {
		ID string `json:"id"`
	}
	if err := json.Unmarshal([]byte(body), &started); err != nil || started.ID == "" {
		t.Fatalf("no call id in %q", body)
	}
	return started.ID
}

func (f *fixture) record(t testing.TB, callID string) *core.Record {
	t.Helper()
	record, err := f.app.FindRecordById("calls", callID)
	if err != nil {
		t.Fatal(err)
	}
	return record
}

func TestStartingACallRingsAndIsShared(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(false))

	callID := f.start(t, f.visitorToken)
	record := f.record(t, callID)
	if record.GetString("status") != statusRinging || record.GetString("caller") != sideVisitor {
		t.Errorf("unexpected call %v %v", record.GetString("status"), record.GetString("caller"))
	}
	if again := f.start(t, f.ownerToken); again != callID {
		t.Errorf("the owner should join the open call, got a new one %q", again)
	}
	entries, _ := f.app.FindRecordsByFilter("messages", "kind = 'call'", "", 0, 0)
	if len(entries) != 1 {
		t.Errorf("expected one call entry in the chat, got %d", len(entries))
	}
}

func TestCallsAreLimitedToTheChatParticipants(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(false))
	callID := f.start(t, f.visitorToken)

	f.do(t, call{method: http.MethodPost, path: StartPath, token: f.otherToken, body: `{"chat":"` + f.chatID + `"}`}, http.StatusNotFound, "Chat not found.")
	f.do(t, call{method: http.MethodPost, path: StartPath + "/" + callID + "/session", token: f.otherToken}, http.StatusNotFound, "Call not found.")
	f.do(t, call{method: http.MethodPost, path: StartPath, body: `{"chat":"` + f.chatID + `"}`}, http.StatusUnauthorized, `"status":401`)
}

func TestCallsReportWhenTheyAreNotConfigured(t *testing.T) {
	f := newFixture(t, Config{})
	f.do(t, call{method: http.MethodPost, path: StartPath, token: f.visitorToken, body: `{"chat":"` + f.chatID + `"}`}, http.StatusServiceUnavailable, "Calls are not available right now.")
}

func TestIceServersFallBackToStunWithoutTurn(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(false))
	callID := f.start(t, f.visitorToken)

	f.do(t, call{method: http.MethodGet, path: StartPath + "/" + callID + "/ice", token: f.visitorToken}, http.StatusOK, "stun:stun.cloudflare.com:3478")
}

func TestIceServersIncludeTurnWhenConfigured(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(true))
	callID := f.start(t, f.visitorToken)

	f.do(t, call{method: http.MethodGet, path: StartPath + "/" + callID + "/ice", token: f.visitorToken}, http.StatusOK, "turn:turn.cloudflare.com:3478", `"credential":"c"`)
	if request := sfu.last(); request.path != "/turn/keys/turn-key/credentials/generate-ice-servers" {
		t.Errorf("unexpected turn request %v", request)
	}
}

func publish(t *testing.T, f *fixture, callID, token string) {
	t.Helper()
	f.do(t, call{method: http.MethodPost, path: StartPath + "/" + callID + "/session", token: token}, http.StatusOK, `"sessionId"`)
	body := `{"sessionDescription":{"type":"offer","sdp":"v=0"},"tracks":[{"location":"local","mid":"0","trackName":"audio"}]}`
	f.do(t, call{method: http.MethodPost, path: StartPath + "/" + callID + "/tracks", token: token, body: body}, http.StatusOK, `"type":"answer"`)
}

func TestBothSidesPublishAndTheCallBecomesActive(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(false))
	callID := f.start(t, f.visitorToken)

	publish(t, f, callID, f.visitorToken)
	ringing := f.record(t, callID)
	if ringing.GetString("status") != statusRinging || ringing.GetString("visitorTrack") != "audio" {
		t.Errorf("visitor publish not recorded: %v %v", ringing.GetString("status"), ringing.GetString("visitorTrack"))
	}
	publish(t, f, callID, f.ownerToken)
	active := f.record(t, callID)
	if active.GetString("status") != statusActive || active.GetString("ownerSession") == "" {
		t.Errorf("call should be active once both joined, got %v", active.GetString("status"))
	}
	if request := sfu.last(); request.path != "/apps/app/sessions/"+active.GetString("ownerSession")+"/tracks/new" {
		t.Errorf("tracks sent to the wrong session: %v", request.path)
	}
}

func TestParticipantsCanOnlyReceiveTheOtherSidesAudio(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(false))
	callID := f.start(t, f.visitorToken)
	publish(t, f, callID, f.visitorToken)
	publish(t, f, callID, f.ownerToken)
	record := f.record(t, callID)

	pull := `{"tracks":[{"location":"remote","sessionId":"` + record.GetString("ownerSession") + `","trackName":"audio"}]}`
	f.do(t, call{method: http.MethodPost, path: StartPath + "/" + callID + "/tracks", token: f.visitorToken, body: pull}, http.StatusOK, `"sessionDescription"`)

	foreign := `{"tracks":[{"location":"remote","sessionId":"someone-else","trackName":"audio"}]}`
	f.do(t, call{method: http.MethodPost, path: StartPath + "/" + callID + "/tracks", token: f.visitorToken, body: foreign}, http.StatusForbidden, "Only the other participant")
}

func TestTracksNeedASessionFirst(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(false))
	callID := f.start(t, f.visitorToken)

	body := `{"tracks":[{"location":"local","mid":"0","trackName":"audio"}]}`
	f.do(t, call{method: http.MethodPost, path: StartPath + "/" + callID + "/tracks", token: f.visitorToken, body: body}, http.StatusBadRequest, "Create a session first.")
}

func TestRenegotiationGoesToTheCallersSession(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(false))
	callID := f.start(t, f.visitorToken)
	publish(t, f, callID, f.visitorToken)

	f.do(t, call{method: http.MethodPut, path: StartPath + "/" + callID + "/renegotiate", token: f.visitorToken, body: `{"sessionDescription":{"type":"answer","sdp":"v=0"}}`}, http.StatusOK, "{}")
	request := sfu.last()
	if request.method != http.MethodPut || request.path != "/apps/app/sessions/"+f.record(t, callID).GetString("visitorSession")+"/renegotiate" {
		t.Errorf("unexpected renegotiation %v", request)
	}
}

func TestEndedCallsCannotBeRejoined(t *testing.T) {
	sfu := newFakeSFU(t)
	f := newFixture(t, sfu.config(false))
	callID := f.start(t, f.visitorToken)

	f.do(t, call{method: http.MethodPost, path: StartPath + "/" + callID + "/end", token: f.ownerToken}, http.StatusNoContent)
	if status := f.record(t, callID).GetString("status"); status != statusEnded {
		t.Fatalf("call not ended: %s", status)
	}
	f.do(t, call{method: http.MethodPost, path: StartPath + "/" + callID + "/session", token: f.visitorToken}, http.StatusConflict, "This call has ended.")
	if next := f.start(t, f.visitorToken); next == callID {
		t.Error("a new call should start after the last one ended")
	}
}

func TestConfigNeedsTheAppCredentials(t *testing.T) {
	cases := []struct {
		name    string
		config  Config
		enabled bool
	}{
		{name: "complete", config: Config{AppID: "a", AppSecret: "b"}, enabled: true},
		{name: "missing secret", config: Config{AppID: "a"}, enabled: false},
		{name: "empty", config: Config{}, enabled: false},
	}
	for _, testCase := range cases {
		t.Run(testCase.name, func(t *testing.T) {
			if got := testCase.config.Enabled(); got != testCase.enabled {
				t.Errorf("Enabled() = %v, want %v", got, testCase.enabled)
			}
		})
	}
}
