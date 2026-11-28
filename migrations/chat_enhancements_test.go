package migrations

import (
	"testing"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tests"
)

func TestChatEnhancementsMigrationAddsAndRevertsFields(t *testing.T) {
	app, err := tests.NewTestApp(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer app.Cleanup()

	chats, err := app.FindCollectionByNameOrId("chats")
	if err != nil {
		t.Fatal(err)
	}
	if chats.Fields.GetByName("name") == nil {
		t.Fatal("expected chats.name field to exist")
	}

	messages, err := app.FindCollectionByNameOrId("messages")
	if err != nil {
		t.Fatal(err)
	}
	replyTo, ok := messages.Fields.GetByName("replyTo").(*core.RelationField)
	if !ok || replyTo.CollectionId != messages.Id {
		t.Fatalf("expected messages.replyTo self-relation, got %#v", messages.Fields.GetByName("replyTo"))
	}

	if err := removeChatEnhancements(app); err != nil {
		t.Fatalf("down: %v", err)
	}
	chats, _ = app.FindCollectionByNameOrId("chats")
	messages, _ = app.FindCollectionByNameOrId("messages")
	if chats.Fields.GetByName("name") != nil || messages.Fields.GetByName("replyTo") != nil {
		t.Fatal("expected down migration to remove name and replyTo fields")
	}

	if err := addChatEnhancements(app); err != nil {
		t.Fatalf("up: %v", err)
	}
	chats, _ = app.FindCollectionByNameOrId("chats")
	messages, _ = app.FindCollectionByNameOrId("messages")
	if chats.Fields.GetByName("name") == nil || messages.Fields.GetByName("replyTo") == nil {
		t.Fatal("expected up migration to restore name and replyTo fields")
	}
}
