package hooks

import (
	"testing"

	"github.com/pocketbase/pocketbase/core"
)

func r2Config() Config {
	return Config{
		PublicURL:           "https://api.codeswot.dev",
		CloudflareAccountID: "account123",
		R2AccessKeyID:       "access",
		R2SecretAccessKey:   "secret",
		R2Bucket:            "codeswot-files",
		R2BackupBucket:      "codeswot-backups",
	}
}

func TestApplySettingsPointsFileStorageAtR2(t *testing.T) {
	settings := &core.Settings{}
	ApplySettings(settings, r2Config())

	if !settings.S3.Enabled {
		t.Fatal("expected file storage on R2")
	}
	if settings.S3.Endpoint != "https://account123.r2.cloudflarestorage.com" {
		t.Errorf("unexpected endpoint %q", settings.S3.Endpoint)
	}
	if settings.S3.Bucket != "codeswot-files" || settings.S3.Region != "auto" || !settings.S3.ForcePathStyle {
		t.Errorf("unexpected storage config %+v", settings.S3)
	}
}

func TestApplySettingsSendsBackupsToTheirOwnBucket(t *testing.T) {
	settings := &core.Settings{}
	ApplySettings(settings, r2Config())

	if !settings.Backups.S3.Enabled || settings.Backups.S3.Bucket != "codeswot-backups" {
		t.Errorf("unexpected backup storage %+v", settings.Backups.S3)
	}
	if settings.Backups.Cron != dailyAt3AM || settings.Backups.CronMaxKeep != backupsToKeep {
		t.Errorf("unexpected backup schedule %q keep %d", settings.Backups.Cron, settings.Backups.CronMaxKeep)
	}
}

func TestApplySettingsKeepsLocalStorageWithoutR2Credentials(t *testing.T) {
	settings := &core.Settings{}
	ApplySettings(settings, Config{})

	if settings.S3.Enabled || settings.Backups.S3.Enabled {
		t.Error("expected local storage when R2 is not configured")
	}
}

func TestApplySettingsKeepsBackupsLocalWhenOnlyTheFileBucketIsSet(t *testing.T) {
	config := r2Config()
	config.R2BackupBucket = ""
	settings := &core.Settings{}
	ApplySettings(settings, config)

	if !settings.S3.Enabled || settings.Backups.S3.Enabled {
		t.Errorf("files on R2 %v, backups on R2 %v", settings.S3.Enabled, settings.Backups.S3.Enabled)
	}
}

func TestApplySettingsEnablesRateLimits(t *testing.T) {
	settings := &core.Settings{}
	ApplySettings(settings, Config{})

	if !settings.RateLimits.Enabled {
		t.Fatal("expected rate limits enabled")
	}
	labels := map[string]bool{}
	for _, rule := range settings.RateLimits.Rules {
		labels[rule.Label] = true
	}
	for _, required := range []string{"visitors:create", "contacts:create", "messages:create", "chats:create"} {
		if !labels[required] {
			t.Errorf("missing rate limit for %s", required)
		}
	}
}

func TestApplySettingsKeepsAppURLWhenNoneConfigured(t *testing.T) {
	settings := &core.Settings{}
	settings.Meta.AppURL = "http://localhost:8090"
	ApplySettings(settings, Config{})

	if settings.Meta.AppURL != "http://localhost:8090" {
		t.Errorf("app url overwritten with %q", settings.Meta.AppURL)
	}
}

func TestApplySettingsTrustsTheCloudflareClientIP(t *testing.T) {
	settings := &core.Settings{}
	ApplySettings(settings, Config{})

	if len(settings.TrustedProxy.Headers) != 1 || settings.TrustedProxy.Headers[0] != "CF-Connecting-IP" {
		t.Errorf("rate limits would bucket every visitor together: trusted headers %v", settings.TrustedProxy.Headers)
	}
}

func TestApplySettingsLimitsVisitorSignupsForEveryAudience(t *testing.T) {
	settings := &core.Settings{}
	ApplySettings(settings, Config{})

	for _, rule := range settings.RateLimits.Rules {
		if rule.Label == "visitors:create" && rule.Audience != "" {
			t.Errorf("visitors:create only applies to %q, so a request with any token bypasses it", rule.Audience)
		}
	}
}
