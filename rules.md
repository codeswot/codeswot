# codeswot's — Engineering Rules

> These rules apply to every part of this repo, every PR, every commit.
> No exceptions. Debate when the rule itself is wrong; in the meantime, follow it.

---

## Code Quality

### No comments in code

Code is the documentation. If you feel the need to write a comment, the code is not clear enough. Rename the variable, extract the function, simplify the logic — until the comment is unnecessary.

### Keep methods short

A function should do one thing. If you need to scroll to read it, it is too long. Aim for functions that fit on one screen. If a function is growing, extract the pieces into well-named helpers.

### Code should be self-explanatory

Variable names, function names, type names — they should tell the reader exactly what they are and what they do. Abbreviations are banned unless universally understood (`id`, `url`, `ctx`, `err`, `req`, `res`, `dto`).

---

## Principles

### DRY — Don't Repeat Yourself

Every piece of knowledge has a single, unambiguous representation. Same logic in two places → extract. Copy-paste → stop.

### YAGNI — You Aren't Gonna Need It

Don't build features or abstractions for requirements that don't exist yet. Build what is needed now. Extend when the need is real. Speculative generality is waste.

### SOLID

- **S** — Single Responsibility: one reason to change per class/module
- **O** — Open/Closed: open for extension, closed for modification
- **L** — Liskov Substitution: subtypes must be substitutable for their base types
- **I** — Interface Segregation: many specific interfaces over one general one
- **D** — Dependency Inversion: depend on abstractions, not concretions

### Right design patterns

Use patterns when they solve a real problem, not to demonstrate knowledge. If a junior engineer can't understand it in five minutes, it's too clever. Prefer obvious code.

### Platform first

Reach for what the platform already gives you before writing code or adding a dependency: native `<dialog>` over a modal library, CSS over JavaScript, `<a href="#section">` over scroll handlers, database rules over application checks.

---

## Architecture

```text
main.go, go.mod       ← backend: Go app on PocketBase
migrations/           ← schema and access rules, with API-scenario tests
internal/hooks/       ← settings from env, chat greeting, visitor email block
internal/calls/       ← voice calls: Cloudflare Realtime SFU signalling and TURN
internal/firebaseimport/ ← one-off `codeswot import-firebase` command
apps/portfolio/       ← Next.js site (app/, components/, lib/)
apps/dashboard/       ← Flutter admin app (lib/app, lib/features/<feature>, test, test_integration)
```

### Portfolio

- **Server components by default.** A component becomes a client component (`'use client'`) only when it needs state, effects or browser APIs. Data is fetched on the server and passed down as props.
- **Data access lives in `lib/`.** Components never call the backend SDK directly.
- **Pure logic is separated from I/O.** Mapping, formatting and state reducers are plain functions in `lib/`, so they can be tested without a network.
- **Every backend collection declares its access rules** in a migration. A collection without a rule is superuser-only. The browser never holds superuser or API-key credentials.

### Dashboard

- **Feature folders.** Each feature owns its repository (backend I/O), cubits (state) and pages (widgets). Repositories are provided with `RepositoryProvider`; there is no service locator.
- **Pure logic is separated from widgets.** Mapping, validation and chat ordering are plain functions with unit tests; repositories are tested against a real backend with `just integration`.
- **Content editing is declarative.** Collection editors are driven by `CollectionSpec` field lists; adding a field to the backend means adding one `FieldSpec`.

---

## Dependencies

### Use industry-standard packages

Before writing something from scratch, check for a well-maintained, widely-adopted library. Use it. Follow its docs exactly. Don't invent conventions the library already defines.

### Pin dependency versions

Every dependency is pinned to an exact version in `package.json` and committed to `bun.lock`. No `^`, `~`, `latest` or `*`.

### Keep dependencies minimal

Every dependency is a liability — security surface, upgrade burden, license risk. Add one only when the alternative is writing significant, complex code yourself. Remove what is no longer imported.

---

## Testing

### Always write tests

Every piece of logic ships with tests. Bug fixes ship with a regression test that fails before the fix and passes after. Refactors keep existing tests green. Untested code is not committed.

### Test at the right level

- **Unit** — pure logic in `lib/`: mappers, formatters, reducers. `bun test`, no I/O.
- **Integration** — backend rules and hooks, `go test` against a real PocketBase test app. Never mock the backend.

Pick the weakest level that proves the behavior.

### Tests run in `just precommit`

If they don't run there, they don't exist. No `.skip`, no `.only`, no commented-out tests on `main`.

### Tests are first-class code

Same rules apply: no `any`, no `console.log`. Test names describe behavior (`'shows Present for a current role'`), not function identifiers.

---

## Language-Specific Rules

### TypeScript

- `strict` mode, no per-file opt-outs
- No `any` — ever. Use `unknown` and narrow.
- No non-null assertions (`!`) — narrow with type guards or early returns
- No `as` casts except at trust boundaries (backend responses, parsed JSON)
- No `enum` — use `as const` objects + union types
- ESM only — no CommonJS `require`

### Go (backend)

- `gofmt` and `go vet` clean — enforced by `just precommit`
- Errors are returned, never ignored, and wrapped with context: `fmt.Errorf("save %s: %w", name, err)`
- No `panic` outside `main`
- Table-driven tests; access rules are tested with `tests.ApiScenario` against a fresh app built from the real migrations
- Schema changes go in a new migration file, never in the admin UI (`Automigrate` is off)
- Pin the Go module versions in `go.mod`/`go.sum` and image tags in the `Dockerfile` and compose file

### Dart / Flutter (dashboard)

- No `dynamic` types
- No `!` null assertions
- No `late` variables unless there is a very good reason
- No `print` — use the logger
- Class widgets only — no `Widget _buildX()` helpers

---

## Secrets

- No secrets in code, in commits, or in client bundles
- Only values that are safe to expose may use the `NEXT_PUBLIC_` prefix
- Scripts read credentials from the environment; they never hard-code them

---

## Logging

- No `console.*` in app code. A failure the visitor should know about becomes UI state; one they shouldn't is handled silently or surfaced by the backend's logs.

---

## Workflow

### The precommit gate

Before every `git commit` / `git push` / opening a PR:

```bash
just precommit    # portfolio, dashboard and backend gates + integration tests
```

If precommit fails locally, fix it locally.

The user runs `git commit` and `git push` themselves. Agents propose changes and run `just precommit`; they do not commit.

### No git hooks

No husky, no lint-staged. `just precommit` is the single, manual gate.

---

## Non-Negotiable

- No comments in code
- No secrets in code or commits
- No commented-out code committed
- No `TODO` or `FIXME` on `main` — open an issue
- No `console.*` in app code
- No backend SDK calls outside `lib/`
- No collection without explicit access rules
- No skipping the precommit gate

---

> These rules exist to keep the codebase readable, maintainable, and extensible as it grows. When in doubt, optimise for the next engineer reading this code — usually future you.
