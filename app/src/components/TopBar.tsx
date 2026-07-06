"use client";

import { useEffect, useRef, useState } from "react";
import type { View } from "./types";
import { ResetWikiModal } from "./ResetWikiModal";

export function TopBar({
  view,
  setView,
  running,
  onRun,
  onReset,
  pageCount,
  pendingCount,
  hasEvents,
  showPanel,
  setShowPanel,
}: {
  view: View;
  setView: (v: View) => void;
  running: string | null;
  onRun: (name: string, url: string) => void;
  onReset: () => void;
  pageCount: number;
  pendingCount: number;
  hasEvents: boolean;
  showPanel: boolean;
  setShowPanel: (b: boolean) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const tab = (v: View, label: string, badge?: number) => (
    <button
      onClick={() => setView(v)}
      className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
        view === v ? "bg-white dark:bg-zinc-700 shadow-sm" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
      }`}
    >
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-amber-500 text-white text-[10px] min-w-4 h-4 px-1">
          {badge}
        </span>
      )}
    </button>
  );

  const maintenance = [
    {
      name: "reclassify",
      label: "Reclassify",
      url: "/api/reclassify",
      hint: "Re-check existing wiki entries for miscategorization and duplicates",
    },
    {
      name: "continuity-scan",
      label: "Continuity Scan",
      url: "/api/continuity-scan",
      hint: "Cheap sweep (Gemma) for contradictions and template drift — flags only, never edits",
    },
    {
      name: "backfill",
      label: "Backfill Embeddings",
      url: "/api/backfill",
      hint: "Re-embed every entity from its current wiki content (local model, no LLM cost)",
    },
  ];

  return (
    <div className="flex items-center gap-4 px-4 py-2">
      <h1 className="text-sm font-semibold shrink-0">Second Brain</h1>

      <nav className="flex gap-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg p-1" aria-label="Main views">
        {tab("chat", "Chat")}
        {tab("capture", "Capture")}
        {tab("review", "Review", pendingCount)}
        {tab("wiki", "Wiki")}
      </nav>

      <div className="flex-1" />

      {hasEvents && (
        <button onClick={() => setShowPanel(!showPanel)} className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
          {showPanel ? "Hide progress" : "Show progress"}
        </button>
      )}

      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          disabled={!!running}
          className="rounded border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm font-medium disabled:opacity-50 shrink-0 hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          Maintenance ▾
        </button>
        {menuOpen && (
          <div className="absolute right-0 mt-1 w-72 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-lg z-20 py-1">
            {maintenance.map((m) => (
              <button
                key={m.name}
                onClick={() => {
                  setMenuOpen(false);
                  onRun(m.name, m.url);
                }}
                className="w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                <div className="text-sm font-medium">{m.label}</div>
                <div className="text-xs text-zinc-500">{m.hint}</div>
              </button>
            ))}
            <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />
            <button
              onClick={() => {
                setMenuOpen(false);
                setResetModalOpen(true);
              }}
              className="w-full text-left px-3 py-2 hover:bg-red-50 dark:hover:bg-red-950"
            >
              <div className="text-sm font-medium text-red-600 dark:text-red-400">Reset Wiki (start fresh)</div>
              <div className="text-xs text-zinc-500">
                Archive all pages and clear the index, so the next ingestion reprocesses every raw file from scratch
              </div>
            </button>
          </div>
        )}
      </div>

      <button
        onClick={() => onRun("ingest", "/api/ingest")}
        disabled={!!running}
        title="Scan the Raw folder for new or changed documents and fold them into the wiki"
        className="rounded bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 px-3 py-1.5 text-sm font-medium disabled:opacity-50 shrink-0"
      >
        {running === "ingest" ? "Ingesting…" : running ? `Running ${running}…` : "Run Ingestion"}
      </button>

      {resetModalOpen && (
        <ResetWikiModal
          pageCount={pageCount}
          busy={running === "reset"}
          onCancel={() => setResetModalOpen(false)}
          onConfirm={() => {
            onReset();
            setResetModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
