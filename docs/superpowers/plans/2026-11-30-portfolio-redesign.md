# Portfolio Redesign (board D) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `apps/portfolio` to match board D, with new CMS fields in PocketBase and the Flutter dashboard so all new copy stays editable.

**Architecture:**
- Additive PocketBase migration adds project and profile fields, and the dashboard's spec-driven editor gets matching `FieldSpec`s.
- The Next.js page keeps its data flow (`getPortfolio` → `buildPortfolio` → `PortfolioView`). Mappers gain the new fields.
- All interactive logic (terminal, filters, pagination, highlighting, shortcuts) lives in pure, unit-tested `lib/` modules, and section components stay thin.
- Case-study diagrams are bespoke React components in a registry keyed by `project.diagram`.

**Tech Stack:** Next.js 15 / React 19 / Tailwind 3 / bun test; Go + PocketBase migrations; Flutter dashboard (bloc, spec-driven content editor).

**Spec:** `docs/superpowers/specs/2026-11-30-portfolio-redesign-design.md`. The visual reference is board D at https://claude.ai/artifact/TdehycxWdVpfFLyuik8sMb, whose HTML source is the file `D-Combined.dc.html`; ask the owner for a copy if you need exact inline values.

## Global Constraints

- **Colours:** page `#0f1722`, card `#1a2332`, node `#1d2938`, diagram panel `#16202d`, mint `#64ffda`. Heading text `#eef3f8`, body `#a3b2c3`, muted floor `#8597ab`. Hairline `rgba(255,255,255,0.08)`.
- **Type:**
  - Geist for headings and body; Source Code Pro (400/500/600) for all mono. No other families.
  - h2 is `clamp(34px,4.6vw,56px)`, line-height 1.05, tracking −0.035em. Minimum text size is 12px.
- **Radii:** only 8, 16 and 999.
- **Layout:** sections pad `clamp(80px,9vw,128px)` vertically; container `max-w-[1240px]` with side padding `clamp(16px,3vw,40px)`.
- **Copy:**
  - No em dashes (—) or en dashes (–) in any UI copy or code-side strings shown to users.
  - Missing CMS content renders nothing. Never render placeholder text such as "[YOUR ROLE]".
- **Accessibility:** WCAG AA contrast, `:focus-visible` ring `2px #64ffda offset 3px`, and every animation disabled under `prefers-reduced-motion`.
- **External links:** `target="_blank" rel="noopener noreferrer"` plus visually hidden " (opens in new tab)".
- **Commits:** do not add `Co-Authored-By` or any AI attribution lines to commits.

## Review Focus

1. **Projects missing the new fields** (records created before the migration): they map to `featured: false`, `industries: []`, and no case-study text. They appear in More work and never crash. Tested in Task 3.
2. **Zero featured projects:** the Work section shows only More work, and the hero's `ls ~/work` line lists the first 3 projects instead. Tested in Task 4 (`heroWorkEntries`).
3. **Switching between Industry and Stack:** the active filter resets to "All", and pagination resets to 4. A filter option only exists if at least one project has it, so a filter can never show 0 results. Tested in Task 4.
4. **A project without links** renders as a non-link row, with no `href=""`. Tested in Task 4 (`projectHref` returns `undefined`).
5. **Terminal input that is blank, padded or uppercase:** blank input is ignored, input is trimmed and lowercased, and the log keeps only the last 8 lines. Tested in Task 5.

---

## File Structure

**Backend**
- Create: `migrations/1796000000_portfolio_redesign.go`. Adds project and profile fields (up and down).
- Create: `migrations/portfolio_redesign_test.go`.

**Dashboard**
- Modify: `apps/dashboard/lib/features/content/collection_spec.dart`. Adds the new fields to `projectsSpec` and `profileSpec`.
- Create: `apps/dashboard/test/content/collection_spec_test.dart`.

**Portfolio, logic**
- Modify: `apps/portfolio/lib/portfolio.ts` (+ test). Types and mappers.
- Create: `apps/portfolio/lib/work.ts` (+ `work.test.ts`). Featured split, filter options, matching, pagination, labels, href.
- Create: `apps/portfolio/lib/terminal.ts` (+ `terminal.test.ts`). Command responses and the log reducer.
- Modify: `apps/portfolio/lib/experience.ts` (+ test). `highlightFigures`.
- Modify: `apps/portfolio/lib/navigation.ts` (+ test). New order and the R key.

**Portfolio, UI**
- Modify: `app/layout.tsx`, `app/globals.css`, `tailwind.config.ts`. Fonts, tokens and global CSS.
- Modify: `components/layout/Navigation.tsx`, `components/layout/FloatingLinks.tsx`, `components/layout/PortfolioView.tsx`.
- Rewrite: `components/sections/Home.tsx` (terminal hero), `About.tsx`, `Experience.tsx`, `Contact.tsx`, `SectionHeading.tsx`.
- Rewrite: `components/sections/Projects.tsx`, which composes `CaseStudy.tsx` and `MoreWork.tsx`.
- Create: `components/sections/CaseStudy.tsx`, `components/sections/MoreWork.tsx`.
- Create: `components/sections/diagrams/parts.tsx`, `Bookify.tsx`, `ZenDial.tsx`, `Zapbook.tsx`, `index.ts`.
- Create: `components/layout/Footer.tsx`. The footer moves out of Contact.

---

### Task 1: PocketBase migration for the new fields

**Files:**
- Create: `migrations/1796000000_portfolio_redesign.go`
- Test: `migrations/portfolio_redesign_test.go`

**Interfaces:**
- Produces fields on `projects`:
  - `featured` (BoolField)
  - `kicker` (TextField Max 120), `pitch` (TextField Max 300)
  - `problem` (TextField Max 2000), `built` (TextField Max 3000)
  - `role`, `year`, `team` (TextField Max 120 each)
  - `industries` (JSONField MaxSize 2000)
  - `diagram` (TextField Max 60)
- Produces fields on `profile`: `headline` (TextField Max 120), `tagline` (TextField Max 200), `aboutHeadline` (TextField Max 300), `location` (TextField Max 120).

- [ ] **Step 1: Write the failing test** `TestPortfolioRedesignFieldsExist`. Use `newFixture(t)` like `device_tokens_test.go`. For each collection (`projects`, `profile`), `FindCollectionByNameOrId` and assert `collection.Fields.GetByName(name) != nil` for every field listed above.
- [ ] **Step 2: Run** `go test ./migrations -run TestPortfolioRedesignFieldsExist`. Expected: FAIL (field missing).
- [ ] **Step 3: Implement** `addPortfolioRedesign(app core.App) error` and `removePortfolioRedesign(app core.App) error`, registered with `m.Register`.
  - Follow `1795900000_chat_enhancements.go`: add each field only if `GetByName` is nil, then `app.Save`.
  - The down migration removes only the fields that exist.
  - Use a small helper `ensureFields(app, collection string, fields ...core.Field) error` to avoid repetition.
- [ ] **Step 4: Run** `go test ./...`. Expected: PASS, including the existing `TestSchemaCanBeDroppedAndRecreated`.
- [ ] **Step 5: Run** `gofmt -w migrations && go vet ./...`. Expected: no output.
- [ ] **Step 6: Commit** `feat(backend): add case study, industry and profile headline fields`

### Task 2: Dashboard fields

**Files:**
- Modify: `apps/dashboard/lib/features/content/collection_spec.dart` (`projectsSpec` and `profileSpec`)
- Test: `apps/dashboard/test/content/collection_spec_test.dart`

**Interfaces:**
- Consumes: the field names from Task 1.
- Produces: editor inputs. In `projectsSpec`, insert them after `links` and before `order`, in this order:
  - `FieldSpec('featured','Case study',FieldKind.toggle)`
  - `('kicker','Case study kicker',text)`, `('pitch','Pitch',text)`
  - `('problem','The problem',multiline)`, `('built','What I built',multiline)`
  - `('role','My role',text)`, `('year','Year',text)`, `('team','Team',text)`
  - `('industries','Industries',stringList)`
  - `('diagram','Diagram key (bookify, zendial, zapbook)',text)`
- In `profileSpec`, insert after `intro`:
  - `('headline','Hero headline',text)`, `('tagline','Tagline',text)`
  - `('aboutHeadline','About headline',text)`, `('location','Location',text)`

- [ ] **Step 1: Write the failing test.** `test('projects spec exposes case study fields', ...)`: collect `projectsSpec.fields.map((f) => f.name)` and expect it `containsAll` the 10 new names. Expect `industries` to be `FieldKind.stringList` and `featured` to be `FieldKind.toggle`. Add the same kind of test for the 4 profile fields.
- [ ] **Step 2: Run** `cd apps/dashboard && flutter test test/content/collection_spec_test.dart`. Expected: FAIL.
- [ ] **Step 3: Add the FieldSpecs** as listed in Interfaces.
- [ ] **Step 4: Run** `just precommit-dashboard`. Expected: format clean, `flutter analyze --fatal-infos` clean, all tests PASS.
- [ ] **Step 5: Commit** `feat(dashboard): edit case study, industry and headline fields`

### Task 3: Portfolio types and mappers

**Files:**
- Modify: `apps/portfolio/lib/portfolio.ts`
- Test: `apps/portfolio/lib/portfolio.test.ts`

**Interfaces:**
- Produces on `Project`:
  - `featured: boolean; industries: string[]`
  - `kicker?, pitch?, problem?, built?, role?, year?, team?, diagram?: string`
- Produces on `Profile`: `headline?: string; tagline?: string; aboutHeadline?: string; location?: string`. These have no defaults; `DEFAULT_PROFILE` leaves them undefined.
- Record types get matching optional fields: `featured?: boolean; industries?: string[] | null; ...?: string`. They are optional because old records may lack them.
- Mapping uses the existing `optional()` for strings, `featured: record.featured ?? false`, and `industries: (record.industries ?? []).filter(Boolean)`.

- [ ] **Step 1: Write failing tests.**
  - `toProject maps case study fields`: a record with `featured:true, kicker:'Offline-first ERP', industries:['Wallets','Crypto'], role:''` gives `featured:true`, `kicker:'Offline-first ERP'`, `industries:['Wallets','Crypto']`, `role:undefined`.
  - `toProject tolerates records created before the redesign`: a record without any new keys gives `featured:false`, `industries:[]`, `pitch:undefined`.
  - `toProfile maps headline fields`: `headline:'Senior Software Architect.'` maps through, and an empty `location` maps to `undefined`.
- [ ] **Step 2: Run** `cd apps/portfolio && bun test lib/portfolio.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the type and mapper changes. Update `profileRecord` and the project fixtures in existing tests if their types now demand the fields.
- [ ] **Step 4: Run** `bun test && bun run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(portfolio): map case study and headline fields`

### Task 4: Work logic (featured split, filters, pagination)

**Files:**
- Create: `apps/portfolio/lib/work.ts`
- Test: `apps/portfolio/lib/work.test.ts`

**Interfaces:**
- Consumes: `Project` from Task 3.
- Produces:
  - `type FilterMode = 'industry' | 'stack'`
  - `PAGE_SIZE = 4`
  - `splitProjects(projects: Project[]): { featured: Project[]; more: Project[] }`. Keeps input order.
  - `filterOptions(projects: Project[], mode: FilterMode): { label: string; count: number }[]`. The first entry is `{label:'All', count: projects.length}`. Then each distinct industry (mode `industry`) or technology name (mode `stack`), sorted by count desc then label asc.
  - `matchesFilter(project: Project, mode: FilterMode, filter: string): boolean`. `'All'` always matches.
  - `paginate<T>(items: T[], shown: number): { visible: T[]; remaining: number; canShowMore: boolean; canShowLess: boolean }`. `canShowLess` is `remaining === 0 && shown > PAGE_SIZE`.
  - `stackLabel(project: Project, max = 3): string`. Names joined with `' · '`, plus `' +N'` if there are more; `''` if there are none.
  - `projectHref(project: Project): string | undefined`. Returns `links[0]`, prefixed with `https://` when the link has no scheme (CMS has `vappconsulting.com`). Returns `undefined` when there are no links.
  - `heroWorkEntries(projects: Project[]): { featured: Project[]; moreCount: number }`. Returns up to 3 featured projects, or the first 3 projects if none is featured. `moreCount` is the total minus the number shown.

- [ ] **Step 1: Write failing tests.** Use a small `project(overrides)` fixture and exact values:
  - `splitProjects` keeps order and partitions on `featured`.
  - `filterOptions(industry)` over [Wallets+Crypto, Wallets, E-commerce] equals `[{All,3},{Wallets,2},{Crypto,1},{E-commerce,1}]`.
  - `filterOptions(stack)` counts technology names the same way.
  - `matchesFilter` returns true for 'All' and true/false for industry membership.
  - `paginate` over 9 items: shown 4 gives `visible.length 4, remaining 5, canShowMore true, canShowLess false`; shown 12 gives `remaining 0, canShowMore false, canShowLess true`; with 3 items and shown 4, both are false.
  - `stackLabel` of 5 techs is `'A · B · C +2'`.
  - `projectHref`: `['vappconsulting.com']` gives `'https://vappconsulting.com'`, and `[]` gives `undefined`.
  - `heroWorkEntries` with zero featured returns the first 3 and `moreCount = total - 3`.
- [ ] **Step 2: Run** `bun test lib/work.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `lib/work.ts` per Interfaces.
- [ ] **Step 4: Run** `bun test lib/work.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(portfolio): work filtering and pagination logic`

### Task 5: Terminal logic

**Files:**
- Create: `apps/portfolio/lib/terminal.ts`
- Test: `apps/portfolio/lib/terminal.test.ts`

**Interfaces:**
- Consumes: `Portfolio` from Task 3.
- Produces:
  - `type TerminalLine = { kind: 'input' | 'output' | 'error'; text: string }`
  - `QUICK_COMMANDS = ['help','whoami','stack','projects','contact','sudo'] as const`
  - `MAX_LINES = 8`
  - `runCommand(raw: string, lines: TerminalLine[], portfolio: Portfolio): TerminalLine[]`. Returns the next log.
- Behaviour:
  - Trim and lowercase the input. Empty input returns `lines` unchanged (the same reference). `clear` returns `[]`.
  - Otherwise append `{input, '$ <cmd>'}` and then one output or error line, and keep the last 8.
  - Responses (exact copy, no em dashes):
    - `help`: `commands: whoami · stack · projects · experience · contact · motto · clear`
    - `whoami`: `Mubarak Saeed Ibrahim. ${profile.headline ?? 'Software engineer'}`, with any trailing period on the headline stripped.
    - `stack`: `profile.favoriteTools.join(' · ')`
    - `projects`: lowercased project titles joined with two spaces (first 8), then `+N` if there are more. A second line reads `scroll to 02. projects`.
    - `experience`: lowercased company names, current first, joined with `' < '`.
    - `contact`: `${profile.email} · github.com/codeswot`, derived from `profile.github` with the scheme stripped.
    - `motto`: the first quote, as `"<quote>"`.
    - `sudo`: `nice try. hire me instead: ${profile.email}`
    - Unknown: kind `error`, `command not found: <cmd>. try help`

- [ ] **Step 1: Write failing tests:**
  - `'  HELP '` runs help.
  - `''` returns the same array reference.
  - `clear` returns `[]`.
  - An unknown command gives an error line with the exact text.
  - 10 commands give `length === 8`.
  - `whoami` with headline `'Senior Software Architect.'` gives `'Mubarak Saeed Ibrahim. Senior Software Architect'`.
  - No output string contains `—` or `–`.
- [ ] **Step 2: Run** `bun test lib/terminal.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run** `bun test lib/terminal.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(portfolio): terminal command logic`

### Task 6: Experience highlighting and nav order

**Files:**
- Modify: `apps/portfolio/lib/experience.ts`, `apps/portfolio/lib/navigation.ts`
- Test: `apps/portfolio/lib/experience.test.ts`, `apps/portfolio/lib/navigation.test.ts`

**Interfaces:**
- Produces `highlightFigures(text: string): { text: string; strong: boolean }[]`.
  - It splits on figure phrases: a token containing a digit, optionally with `~`, `+`, `%`, `M`, `k`, or a numeric range, followed by at most one lowercase word when that word is `engineers|users|platforms|coverage`.
  - Joined back together, the segments equal the input.
- Produces `formatPeriod`: the separator stays a plain hyphen, which it already is.
- `NAV_SECTIONS` becomes `[home '0', about '1', projects '2', experience '3', contact '4']`, and `RESUME_KEY = 'r'`. `shortcutTarget` matches `key.toLowerCase()`.

- [ ] **Step 1: Write failing tests:**
  - `highlightFigures('Lead 10-12 engineers shipping products')` gives `[{text:'Lead ',strong:false},{text:'10-12 engineers',strong:true},{text:' shipping products',strong:false}]`.
  - `'serving 1M+ users across'` marks `'1M+ users'` as strong.
  - `'with ~80% test coverage'` marks `'~80%'` as strong.
  - Text with no digits gives a single non-strong segment.
  - Nav: `shortcutTarget({key:'R',...false})` is `'resume'`, and key `'2'` targets `projects`.
- [ ] **Step 2: Run** `bun test lib/experience.test.ts lib/navigation.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Update existing nav tests that assumed key `'5'` or the old order.
- [ ] **Step 4: Run** `bun test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(portfolio): figure highlighting and R resume shortcut`

### Task 7: Visual foundation

**Files:**
- Modify: `apps/portfolio/app/layout.tsx`, `apps/portfolio/app/globals.css`, `apps/portfolio/tailwind.config.ts`

**Interfaces:**
- Produces:
  - CSS variables `--font-geist` and `--font-source-code-pro`, from `next/font/google` `Geist` and `Source_Code_Pro` (weights 400/500/600).
  - Tailwind `fontFamily.sans = ['var(--font-geist)', ...]`, `fontFamily.mono = ['var(--font-source-code-pro)', ...]`.
  - Tailwind colours: `navy.DEFAULT '#1a2332'`, `navy.deep '#0f1722'`, `navy.node '#1d2938'`, `navy.panel '#16202d'`, `ink.DEFAULT '#eef3f8'`, `ink.body '#a3b2c3'`, `ink.muted '#8597ab'`.
  - Global classes in `globals.css`:
    - `.sr-only` (Tailwind's), `.skip-link`
    - `.term-cursor`: a 0.6em × 1.1em mint block, `blink 1s steps(2) infinite`
    - `.flow-dot-y` / `.flow-dot-x`: animate `top` / `left` over 2.4s `cubic-bezier(.45,0,.55,1)`, running only under `.group:hover`
    - `:focus-visible` ring
    - A `prefers-reduced-motion` block extended to `.term-cursor` and the flow dots
  - `<body>` background `#0f1722`, text `#eef3f8`, `font-sans`.
  - `layout.tsx` renders `<a href="#main" className="skip-link">Skip to content</a>` before `children`.
  - `viewport.themeColor` becomes `'#0f1722'`.

- [ ] **Step 1: Apply the changes.** This is config, so there is no unit test.
- [ ] **Step 2: Run** `bun run typecheck && bun run lint && bun run build`. Expected: build succeeds. The build needs `NEXT_PUBLIC_POCKETBASE_URL` set (use the local backend URL).
- [ ] **Step 3: Commit** `feat(portfolio): Geist and Source Code Pro, navy tokens, global a11y CSS`

### Task 8: Nav, hot corners, footer

**Files:**
- Modify: `components/layout/Navigation.tsx`, `components/layout/FloatingLinks.tsx`
- Create: `components/layout/Footer.tsx`

**Interfaces:**
- Consumes: `NAV_SECTIONS`, `RESUME_KEY` (Task 6); `socialLinks(profile)` (existing); `EXTRA_PROFILES` from `lib/seo`.
- Produces: `Footer({ profile, year }: { profile: Profile; year: number })`.
- **Nav:**
  - Logo unchanged. Links show `NN.` in mint and a lowercase label in `font-mono text-[13px] text-ink-body`.
  - A `<kbd>` hint `[1]`…`[4]` and `[R]` appears on `group-hover` / `group-focus-visible`.
  - The `resume.pdf` pill has a `rounded-full` border at `brand/45`.
  - Keep the existing hamburger below `md`, the shortcut highlight feedback and the live-region announcement.
- **FloatingLinks:**
  - Visible at `min-[1280px]:flex` only.
  - Socials are a `<ul>`. Text is `#a3b2c3` and the line is `#8597ab` at 50%.
  - The vertical email uses `writing-mode: vertical-rl` (replacing the rotate hack), fixed at `right-6 top-32`.
- **Footer** (centred):
  - A `<ul>` of social icon links (12px padding, `rounded-lg bg-navy`).
  - A mono 12px line: `Mubarak Saeed Ibrahim (Codeswot) · email · About.me · Linktree`.
  - `profile.footTag`, then the year.

- [ ] **Step 1: Implement** the three components.
- [ ] **Step 2: Run** `bun run typecheck && bun run lint`. Expected: clean.
- [ ] **Step 3: Commit** `feat(portfolio): redesigned nav, hot corners and footer`

### Task 9: Terminal hero

**Files:**
- Rewrite: `components/sections/Home.tsx`

**Interfaces:**
- Consumes: `runCommand`, `QUICK_COMMANDS`, `TerminalLine` (Task 5); `heroWorkEntries` (Task 4); the existing `useTypewriter` and `useRotatingQuote` hooks in the file, which you keep.
- Produces: `Home({ portfolio }: { portfolio: Portfolio })`. The prop changes from `{profile, quotes}`; Task 13 updates the caller.
- **Markup** (section `id="home"`, max 1080px), following board D:
  - **Title bar:** three dots and `~/codeswot`.
  - **Boot log:**
    - `$ whoami`
    - h1 `Hi <span aria-hidden>👋</span> I'm Codeswot.`, then `<br/>`, then `<span className="text-brand">{profile.headline}</span>`. The headline line is omitted when unset.
    - Subline: `Mubarak Saeed Ibrahim · {current.title} @ {current.company} · {profile.tagline}`, built from the parts that exist and joined with `' · '`.
    - `$ ls ~/work`: a link per entry to `#case-{project.id}` (or `#projects` when not featured), then `+{moreCount} more` linking to `#more-work`.
    - `$ echo $MOTTO`: the typed quote plus `<span className="term-cursor" aria-hidden/>`.
  - **Output and input:**
    - Log `role="log" aria-live="polite"`.
    - An input with a visually hidden label "Terminal command" and placeholder colour `rgba(100,255,218,0.6)`. Enter calls `runCommand`.
    - The wrapper shows a `focus-within` ring.
  - **Footer row:**
    - Quick-command pills in a horizontal scroller with a right fade mask. Pills are `min-h-11` (44px) below `md`.
    - A `> Know me_` mint pill linking to `#about`.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Run** `bun run typecheck && bun run lint`. Expected: clean.
- [ ] **Step 3: Commit** `feat(portfolio): interactive terminal hero`

### Task 10: About

**Files:**
- Rewrite: `components/sections/About.tsx`, `components/sections/SectionHeading.tsx`

**Interfaces:**
- Produces: `SectionEyebrow({ number, label }: { number: string; label: string })`, which renders `<p className="font-mono text-[13px] text-ink-muted"><span className="text-brand">{number}.</span> // {label}</p>`. Also `SectionTitle({ id, children })`, the h2 with the global clamp.
- Produces: `About({ profile, mentors })`.
  - **Photo:** a 4:5 `<figure>` with `rounded-2xl`, and a `<figcaption>` reading `mubarak.jpg · {profile.location}` (location omitted when unset).
  - **Text:** eyebrow `01 // about`, h2 = `profile.aboutHeadline` (omitted when unset), paragraph = `profile.about`.
  - **Stack card:** a `$ cat stack.txt` card with `profile.favoriteTools` in a two-column `<ul>`.
  - **Mentors:** kept below in a compact restyled row using the existing modal. This is not in the mockup; style the cards like the case-study cards, `rounded-2xl bg-navy border-white/8`.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Run** `bun run typecheck && bun run lint`. Expected: clean.
- [ ] **Step 3: Commit** `feat(portfolio): redesigned about section`

### Task 11: Projects (case studies, diagrams, more work)

**Files:**
- Create: `components/sections/diagrams/parts.tsx`, `Bookify.tsx`, `ZenDial.tsx`, `Zapbook.tsx`, `index.ts`
- Create: `components/sections/CaseStudy.tsx`, `components/sections/MoreWork.tsx`
- Rewrite: `components/sections/Projects.tsx`

**Interfaces:**
- Consumes: `splitProjects`, `filterOptions`, `matchesFilter`, `paginate`, `stackLabel`, `projectHref`, `PAGE_SIZE`, `FilterMode` (Task 4).
- **Diagram parts** (`parts.tsx`):
  - `Zone({label, children})`: a dashed mint 12px-radius box with an uppercase mono mint label.
  - `Node({title, sub, tone?: 'default'|'hi'|'mute'})`
  - `HArrow({label?, sub?, both?, flow?})`: a dotted mint line with arrowheads. `flow` adds `.flow-dot-x`.
  - `VArrow({label, flow?})`: the vertical equivalent with `.flow-dot-y`.
- **Diagrams:** each file exports a component and its `ariaLabel` string. Copy the node, edge and zone text verbatim from board D:
  - **Bookify:** a branch zone (3× Flutter POS · SQLite with mDNS both-ways arrows, plus caption) → PowerSync arrow ("when the internet returns") → a cloud zone (NestJS API "multi-tenant" → PgBouncer "connection pool" → PostgreSQL "one active license per device, enforced in the DB", highlighted; then Redis "alongside the API" and Next.js "web app").
  - **ZenDial:** Incoming call ("cellular or VoIP, like WhatsApp") → "intercepted at the OS level" → CallScreeningService · Kotlin (highlighted) → "decides" → [Earned it: rings (hi) | Everyone else: silent (mute)] → an "on the phone" zone (Flutter UI ⇄ "platform channels" ⇄ InCallService; SQLite "contacts, rules and call log. Nothing leaves the device.").
  - **Zapbook:** a reading-group zone (3× Reader · Flutter · SQLite, plus chips: daily streaks, live leaderboard, chapter quizzes, rewards for top readers) → "group messages" → Rust core · OpenMLS (hi) → "Marmot protocol" → Nostr relays.
- `index.ts` exports `DIAGRAMS: Record<string, { Component: () => JSX.Element; ariaLabel: string }>` with the keys `bookify`, `zendial`, `zapbook`.
- **`CaseStudy({ project, index, total, lead })`:**
  - `id="case-{project.id}"`, `className="group ..."` (the flow dots key off `group-hover`).
  - The diagram is wrapped in `<div role="img" aria-label={ariaLabel}>`.
  - With `lead`, the diagram sits on top and the text runs in two columns. Otherwise it's a 50/50 grid; odd `index` puts the diagram second.
  - The kicker reads `{NN} / {TT} · {kicker}`.
  - Text order: title, pitch, The problem, What I built, the `stackLabel(project, 99)` line in `text-[#9ff5df]`, and the meta line built from the role, year and team that exist.
  - Missing diagram key: render without the panel.
- **`MoreWork({ projects })`:**
  - State is `mode` (default `'industry'`), `filter` (default `'All'`) and `shown` (default `PAGE_SIZE`). Changing `mode` resets `filter` and `shown`; changing `filter` resets `shown`.
  - A segmented Industry|Stack switch, and filter pills with counts using `aria-pressed`.
  - An `aria-live="polite"` line reading `Showing X of Y` + (`' in '` | `' using '`) + filter when a filter isn't "All".
  - Rows: an `<a>` when `projectHref` is set, otherwise a `<div>`. Each row has the title, description, industries (mint) and `stackLabel`.
  - Show more / Show less buttons.
  - Root `id="more-work"`.
- **`Projects({ projects })`:**
  - Section `id="projects"` `data-reveal`, eyebrow `02 // selected work`, h2 "Software that keeps working when the network doesn't."
  - Featured projects render as `CaseStudy`, the first with `lead`, separated by `mt-[clamp(80px,10vw,160px)]`.
  - Then `MoreWork` with the rest. When nothing is featured, `MoreWork` gets all projects.

- [ ] **Step 1: Implement** `parts.tsx` and the three diagrams.
- [ ] **Step 2: Implement** `CaseStudy`, `MoreWork` and `Projects`.
- [ ] **Step 3: Run** `bun run typecheck && bun run lint && bun test`. Expected: clean, PASS.
- [ ] **Step 4: Commit** `feat(portfolio): case studies with diagrams and filterable more work`

### Task 12: Experience and contact

**Files:**
- Rewrite: `components/sections/Experience.tsx`, `components/sections/Contact.tsx`

**Interfaces:**
- Consumes: `highlightFigures`, `descriptionPoints`, `formatPeriod` (Task 6 and existing); the existing `Modal` and `ContactForm`; `Footer` (Task 8, rendered by `PortfolioView` and not by Contact).
- **`Experience({ experience, renderedAt })`:**
  - A full-bleed `bg-navy` band with eyebrow `03 // experience` and h2 "From mobile engineer to CTO."
  - An `<ol>` of rows: a left `basis-[220px]` column and a right column.
    - **Dot:** current = mint with a 4px mint/18 ring; past = `#4a5d72` with a 1px `#8597ab` ring.
    - **Connector:** an absolutely positioned dotted connector (2px dotted `#8597ab`/55) from below each dot to the next row; none on the last row.
    - **Left column:** the period, which is `formatPeriod` without the duration (split on `' · '` and take the first part), and the location.
    - **Right column:** `title @ company`, a "now" badge if current, and up to 3 `descriptionPoints` as `<li>`. Each is rendered via `highlightFigures`, with strong segments in `<strong className="text-ink font-semibold">`.
  - Keep the existing detail modal off; the row shows everything.
- **`Contact({ profile })`:**
  - A card with eyebrow `04 // contact` and h2 "Need something built that can't afford to break? Let's talk."
  - The email in 20px mono with a copy button: `navigator.clipboard?.writeText`, a label that switches to `copied ✓` for 1600ms, and `aria-live`.
  - An `Email me_` mint pill and a `Contact form` outline pill that opens the existing `Modal` + `ContactForm`.

- [ ] **Step 1: Implement** both components.
- [ ] **Step 2: Run** `bun run typecheck && bun run lint`. Expected: clean.
- [ ] **Step 3: Commit** `feat(portfolio): timeline experience and contact card`

### Task 13: Wire up and verify

**Files:**
- Modify: `components/layout/PortfolioView.tsx`

**Interfaces:**
- Consumes: everything above.
- Order:
  - `<Navigation/>`
  - `<main id="main">` containing Home, About, Projects, Experience and Contact
  - `<Footer/>`
  - `<FloatingLinks/>`
  - `<Chat/>`
- Pass `portfolio` to `Home`. The `year` passed to `Footer` is computed the same way it is today.

- [ ] **Step 1: Wire the components.**
- [ ] **Step 2: Run** `just precommit-portfolio && go test ./... && just precommit-dashboard`. Expected: all PASS.
- [ ] **Step 3: Grep for dashes:** `grep -rn "—\|–" apps/portfolio/components apps/portfolio/lib --include=*.ts --include=*.tsx`. Expected: no matches in user-visible strings.
- [ ] **Step 4: Manual check.** Run `just backend` and `just portfolio`, then check `http://localhost:3000` at 1440px and 375px (Playwright screenshots):
  - The terminal runs commands.
  - Filters and Show more work.
  - The case-study hover dot moves.
  - Copy email works.
  - Tab order reaches every control with a visible ring.
  - With an empty local DB the page renders defaults without errors.
- [ ] **Step 5: Commit** `feat(portfolio): assemble redesigned page`
