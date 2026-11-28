# Waiting on you

Things I can't do without you. I keep adding to this as I go; tick items off as you do them.

## Decisions

- [ ] **Import your Firebase content** once the backend is deployed: `docker compose exec backend codeswot import-firebase --project <firebase project id> --api-key <firebase web api key>` (both are in `apps/portfolio/.env`). I tested it on a local copy: profile, 1 quote, 3 mentors, 5 roles, 9 technologies, 4 projects (with store links), 1 contact message and 4 real chat conversations (17 messages) all came across. It refuses to run twice and changes nothing if it fails.
- [ ] **Re-upload 6 files from Firebase Storage.** Your old `codeswot.appspot.com` bucket answers **402 Payment Required**: Google now requires the Blaze plan for these buckets, so your photo, resume and 4 project images couldn't be downloaded (the live Firebase site is likely showing them broken too). Either download them from the Firebase console, or upgrade temporarily, then upload them in the dashboard (Profile → Photo/Resume, Projects → Cover). The import prints the exact list.
- [x] **New-message & incoming-call notifications.** Implemented FCM v1 push delivery in `internal/push/` (`device_tokens` migration + hooks for visitor messages, ringing calls, and contact form submissions) and `PushService` + full-screen `IncomingCallScreen`/`ActiveCallScreen` in `apps/dashboard`. Set `FIREBASE_SERVICE_ACCOUNT_BASE64` in Dokploy env so the backend can send pushes.
- [ ] **Try a real call** once the Realtime SFU app is set up. Everything around calls is tested (backend access rules, ringing, joining, mute and hang-up logic, and the Cloudflare request formats), but actual audio between the dashboard and a browser can only be checked with your Cloudflare credentials.
- [ ] **Windows and Linux dashboard?** The dashboard targets macOS, iOS and Android. `flutter_webrtc` also supports Windows and Linux; say if you want those builds added.
- [ ] **Fallback email.** The site used both `mubarak@codeswot.me` and `mubarak@codeswot.io`. I picked `.me` as the default when the profile has none. Confirm, or tell me the right one.
- [ ] **About photo and body font.** The About photo uses Tailwind classes that don't exist (`w-35`, `rotate-120`, `scale-30`), so they do nothing. The body text renders in Arial, not Source Code Pro. I left both alone because fixing them changes the look. Want a design pass?
- [ ] **Old one-off scripts.** `scripts/` still holds the Firebase→Appwrite migration scripts (untracked, with the hard-coded key removed). The new `codeswot import-firebase` command replaces them, so delete `scripts/` when you like.

## Accounts and secrets

- [ ] **Rotate the old Appwrite API key** if it was ever pushed or shared. It was hard-coded in `scripts/`; I've removed it from the files.
- [ ] **Cloudflare R2:** create buckets `codeswot-files` and `codeswot-backups`, plus an R2 API token with read/write on both.
- [ ] **Cloudflare Tunnel:** create a tunnel that points `api.codeswot.dev` (or your chosen host) at `http://backend:8090`.
- [ ] **Cloudflare Access:** protect `https://api.codeswot.dev/_/` (the PocketBase admin UI) with an Access policy for your email only.
- [ ] **Cloudflare Realtime SFU (calls):** in the dashboard, go to Realtime → Serverless SFU and create an app. Put its **App ID** and **App Secret** in `.env` as `CLOUDFLARE_REALTIME_APP_ID` and `CLOUDFLARE_REALTIME_APP_SECRET`. Calls now run natively in the dashboard app (macOS/iOS/Android) and the portfolio, so the RealtimeKit app you created (`codeswot`, 2abf05be-…) isn't needed; you can delete it.
- [ ] **Cloudflare TURN (calls on strict networks):** under Realtime → TURN Server, create a TURN key. Put its ID and API token in `.env` as `CLOUDFLARE_TURN_KEY_ID` and `CLOUDFLARE_TURN_KEY_TOKEN`. TURN is free when used with the SFU, and calls fall back to STUN without it.
- [ ] Fill in the root `.env` from `.env.example`. Generate the encryption key with `openssl rand -hex 16` (32 characters) and keep a copy somewhere safe: without it, the stored settings can't be decrypted.

## Deploy

- [ ] On the VPS: `docker compose up -d` from the repo root. Then **immediately** create your owner account: `docker compose exec backend codeswot superuser upsert <email> <password>`. Until you do, the first-run install link in the logs lets anyone who reaches it create the admin.
- [ ] **Cloudflare Workers (static):** `apps/portfolio/wrangler.json` configures static asset hosting from `./out`. In Cloudflare Workers & Pages, set Root directory `apps/portfolio`, Build command `bun run build`, Deploy command `npx wrangler deploy`, and env var `NEXT_PUBLIC_POCKETBASE_URL=https://api.codeswot.dev`. The static export pre-renders a snapshot at build time (so the backend must be live for builds), and `PortfolioView` refreshes live data from PocketBase on page load so dashboard edits appear without rebuilding.
- [ ] **Local portfolio env:** `apps/portfolio/.env` and `.env.local` still hold the old Firebase config. Replace them with `NEXT_PUBLIC_POCKETBASE_URL=http://127.0.0.1:8090` (see `.env.local.example`).
- [ ] **Dashboard:** build with `just dashboard-release macos https://api.codeswot.dev` (or `ios`, `apk`, `appbundle`). For iOS and Android, set your signing team or keystore; the bundle id is still `dev.codeswot.app.codeswot`. Calls need microphone permission the first time.

## Repository

- [ ] **Dashboard history.** `apps/dashboard` came from `github.com/codeswot/codeswot_app` (45 commits, all on GitHub). Its old `.git` is parked at `~/workspace/github/codeswot_app.git-backup`, and the old code and platform folders at `~/workspace/github/codeswot_app-legacy`. Delete both once you're happy, and archive the old GitHub repo.
- [ ] Commit and push when you're happy (agents don't commit). This repo is also your GitHub **profile** repo, so `README.md` stays your profile page.
