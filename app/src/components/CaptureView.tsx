"use client";

import { useMemo, useState } from "react";
import type { OpEvent } from "./useOperation";

// Derives a plain-language "here's what I understood" summary from the same NDJSON log every
// other maintenance operation streams — no separate reporting path to keep in sync.
function buildCaptureSummary(events: OpEvent[]): { written: string[]; questionCount: number; errors: string[] } | null {
  if (events.length === 0) return null;
  const doneEvent = [...events].reverse().find((e) => e.status === "done");
  const errors = events.filter((e) => e.status === "error").map((e) => e.detail ?? "An error occurred.");
  if (!doneEvent && errors.length === 0) return null;
  const written = events.filter((e) => e.status === "writing").map((e) => e.file);
  const questionMatch = doneEvent?.detail?.match(/(\d+) questions? raised/);
  const questionCount = questionMatch ? parseInt(questionMatch[1], 10) : 0;
  return { written, questionCount, errors };
}

export function CaptureView({
  running,
  events,
  onRun,
  onGoToReview,
}: {
  running: string | null;
  events: OpEvent[];
  onRun: (name: string, url: string, body?: unknown) => void;
  onGoToReview: () => void;
}) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const busy = running === "capture";
  const summary = useMemo(() => (busy ? null : buildCaptureSummary(events)), [events, busy]);

  function submit() {
    if (!text.trim() || busy) return;
    onRun("capture", "/api/capture", { text, title });
  }

  return (
    <div className="max-w-2xl mx-auto p-8 flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Quick capture</h2>
      <p className="text-sm text-zinc-500">
        Write or paste raw notes here — messy is fine, this is exactly what ingestion is for. It gets saved as a new file in your Raw folder
        (same as anything else you drop in there) and run through the wiki-organizing pipeline right away.
      </p>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Optional title (used for the filename)"
        disabled={busy}
        className="rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm disabled:opacity-50"
      />
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={14}
        disabled={busy}
        placeholder="Jot down whatever's on your mind about the project — a stuck point, a new scene, a character detail…"
        className="rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm font-mono disabled:opacity-50"
      />
      <button
        onClick={submit}
        disabled={busy || !text.trim()}
        className="self-start rounded bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {busy ? "Capturing & organizing…" : "Capture & organize"}
      </button>

      {summary && (
        <div className="mt-4 rounded border border-zinc-200 dark:border-zinc-800 p-4 text-sm space-y-2">
          <div className="font-medium">Here&apos;s what I understood:</div>
          {summary.written.length > 0 ? (
            <div>
              <span className="text-zinc-500">Updated or created: </span>
              {summary.written.join(", ")}
            </div>
          ) : (
            <div className="text-zinc-500">Nothing new was extracted from this note.</div>
          )}
          {summary.questionCount > 0 && (
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <span>
                {summary.questionCount} clarifying question{summary.questionCount === 1 ? "" : "s"} raised.
              </span>
              <button onClick={onGoToReview} className="underline hover:no-underline">
                Review now
              </button>
            </div>
          )}
          {summary.errors.length > 0 && <div className="text-red-600 dark:text-red-400">{summary.errors.join(" ")}</div>}
        </div>
      )}
    </div>
  );
}
