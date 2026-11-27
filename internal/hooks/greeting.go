package hooks

import (
	"fmt"
	"math/rand/v2"

	"github.com/pocketbase/pocketbase/core"
)

var greetings = []string{
	"Hello 👋 How may I be of help?",
	"Hey there! What can I do for you today?",
	"Hi there! What would you like to know?",
	"Hey! Ready to have a conversation? 💬",
	"Hi! What's on your mind?",
	"Hello there! How can I be of service?",
}

func Greeting(pick func(count int) int) string {
	return greetings[pick(len(greetings))]
}

func bindGreeting(app core.App) {
	app.OnRecordAfterCreateSuccess("chats").BindFunc(func(event *core.RecordEvent) error {
		if greetingSkipped(event.Context) {
			return event.Next()
		}
		messages, err := event.App.FindCollectionByNameOrId("messages")
		if err != nil {
			return fmt.Errorf("find messages: %w", err)
		}
		greeting := core.NewRecord(messages)
		greeting.Set("chat", event.Record.Id)
		greeting.Set("sender", "owner")
		greeting.Set("kind", "text")
		greeting.Set("content", Greeting(rand.IntN))
		if err := event.App.Save(greeting); err != nil {
			return fmt.Errorf("save greeting: %w", err)
		}
		return event.Next()
	})
}
