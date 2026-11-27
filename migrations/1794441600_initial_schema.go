package migrations

import (
	"fmt"

	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
	"github.com/pocketbase/pocketbase/tools/types"
)

const (
	fiveMegabytes    = 5 * 1024 * 1024
	oneYearInSeconds = 365 * 24 * 60 * 60
)

var imageTypes = []string{"image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"}

type collectionBuilder func(core.App) (*core.Collection, error)

var collectionsInCreationOrder = []struct {
	name  string
	build collectionBuilder
}{
	{"profile", profileCollection},
	{"quotes", quotesCollection},
	{"mentors", mentorsCollection},
	{"experience", experienceCollection},
	{"technologies", technologiesCollection},
	{"projects", projectsCollection},
	{"contacts", contactsCollection},
	{"visitors", visitorsCollection},
	{"chats", chatsCollection},
	{"messages", messagesCollection},
	{"calls", callsCollection},
}

func init() {
	m.Register(createSchema, dropSchema)
}

func createSchema(app core.App) error {
	for _, entry := range collectionsInCreationOrder {
		collection, err := entry.build(app)
		if err != nil {
			return err
		}
		if err := app.Save(collection); err != nil {
			return fmt.Errorf("save %s: %w", collection.Name, err)
		}
	}
	return nil
}

func dropSchema(app core.App) error {
	for index := len(collectionsInCreationOrder) - 1; index >= 0; index-- {
		name := collectionsInCreationOrder[index].name
		collection, err := app.FindCollectionByNameOrId(name)
		if err != nil {
			return fmt.Errorf("find %s: %w", name, err)
		}
		if err := app.Delete(collection); err != nil {
			return fmt.Errorf("delete %s: %w", name, err)
		}
	}
	return nil
}

func publicReadOnly(name string) *core.Collection {
	collection := core.NewBaseCollection(name)
	collection.ListRule = types.Pointer("")
	collection.ViewRule = types.Pointer("")
	return collection
}

func addTimestamps(collection *core.Collection) {
	collection.Fields.Add(
		&core.AutodateField{Name: "created", OnCreate: true},
		&core.AutodateField{Name: "updated", OnCreate: true, OnUpdate: true},
	)
}

func imageField(name string) *core.FileField {
	return &core.FileField{Name: name, MaxSelect: 1, MaxSize: fiveMegabytes, MimeTypes: imageTypes}
}

func findCollection(app core.App, name string) (*core.Collection, error) {
	collection, err := app.FindCollectionByNameOrId(name)
	if err != nil {
		return nil, fmt.Errorf("find %s: %w", name, err)
	}
	return collection, nil
}

func profileCollection(core.App) (*core.Collection, error) {
	collection := publicReadOnly("profile")
	collection.Fields.Add(
		&core.TextField{Name: "introHeader", Max: 200},
		&core.TextField{Name: "intro", Max: 2000},
		&core.TextField{Name: "about", Max: 5000},
		&core.EmailField{Name: "email"},
		&core.JSONField{Name: "favoriteTools", MaxSize: 2000},
		&core.TextField{Name: "footTag", Max: 200},
		&core.URLField{Name: "github"},
		&core.URLField{Name: "twitter"},
		&core.URLField{Name: "linkedIn"},
		imageField("photo"),
		&core.FileField{Name: "resume", MaxSelect: 1, MaxSize: fiveMegabytes, MimeTypes: []string{"application/pdf"}},
	)
	addTimestamps(collection)
	return collection, nil
}

func quotesCollection(core.App) (*core.Collection, error) {
	collection := publicReadOnly("quotes")
	collection.Fields.Add(
		&core.TextField{Name: "quote", Required: true, Max: 500},
		&core.TextField{Name: "author", Max: 100},
		&core.BoolField{Name: "featured"},
	)
	addTimestamps(collection)
	return collection, nil
}

func mentorsCollection(core.App) (*core.Collection, error) {
	collection := publicReadOnly("mentors")
	collection.Fields.Add(
		&core.TextField{Name: "name", Required: true, Max: 100},
		&core.TextField{Name: "title", Max: 100},
		&core.TextField{Name: "bio", Max: 5000},
		imageField("avatar"),
		&core.URLField{Name: "github"},
		&core.URLField{Name: "twitter"},
		&core.URLField{Name: "linkedin"},
		&core.EmailField{Name: "email"},
		&core.NumberField{Name: "order", OnlyInt: true},
	)
	addTimestamps(collection)
	return collection, nil
}

func experienceCollection(core.App) (*core.Collection, error) {
	collection := publicReadOnly("experience")
	collection.Fields.Add(
		&core.TextField{Name: "company", Required: true, Max: 100},
		&core.TextField{Name: "title", Required: true, Max: 100},
		&core.TextField{Name: "description", Max: 5000},
		&core.TextField{Name: "location", Max: 100},
		&core.DateField{Name: "start", Required: true},
		&core.DateField{Name: "end"},
		&core.BoolField{Name: "current"},
		&core.JSONField{Name: "links", MaxSize: 5000},
	)
	addTimestamps(collection)
	return collection, nil
}

func technologiesCollection(core.App) (*core.Collection, error) {
	collection := publicReadOnly("technologies")
	collection.Fields.Add(&core.TextField{Name: "name", Required: true, Max: 50})
	addTimestamps(collection)
	collection.AddIndex("idx_technologies_name", true, "name", "")
	return collection, nil
}

func projectsCollection(app core.App) (*core.Collection, error) {
	technologies, err := findCollection(app, "technologies")
	if err != nil {
		return nil, err
	}
	collection := publicReadOnly("projects")
	collection.Fields.Add(
		&core.TextField{Name: "title", Required: true, Max: 100},
		&core.TextField{Name: "description", Max: 5000},
		imageField("cover"),
		&core.RelationField{Name: "technologies", CollectionId: technologies.Id, MaxSelect: 50},
		&core.JSONField{Name: "links", MaxSize: 5000},
		&core.NumberField{Name: "order", OnlyInt: true},
	)
	addTimestamps(collection)
	return collection, nil
}

func contactsCollection(core.App) (*core.Collection, error) {
	collection := core.NewBaseCollection("contacts")
	collection.CreateRule = types.Pointer("@request.body.read:isset = false")
	collection.Fields.Add(
		&core.TextField{Name: "name", Required: true, Max: 200},
		&core.EmailField{Name: "email", Required: true},
		&core.TextField{Name: "message", Required: true, Min: 10, Max: 5000},
		&core.BoolField{Name: "read"},
	)
	addTimestamps(collection)
	return collection, nil
}

func visitorsCollection(core.App) (*core.Collection, error) {
	collection := core.NewAuthCollection("visitors")
	collection.ViewRule = types.Pointer("id = @request.auth.id")
	collection.CreateRule = types.Pointer("")
	collection.PasswordAuth.Enabled = true
	collection.PasswordAuth.IdentityFields = []string{"email"}
	collection.OAuth2.Enabled = false
	collection.OTP.Enabled = false
	collection.MFA.Enabled = false
	collection.AuthToken.Duration = oneYearInSeconds
	return collection, nil
}

func chatsCollection(app core.App) (*core.Collection, error) {
	visitors, err := findCollection(app, "visitors")
	if err != nil {
		return nil, err
	}
	collection := core.NewBaseCollection("chats")
	collection.ListRule = types.Pointer("visitor = @request.auth.id")
	collection.ViewRule = types.Pointer("visitor = @request.auth.id")
	collection.CreateRule = types.Pointer(`@request.auth.collectionName = "visitors" && visitor = @request.auth.id`)
	collection.Fields.Add(&core.RelationField{
		Name: "visitor", CollectionId: visitors.Id, MaxSelect: 1, Required: true, CascadeDelete: true,
	})
	addTimestamps(collection)
	collection.AddIndex("idx_chats_visitor", true, "visitor", "")
	return collection, nil
}

func messagesCollection(app core.App) (*core.Collection, error) {
	chats, err := findCollection(app, "chats")
	if err != nil {
		return nil, err
	}
	collection := core.NewBaseCollection("messages")
	collection.ListRule = types.Pointer("chat.visitor = @request.auth.id")
	collection.ViewRule = types.Pointer("chat.visitor = @request.auth.id")
	collection.CreateRule = types.Pointer(
		`@request.auth.collectionName = "visitors" && chat.visitor = @request.auth.id && sender = "visitor" && kind = "text" && content != ""`,
	)
	collection.Fields.Add(
		&core.RelationField{Name: "chat", CollectionId: chats.Id, MaxSelect: 1, Required: true, CascadeDelete: true},
		&core.SelectField{Name: "sender", Values: []string{"owner", "visitor"}, MaxSelect: 1, Required: true},
		&core.SelectField{Name: "kind", Values: []string{"text", "call"}, MaxSelect: 1, Required: true},
		&core.TextField{Name: "content", Max: 2000},
	)
	addTimestamps(collection)
	collection.AddIndex("idx_messages_chat_created", false, "chat, created", "")
	return collection, nil
}

func callsCollection(app core.App) (*core.Collection, error) {
	chats, err := findCollection(app, "chats")
	if err != nil {
		return nil, err
	}
	collection := core.NewBaseCollection("calls")
	collection.ListRule = types.Pointer("chat.visitor = @request.auth.id")
	collection.ViewRule = types.Pointer("chat.visitor = @request.auth.id")
	collection.Fields.Add(
		&core.RelationField{Name: "chat", CollectionId: chats.Id, MaxSelect: 1, Required: true, CascadeDelete: true},
		&core.SelectField{Name: "status", Values: []string{"ringing", "active", "ended"}, MaxSelect: 1, Required: true},
		&core.SelectField{Name: "caller", Values: []string{"owner", "visitor"}, MaxSelect: 1, Required: true},
		&core.TextField{Name: "ownerSession", Max: 100},
		&core.TextField{Name: "ownerTrack", Max: 100},
		&core.TextField{Name: "visitorSession", Max: 100},
		&core.TextField{Name: "visitorTrack", Max: 100},
	)
	addTimestamps(collection)
	collection.AddIndex("idx_calls_chat_status", false, "chat, status", "")
	return collection, nil
}
