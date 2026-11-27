package hooks

import (
	"fmt"
	"os"

	"github.com/pocketbase/pocketbase/core"
)

type Config struct {
	PublicURL           string
	CloudflareAccountID string
	R2AccessKeyID       string
	R2SecretAccessKey   string
	R2Bucket            string
	R2BackupBucket      string
}

func ConfigFromEnv() Config {
	return Config{
		PublicURL:           os.Getenv("PB_PUBLIC_URL"),
		CloudflareAccountID: os.Getenv("CLOUDFLARE_ACCOUNT_ID"),
		R2AccessKeyID:       os.Getenv("R2_ACCESS_KEY_ID"),
		R2SecretAccessKey:   os.Getenv("R2_SECRET_ACCESS_KEY"),
		R2Bucket:            os.Getenv("R2_BUCKET"),
		R2BackupBucket:      os.Getenv("R2_BACKUP_BUCKET"),
	}
}

const (
	dailyAt3AM               = "0 3 * * *"
	backupsToKeep            = 14
	appName                  = "codeswot"
	r2Region                 = "auto"
	r2EndpointPattern        = "https://%s.r2.cloudflarestorage.com"
	cloudflareClientIPHeader = "CF-Connecting-IP"
)

var rateLimitRules = []core.RateLimitRule{
	{Label: "visitors:create", Duration: 3600, MaxRequests: 5},
	{Label: "contacts:create", Duration: 600, MaxRequests: 3},
	{Label: "chats:create", Audience: core.RateLimitRuleAudienceAuth, Duration: 3600, MaxRequests: 5},
	{Label: "messages:create", Audience: core.RateLimitRuleAudienceAuth, Duration: 60, MaxRequests: 20},
	{Label: "*:auth", Duration: 60, MaxRequests: 10},
	{Label: "POST /api/codeswot/calls", Duration: 3600, MaxRequests: 20},
	{Label: "/api/codeswot/calls/", Duration: 600, MaxRequests: 300},
	{Label: "/api/", Duration: 10, MaxRequests: 300},
}

func ApplySettings(settings *core.Settings, config Config) {
	settings.Meta.AppName = appName
	if config.PublicURL != "" {
		settings.Meta.AppURL = config.PublicURL
	}

	settings.TrustedProxy.Headers = []string{cloudflareClientIPHeader}

	settings.RateLimits.Enabled = true
	settings.RateLimits.Rules = rateLimitRules

	applyR2(&settings.S3, config, config.R2Bucket)
	applyR2(&settings.Backups.S3, config, config.R2BackupBucket)
	settings.Backups.Cron = dailyAt3AM
	settings.Backups.CronMaxKeep = backupsToKeep
}

func applyR2(target *core.S3Config, config Config, bucket string) {
	target.Enabled = config.CloudflareAccountID != "" && bucket != ""
	if !target.Enabled {
		return
	}
	target.Bucket = bucket
	target.Region = r2Region
	target.Endpoint = fmt.Sprintf(r2EndpointPattern, config.CloudflareAccountID)
	target.AccessKey = config.R2AccessKeyID
	target.Secret = config.R2SecretAccessKey
	target.ForcePathStyle = true
}

func bindSettings(app core.App, config Config) {
	app.OnBootstrap().BindFunc(func(event *core.BootstrapEvent) error {
		if err := event.Next(); err != nil {
			return err
		}
		settings := event.App.Settings()
		ApplySettings(settings, config)
		if err := event.App.Save(settings); err != nil {
			return fmt.Errorf("save settings: %w", err)
		}
		return nil
	})
}
