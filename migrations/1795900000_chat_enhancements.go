package migrations

import (
	"fmt"

	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(addChatEnhancements, removeChatEnhancements)
}

func addChatEnhancements(app core.App) error {
	chats, err := findCollection(app, "chats")
	if err != nil {
		return err
	}
	if chats.Fields.GetByName("name") == nil {
		chats.Fields.Add(&core.TextField{Name: "name", Max: 100})
		if err := app.Save(chats); err != nil {
			return fmt.Errorf("save chats: %w", err)
		}
	}

	messages, err := findCollection(app, "messages")
	if err != nil {
		return err
	}
	if messages.Fields.GetByName("replyTo") == nil {
		messages.Fields.Add(&core.RelationField{
			Name:         "replyTo",
			CollectionId: messages.Id,
			MaxSelect:    1,
		})
		if err := app.Save(messages); err != nil {
			return fmt.Errorf("save messages: %w", err)
		}
	}

	return nil
}

func removeChatEnhancements(app core.App) error {
	messages, err := findCollection(app, "messages")
	if err == nil && messages.Fields.GetByName("replyTo") != nil {
		messages.Fields.RemoveByName("replyTo")
		if err := app.Save(messages); err != nil {
			return fmt.Errorf("revert messages: %w", err)
		}
	}

	chats, err := findCollection(app, "chats")
	if err == nil && chats.Fields.GetByName("name") != nil {
		chats.Fields.RemoveByName("name")
		if err := app.Save(chats); err != nil {
			return fmt.Errorf("revert chats: %w", err)
		}
	}

	return nil
}
