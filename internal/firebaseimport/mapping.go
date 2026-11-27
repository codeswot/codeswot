package firebaseimport

import (
	"slices"
	"strings"
	"time"
)

const ownerUser = "codeswot"

type Fields map[string]any

type Files map[string]string

func firstFilled(values ...string) string {
	for _, candidate := range values {
		if candidate != "" {
			return candidate
		}
	}
	return ""
}

func profileFields(document Document) (Fields, Files) {
	return Fields{
			"introHeader":   document.String("introHeader"),
			"intro":         document.String("intro"),
			"about":         document.String("about"),
			"email":         document.String("email"),
			"favoriteTools": document.Strings("favoriteTools"),
			"footTag":       document.String("footTag"),
			"github":        document.String("github"),
			"twitter":       document.String("twitter"),
			"linkedIn":      document.String("linkedIn"),
		}, Files{
			"photo":  document.String("profilePhoto"),
			"resume": document.String("resume"),
		}
}

func quoteFields(document Document) Fields {
	return Fields{
		"quote":    document.String("quote"),
		"author":   document.String("author"),
		"featured": document.Bool("default"),
	}
}

func mentorFields(document Document, order int) Fields {
	name := firstFilled(
		document.String("name"),
		strings.TrimSpace(document.String("fName")+" "+document.String("lName")),
	)
	return Fields{
		"name":     name,
		"title":    document.String("title"),
		"bio":      firstFilled(document.String("bio"), document.String("desc")),
		"github":   document.String("github"),
		"twitter":  document.String("twitter"),
		"linkedin": document.String("linkedin"),
		"email":    document.String("email"),
		"order":    order,
	}
}

func experienceFields(document Document) Fields {
	fields := Fields{
		"company":     document.String("company"),
		"title":       document.String("title"),
		"description": firstFilled(document.String("description"), document.String("desc")),
		"location":    document.String("location"),
		"current":     document.Bool("current"),
		"links":       uniqueStrings(document.Strings("links"), document.Strings("link")),
	}
	if start, ok := document.Time("start"); ok {
		fields["start"] = start.UTC().Format(time.RFC3339)
	}
	if end, ok := document.Time("end"); ok && !document.Bool("current") {
		fields["end"] = end.UTC().Format(time.RFC3339)
	}
	return fields
}

func technologyFields(document Document) Fields {
	return Fields{"name": document.String("name")}
}

func projectFields(document Document, technologyIDs map[string]string, order int) (Fields, Files) {
	var technologies []string
	for _, oldID := range document.Strings("technologies") {
		if newID, ok := technologyIDs[oldID]; ok {
			technologies = append(technologies, newID)
		}
	}
	var links []string
	for _, link := range document.Maps("links") {
		if target := link.String("link"); target != "" {
			links = append(links, target)
		}
	}
	return Fields{
			"title":        document.String("title"),
			"description":  document.String("description"),
			"technologies": technologies,
			"links":        uniqueStrings(links),
			"order":        order,
		}, Files{
			"cover": document.String("icon"),
		}
}

func contactFields(document Document) Fields {
	return Fields{
		"name":    document.String("name"),
		"email":   document.String("email"),
		"message": document.String("message"),
		"read":    document.Bool("read"),
	}
}

func uniqueStrings(lists ...[]string) []string {
	var unique []string
	for _, list := range lists {
		for _, item := range list {
			if !slices.Contains(unique, item) {
				unique = append(unique, item)
			}
		}
	}
	return unique
}

type importedMessage struct {
	Content   string
	FromOwner bool
	Sent      time.Time
}

type conversation struct {
	ChatID   string
	Messages []importedMessage
}

func (thread conversation) hasVisitorMessage() bool {
	return slices.ContainsFunc(thread.Messages, func(message importedMessage) bool { return !message.FromOwner })
}

func conversations(messages []Document) []conversation {
	byChat := map[string]*conversation{}
	var order []string
	for _, document := range messages {
		chatID := document.ParentID()
		content := document.String("content")
		sent, hasTime := document.Time("timestamp")
		if chatID == "" || content == "" || !hasTime {
			continue
		}
		if _, seen := byChat[chatID]; !seen {
			byChat[chatID] = &conversation{ChatID: chatID}
			order = append(order, chatID)
		}
		byChat[chatID].Messages = append(byChat[chatID].Messages, importedMessage{
			Content:   content,
			FromOwner: document.String("user") == ownerUser,
			Sent:      sent,
		})
	}
	var result []conversation
	for _, chatID := range order {
		thread := byChat[chatID]
		if !thread.hasVisitorMessage() {
			continue
		}
		slices.SortStableFunc(thread.Messages, func(first, second importedMessage) int {
			return first.Sent.Compare(second.Sent)
		})
		result = append(result, *thread)
	}
	return result
}
