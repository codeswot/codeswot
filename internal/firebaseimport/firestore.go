package firebaseimport

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

const (
	firestoreAPI   = "https://firestore.googleapis.com/v1"
	pageSize       = 300
	requestTimeout = 30 * time.Second
)

type value struct {
	StringValue    *string    `json:"stringValue"`
	BooleanValue   *bool      `json:"booleanValue"`
	IntegerValue   *string    `json:"integerValue"`
	TimestampValue *time.Time `json:"timestampValue"`
	ArrayValue     *struct {
		Values []value `json:"values"`
	} `json:"arrayValue"`
	MapValue *struct {
		Fields map[string]value `json:"fields"`
	} `json:"mapValue"`
}

type Document struct {
	Name   string           `json:"name"`
	Fields map[string]value `json:"fields"`
}

func (document Document) ID() string {
	return document.Name[strings.LastIndex(document.Name, "/")+1:]
}

func (document Document) ParentID() string {
	parts := strings.Split(document.Name, "/")
	if len(parts) < 3 {
		return ""
	}
	return parts[len(parts)-3]
}

func (document Document) String(name string) string {
	field := document.Fields[name]
	if field.StringValue == nil {
		return ""
	}
	return strings.TrimSpace(*field.StringValue)
}

func (document Document) Bool(name string) bool {
	field := document.Fields[name]
	return field.BooleanValue != nil && *field.BooleanValue
}

func (document Document) Int(name string) int {
	field := document.Fields[name]
	if field.IntegerValue == nil {
		return 0
	}
	parsed, err := strconv.Atoi(*field.IntegerValue)
	if err != nil {
		return 0
	}
	return parsed
}

func (document Document) Time(name string) (time.Time, bool) {
	field := document.Fields[name]
	if field.TimestampValue == nil {
		return time.Time{}, false
	}
	return *field.TimestampValue, true
}

func (document Document) Strings(name string) []string {
	field := document.Fields[name]
	if field.ArrayValue == nil {
		return nil
	}
	items := make([]string, 0, len(field.ArrayValue.Values))
	for _, item := range field.ArrayValue.Values {
		if item.StringValue != nil && strings.TrimSpace(*item.StringValue) != "" {
			items = append(items, strings.TrimSpace(*item.StringValue))
		}
	}
	return items
}

func (document Document) Maps(name string) []Document {
	field := document.Fields[name]
	if field.ArrayValue == nil {
		return nil
	}
	items := make([]Document, 0, len(field.ArrayValue.Values))
	for _, item := range field.ArrayValue.Values {
		if item.MapValue != nil {
			items = append(items, Document{Fields: item.MapValue.Fields})
		}
	}
	return items
}

type Firestore struct {
	baseURL string
	project string
	apiKey  string
	client  *http.Client
}

func NewFirestore(project, apiKey string) Firestore {
	return newFirestore(firestoreAPI, project, apiKey)
}

func newFirestore(baseURL, project, apiKey string) Firestore {
	return Firestore{
		baseURL: baseURL,
		project: project,
		apiKey:  apiKey,
		client:  &http.Client{Timeout: requestTimeout},
	}
}

func (store Firestore) documentsURL() string {
	return fmt.Sprintf("%s/projects/%s/databases/%%28default%%29/documents", store.baseURL, url.PathEscape(store.project))
}

type listResponse struct {
	Documents     []Document `json:"documents"`
	NextPageToken string     `json:"nextPageToken"`
}

func (store Firestore) List(ctx context.Context, collection string) ([]Document, error) {
	var documents []Document
	pageToken := ""
	for {
		query := url.Values{"pageSize": {strconv.Itoa(pageSize)}, "key": {store.apiKey}}
		if pageToken != "" {
			query.Set("pageToken", pageToken)
		}
		var page listResponse
		target := store.documentsURL() + "/" + url.PathEscape(collection) + "?" + query.Encode()
		if err := store.do(ctx, http.MethodGet, target, nil, &page); err != nil {
			return nil, fmt.Errorf("list %s: %w", collection, err)
		}
		documents = append(documents, page.Documents...)
		if page.NextPageToken == "" {
			return documents, nil
		}
		pageToken = page.NextPageToken
	}
}

type queryRow struct {
	Document *Document `json:"document"`
}

func (store Firestore) AllNested(ctx context.Context, collection string) ([]Document, error) {
	body := map[string]any{
		"structuredQuery": map[string]any{
			"from": []map[string]any{{"collectionId": collection, "allDescendants": true}},
		},
	}
	var rows []queryRow
	target := store.documentsURL() + ":runQuery?" + url.Values{"key": {store.apiKey}}.Encode()
	if err := store.do(ctx, http.MethodPost, target, body, &rows); err != nil {
		return nil, fmt.Errorf("query %s: %w", collection, err)
	}
	documents := make([]Document, 0, len(rows))
	for _, row := range rows {
		if row.Document != nil {
			documents = append(documents, *row.Document)
		}
	}
	return documents, nil
}

func (store Firestore) do(ctx context.Context, method, target string, body any, result any) error {
	var payload bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&payload).Encode(body); err != nil {
			return fmt.Errorf("encode request: %w", err)
		}
	}
	request, err := http.NewRequestWithContext(ctx, method, target, &payload)
	if err != nil {
		return fmt.Errorf("build request: %w", err)
	}
	request.Header.Set("Content-Type", "application/json")
	response, err := store.client.Do(request)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return fmt.Errorf("firestore responded %d", response.StatusCode)
	}
	return json.NewDecoder(response.Body).Decode(result)
}
