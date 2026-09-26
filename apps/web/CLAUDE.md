# apps/web

Vite SPA: React 19, TanStack Router + Query, shadcn/ui, Tailwind v4, React Hook Form + zod. Built before the mobile app and used to settle mobile UI (D-041).

## Structure

- `src/routes/` — TanStack Router file-based routes only: path, `beforeLoad` guards, search params, and at most a small wrapper that passes route data (e.g. `token`) to the page. No UI or logic.
- `src/pages/<page>/` — one folder per page (`sign-in`, `sign-up`, …), no extra grouping level. The page component is `<page>-page.tsx`; inside: `components/`, `hooks/`, `utils/`, `constants.ts`, `types.ts` — only what the page needs, only when it is used by this page alone.
- `src/shared/` — everything used by more than one page:
  - `ui/` — shadcn/ui components. They are our code: change variants here, not with one-off overrides at call sites.
  - `components/`, `hooks/`, `lib/` — generic, domain-agnostic building blocks (`Screen`, `TextField`, `cn()`, query client, `useMediaQuery`).
  - `<domain>/` (e.g. `auth/`) — domain logic and components shared by several pages (session, guards, auth hooks, the email request form).
- A page never imports from another page; move the shared part to `src/shared/` instead.
- File names in kebab-case. No `index.ts` barrel files — import from the file itself.
- Import with the `@/` alias (`@/shared/…`, `@/pages/…`); relative paths only inside the same page or shared folder.

## Data

- GraphQL documents and types come from `@pogramy/graphql-client` (codegen typed documents) and run through TanStack Query. No hand-written response types.
- Requests use `credentials: 'include'` (session cookie from `api.<domain>`).
- After sign-in, sign-out or onboarding, invalidate the `me` query so guards never see stale data.
- Business errors arrive as `extensions.code` (`ErrorCode`). Map codes to user-facing messages in one place; do not show raw server messages. Normalise unknown errors with `e instanceof Error ? e.message : …`.

## UI and styling

- Build screens from `src/shared/ui` and `src/shared/components` before reaching for raw elements.
- Colours, radii, spacing and type come from `@pogramy/tokens` through the Tailwind theme. No hex values and no arbitrary values (`bg-[#…]`, `p-[13px]`) unless a token is missing — then add the token.
- Both themes (light and dark) must work for every screen (D-015).
- Tailwind classes combined with `cn()` from `@/lib/utils` (it knows the token type styles; importing `cn` directly is a lint error); inline `style` only for truly dynamic values.
- After `shadcn add`, adapt the component to the design system (tokens, sizes, pill shape) before using it.
- Accessibility: real `<button>`, `<a href>`, labelled inputs; `aria-label` on icon-only buttons.

## Mobile-first RWD

- Unprefixed classes target phones; `md:` (≥768 px) adds tablet, `lg:` (≥1024 px) adds desktop. Design and check the phone layout first.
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

The UI is Polish-first with an English version; the i18n library is not chosen yet (open in `docs/tech-stack.md`). Do not add one without a recorded decision.
