package migrations_test

import (
	"net/http"
	"strings"
	"testing"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tests"

	"github.com/codeswot/codeswot/internal/hooks"
	_ "github.com/codeswot/codeswot/migrations"
)

type fixture struct {
	app          *tests.TestApp
	aliceToken   string
	bobToken     string
	aliceID      string
	bobID        string
	aliceChatID  string
	technologyID string
}

func newApp(t testing.TB) *tests.TestApp {
	t.Helper()
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	hooks.Register(app, hooks.Config{})
	return app
}

func saveRecord(t testing.TB, app core.App, collection string, fields map[string]any) *core.Record {
	t.Helper()
	target, err := app.FindCollectionByNameOrId(collection)
	if err != nil {
		t.Fatal(err)
	}
	record := core.NewRecord(target)
	for name, value := range fields {
		record.Set(name, value)
	}
	if err := app.Save(record); err != nil {
		t.Fatalf("save %s: %v", collection, err)
	}
	return record
}

func newVisitor(t testing.TB, app core.App, email string) (*core.Record, string) {
	t.Helper()
	visitors, err := app.FindCollectionByNameOrId("visitors")
	if err != nil {
		t.Fatal(err)
	}
	visitor := core.NewRecord(visitors)
	visitor.SetEmail(email)
	visitor.SetPassword("correct-horse-battery-staple")
	if err := app.Save(visitor); err != nil {
		t.Fatal(err)
	}
	token, err := visitor.NewAuthToken()
	if err != nil {
		t.Fatal(err)
	}
	return visitor, token
}

func newFixture(t testing.TB) *fixture {
	t.Helper()
	app := newApp(t)
	alice, aliceToken := newVisitor(t, app, "alice@visitors.test")
	bob, bobToken := newVisitor(t, app, "bob@visitors.test")
	aliceChat := saveRecord(t, app, "chats", map[string]any{"visitor": alice.Id})
	saveRecord(t, app, "messages", map[string]any{
		"chat": aliceChat.Id, "sender": "visitor", "kind": "text", "content": "alice secret",
	})
	technology := saveRecord(t, app, "technologies", map[string]any{"name": "Go"})
	saveRecord(t, app, "projects", map[string]any{"title": "Stonebook", "technologies": []string{technology.Id}})
	return &fixture{
		app:          app,
		aliceToken:   aliceToken,
		bobToken:     bobToken,
		aliceID:      alice.Id,
		bobID:        bob.Id,
		aliceChatID:  aliceChat.Id,
		technologyID: technology.Id,
	}
}

func (f *fixture) run(t *testing.T, scenario tests.ApiScenario) {
	t.Helper()
	scenario.TestAppFactory = func(testing.TB) *tests.TestApp { return f.app }
	scenario.DisableTestAppCleanup = true
	scenario.Test(t)
}

func auth(token string) map[string]string {
	return map[string]string{"Authorization": token}
}

func countRecords(t testing.TB, app core.App, collection, filter string, params map[string]any) int {
	t.Helper()
	records, err := app.FindRecordsByFilter(collection, filter, "", 0, 0, params)
	if err != nil {
		t.Fatal(err)
	}
	return len(records)
}

func TestPublicContentIsReadableButNotWritable(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	f.run(t, tests.ApiScenario{
		Name:            "guest lists projects with technologies",
		Method:          http.MethodGet,
		URL:             "/api/collections/projects/records?expand=technologies",
		ExpectedStatus:  http.StatusOK,
		ExpectedContent: []string{`"title":"Stonebook"`, `"name":"Go"`},
	})
	f.run(t, tests.ApiScenario{
		Name:            "guest cannot create a project",
		Method:          http.MethodPost,
		URL:             "/api/collections/projects/records",
		Body:            strings.NewReader(`{"title":"Defaced"}`),
		ExpectedStatus:  http.StatusForbidden,
		ExpectedContent: []string{`"data":{}`},
	})
	f.run(t, tests.ApiScenario{
		Name:            "visitor cannot edit the profile",
		Method:          http.MethodPost,
		URL:             "/api/collections/profile/records",
		Headers:         auth(f.aliceToken),
		Body:            strings.NewReader(`{"intro":"Defaced"}`),
		ExpectedStatus:  http.StatusForbidden,
		ExpectedContent: []string{`"data":{}`},
	})
}

func TestContactsAreWriteOnly(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	f.run(t, tests.ApiScenario{
		Name:            "guest sends a contact message",
		Method:          http.MethodPost,
		URL:             "/api/collections/contacts/records",
		Body:            strings.NewReader(`{"name":"Ada","email":"ada@example.com","message":"Hello there, Codeswot!"}`),
		ExpectedStatus:  http.StatusOK,
		ExpectedContent: []string{`"name":"Ada"`},
	})
	f.run(t, tests.ApiScenario{
		Name:            "a message under ten characters is rejected",
		Method:          http.MethodPost,
		URL:             "/api/collections/contacts/records",
		Body:            strings.NewReader(`{"name":"Ada","email":"ada@example.com","message":"short"}`),
		ExpectedStatus:  http.StatusBadRequest,
		ExpectedContent: []string{`"message":{"code":"validation_min_text_constraint"`},
	})
	f.run(t, tests.ApiScenario{
		Name:            "guest cannot read contact messages",
		Method:          http.MethodGet,
		URL:             "/api/collections/contacts/records",
		ExpectedStatus:  http.StatusForbidden,
		ExpectedContent: []string{`"data":{}`},
	})
}

func TestChatsBelongToTheirVisitor(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	f.run(t, tests.ApiScenario{
		Name:               "another visitor cannot list someone else's messages",
		Method:             http.MethodGet,
		URL:                "/api/collections/messages/records",
		Headers:            auth(f.bobToken),
		ExpectedStatus:     http.StatusOK,
		ExpectedContent:    []string{`"totalItems":0`},
		NotExpectedContent: []string{"alice secret"},
	})
	f.run(t, tests.ApiScenario{
		Name:               "guests see no messages",
		Method:             http.MethodGet,
		URL:                "/api/collections/messages/records",
		ExpectedStatus:     http.StatusOK,
		ExpectedContent:    []string{`"totalItems":0`},
		NotExpectedContent: []string{"alice secret"},
	})
	f.run(t, tests.ApiScenario{
		Name:            "a visitor reads their own messages",
		Method:          http.MethodGet,
		URL:             "/api/collections/messages/records",
		Headers:         auth(f.aliceToken),
		ExpectedStatus:  http.StatusOK,
		ExpectedContent: []string{"alice secret"},
	})
	f.run(t, tests.ApiScenario{
		Name:            "a visitor cannot open a chat for someone else",
		Method:          http.MethodPost,
		URL:             "/api/collections/chats/records",
		Headers:         auth(f.bobToken),
		Body:            strings.NewReader(`{"visitor":"` + f.aliceID + `"}`),
		ExpectedStatus:  http.StatusBadRequest,
		ExpectedContent: []string{`"data":{}`},
	})
}

func TestVisitorsCannotImpersonateTheOwner(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	cases := []struct {
		name  string
		token string
		body  string
	}{
		{name: "posting as the owner", token: f.aliceToken, body: `"sender":"owner","kind":"text"`},
		{name: "posting a call marker", token: f.aliceToken, body: `"sender":"visitor","kind":"call"`},
		{name: "posting into another visitor's chat", token: f.bobToken, body: `"sender":"visitor","kind":"text"`},
	}
	for _, testCase := range cases {
		f.run(t, tests.ApiScenario{
			Name:            testCase.name,
			Method:          http.MethodPost,
			URL:             "/api/collections/messages/records",
			Headers:         auth(testCase.token),
			Body:            strings.NewReader(`{"chat":"` + f.aliceChatID + `",` + testCase.body + `,"content":"hi"}`),
			ExpectedStatus:  http.StatusBadRequest,
			ExpectedContent: []string{`"data":{}`},
		})
	}
}

func TestOpeningAChatPostsAGreeting(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	f.run(t, tests.ApiScenario{
		Name:            "bob opens a chat",
		Method:          http.MethodPost,
		URL:             "/api/collections/chats/records",
		Headers:         auth(f.bobToken),
		Body:            strings.NewReader(`{"visitor":"` + f.bobID + `"}`),
		ExpectedStatus:  http.StatusOK,
		ExpectedContent: []string{`"visitor":"` + f.bobID + `"`},
		AfterTestFunc: func(t testing.TB, app *tests.TestApp, _ *http.Response) {
			greetings := countRecords(t, app, "messages", "chat.visitor = {:visitor} && sender = 'owner'",
				map[string]any{"visitor": f.bobID})
			if greetings != 1 {
				t.Errorf("expected one greeting, found %d", greetings)
			}
		},
	})
	f.run(t, tests.ApiScenario{
		Name:            "a visitor has only one chat",
		Method:          http.MethodPost,
		URL:             "/api/collections/chats/records",
		Headers:         auth(f.aliceToken),
		Body:            strings.NewReader(`{"visitor":"` + f.aliceID + `"}`),
		ExpectedStatus:  http.StatusBadRequest,
		ExpectedContent: []string{`"visitor":{"code":"validation_not_unique"`},
	})
}

func TestVisitorAccountsArePrivate(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	f.run(t, tests.ApiScenario{
		Name:            "visitors cannot list other visitors",
		Method:          http.MethodGet,
		URL:             "/api/collections/visitors/records",
		Headers:         auth(f.aliceToken),
		ExpectedStatus:  http.StatusForbidden,
		ExpectedContent: []string{`"data":{}`},
	})
	f.run(t, tests.ApiScenario{
		Name:            "a visitor cannot view another visitor",
		Method:          http.MethodGet,
		URL:             "/api/collections/visitors/records/" + f.aliceID,
		Headers:         auth(f.bobToken),
		ExpectedStatus:  http.StatusNotFound,
		ExpectedContent: []string{`"data":{}`},
	})
}

func TestCreateRulesRejectFieldsVisitorsMustNotSet(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	f.run(t, tests.ApiScenario{
		Name:            "a contact message cannot arrive already marked read",
		Method:          http.MethodPost,
		URL:             "/api/collections/contacts/records",
		Body:            strings.NewReader(`{"name":"Ada","email":"ada@example.com","message":"Hello there, Codeswot!","read":true}`),
		ExpectedStatus:  http.StatusBadRequest,
		ExpectedContent: []string{`"data":{}`},
	})
	f.run(t, tests.ApiScenario{
		Name:            "a visitor cannot post an empty message",
		Method:          http.MethodPost,
		URL:             "/api/collections/messages/records",
		Headers:         auth(f.aliceToken),
		Body:            strings.NewReader(`{"chat":"` + f.aliceChatID + `","sender":"visitor","kind":"text","content":""}`),
		ExpectedStatus:  http.StatusBadRequest,
		ExpectedContent: []string{`"data":{}`},
	})
}

func TestVisitorsCannotListOtherVisitorsChats(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	f.run(t, tests.ApiScenario{
		Name:               "bob lists chats",
		Method:             http.MethodGet,
		URL:                "/api/collections/chats/records",
		Headers:            auth(f.bobToken),
		ExpectedStatus:     http.StatusOK,
		ExpectedContent:    []string{`"totalItems":0`},
		NotExpectedContent: []string{f.aliceChatID},
	})
}

func TestVisitorAccountsCannotTriggerEmail(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()

	for _, endpoint := range []string{"request-password-reset", "request-verification"} {
		f.run(t, tests.ApiScenario{
			Name:            endpoint,
			Method:          http.MethodPost,
			URL:             "/api/collections/visitors/" + endpoint,
			Body:            strings.NewReader(`{"email":"alice@visitors.test"}`),
			ExpectedStatus:  http.StatusForbidden,
			ExpectedContent: []string{"Visitor accounts cannot receive email."},
		})
	}
	f.run(t, tests.ApiScenario{
		Name:            "request-email-change",
		Method:          http.MethodPost,
		URL:             "/api/collections/visitors/request-email-change",
		Headers:         auth(f.aliceToken),
		Body:            strings.NewReader(`{"newEmail":"someone@example.com"}`),
		ExpectedStatus:  http.StatusForbidden,
		ExpectedContent: []string{"Visitor accounts cannot receive email."},
	})
}

func TestCallsAreVisibleOnlyToTheirChat(t *testing.T) {
	f := newFixture(t)
	defer f.app.Cleanup()
	call := saveRecord(t, f.app, "calls", map[string]any{"chat": f.aliceChatID, "status": "ringing", "caller": "owner"})

	f.run(t, tests.ApiScenario{
		Name:            "alice sees the call for her chat",
		Method:          http.MethodGet,
		URL:             "/api/collections/calls/records",
		Headers:         auth(f.aliceToken),
		ExpectedStatus:  http.StatusOK,
		ExpectedContent: []string{call.Id},
	})
	f.run(t, tests.ApiScenario{
		Name:               "bob does not",
		Method:             http.MethodGet,
		URL:                "/api/collections/calls/records",
		Headers:            auth(f.bobToken),
		ExpectedStatus:     http.StatusOK,
		ExpectedContent:    []string{`"totalItems":0`},
		NotExpectedContent: []string{call.Id},
	})
	f.run(t, tests.ApiScenario{
		Name:            "visitors cannot write calls directly",
		Method:          http.MethodPost,
		URL:             "/api/collections/calls/records",
		Headers:         auth(f.aliceToken),
		Body:            strings.NewReader(`{"chat":"` + f.aliceChatID + `","status":"active","caller":"visitor"}`),
		ExpectedStatus:  http.StatusForbidden,
		ExpectedContent: []string{`"data":{}`},
	})
}
