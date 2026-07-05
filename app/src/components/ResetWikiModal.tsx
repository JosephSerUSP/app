"use client";

import { useState } from "react";

// A destructive, wipe-the-index action needs more friction than a plain confirm button — typing
// the exact word makes it much harder to click through on autopilot the way a modal confirm
// button invites. Pages are archived (not deleted) and Raw/ is untouched, but the entity
// database, embeddings, and per-file ingestion cache are gone, and re-ingesting from scratch can
// mean many AI calls for a large corpus — worth making the stakes explicit before it happens.
export function ResetWikiModal({
  pageCount,
  busy,
  onConfirm,
  onCancel,
}: {
  pageCount: number;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [confirmText, setConfirmText] = useState("");
  const confirmed = confirmText.trim().toUpperCase() === "RESET";

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-6" role="dialog" aria-modal="true">
      <div className="bg-white dark:bg-zinc-950 rounded-xl border border-red-300 dark:border-red-900 shadow-xl max-w-md w-full">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">Reset wiki and start fresh?</h3>
        </div>
        <div className="px-5 py-4 space-y-3 text-sm">
          <p>
            This will archive all <strong>{pageCount}</strong> existing wiki {pageCount === 1 ? "page" : "pages"} to{" "}
            <code className="text-xs bg-zinc-100 dark:bg-zinc-900 px-1 py-0.5 rounded">pages/_archive/</code> (not permanently
            deleted) and clear the search index, entity database, and per-file ingestion cache.
          </p>
          <p>
            Your raw source files are untouched. The next <strong>Run Ingestion</strong> will reprocess every file from
            scratch — this can take a while and make many AI calls, especially for large files.
          </p>
          <label className="block text-xs text-zinc-500">
            Type <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">RESET</span> to confirm:
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              disabled={busy}
              autoFocus
              className="mt-1 w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-sm font-mono disabled:opacity-50"
            />
          </label>
        </div>
        <div className="px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={busy}
            className="rounded border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!confirmed || busy}
            className="rounded bg-red-600 text-white px-4 py-1.5 text-sm font-medium disabled:opacity-50"
          >
            {busy ? "Resetting…" : "Reset wiki"}
          </button>
        </div>
      </div>
    </div>
  );
}
