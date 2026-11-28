package push

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"golang.org/x/oauth2"
	"golang.org/x/oauth2/google"
)

const (
	fcmBaseURL     = "https://fcm.googleapis.com"
	fcmScope       = "https://www.googleapis.com/auth/firebase.messaging"
	requestTimeout = 15 * time.Second
)

var ErrInvalidToken = errors.New("fcm token is invalid or unregistered")

type Config struct {
	ProjectID       string
	CredentialsJSON []byte
	BaseURL         string
}

func ConfigFromEnv() Config {
	raw := []byte(strings.TrimSpace(os.Getenv("FIREBASE_SERVICE_ACCOUNT_JSON")))
	if len(raw) == 0 {
		encoded := strings.TrimSpace(os.Getenv("FIREBASE_SERVICE_ACCOUNT_BASE64"))
		if encoded != "" {
			decoded, err := base64.StdEncoding.DecodeString(encoded)
			if err == nil {
				raw = decoded
			}
		}
	}
	var meta struct {
		ProjectID string `json:"project_id"`
	}
	if len(raw) > 0 {
		_ = json.Unmarshal(raw, &meta)
	}
	return Config{
		ProjectID:       meta.ProjectID,
		CredentialsJSON: raw,
		BaseURL:         fcmBaseURL,
	}
}

func (config Config) Enabled() bool {
	return config.ProjectID != "" && len(config.CredentialsJSON) > 0
}

type Notification struct {
	Token        string
	Title        string
	Body         string
	Channel      string
	HighPriority bool
	TTLSeconds   int
	Data         map[string]string
}

type Sender interface {
	Enabled() bool
	Send(ctx context.Context, note Notification) error
}

type Client struct {
	config      Config
	httpClient  *http.Client
	mu          sync.Mutex
	tokenSource oauth2.TokenSource
}

func NewClient(config Config) *Client {
	if config.BaseURL == "" {
		config.BaseURL = fcmBaseURL
	}
	return &Client{
		config:     config,
		httpClient: &http.Client{Timeout: requestTimeout},
	}
}

func NewClientWithTokenSource(config Config, tokenSource oauth2.TokenSource, httpClient *http.Client) *Client {
	if config.BaseURL == "" {
		config.BaseURL = fcmBaseURL
	}
	if httpClient == nil {
		httpClient = &http.Client{Timeout: requestTimeout}
	}
	return &Client{
		config:      config,
		httpClient:  httpClient,
		tokenSource: tokenSource,
	}
}

func (client *Client) Enabled() bool {
	return client.config.Enabled() || (client.config.ProjectID != "" && client.tokenSource != nil)
}

func (client *Client) bearerToken(ctx context.Context) (string, error) {
	client.mu.Lock()
	source := client.tokenSource
	if source == nil {
		creds, err := google.CredentialsFromJSONWithType(ctx, client.config.CredentialsJSON, google.ServiceAccount, fcmScope)
		if err != nil {
			client.mu.Unlock()
			return "", fmt.Errorf("load firebase credentials: %w", err)
		}
		source = creds.TokenSource
		client.tokenSource = source
	}
	client.mu.Unlock()

	token, err := source.Token()
	if err != nil {
		return "", fmt.Errorf("fetch firebase access token: %w", err)
	}
	return token.AccessToken, nil
}

func buildMessagePayload(note Notification) map[string]any {
	androidNotification := map[string]any{
		"sound": "default",
	}
	if note.Channel != "" {
		androidNotification["channel_id"] = note.Channel
	}
	android := map[string]any{
		"priority":     "HIGH",
		"notification": androidNotification,
	}
	if note.TTLSeconds > 0 {
		android["ttl"] = fmt.Sprintf("%ds", note.TTLSeconds)
	}

	aps := map[string]any{
		"sound": "default",
	}
	if note.HighPriority {
		aps["interruption-level"] = "time-sensitive"
	}

	message := map[string]any{
		"notification": map[string]string{
			"title": note.Title,
			"body":  note.Body,
		},
		"data":    note.Data,
		"android": android,
		"apns": map[string]any{
			"headers": map[string]string{
				"apns-priority":  "10",
				"apns-push-type": "alert",
			},
			"payload": map[string]any{
				"aps": aps,
			},
		},
	}
	if strings.Contains(note.Token, ":") {
		message["token"] = note.Token
	} else {
		message["fid"] = note.Token
	}

	return map[string]any{
		"message": message,
	}
}

func (client *Client) Send(ctx context.Context, note Notification) error {
	if !client.Enabled() {
		return nil
	}
	accessToken, err := client.bearerToken(ctx)
	if err != nil {
		return err
	}
	body, err := json.Marshal(buildMessagePayload(note))
	if err != nil {
		return fmt.Errorf("encode fcm message: %w", err)
	}
	endpoint := fmt.Sprintf("%s/v1/projects/%s/messages:send", strings.TrimRight(client.config.BaseURL, "/"), client.config.ProjectID)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("build fcm request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)
	req.Header.Set("Content-Type", "application/json")

	res, err := client.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("send fcm request: %w", err)
	}
	defer res.Body.Close()

	payload, _ := io.ReadAll(io.LimitReader(res.Body, 16*1024))
	if res.StatusCode == http.StatusNotFound || strings.Contains(string(payload), "UNREGISTERED") {
		return ErrInvalidToken
	}
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return fmt.Errorf("fcm responded %d: %s", res.StatusCode, strings.TrimSpace(string(payload)))
	}
	return nil
}
