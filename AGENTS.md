<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep the bilingual profile domain, validation and translations in a browser-safe module; this keeps language switches consistent without regenerating posts.
- Generate both language versions in a single public, CSRF-protected server function using Lovable AI Gateway; this preserves the no-sign-up journey and keeps prompts and credentials server-side.
- Keep transient profile and generated posts in React state, not durable storage; the requested journey does not need saved accounts or expose personal details to other users.
- Separate welcome, wizard and result screens into focused components, with all visual tokens and custom styles in the global design system; this keeps the calm RTL experience consistent.
- The outreach journey (CV lines → chosen facts → one employer → tracked reply) lives in `src/lib/outreach.ts` (domain, metrics, copy) and `src/lib/outreach.functions.ts` (server writer). CV lines are private by default; only facts the person checks reach the server.
- CV text, chosen facts and outreach messages stay in React state only. The hiring tracker is the one exception: it is saved to `localStorage` only when the person turns saving on, stores employer/role/stage/dates (never CV or message text), and never stores demo entries.
- Measure employer responses with stage-change analytics events carrying stage, channel and days since sent — never employer names or message content.
