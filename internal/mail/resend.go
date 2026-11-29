package mail

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"html"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/core"

	"github.com/codeswot/codeswot/internal/hooks"
)

const (
	resendURL      = "https://api.resend.com/emails"
	requestTimeout = 15 * time.Second
)

type Config struct {
	APIKey  string
	From    string
	To      string
	BaseURL string
}

func ConfigFromEnv() Config {
	return Config{
		APIKey:  strings.TrimSpace(os.Getenv("RESEND_API_KEY")),
		From:    strings.TrimSpace(os.Getenv("CONTACT_EMAIL_FROM")),
		To:      strings.TrimSpace(os.Getenv("CONTACT_EMAIL_TO")),
		BaseURL: resendURL,
	}
}

func (config Config) Enabled() bool {
	return config.APIKey != "" && config.From != "" && config.To != ""
}

type Email struct {
	From    string   `json:"from"`
	To      []string `json:"to"`
	ReplyTo string   `json:"reply_to,omitempty"`
	Subject string   `json:"subject"`
	HTML    string   `json:"html"`
	Text    string   `json:"text"`
}

type Client struct {
	config Config
	http   *http.Client
}

func NewClient(config Config) *Client {
	if config.BaseURL == "" {
		config.BaseURL = resendURL
	}
	return &Client{config: config, http: &http.Client{Timeout: requestTimeout}}
}

func (client *Client) Send(ctx context.Context, email Email) error {
	body, err := json.Marshal(email)
	if err != nil {
		return fmt.Errorf("encode email: %w", err)
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, client.config.BaseURL, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("build resend request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+client.config.APIKey)
	req.Header.Set("Content-Type", "application/json")
	res, err := client.http.Do(req)
	if err != nil {
		return fmt.Errorf("send resend request: %w", err)
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		payload, _ := io.ReadAll(io.LimitReader(res.Body, 4096))
		return fmt.Errorf("resend responded %d: %s", res.StatusCode, strings.TrimSpace(string(payload)))
	}
	return nil
}

func ContactEmail(config Config, name, from, message string) Email {
	safeName := html.EscapeString(name)
	safeEmail := html.EscapeString(from)
	safeMessage := strings.ReplaceAll(html.EscapeString(message), "\n", "<br>")
	return Email{
		From:    config.From,
		To:      []string{config.To},
		ReplyTo: from,
		Subject: "New contact from " + name,
		HTML: fmt.Sprintf(
			"<p><strong>Name:</strong> %s</p><p><strong>Email:</strong> %s</p><p>%s</p>",
			safeName, safeEmail, safeMessage,
		),
		Text: fmt.Sprintf("Name: %s\nEmail: %s\n\n%s", name, from, message),
	}
}

type Options struct {
	Async bool
}

func Bind(app core.App, config Config) {
	BindWithOptions(app, config, NewClient(config), Options{Async: true})
}

type Sender interface {
	Send(ctx context.Context, email Email) error
}

func BindWithOptions(app core.App, config Config, sender Sender, options Options) {
	if !config.Enabled() || sender == nil {
		return
	}
	app.OnRecordAfterCreateSuccess("contacts").BindFunc(func(event *core.RecordEvent) error {
		if hooks.IsImport(event.Context) {
			return event.Next()
		}
		email := ContactEmail(
			config,
			strings.TrimSpace(event.Record.GetString("name")),
			strings.TrimSpace(event.Record.GetString("email")),
			event.Record.GetString("message"),
		)
		run := func() {
			ctx, cancel := context.WithTimeout(context.Background(), requestTimeout)
			defer cancel()
			if err := sender.Send(ctx, email); err != nil {
				app.Logger().Error("send contact email", "error", err)
			}
		}
		if options.Async {
			go run()
		} else {
			run()
		}
		return event.Next()
	})
}
