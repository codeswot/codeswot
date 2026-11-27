package calls

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"
)

const (
	realtimeAPI       = "https://rtc.live.cloudflare.com/v1"
	requestTimeout    = 15 * time.Second
	turnCredentialTTL = 2 * 60 * 60
)

var ErrNotConfigured = errors.New("calls are not configured")

var stunOnly = json.RawMessage(`[{"urls":["stun:stun.cloudflare.com:3478"]}]`)

type Config struct {
	AppID        string
	AppSecret    string
	TurnKeyID    string
	TurnKeyToken string
	BaseURL      string
}

func ConfigFromEnv() Config {
	return Config{
		AppID:        os.Getenv("CLOUDFLARE_REALTIME_APP_ID"),
		AppSecret:    os.Getenv("CLOUDFLARE_REALTIME_APP_SECRET"),
		TurnKeyID:    os.Getenv("CLOUDFLARE_TURN_KEY_ID"),
		TurnKeyToken: os.Getenv("CLOUDFLARE_TURN_KEY_TOKEN"),
		BaseURL:      realtimeAPI,
	}
}

func (config Config) Enabled() bool {
	return config.AppID != "" && config.AppSecret != ""
}

func (config Config) turnEnabled() bool {
	return config.TurnKeyID != "" && config.TurnKeyToken != ""
}

type SFU struct {
	config Config
	client *http.Client
}

func NewSFU(config Config) SFU {
	return SFU{config: config, client: &http.Client{Timeout: requestTimeout}}
}

func (sfu SFU) sessionURL(sessionID string) string {
	return fmt.Sprintf("%s/apps/%s/sessions/%s", sfu.config.BaseURL, sfu.config.AppID, sessionID)
}

func (sfu SFU) send(ctx context.Context, method, url, token string, body []byte) (json.RawMessage, error) {
	request, err := http.NewRequestWithContext(ctx, method, url, bytes.NewReader(body))
	if err != nil {
		return nil, fmt.Errorf("build request: %w", err)
	}
	request.Header.Set("Authorization", "Bearer "+token)
	request.Header.Set("Content-Type", "application/json")
	response, err := sfu.client.Do(request)
	if err != nil {
		return nil, fmt.Errorf("call cloudflare: %w", err)
	}
	defer response.Body.Close()
	payload, err := io.ReadAll(response.Body)
	if err != nil {
		return nil, fmt.Errorf("read cloudflare response: %w", err)
	}
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return nil, fmt.Errorf("cloudflare responded %d", response.StatusCode)
	}
	var failure struct {
		ErrorCode string `json:"errorCode"`
	}
	if json.Unmarshal(payload, &failure) == nil && failure.ErrorCode != "" {
		return nil, fmt.Errorf("cloudflare error %s", failure.ErrorCode)
	}
	return payload, nil
}

func (sfu SFU) NewSession(ctx context.Context) (string, error) {
	if !sfu.config.Enabled() {
		return "", ErrNotConfigured
	}
	payload, err := sfu.send(ctx, http.MethodPost, sfu.sessionURL("new"), sfu.config.AppSecret, nil)
	if err != nil {
		return "", err
	}
	var created struct {
		SessionID string `json:"sessionId"`
	}
	if err := json.Unmarshal(payload, &created); err != nil || created.SessionID == "" {
		return "", errors.New("cloudflare returned no session id")
	}
	return created.SessionID, nil
}

func (sfu SFU) Tracks(ctx context.Context, sessionID string, body []byte) (json.RawMessage, error) {
	return sfu.send(ctx, http.MethodPost, sfu.sessionURL(sessionID)+"/tracks/new", sfu.config.AppSecret, body)
}

func (sfu SFU) Renegotiate(ctx context.Context, sessionID string, body []byte) (json.RawMessage, error) {
	return sfu.send(ctx, http.MethodPut, sfu.sessionURL(sessionID)+"/renegotiate", sfu.config.AppSecret, body)
}

func (sfu SFU) IceServers(ctx context.Context) (json.RawMessage, error) {
	if !sfu.config.turnEnabled() {
		return stunOnly, nil
	}
	url := fmt.Sprintf("%s/turn/keys/%s/credentials/generate-ice-servers", sfu.config.BaseURL, sfu.config.TurnKeyID)
	body, err := json.Marshal(map[string]int{"ttl": turnCredentialTTL})
	if err != nil {
		return nil, fmt.Errorf("encode turn request: %w", err)
	}
	payload, err := sfu.send(ctx, http.MethodPost, url, sfu.config.TurnKeyToken, body)
	if err != nil {
		return nil, err
	}
	var generated struct {
		IceServers json.RawMessage `json:"iceServers"`
	}
	if err := json.Unmarshal(payload, &generated); err != nil || len(generated.IceServers) == 0 {
		return nil, errors.New("cloudflare returned no ice servers")
	}
	return generated.IceServers, nil
}
