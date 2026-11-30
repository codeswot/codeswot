# Portfolio redesign ("board D"): design

Status: approved direction (Claude Design canvas, board "D · Your picks combined"), 2026-11-30.
Reference mockup: https://claude.ai/artifact/TdehycxWdVpfFLyuik8sMb (board D). The mockup is the visual source of truth; this doc is the build contract.

## Intent

Make codeswot.dev feel premium and deliberate while keeping the developer feel and the Codeswot identity. A founder or client landing on it should conclude, in seconds: this is well thought out, this person really is Codeswot, and the projects and experience are impressive.

## Goals

- Rebuild `apps/portfolio` to match board D: interactive terminal hero, About, case studies + filterable/paginated "More work", experience timeline, contact card, original-style footer, hot corners, floating chat.
- Keep everything editable from the Flutter dashboard via PocketBase. New content needs new fields, not hard-coded copy, except the case-study architecture diagrams (see below).
- Accessible (WCAG AA contrast, keyboard, screen reader) and designed for mobile.

## Non-goals

- No change to chat, calls, push, email or contact-form behaviour. Those components get restyled only where they render inside the page.
- No new pages or routes. Still one page.
- No invented stats, testimonials or copy. Missing content renders nothing; it never renders placeholder text in production.

## Anti-goals

- Generic "AI template" look: everything-is-a-pill, near-black gradients, three identical cards.
- Losing identity details from the current site: the `{C}odeswot` logo, numbered nav and 1–4/R shortcuts, typewriter quote and block cursor, hot-corner socials and email, mint chat button, footer items.

## Approaches considered

- **A. Polish in place.** Same structure, better type and spacing. Rejected: it stays "nicer", not "whoa".
- **B. Re-stage the story.** Case studies, proof, new hierarchy.
- **C. Fully interactive.** A typeable terminal, ⌘K and filters.
- **Picked: D, a combination of B and C chosen by the owner.**
  - C's interactive terminal as the hero.
  - B's About, case studies and "More work".
  - A's experience timeline.
  - The live site's chrome.
  - The design-review fixes on top.

## Visual system

- **Colours:**
  - Page `#0f1722`, cards and terminal `#1a2332`, raised nodes `#1d2938`, diagram panel `#16202d`.
  - Mint `#64ffda`. Text `#eef3f8` for headings, `#a3b2c3` for body, and `#8597ab` as the floor for muted text. Nothing dimmer may carry text.
  - Hairlines are `rgba(255,255,255,0.08)`. Hover borders are `rgba(100,255,218,0.3)`.
- **Type:**
  - Geist for headings and body. Source Code Pro (400/500/600) for every mono element: logo, nav, eyebrows, terminal, labels.
  - No third family; Geist Mono is not used.
  - h2 is `clamp(34px, 4.6vw, 56px)` with line-height 1.05 and tracking −0.035em on every section. Case title is 40px, job title 22px, body 17/1.7, minimum label 12px.
- **Radii:** three only: 8 (chips and nodes), 16 (cards and terminal), 999 (buttons and filters).
- **Rhythm:** sections pad `clamp(80px, 9vw, 128px)` vertically, with 56px between a section header and its content. The container is 1240px wide with `clamp(16px, 3vw, 40px)` side padding.
- **No em dashes anywhere** in UI copy.

## Page structure

1. **Nav** (sticky, blurred):
   - `{C}odeswot` logo, then `01. about · 02. projects · 03. experience · 04. contact` and a `resume.pdf` pill.
   - Keyboard hints `[1]`–`[4]` and `[R]` show on hover or focus. The existing shortcuts are kept.
   - Below 768px the existing hamburger menu takes over.
2. **Hero terminal** (max 1080px). The title bar has the traffic-light dots and `~/codeswot`. The body is a pre-printed boot log:
   - `$ whoami`
   - h1 "Hi 👋 I'm Codeswot." with the headline (profile.headline, e.g. "Senior Software Architect.") in mint. The emoji is `aria-hidden`.
   - Subline: `Mubarak Saeed Ibrahim · {current role} @ {current company} · {profile.tagline}`.
   - `$ ls ~/work` lists the featured projects as anchor links plus "+N more".
   - `$ echo $MOTTO` types out a quote at 50ms per character with a blinking block cursor.
   - Then an output log (`role="log" aria-live="polite"`), a typeable `$` input, quick-command pills, and a solid mint "> Know me_" pill.
   - Commands: help, whoami, stack, projects, experience, contact, motto, clear, sudo. Unknown commands print "command not found". The log keeps the last 8 lines.
3. **01 About:**
   - A 4:5 photo with the mono caption `mubarak.jpg · {location}`.
   - Eyebrow `01. // about`, h2 from profile.aboutHeadline, and a paragraph from profile.about.
   - A `$ cat stack.txt` card listing profile.favoriteTools in two columns.
4. **02 Work:**
   - h2 "Software that keeps working when the network doesn't." This is section copy and lives in code.
   - **Case studies:** projects with `featured = true`, ordered by `order`.
     - The first is full width, with the diagram on top and text in two columns below. The rest are 50/50 and alternate sides.
     - There are 160px gaps between case studies. The kicker reads `NN / TT · {kicker}`.
     - Each case shows: link, title, pitch, The problem, What I built, the stack as mint mono text, and `Role · Year · Team` (only the fields that are filled).
   - **More work:** every non-featured project.
     - An **Industry | Stack** switch (Industry by default). Filter pills with counts, built from the industries or technologies actually present.
     - An `aria-live` "Showing X of Y" line.
     - Rows: title, description, then industries in mint and the stack (first 3, then "+N") in grey, all linking to `links[0]`.
     - Paginated 4 at a time: "Show more (N)" until exhausted, then "Show less". Changing a filter resets to 4.
5. **03 Experience:** on a full-bleed `#1a2332` band.
   - Each row is a left 220px column (dot, period, location) and a right column (title @ company, a "now" badge if current, and bullets from description lines).
   - Numeric phrases in bullets (e.g. "10–12 engineers", "1M+", "~80%") are bolded automatically by a pure function.
   - A dotted connector joins the dots.
6. **04 Contact:**
   - Card with eyebrow, h2 "Need something built that can't afford to break? Let's talk.", the email in 20px mono with a copy button (shows "copied ✓" for 1.6s), "Email me_" (primary) and "Contact form" (secondary, opens the existing modal).
   - No social buttons; the footer and hot corners already cover them.
7. **Footer** (as live): social icons in a real `<ul>`, `Name (Codeswot) · email · About.me · Linktree`, footTag, year.
8. **Hot corners** (≥1280px only): social icons and a line bottom-left, the vertical email on the right edge. The floating chat button and chat window are unchanged.

## Case-study diagrams

The diagrams are bespoke per project (zones, nodes and labelled arrows; see board D). They live in code as React components in a registry keyed by the project's `diagram` field (`bookify`, `zendial`, `zapbook`). A featured project without a known diagram key renders its case study without a diagram panel. On card hover a mint dot travels the main arrow; it is static under `prefers-reduced-motion`. Each diagram has a `role="img"` with a full text description.

## Data model changes (PocketBase migration + dashboard spec)

**projects:** add the following.

| Field | Type | Purpose |
|---|---|---|
| `featured` | bool | Show as a case study |
| `kicker` | text | e.g. "Offline-first ERP" |
| `pitch` | text | One-line pitch |
| `problem` | text, multiline | "The problem" |
| `built` | text, multiline | "What I built" |
| `role`, `year`, `team` | text | Case-study meta, shown only when set |
| `industries` | json string list | Industry filters |
| `diagram` | text | Diagram registry key |

**profile:** add `headline` (hero line), `tagline` ("I turn code into solutions."), `aboutHeadline`, and `location` (photo caption).

- The migration is additive and idempotent, with a down migration, following `1795900000_chat_enhancements.go`. It comes with a test like the existing migration tests.
- The dashboard gets the matching `FieldSpec`s (toggle, text, multiline, stringList).
- `lib/portfolio.ts` types and mappers are extended. Empty strings map to `undefined`, and `industries` maps to `[]`.

## Content the owner enters after deploy (dashboard)

- **Profile:** headline "Senior Software Architect.", tagline, about headline, location.
- **Projects:**
  - Mark Bookify, ZenDial and Zapbook as featured, with kicker, pitch, problem and built (the text from board D) and diagram keys.
  - Add Cap Wallet, Volt (React Native) and Volt (iOS), with "Core contributor" in the descriptions.
  - Add Nahdi.
  - Set industries on all projects.
- Role, year and team for case studies are optional and render only when filled.

## Accessibility

- Global `:focus-visible` ring and a skip link.
- The terminal shows a `:focus-within` ring; its placeholder is at least 4.5:1.
- External links get `rel="noopener noreferrer"` and visually hidden "(opens in new tab)" text.
- Quick-command pills are 44px tall on touch devices.
- `prefers-reduced-motion` disables the typewriter animation, the cursor blink and the flow dots.

## Motion

- Reuse the existing reveal (`reveal` class + `RevealObserver`): 18px rise, 650ms, `cubic-bezier(.22,1,.36,1)`, staggered 60ms.
- Nav highlights the active section.
- Hover transitions: cards 200ms, "More work" rows 180ms (row tint and a 4px title nudge).

## Testing

- **Unit tests (bun) for pure logic:**
  - terminal command responses
  - industry and stack filter options, counts, matching and pagination
  - experience numeric highlighting
  - the new project and profile mappers
- **Go:** a migration test for the new fields.
- **Dashboard:** spec test if one exists for field lists.
- **Gate:** `just precommit-portfolio`, `go test ./...`, `just precommit-dashboard` all pass.
- **Manual check:** run the site against a local backend at 1440px and 375px.

## Left to the builder

- Component boundaries inside `components/sections`.
- How the diagram registry is typed.
- Exact Tailwind tokens, as long as the colours and type above hold.
