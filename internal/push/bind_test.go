package push_test

import (
	"context"
	"sync"
	"testing"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tests"

	"github.com/codeswot/codeswot/internal/hooks"
	"github.com/codeswot/codeswot/internal/push"
	_ "github.com/codeswot/codeswot/migrations"
)

type fakeSender struct {
	mu          sync.Mutex
	sent        []push.Notification
	errForToken map[string]error
}

func (sender *fakeSender) Enabled() bool {
	return true
}

func (sender *fakeSender) Send(_ context.Context, note push.Notification) error {
	sender.mu.Lock()
	defer sender.mu.Unlock()
	if err, ok := sender.errForToken[note.Token]; ok {
		return err
	}
	sender.sent = append(sender.sent, note)
	return nil
}

func saveRecord(t *testing.T, app core.App, collection string, fields map[string]any) *core.Record {
	t.Helper()
	col, err := app.FindCollectionByNameOrId(collection)
	if err != nil {
		t.Fatalf("find %s: %v", collection, err)
	}
	record := core.NewRecord(col)
	for key, value := range fields {
		record.Set(key, value)
	}
	if err := app.Save(record); err != nil {
		t.Fatalf("save %s: %v", collection, err)
	}
	return record
}

func TestPushHooksDispatchForVisitorEventsAndCleanStaleTokens(t *testing.T) {
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer app.Cleanup()

	sender := &fakeSender{
		errForToken: map[string]error{"stale": push.ErrInvalidToken},
	}
	push.BindWithOptions(app, sender, push.Options{Async: false})

	visitors, _ := app.FindCollectionByNameOrId("visitors")
	visitor := core.NewRecord(visitors)
	visitor.SetEmail("v1@visitors.test")
	visitor.SetPassword("correct-horse-battery-staple")
	if err := app.Save(visitor); err != nil {
		t.Fatal(err)
	}

	chat := saveRecord(t, app, "chats", map[string]any{"visitor": visitor.Id})
	saveRecord(t, app, "device_tokens", map[string]any{"token": "active", "platform": "ios"})
	stale := saveRecord(t, app, "device_tokens", map[string]any{"token": "stale", "platform": "android"})

	saveRecord(t, app, "messages", map[string]any{
		"chat":    chat.Id,
		"sender":  "owner",
		"kind":    "text",
		"content": "Ignored owner message",
	})
	if len(sender.sent) != 0 {
		t.Fatalf("expected 0 pushes for owner message, got %d", len(sender.sent))
	}

	saveRecord(t, app, "messages", map[string]any{
		"chat":    chat.Id,
		"sender":  "visitor",
		"kind":    "text",
		"content": "Hello from portfolio",
	})
	if len(sender.sent) != 1 || sender.sent[0].Data["type"] != "chat" || sender.sent[0].Data["chatId"] != chat.Id {
		t.Fatalf("expected 1 chat push, got %+v", sender.sent)
	}

	if _, err := app.FindRecordById("device_tokens", stale.Id); err == nil {
		t.Fatalf("expected stale token record %s to be deleted", stale.Id)
	}

	saveRecord(t, app, "calls", map[string]any{
		"chat":   chat.Id,
		"status": "ringing",
		"caller": "visitor",
	})
	if len(sender.sent) != 2 || sender.sent[1].Data["type"] != "call" || !sender.sent[1].HighPriority {
		t.Fatalf("expected high-priority call push, got %+v", sender.sent)
	}

	saveRecord(t, app, "contacts", map[string]any{
		"name":    "Ada",
		"email":   "ada@example.com",
		"message": "Interested in working together!",
	})
	if len(sender.sent) != 3 || sender.sent[2].Data["type"] != "inbox" {
		t.Fatalf("expected inbox push, got %+v", sender.sent)
	}

	importedCtx := hooks.WithoutGreeting(context.Background())
	col, _ := app.FindCollectionByNameOrId("messages")
	imported := core.NewRecord(col)
	imported.Set("chat", chat.Id)
	imported.Set("sender", "visitor")
	imported.Set("kind", "text")
	imported.Set("content", "Imported history")
	if err := app.SaveWithContext(importedCtx, imported); err != nil {
		t.Fatal(err)
	}
	if len(sender.sent) != 3 {
		t.Fatalf("expected imported message not to trigger push, got %d", len(sender.sent))
	}

	chat.Set("name", "Alex Rivera")
	if err := app.Save(chat); err != nil {
		t.Fatal(err)
	}
	saveRecord(t, app, "messages", map[string]any{
		"chat":    chat.Id,
		"sender":  "visitor",
		"kind":    "text",
		"content": "Renamed push check",
	})
	if len(sender.sent) != 4 || sender.sent[3].Title != "New message from Alex Rivera" {
		t.Fatalf("expected renamed visitor in push title, got %+v", sender.sent)
	}
}
