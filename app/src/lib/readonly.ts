// The app is a read-only viewer for pages/ and Raw/ (Jo, 2026-11-27, audit Q1).
// Pages are edited as files by Jo and agents (lore-reconcile), checked with lore/lint.py and
// indexed with `npm run reindex`. The app can still browse, search, chat, run the
// continuity scan and record interview answers (in the DB, for an agent to apply).
// Anything that would write pages/ or Raw/ or wipe the index throws here instead.
// Escape hatch for a deliberate one-off: SECONDBRAIN_ALLOW_APP_WRITES=1 in app/.env.local.
export const APP_WRITES_ALLOWED = process.env.SECONDBRAIN_ALLOW_APP_WRITES === "1";

export class ReadOnlyError extends Error {}

export function assertWritable(action: string): void {
  if (APP_WRITES_ALLOWED) return;
  throw new ReadOnlyError(
    `SecondBrain app is read-only for pages (${action} blocked). Edit pages/*.md as files, run lore/lint.py, then npm run reindex.`
  );
}
