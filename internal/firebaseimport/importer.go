package firebaseimport

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/codeswot/codeswot/internal/hooks"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/filesystem"
	"github.com/pocketbase/pocketbase/tools/security"
	"github.com/pocketbase/pocketbase/tools/types"
)

const (
	visitorPasswordLength = 40
	visitorEmailDomain    = "@imported.visitors.codeswot.invalid"
)

var contentCollections = []string{"profile", "quotes", "mentors", "experience", "technologies", "projects"}

type Summary struct {
	Profile       int
	Quotes        int
	Mentors       int
	Experience    int
	Technologies  int
	Projects      int
	Contacts      int
	Conversations int
	Messages      int
	MissingFiles  []string
}

func (summary Summary) String() string {
	return fmt.Sprintf(
		"profile %d, quotes %d, mentors %d, experience %d, technologies %d, projects %d, contacts %d, conversations %d (%d messages)",
		summary.Profile, summary.Quotes, summary.Mentors, summary.Experience, summary.Technologies,
		summary.Projects, summary.Contacts, summary.Conversations, summary.Messages,
	) + missingFilesReport(summary.MissingFiles)
}

func missingFilesReport(missing []string) string {
	if len(missing) == 0 {
		return ""
	}
	return "\nfiles that could not be downloaded (re-upload them in the dashboard):\n  " + strings.Join(missing, "\n  ")
}

type FileFetcher func(ctx context.Context, url string) (*filesystem.File, error)

type Importer struct {
	app        core.App
	source     Firestore
	fetchFile  FileFetcher
	technology map[string]string
	summary    Summary
}

func NewImporter(app core.App, source Firestore) *Importer {
	return &Importer{
		app:        app,
		source:     source,
		fetchFile:  filesystem.NewFileFromURL,
		technology: map[string]string{},
	}
}

func (importer *Importer) Run(ctx context.Context) (Summary, error) {
	err := importer.app.RunInTransaction(func(transaction core.App) error {
		importer.app = transaction
		return importer.runSteps(ctx)
	})
	if err != nil {
		return Summary{}, err
	}
	return importer.summary, nil
}

func (importer *Importer) runSteps(ctx context.Context) error {
	if err := importer.ensureEmpty(); err != nil {
		return err
	}
	steps := []func(context.Context) error{
		importer.importTechnologies,
		importer.importProfile,
		importer.importQuotes,
		importer.importMentors,
		importer.importExperience,
		importer.importProjects,
		importer.importContacts,
		importer.importConversations,
	}
	for _, step := range steps {
		if err := step(ctx); err != nil {
			return err
		}
	}
	return nil
}

func (importer *Importer) ensureEmpty() error {
	for _, collection := range contentCollections {
		total, err := importer.app.CountRecords(collection)
		if err != nil {
			return fmt.Errorf("count %s: %w", collection, err)
		}
		if total > 0 {
			return fmt.Errorf("%s already has %d records; the import only runs on an empty backend", collection, total)
		}
	}
	return nil
}

type newRecord struct {
	collection string
	fields     Fields
	files      Files
	created    time.Time
}

func (importer *Importer) save(ctx context.Context, entry newRecord) (*core.Record, error) {
	collection, err := importer.app.FindCollectionByNameOrId(entry.collection)
	if err != nil {
		return nil, fmt.Errorf("find %s: %w", entry.collection, err)
	}
	record := core.NewRecord(collection)
	for name, fieldValue := range entry.fields {
		record.Set(name, fieldValue)
	}
	for name, source := range entry.files {
		if source == "" {
			continue
		}
		file, err := importer.fetchFile(ctx, source)
		if err != nil {
			importer.summary.MissingFiles = append(importer.summary.MissingFiles, entry.collection+"."+name+": "+source)
			continue
		}
		record.Set(name, file)
	}
	if !entry.created.IsZero() {
		created, err := types.ParseDateTime(entry.created)
		if err != nil {
			return nil, fmt.Errorf("parse created time: %w", err)
		}
		record.SetRaw("created", created)
	}
	if err := importer.app.SaveWithContext(hooks.WithoutGreeting(ctx), record); err != nil {
		return nil, fmt.Errorf("save %s: %w", entry.collection, err)
	}
	return record, nil
}

func (importer *Importer) list(ctx context.Context, collection string) ([]Document, error) {
	return importer.source.List(ctx, collection)
}

func (importer *Importer) importTechnologies(ctx context.Context) error {
	documents, err := importer.list(ctx, "techs")
	if err != nil {
		return err
	}
	for _, document := range documents {
		record, err := importer.save(ctx, newRecord{collection: "technologies", fields: technologyFields(document)})
		if err != nil {
			return err
		}
		importer.technology[document.ID()] = record.Id
		importer.summary.Technologies++
	}
	return nil
}

func (importer *Importer) importProfile(ctx context.Context) error {
	documents, err := importer.list(ctx, "codeswot")
	if err != nil || len(documents) == 0 {
		return err
	}
	fields, files := profileFields(documents[0])
	if _, err := importer.save(ctx, newRecord{collection: "profile", fields: fields, files: files}); err != nil {
		return err
	}
	importer.summary.Profile = 1
	return nil
}

func (importer *Importer) importQuotes(ctx context.Context) error {
	documents, err := importer.list(ctx, "quotes")
	if err != nil {
		return err
	}
	for _, document := range documents {
		if _, err := importer.save(ctx, newRecord{collection: "quotes", fields: quoteFields(document)}); err != nil {
			return err
		}
		importer.summary.Quotes++
	}
	return nil
}

func (importer *Importer) importMentors(ctx context.Context) error {
	documents, err := importer.list(ctx, "mentors")
	if err != nil {
		return err
	}
	for index, document := range documents {
		if _, err := importer.save(ctx, newRecord{collection: "mentors", fields: mentorFields(document, index)}); err != nil {
			return err
		}
		importer.summary.Mentors++
	}
	return nil
}

func (importer *Importer) importExperience(ctx context.Context) error {
	documents, err := importer.list(ctx, "experience")
	if err != nil {
		return err
	}
	for _, document := range documents {
		if _, err := importer.save(ctx, newRecord{collection: "experience", fields: experienceFields(document)}); err != nil {
			return err
		}
		importer.summary.Experience++
	}
	return nil
}

func (importer *Importer) importProjects(ctx context.Context) error {
	documents, err := importer.list(ctx, "projects")
	if err != nil {
		return err
	}
	for index, document := range documents {
		fields, files := projectFields(document, importer.technology, index)
		if _, err := importer.save(ctx, newRecord{collection: "projects", fields: fields, files: files}); err != nil {
			return err
		}
		importer.summary.Projects++
	}
	return nil
}

func (importer *Importer) importContacts(ctx context.Context) error {
	documents, err := importer.list(ctx, "contacts")
	if err != nil {
		return err
	}
	for _, document := range documents {
		sent, _ := document.Time("timestamp")
		entry := newRecord{collection: "contacts", fields: contactFields(document), created: sent}
		if _, err := importer.save(ctx, entry); err != nil {
			return err
		}
		importer.summary.Contacts++
	}
	return nil
}

func (importer *Importer) importConversations(ctx context.Context) error {
	documents, err := importer.source.AllNested(ctx, "messages")
	if err != nil {
		return err
	}
	for _, thread := range conversations(documents) {
		if err := importer.importConversation(ctx, thread); err != nil {
			return err
		}
		importer.summary.Conversations++
		importer.summary.Messages += len(thread.Messages)
	}
	return nil
}

func (importer *Importer) importConversation(ctx context.Context, thread conversation) error {
	visitor, err := importer.placeholderVisitor(thread.ChatID)
	if err != nil {
		return err
	}
	chat, err := importer.save(ctx, newRecord{
		collection: "chats",
		fields:     Fields{"visitor": visitor.Id},
		created:    thread.Messages[0].Sent,
	})
	if err != nil {
		return err
	}
	for _, message := range thread.Messages {
		sender := "visitor"
		if message.FromOwner {
			sender = "owner"
		}
		entry := newRecord{
			collection: "messages",
			fields:     Fields{"chat": chat.Id, "sender": sender, "kind": "text", "content": message.Content},
			created:    message.Sent,
		}
		if _, err := importer.save(ctx, entry); err != nil {
			return err
		}
	}
	return nil
}

func (importer *Importer) placeholderVisitor(chatID string) (*core.Record, error) {
	visitors, err := importer.app.FindCollectionByNameOrId("visitors")
	if err != nil {
		return nil, fmt.Errorf("find visitors: %w", err)
	}
	visitor := core.NewRecord(visitors)
	visitor.SetEmail(strings.ToLower(security.RandomString(12)) + "-" + sanitizeForEmail(chatID) + visitorEmailDomain)
	visitor.SetPassword(security.RandomString(visitorPasswordLength))
	if err := importer.app.Save(visitor); err != nil {
		return nil, fmt.Errorf("save placeholder visitor: %w", err)
	}
	return visitor, nil
}

func sanitizeForEmail(value string) string {
	var cleaned strings.Builder
	for _, character := range strings.ToLower(value) {
		if (character >= 'a' && character <= 'z') || (character >= '0' && character <= '9') {
			cleaned.WriteRune(character)
		}
	}
	return cleaned.String()
}
