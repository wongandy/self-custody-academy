# Project memory

## Product intent & audience

- Interactive Bitcoin self-custody educational simulator; teaches users how self-custody works through hands-on simulation.
- Web app built with React (vite-react) + Tailwind CSS; includes dark mode support and a customized homepage layout.
- Audience: learners exploring Bitcoin custody; assume varying technical levels.

## Brand personality & voice

- Educational but approachable; production-quality polish expected (per `.bolt/prompt` global instructions, not restated here).

## Visual design & UX direction

- Dark mode is a first-class feature — ensure theming works across components.
- Homepage layout is customized, not a default template — treat it as a design surface.
- Icons: lucide-react is the icon standard for the project.
- Path convention: `@/` alias for project modules.

## Decisions, constraints & rationale

- Backend: Bolt-provisioned Supabase instance, project ID `iqqfsrvulmkzieufezit` (URL: `https://iqqfsrvulmkzieufezit.supabase.co`).
- Database is auto-provisioned by Bolt, not yet linked to the user's own Supabase account; user was told they can claim it via Bolt's Database settings → Advanced → Claim database.
- Supabase stores user accounts and progress data — migrations/claims preserve this data.
- Avoid installing extra UI/icon packages unless necessary (per `.bolt/prompt`).

## Open questions & assumptions

- Whether the user will claim the Supabase project into their own account (unresolved).
- Assumed: user accounts and progress tracking are persisted in Supabase; schema specifics not yet confirmed.
- Scope of the simulator's lesson flow/progression mechanics not yet documented.