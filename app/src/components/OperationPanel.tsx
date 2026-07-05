"use client";

import { useMemo, useState } from "react";
import type { OpEvent } from "./useOperation";

const PHASE_LABELS: Record<string, string> = {
  scan: "Scanning",
  extract: "Reading & extracting",
  consolidate: "Cross-checking duplicates",
  write: "Writing wiki entries",
  embed: "Indexing for search",
  reclassify: "Auditing taxonomy",
  check: "Checking continuity",
};

const PHASE_ORDER = ["scan", "extract", "consolidate", "write", "embed", "reclassify", "check"];

type PhaseState = {
  phase: string;
  current: number | null;
  total: number | null;
  errors: number;
  latestDetail: string;
};

// Turns the raw event stream into a phase checklist with progress bars, an error list, and a
// final summary — so "did it work, and what did it do?" is answerable at a glance instead of
// requiring the user to decode a scrolling monospace log.
export function OperationPanel({ events, running, onClose }: { events: OpEvent[]; running: boolean; onClose: () => void }) {
  const [showRaw, setShowRaw] = useState(false);

  const { phases, errors, summary } = useMemo(() => {
    const phaseMap = new Map<string, PhaseState>();
    const errs: OpEvent[] = [];
    let done: OpEvent | null = null;
    for (const e of events) {
      if (e.status === "error") errs.push(e);
      if (e.phase === "done") {
        done = e;
        continue;
      }
      if (e.phase) {
        const p = phaseMap.get(e.phase) ?? { phase: e.phase, current: null, total: null, errors: 0, latestDetail: "" };
        if (typeof e.current === "number") p.current = e.current;
        if (typeof e.total === "number") p.total = e.total;
        if (e.status === "error") p.errors++;
        else p.latestDetail = `${e.file}${e.detail ? " — " + e.detail : ""}`;
        phaseMap.set(e.phase, p);
      }
    }
    const rank = (phase: string) => {
      const i = PHASE_ORDER.indexOf(phase);
      return i === -1 ? PHASE_ORDER.length : i;
    };
    const ordered = Array.from(phaseMap.values()).sort((a, b) => rank(a.phase) - rank(b.phase));
    return { phases: ordered, errors: errs, summary: done };
  }, [events]);

  // The phase currently doing work is whichever one the most recent phased event belongs to.
  const activePhase = useMemo(() => {
    if (!running) return null;
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].phase && events[i].phase !== "done") return events[i].phase!;
    }
    return null;
  }, [events, running]);

  return (
    <div className="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/50 px-4 py-3 text-sm space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {running ? "Operation in progress" : "Operation finished"}
        </span>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowRaw(!showRaw)} className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 underline">
            {showRaw ? "Hide raw log" : "Raw log"}
          </button>
          {!running && (
            <button onClick={onClose} className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
              ✕ Close
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        {phases.map((p) => {
          const isActive = running && p.phase === activePhase;
          const isDone = !isActive && (p.current !== null && p.total !== null ? p.current >= p.total : !running);
          const pct = p.current !== null && p.total !== null && p.total > 0 ? Math.round((p.current / p.total) * 100) : null;
          return (
            <div key={p.phase} className="flex items-center gap-3">
              <span className="w-4 text-center shrink-0">
                {p.errors > 0 ? (
                  <span className="text-red-500" title={`${p.errors} error(s)`}>⚠</span>
                ) : isActive ? (
                  <span className="inline-block w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                ) : isDone ? (
                  <span className="text-emerald-500">✓</span>
                ) : (
                  <span className="text-zinc-400">·</span>
                )}
              </span>
              <span className="w-48 shrink-0 text-xs font-medium">{PHASE_LABELS[p.phase] ?? p.phase}</span>
              {pct !== null && (
                <div className="flex-1 max-w-56 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${p.errors > 0 ? "bg-amber-500" : "bg-blue-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
              <span className="text-xs text-zinc-500 truncate min-w-0">
                {pct !== null ? `${p.current}/${p.total}` : ""} {isActive ? p.latestDetail : ""}
              </span>
            </div>
          );
        })}
      </div>

      {errors.length > 0 && (
        <div className="rounded border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3 py-2 space-y-0.5">
          <div className="text-xs font-semibold text-red-700 dark:text-red-300">
            {errors.length} problem{errors.length > 1 ? "s" : ""} — affected files will be retried on the next run
          </div>
          {errors.slice(0, 5).map((e, i) => (
            <div key={i} className="text-xs text-red-600 dark:text-red-400 truncate">
              {e.file}: {e.detail}
            </div>
          ))}
          {errors.length > 5 && <div className="text-xs text-red-500">…and {errors.length - 5} more (see raw log)</div>}
        </div>
      )}

      {summary && (
        <div className="rounded border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
          ✓ {summary.detail}
        </div>
      )}

      {showRaw && (
        <div className="max-h-40 overflow-y-auto text-xs font-mono text-zinc-500 border-t border-zinc-200 dark:border-zinc-800 pt-2">
          {events.map((e, i) => (
            <div key={i}>
              [{e.status}] {e.file}
              {e.detail ? " — " + e.detail : ""}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
