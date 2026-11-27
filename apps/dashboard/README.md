# codeswot dashboard

Flutter admin app for the codeswot portfolio (macOS, iOS, Android): live chats and in-app voice calls with visitors, the contact inbox, and editing every piece of portfolio content.

## Run

```sh
just backend                      # from the repo root, in one terminal
just backend-superuser <email> <password>
just dashboard                    # macOS; `just dashboard <device-id>` for a phone
```

Release build pointed at production:

```sh
just dashboard-release macos https://api.codeswot.dev   # or ios, apk, appbundle
```

## Structure

- `lib/app` — app shell, router, theme, configuration
- `lib/backend` — PocketBase client with a persisted owner session
- `lib/features/<feature>` — repository, cubits and pages per feature: `auth`, `chats`, `calls`, `inbox`, `content`
- `test` — unit, cubit and widget tests (`flutter test`)
- `test_integration` — repository tests against a real backend (`just integration` from the repo root)
