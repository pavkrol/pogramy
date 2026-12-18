# apps/web

Vite SPA: React 19, TanStack Router + Query, shadcn/ui, Tailwind v4, React Hook Form + zod. Built before the mobile app and used to settle mobile UI (D-041).

## Structure

Dependencies go one way: `routes` → `modules` → `shared` → `api` → `shared/lib`. `eslint-plugin-boundaries` enforces it.

- `src/routes/` — TanStack Router file-based routes only: path, `beforeLoad` guards, search params, and at most a small wrapper that passes route data (e.g. `token`) to a page. The only place that knows every module.
- `src/modules/<domain>/` — one module per product domain, named after the glossary (e.g. `schedule`, `search`, `invitations`); `system` holds app-wide screens (404, errors):
  - `pages/<name>-page.tsx` — pages as flat files; a page gets its own folder (`pages/<name>/` with private `components/`) only when it has more than one or two private files,
  - `components/`, `hooks.ts`, `constants.ts`, `types.ts` — shared by the module's pages, only when needed; a file becomes a folder when it grows,
  - `lib/` — the module's plain functions (no React), each file with its colocated test; it never imports the module's components, hooks or pages (lint), like `src/shared/lib`.
- **Modules never import from each other.** Something two modules need is either duplicated (small presentational code only) or moved to `src/shared/` (always for logic and business rules, so they cannot diverge). An exception is discussed first and then written as a commented lint exception.
- `src/api/` — the only place that talks to GraphQL. One folder per domain, matching `packages/graphql-client/src/operations/<domain>.graphql`, always with `queries.ts` (query options with their keys) and/or `mutations.ts` (one hook per mutation, updating the cache it affects); `client.ts` sends requests. Every query and mutation lives here, also one used by a single module. Imports only `shared/lib`; only `src/api` imports `@pogramy/graphql-client` and `graphqlRequest` (lint).
- `src/shared/` — everything used by more than one module; never imports from modules. Only these folders, no others:
  - `ui/` — shadcn/ui components. They are our code: change variants here, not with one-off overrides at call sites,
  - `components/`, `hooks/`, `lib/` — building blocks (`TextField`, `ClubPicker`, `Timeline`, `cn()`, the toast manager, `useMediaQuery`); `lib/` is plain functions only and imports nothing above it,
  - `session/` — Better Auth client, session query, route guards, sign-out.
- File names in kebab-case. No `index.ts` barrel files — import from the file itself.
- Import with the `@/` alias across folders (`@/shared/…`, `@/modules/…` from routes); relative paths only inside the same module or shared folder.

## Data

- GraphQL documents and types come from `@pogramy/graphql-client` (codegen typed documents) and run through TanStack Query, always via `src/api/<domain>/queries.ts` or `mutations.ts`; modules and routes import those, never the documents. No hand-written response types: `api` re-exports the types modules need (e.g. `Club`).
- Requests use `credentials: 'include'` (session cookie from `api.<domain>`).
- Sign-in and sign-out go through `resetSession` / `clearAccountData` from `src/shared/session/session.ts`: many query keys have no player id, so the cache is cleared on every session change (SR-AUTH-21). After onboarding, invalidate the `me` query so guards never see stale data.
- Business errors arrive as `extensions.code` (`ErrorCode`). The screen that explains a code passes its own message for it to `inlineFailure` / `failureMessage` (`src/api/errors.ts`), with a fallback from `FAILURE`; raw server messages are never shown.
- D-077: validation and errors with a code are shown next to the form (`inlineFailure` in `src/api/errors.ts`); network, server and unexpected failures go to the toast from the query client (`src/api/query-client.ts`) — screens never show a generic „Sprawdź połączenie” message themselves. Confirm actions with `showToast` from `src/shared/lib/toasts.ts`, not an inline success message.
- Data a screen needs before it can show anything: the route `loader` calls `ensureQueryData` and the page reads it with `useSuspenseQuery` (the router shows the pending bar and the error screen). Data that changes with interaction on the page (pages, filters, search, sections loaded while scrolling): `useQuery`, with `placeholderData: keepPreviousData` where the previous result should stay, and the states handled in the view.
- Every view that loads data handles its loading, error and empty states, each chosen for the case (placeholder rows, a dimmed list while the next page loads, a short empty message, a retry) — never a blank area or a misleading „0 z 0”. Name them in the plan and on the mockup when the view is designed.

## UI and styling

- Build screens from `src/shared/ui` and `src/shared/components` before reaching for raw elements.
- Colours, radii, spacing and type come from `@pogramy/tokens` through the Tailwind theme. No hex values and no arbitrary values (`bg-[#…]`, `p-[13px]`) unless a token is missing — then add the token.
- Both themes (light and dark) must work for every screen (D-015).
- Tailwind classes combined with `cn()` from `@/shared/lib/utils` (it knows the token type styles; importing `cn` directly is a lint error); inline `style` only for truly dynamic values.
- After `shadcn add`, adapt the component to the design system (tokens, sizes, pill shape) before using it.
- Accessibility: real `<button>`, `<a href>`, labelled inputs; `aria-label` on icon-only buttons.
- Table rows with up to three actions show them at once as icon buttons (`TableAction`) with an instant `Tooltip`, never the native `title`. More than three actions per row: ask how to show them before building (D-088).
- Event timestamps (created, sent, decided, logged) go through `formatEventTime` / `EventTime` from `src/shared`: relative when recent, `2026-11-02 22:01` otherwise. Game slots and the times under messages keep their own formats (D-088).

## Mobile-first RWD

- Unprefixed classes target phones; `md:` (≥768 px) adds tablet, `lg:` (≥1024 px) adds desktop. Design and check the phone layout first, then tablet and desktop.
- Tablets use the phone layout and interactions, with content in a centred column of limited width (D-063); the sidebar and two-column layouts start at `lg:`.
- Prefer CSS for show/hide and layout changes. Use `useMediaQuery` from `src/shared/hooks` (same breakpoints) only when logic must react to width.

## Keep it portable to React Native (D-041)

The mobile app will reuse these screens and flows with RN Reusables, so:

- No hover-only affordances; everything reachable by tap. Touch targets at least 44 px.
- Layout with flexbox and gap; avoid web-only tricks (CSS grid areas, complex selectors, `:has()`) for core screen structure.
- Keep state and data logic in hooks (`useInvitationActions`, …) separate from markup, so only the view layer is rewritten for mobile.

## React

- Function components as named arrow exports: `export const InvitationCard = (…) => …`. Destructure props in the signature. Arrow functions everywhere (lint: `prefer-arrow-functions`).
- Forms: React Hook Form with the zod resolver and schemas from `@pogramy/validation`.
- No array index as `key` for lists that can change. No wrapper elements that add nothing.
- Split a component when it grows past one clear responsibility.
- `useMemo` / `useCallback` only for a measurable cost or when referential stability matters.

## UI copy

The UI is Polish-first with an English version, through Lingui (D-104):

- Every text a player sees goes through a macro: `<Trans>` (or `<Plural>`) in JSX, `t` from `@lingui/core/macro` in code. A text defined outside a function is never a plain string: make it a getter (`get label() { return t`…`; }`) or a function, so it is read in the active language. A language change remounts the screens (`src/app.tsx`). The Polish text is the message.
- Validation messages come from `@pogramy/validation` in Polish; `FieldError` translates them through `src/shared/lib/validation-messages.ts`, so a new zod message gets an entry there.
- Never build a sentence from pieces or inflect a name; put the whole sentence in one message with placeholders (`t\`${name} zaprasza Cię…\``), and plurals with `plural`.
- After changing texts run `yarn workspace @pogramy/i18n extract` and fill the English in `packages/i18n/locales/en.po`; a test fails while any English text is missing.
- Dates and numbers use `intlLocale()` from `src/shared/lib/locale.ts`, never a fixed `pl-PL`.
