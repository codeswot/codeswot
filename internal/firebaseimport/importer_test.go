package firebaseimport

import (
	"context"
	"encoding/base64"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tests"

	"github.com/codeswot/codeswot/internal/hooks"
	_ "github.com/codeswot/codeswot/migrations"
)

var onePixelPNG, _ = base64.StdEncoding.DecodeString(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPj/HwADAgH/eL9GtQAAAABJRU5ErkJggg==",
)

func collectionsFixture(storage string) map[string]string {
	return map[string]string{
		"techs": `{"documents":[
			{"name":"projects/p/databases/(default)/documents/techs/flutter","fields":{"name":{"stringValue":"Flutter"}}},
			{"name":"projects/p/databases/(default)/documents/techs/go","fields":{"name":{"stringValue":"Go"}}}]}`,
		"codeswot": `{"documents":[{"name":"projects/p/databases/(default)/documents/codeswot/me","fields":{
			"introHeader":{"stringValue":"Hi"},"email":{"stringValue":"me@codeswot.dev"},
			"favoriteTools":{"arrayValue":{"values":[{"stringValue":"Go"},{"stringValue":"Flutter"}]}},
			"profilePhoto":{"stringValue":"` + storage + `/photo.png"},
			"resume":{"stringValue":"` + storage + `/missing.pdf"}}}]}`,
		"quotes": `{"documents":[{"name":"projects/p/databases/(default)/documents/quotes/q","fields":{
			"quote":{"stringValue":"Ship it"},"author":{"stringValue":"Me"},"default":{"booleanValue":true}}}]}`,
		"mentors": `{"documents":[{"name":"projects/p/databases/(default)/documents/mentors/m","fields":{
			"fName":{"stringValue":"Ada"},"lName":{"stringValue":"Lovelace"},"desc":{"stringValue":"First programmer"}}}]}`,
		"experience": `{"documents":[{"name":"projects/p/databases/(default)/documents/experience/e","fields":{
			"company":{"stringValue":"Acme"},"title":{"stringValue":"Engineer"},"desc":{"stringValue":"Built things"},
			"start":{"timestampValue":"2020-01-01T00:00:00Z"},"end":{"timestampValue":"2021-06-01T00:00:00Z"},
			"links":{"arrayValue":{"values":[{"stringValue":"https://a.dev"}]}},
			"link":{"arrayValue":{"values":[{"stringValue":"https://a.dev"},{"stringValue":"https://b.dev"}]}}}}]}`,
		"projects": `{"documents":[{"name":"projects/p/databases/(default)/documents/projects/app","fields":{
			"title":{"stringValue":"App"},"description":{"stringValue":"An app"},
			"technologies":{"arrayValue":{"values":[{"stringValue":"go"},{"stringValue":"unknown"}]}},
			"links":{"arrayValue":{"values":[{"mapValue":{"fields":{"link":{"stringValue":"https://play.google.com/app"},"type":{"stringValue":"android"}}}}]}},
			"icon":{"stringValue":"` + storage + `/photo.png"}}}]}`,
		"contacts": `{"documents":[{"name":"projects/p/databases/(default)/documents/contacts/c","fields":{
			"name":{"stringValue":"Grace"},"email":{"stringValue":"grace@example.com"},
			"message":{"stringValue":"Hello there, Codeswot"},"read":{"booleanValue":true},
			"timestamp":{"timestampValue":"2025-05-05T10:00:00Z"}}}]}`,
	}
}

const messagesFixture = `[
	{"document":{"name":"projects/p/databases/(default)/documents/chats/real/messages/1","fields":{
		"content":{"stringValue":"Hello 👋"},"user":{"stringValue":"codeswot"},"timestamp":{"timestampValue":"2025-01-01T10:00:00Z"}}}},
	{"document":{"name":"projects/p/databases/(default)/documents/chats/real/messages/2","fields":{
		"content":{"stringValue":"Are you available?"},"user":{"stringValue":"device_abc"},"timestamp":{"timestampValue":"2025-01-01T10:05:00Z"}}}},
	{"document":{"name":"projects/p/databases/(default)/documents/chats/greetingonly/messages/1","fields":{
		"content":{"stringValue":"Hi there"},"user":{"stringValue":"codeswot"},"timestamp":{"timestampValue":"2025-01-02T10:00:00Z"}}}},
	{"readTime":"2026-11-12T00:00:00Z"}
]`

func newFakeFirebase(t testing.TB) string {
	t.Helper()
	var server *httptest.Server
	server = httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		storage := server.URL + "/storage"
		switch {
		case request.URL.Path == "/storage/photo.png":
			writer.Header().Set("Content-Type", "image/png")
			_, _ = writer.Write(onePixelPNG)
		case strings.HasPrefix(request.URL.Path, "/storage/"):
			writer.WriteHeader(http.StatusPaymentRequired)
		case strings.HasSuffix(request.URL.Path, ":runQuery"):
			_, _ = writer.Write([]byte(messagesFixture))
		default:
			collection := request.URL.Path[strings.LastIndex(request.URL.Path, "/")+1:]
			body, ok := collectionsFixture(storage)[collection]
			if !ok {
				body = `{}`
			}
			_, _ = writer.Write([]byte(body))
		}
	}))
	t.Cleanup(server.Close)
	return server.URL
}

func newTestApp(t testing.TB) *tests.TestApp {
	t.Helper()
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	hooks.Register(app, hooks.Config{})
	t.Cleanup(app.Cleanup)
	return app
}

func runImport(t testing.TB, app core.App, firebaseURL string) (Summary, error) {
	t.Helper()
	return NewImporter(app, newFirestore(firebaseURL, "p", "key")).Run(context.Background())
}

func firstRecord(t testing.TB, app core.App, collection string) *core.Record {
	t.Helper()
	records, err := app.FindAllRecords(collection)
	if err != nil || len(records) == 0 {
		t.Fatalf("no %s imported: %v", collection, err)
	}
	return records[0]
}

func TestImportCopiesEveryCollection(t *testing.T) {
	app := newTestApp(t)
	summary, err := runImport(t, app, newFakeFirebase(t))
	if err != nil {
		t.Fatal(err)
	}

	want := Summary{Profile: 1, Quotes: 1, Mentors: 1, Experience: 1, Technologies: 2, Projects: 1, Contacts: 1, Conversations: 1, Messages: 2}
	summary.MissingFiles = nil
	if summary.String() != want.String() {
		t.Errorf("got %s, want %s", summary, want)
	}
}

func TestImportMapsFieldsToTheNewSchema(t *testing.T) {
	app := newTestApp(t)
	if _, err := runImport(t, app, newFakeFirebase(t)); err != nil {
		t.Fatal(err)
	}

	profile := firstRecord(t, app, "profile")
	if profile.GetString("email") != "me@codeswot.dev" || profile.GetString("photo") == "" {
		t.Errorf("profile not mapped: email %q photo %q", profile.GetString("email"), profile.GetString("photo"))
	}
	mentor := firstRecord(t, app, "mentors")
	if mentor.GetString("name") != "Ada Lovelace" || mentor.GetString("bio") != "First programmer" {
		t.Errorf("mentor not mapped: %q %q", mentor.GetString("name"), mentor.GetString("bio"))
	}
	experience := firstRecord(t, app, "experience")
	if links := experience.GetStringSlice("links"); len(links) != 2 {
		t.Errorf("experience links not merged: %v", links)
	}
	if !strings.HasPrefix(experience.GetString("start"), "2020-01-01") || !strings.HasPrefix(experience.GetString("end"), "2021-06-01") {
		t.Errorf("experience dates not kept: %q %q", experience.GetString("start"), experience.GetString("end"))
	}
	quote := firstRecord(t, app, "quotes")
	if !quote.GetBool("featured") {
		t.Error("the default quote should be featured")
	}
}

func TestImportLinksProjectsToImportedTechnologies(t *testing.T) {
	app := newTestApp(t)
	if _, err := runImport(t, app, newFakeFirebase(t)); err != nil {
		t.Fatal(err)
	}

	project := firstRecord(t, app, "projects")
	technologies := project.GetStringSlice("technologies")
	if len(technologies) != 1 {
		t.Fatalf("expected the one known technology, got %v", technologies)
	}
	linked, err := app.FindRecordById("technologies", technologies[0])
	if err != nil || linked.GetString("name") != "Go" {
		t.Errorf("project linked to the wrong technology: %v", err)
	}
	if links := project.GetStringSlice("links"); len(links) != 1 || links[0] != "https://play.google.com/app" {
		t.Errorf("project links not kept: %v", links)
	}
}

func TestImportReportsFilesThatCannotBeDownloaded(t *testing.T) {
	app := newTestApp(t)
	summary, err := runImport(t, app, newFakeFirebase(t))
	if err != nil {
		t.Fatal(err)
	}

	if len(summary.MissingFiles) != 1 || !strings.HasPrefix(summary.MissingFiles[0], "profile.resume: ") {
		t.Errorf("expected the resume to be reported missing, got %v", summary.MissingFiles)
	}
	if !strings.Contains(summary.String(), "re-upload them in the dashboard") {
		t.Error("the report should tell the owner what to do")
	}
}

func TestImportKeepsOnlyRealConversationsWithTheirTimes(t *testing.T) {
	app := newTestApp(t)
	if _, err := runImport(t, app, newFakeFirebase(t)); err != nil {
		t.Fatal(err)
	}

	messages, err := app.FindRecordsByFilter("messages", "", "created", 0, 0)
	if err != nil {
		t.Fatal(err)
	}
	if len(messages) != 2 {
		t.Fatalf("expected the two imported messages and no new greeting, got %d", len(messages))
	}
	if messages[0].GetString("sender") != "owner" || messages[1].GetString("sender") != "visitor" {
		t.Error("message senders not mapped")
	}
	if !strings.HasPrefix(messages[1].GetString("created"), "2025-01-01 10:05:00") {
		t.Errorf("original time not kept: %q", messages[1].GetString("created"))
	}
	contact := firstRecord(t, app, "contacts")
	if !contact.GetBool("read") || !strings.HasPrefix(contact.GetString("created"), "2025-05-05") {
		t.Errorf("contact not mapped: read %v created %q", contact.GetBool("read"), contact.GetString("created"))
	}
}

func TestImportRefusesToRunTwice(t *testing.T) {
	app := newTestApp(t)
	firebase := newFakeFirebase(t)
	if _, err := runImport(t, app, firebase); err != nil {
		t.Fatal(err)
	}

	_, err := runImport(t, app, firebase)
	if err == nil || !strings.Contains(err.Error(), "only runs on an empty backend") {
		t.Errorf("expected a refusal, got %v", err)
	}
}

func TestImportLeavesNothingBehindWhenItFails(t *testing.T) {
	app := newTestApp(t)
	broken := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		if strings.HasSuffix(request.URL.Path, "/techs") {
			_, _ = writer.Write([]byte(collectionsFixture("")["techs"]))
			return
		}
		writer.WriteHeader(http.StatusInternalServerError)
	}))
	t.Cleanup(broken.Close)

	if _, err := runImport(t, app, broken.URL); err == nil {
		t.Fatal("expected the import to fail")
	}
	if total, _ := app.CountRecords("technologies"); total != 0 {
		t.Errorf("a failed import left %d technologies behind", total)
	}
}

func TestConversationsSkipChatsWithOnlyTheGreeting(t *testing.T) {
	documents := []Document{
		{Name: "x/documents/chats/a/messages/1", Fields: map[string]value{}},
	}
	if got := conversations(documents); len(got) != 0 {
		t.Errorf("messages without content or time must be ignored, got %v", got)
	}
}
