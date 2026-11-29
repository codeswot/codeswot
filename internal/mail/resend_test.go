package mail_test

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tests"

	"github.com/codeswot/codeswot/internal/mail"
	_ "github.com/codeswot/codeswot/migrations"
)

type fakeSender struct {
	sent []mail.Email
}

func (sender *fakeSender) Send(_ context.Context, email mail.Email) error {
	sender.sent = append(sender.sent, email)
	return nil
}

var config = mail.Config{APIKey: "re_test", From: "site@codeswot.dev", To: "me@codeswot.dev"}

func TestContactSubmissionSendsEmail(t *testing.T) {
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer app.Cleanup()

	sender := &fakeSender{}
	mail.BindWithOptions(app, config, sender, mail.Options{Async: false})

	contacts, _ := app.FindCollectionByNameOrId("contacts")
	record := core.NewRecord(contacts)
	record.Set("name", "Ada <script>")
	record.Set("email", "ada@example.com")
	record.Set("message", "Interested in working together!")
	if err := app.Save(record); err != nil {
		t.Fatal(err)
	}

	if len(sender.sent) != 1 {
		t.Fatalf("expected 1 email, got %d", len(sender.sent))
	}
	email := sender.sent[0]
	if email.ReplyTo != "ada@example.com" || email.To[0] != "me@codeswot.dev" {
		t.Fatalf("unexpected email routing: %+v", email)
	}
	if strings.Contains(email.HTML, "<script>") {
		t.Fatalf("expected html to be escaped: %s", email.HTML)
	}
}

func TestDisabledConfigSkipsBinding(t *testing.T) {
	if (mail.Config{APIKey: "x"}).Enabled() {
		t.Fatal("expected config without from/to to be disabled")
	}
}

func TestClientPostsToResend(t *testing.T) {
	var auth string
	var payload map[string]any
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		auth = r.Header.Get("Authorization")
		_ = json.NewDecoder(r.Body).Decode(&payload)
		_, _ = w.Write([]byte(`{"id":"1"}`))
	}))
	defer server.Close()

	cfg := config
	cfg.BaseURL = server.URL
	err := mail.NewClient(cfg).Send(context.Background(), mail.ContactEmail(cfg, "Ada", "ada@example.com", "Hi"))
	if err != nil {
		t.Fatal(err)
	}
	if auth != "Bearer re_test" || payload["reply_to"] != "ada@example.com" {
		t.Fatalf("unexpected request: auth=%q payload=%v", auth, payload)
	}
}
