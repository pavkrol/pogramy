# apps/web

Vite SPA: React 19, TanStack Router + Query, shadcn/ui, Tailwind v4, React Hook Form + zod. Built before the mobile app and used to settle mobile UI (D-041).

## Structure

- `src/routes/` — TanStack Router file-based routes. Route-only UI goes in a `-components/` folder next to the route (the `-` prefix keeps it out of route generation).
- `src/features/<feature>/` — flows reused by several routes (e.g. sending an invitation from available players and from a profile).
- `src/components/ui/` — shadcn/ui components. They are our code: change variants here, not with one-off overrides at call sites.
- `src/components/` — shared app primitives built on `ui/` (layout chrome, empty states, floating tab bar). Nothing tied to one route or feature.
- `src/lib/` — framework glue: GraphQL fetcher, query client, `cn()`, `useMediaQuery`.
- Import with the `@/` alias (`@/components/…`, `@/features/…`); relative paths only inside the same folder.

## Data

- GraphQL documents and types come from `@pogramy/graphql-client` (codegen typed documents) and run through TanStack Query. No hand-written response types.
- Requests use `credentials: 'include'` (session cookie from `api.<domain>`).
- After sign-in, sign-out or onboarding, invalidate the `me` query so guards never see stale data.
- Business errors arrive as `extensions.code` (`ErrorCode`). Map codes to user-facing messages in one place; do not show raw server messages. Normalise unknown errors with `e instanceof Error ? e.message : …`.

## UI and styling

- Build screens from `src/components/ui` and `src/components` before reaching for raw elements.
- Colours, radii, spacing and type come from `@pogramy/tokens` through the Tailwind theme. No hex values and no arbitrary values (`bg-[#…]`, `p-[13px]`) unless a token is missing — then add the token.
- Both themes (light and dark) must work for every screen (D-015).
- Tailwind classes combined with `cn()` from `@/lib/utils` (it knows the token type styles; importing `cn` directly is a lint error); inline `style` only for truly dynamic values.
- After `shadcn add`, adapt the component to the design system (tokens, sizes, pill shape) before using it.
- Accessibility: real `<button>`, `<a href>`, labelled inputs; `aria-label` on icon-only buttons.

## Mobile-first RWD

- Unprefixed classes target phones; `md:` (≥768 px) adds tablet, `lg:` (≥1024 px) adds desktop. Design and check the phone layout first.
- Prefer CSS for show/hide and layout changes. Use `useMediaQuery` from `src/lib` (same breakpoints) only when logic must react to width.

## Keep it portable to React Native (D-041)

The mobile app will reuse these screens and flows with RN Reusables, so:

- No hover-only affordances; everything reachable by tap. Touch targets at least 44 px.
- Layout with flexbox and gap; avoid web-only tricks (CSS grid areas, complex selectors, `:has()`) for core screen structure.
- Keep state and data logic in hooks (`useInvitationActions`, …) separate from markup, so only the view layer is rewritten for mobile.

## React

- Function components as named arrow exports: `export const InvitationCard = (…) => …`. Destructure props in the signature.
- Forms: React Hook Form with the zod resolver and schemas from `@pogramy/validation`.
- No array index as `key` for lists that can change. No wrapper elements that add nothing.
- Split a component when it grows past one clear responsibility.
- `useMemo` / `useCallback` only for a measurable cost or when referential stability matters.

## UI copy

The UI is Polish-first with an English version; the i18n library is not chosen yet (open in `docs/tech-stack.md`). Do not add one without a recorded decision.
