"use client";

import { errMsg } from "@/lib/errmsg";
import { useEffect, useState } from "react";
import type { InterviewAnswerPlan, InterviewQuestion, Page, ProposedEdit } from "./types";
import { STATUS_STYLES } from "./types";
import { computeLineDiff } from "./diff";

type LastResult = { kind: "updated"; titles: string[] } | { kind: "noted" } | { kind: "skipped" } | null;

function DiffView({ oldText, newText }: { oldText: string; newText: string }) {
  const lines = computeLineDiff(oldText, newText);
  return (
    <div className="rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 font-mono text-xs max-h-72 overflow-y-auto">
      {lines.map((l, i) => (
        <div
          key={i}
          className={`px-2 whitespace-pre-wrap ${
            l.type === "add"
              ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200"
              : l.type === "remove"
              ? "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 line-through decoration-red-400"
              : "text-zinc-500"
          }`}
        >
          {l.type === "add" ? "+ " : l.type === "remove" ? "- " : "  "}
          {l.text || " "}
        </div>
      ))}
    </div>
  );
}

// One proposed edit within the plan review: shows a diff, and gives the author three ways to
// steer it before anything is written — reject it outright, hand-edit the proposed text, or ask
// for a regeneration with a note about what was wrong (e.g. "this over-applies to a scene it
// wasn't about").
function EditCard({
  edit,
  accepted,
  content,
  onToggleAccepted,
  onContentChange,
  onRegenerate,
  regenerating,
}: {
  edit: ProposedEdit;
  accepted: boolean;
  content: string;
  onToggleAccepted: () => void;
  onContentChange: (v: string) => void;
  onRegenerate: (guidance: string) => void;
  regenerating: boolean;
}) {
  const [manualEdit, setManualEdit] = useState(false);
  const [showRegenerateBox, setShowRegenerateBox] = useState(false);
  const [guidance, setGuidance] = useState("");

  return (
    <div className={`rounded-lg border p-3 space-y-2 ${accepted ? "border-zinc-200 dark:border-zinc-800" : "border-zinc-200 dark:border-zinc-800 opacity-50"}`}>
      <div className="flex items-center gap-2">
        <input type="checkbox" checked={accepted} onChange={onToggleAccepted} aria-label={`Include change to ${edit.entityTitle}`} />
        <span className="font-medium text-sm">{edit.entityTitle}</span>
        <span className="text-xs text-zinc-400">{STATUS_STYLES[edit.resultingStatus]?.label ?? edit.resultingStatus} · {edit.confidence}%</span>
        <div className="flex-1" />
        <button
          onClick={() => setManualEdit(!manualEdit)}
          className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 underline"
        >
          {manualEdit ? "Show diff" : "Edit text"}
        </button>
        <button
          onClick={() => setShowRegenerateBox(!showRegenerateBox)}
          disabled={regenerating}
          className="text-xs text-blue-500 hover:text-blue-600 underline disabled:opacity-50"
        >
          {regenerating ? "Regenerating…" : "Regenerate with note"}
        </button>
      </div>

      {edit.changelogNote && <div className="text-xs text-zinc-400 italic">{edit.changelogNote}</div>}

      {showRegenerateBox && (
        <div className="flex gap-2">
          <input
            value={guidance}
            onChange={(e) => setGuidance(e.target.value)}
            placeholder='Why was this wrong? e.g. "this only applies to the flashback scene, not her present-day arc"'
            className="flex-1 rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-xs"
          />
          <button
            onClick={() => {
              if (!guidance.trim()) return;
              onRegenerate(guidance.trim());
              setShowRegenerateBox(false);
              setGuidance("");
            }}
            className="rounded bg-blue-500 text-white px-2 py-1 text-xs font-medium"
          >
            Regenerate
          </button>
        </div>
      )}

      {manualEdit ? (
        <textarea
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
          rows={12}
          className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-xs font-mono"
        />
      ) : (
        <DiffView oldText={edit.oldContent} newText={content} />
      )}
    </div>
  );
}

// Interview Mode promoted to a first-class view: a question queue the author works through
// card by card. Answering no longer writes anything immediately — it proposes a plan (one diff
// per affected entity, plus any new follow-up questions the answer raised) that the author
// reviews, edits, or regenerates before anything is committed.
export function ReviewView({
  pages,
  remaining,
  onAnswered,
  onOpenEntity,
}: {
  pages: Page[];
  remaining: number;
  onAnswered: () => void;
  onOpenEntity: (p: Page) => void;
}) {
  const [question, setQuestion] = useState<InterviewQuestion | null>(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState<"loading" | "planning" | "applying" | null>("loading");
  const [lastResult, setLastResult] = useState<LastResult>(null);
  const [error, setError] = useState<string | null>(null);

  const [plan, setPlan] = useState<InterviewAnswerPlan | null>(null);
  const [editContents, setEditContents] = useState<Record<string, string>>({});
  const [editAccepted, setEditAccepted] = useState<Record<string, boolean>>({});
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [includedQuestions, setIncludedQuestions] = useState<Set<number>>(new Set());

  async function fetchNext() {
    setBusy("loading");
    setError(null);
    setPlan(null);
    try {
      const res = await fetch("/api/interview/next");
      const data = await res.json();
      setQuestion(data.question ?? null);
      setAnswer("");
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    // Initial load from the API on mount; fetchNext sets state only to reset the loading UI.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchNext();
  }, []);

  async function skip() {
    if (!question) return;
    setBusy("applying");
    setError(null);
    try {
      const res = await fetch("/api/interview/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, skip: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setLastResult({ kind: "skipped" });
      onAnswered();
      await fetchNext();
    } catch (err) {
      setError(errMsg(err));
      setBusy(null);
    }
  }

  async function reviewChanges() {
    if (!question || !answer.trim()) return;
    setBusy("planning");
    setError(null);
    try {
      const res = await fetch("/api/interview/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, answer: answer.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      const p: InterviewAnswerPlan = data.plan;
      setPlan(p);
      setEditContents(Object.fromEntries(p.edits.map((e) => [e.entityId, e.newContent])));
      setEditAccepted(Object.fromEntries(p.edits.map((e) => [e.entityId, true])));
      setIncludedQuestions(new Set(p.newQuestions.map((_, i) => i)));
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(null);
    }
  }

  async function regenerate(entityId: string, guidance: string) {
    if (!question) return;
    setRegeneratingId(entityId);
    setError(null);
    try {
      const res = await fetch("/api/interview/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, answer: answer.trim(), entityId, guidance }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      const edit: ProposedEdit = data.edit;
      setPlan((p) => (p ? { ...p, edits: p.edits.map((e) => (e.entityId === entityId ? edit : e)) } : p));
      setEditContents((c) => ({ ...c, [entityId]: edit.newContent }));
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setRegeneratingId(null);
    }
  }

  async function applyPlan() {
    if (!question || !plan) return;
    setBusy("applying");
    setError(null);
    try {
      const editsToApply = plan.edits
        .filter((e) => editAccepted[e.entityId])
        .map((e) => ({
          entityId: e.entityId,
          content: editContents[e.entityId] ?? e.newContent,
          updatedSummary: e.updatedSummary,
          changelogNote: e.changelogNote,
          resultingStatus: e.resultingStatus,
          confidence: e.confidence,
        }));
      const newQuestionsToAdd = plan.newQuestions.filter((_, i) => includedQuestions.has(i));

      const res = await fetch("/api/interview/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, answer: answer.trim(), edits: editsToApply, newQuestions: newQuestionsToAdd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setLastResult(
        editsToApply.length > 0 ? { kind: "updated", titles: data.applied.map((a: { title: string }) => a.title) } : { kind: "noted" }
      );
      onAnswered();
      await fetchNext();
    } catch (err) {
      setError(errMsg(err));
      setBusy(null);
    }
  }

  const relatedPage = question?.relatedEntityTitle ? pages.find((p) => p.title === question.relatedEntityTitle) ?? null : null;

  return (
    <main className="flex-1 overflow-y-auto p-8">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Review queue</h2>
          <span className="text-sm text-zinc-500">
            {remaining > 0 ? `${remaining} question${remaining > 1 ? "s" : ""} pending` : "Nothing pending"}
          </span>
        </div>
        <p className="text-sm text-zinc-500">
          These are gaps and uncertainties the system flagged while processing your notes. Answering them raises your
          wiki&apos;s fidelity — the lowest-confidence entries come up first.
        </p>

        {lastResult && (
          <div
            className={`rounded-lg border px-4 py-2 text-sm ${
              lastResult.kind === "updated"
                ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200"
                : "border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300"
            }`}
          >
            {lastResult.kind === "updated"
              ? `✓ Updated ${lastResult.titles.map((t) => `"${t}"`).join(", ")}.`
              : lastResult.kind === "noted"
              ? "Noted — that answer didn't need a wiki update."
              : "Skipped."}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-2 text-sm text-red-700 dark:text-red-300">
            {error} — nothing has been written; try again.
          </div>
        )}

        {busy === "loading" ? (
          <p className="text-sm text-zinc-500">Loading next question…</p>
        ) : question ? (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-5 space-y-4">
            <div className="text-base font-medium">{question.question}</div>
            {question.context && <div className="text-xs text-zinc-500 italic">Why this is being asked: {question.context}</div>}

            {relatedPage && (
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 flex items-center gap-2 text-sm">
                <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_STYLES[relatedPage.status]?.dot ?? "bg-zinc-400"}`} />
                <span className="font-medium">{relatedPage.title}</span>
                <span className="text-xs text-zinc-500">
                  {STATUS_STYLES[relatedPage.status]?.label ?? relatedPage.status} · {relatedPage.confidence}% confidence
                </span>
                <div className="flex-1" />
                <button onClick={() => onOpenEntity(relatedPage)} className="text-xs text-blue-500 hover:underline">
                  View entry →
                </button>
              </div>
            )}

            {!plan ? (
              <>
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows={4}
                  placeholder="Answer in your own words — corrections, confirmations, or new details all help."
                  aria-label="Answer"
                  className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={skip}
                    disabled={busy === "applying"}
                    className="rounded border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-50"
                  >
                    Skip
                  </button>
                  <button
                    onClick={reviewChanges}
                    disabled={busy === "planning" || !answer.trim()}
                    className="rounded bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 px-4 py-1.5 text-sm font-medium disabled:opacity-50"
                  >
                    {busy === "planning" ? "Working out what changes…" : "Review changes"}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                {plan.generalNote && plan.edits.length === 0 && (
                  <div className="rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-500">
                    {plan.generalNote}
                  </div>
                )}

                {plan.edits.map((edit) => (
                  <EditCard
                    key={edit.entityId}
                    edit={edit}
                    accepted={editAccepted[edit.entityId] ?? true}
                    content={editContents[edit.entityId] ?? edit.newContent}
                    onToggleAccepted={() => setEditAccepted((s) => ({ ...s, [edit.entityId]: !s[edit.entityId] }))}
                    onContentChange={(v) => setEditContents((c) => ({ ...c, [edit.entityId]: v }))}
                    onRegenerate={(guidance) => regenerate(edit.entityId, guidance)}
                    regenerating={regeneratingId === edit.entityId}
                  />
                ))}

                {plan.newQuestions.length > 0 && (
                  <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 p-3 space-y-1.5">
                    <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                      This answer raises new follow-up questions — include them in the queue?
                    </div>
                    {plan.newQuestions.map((q, i) => (
                      <label key={i} className="flex items-start gap-2 text-xs">
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={includedQuestions.has(i)}
                          onChange={() =>
                            setIncludedQuestions((s) => {
                              const next = new Set(s);
                              next.has(i) ? next.delete(i) : next.add(i);
                              return next;
                            })
                          }
                        />
                        <span>{q}</span>
                      </label>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setPlan(null)}
                    disabled={busy === "applying"}
                    className="rounded border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    onClick={applyPlan}
                    disabled={busy === "applying"}
                    className="rounded bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 px-4 py-1.5 text-sm font-medium disabled:opacity-50"
                  >
                    {busy === "applying" ? "Applying…" : "Apply"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-5 text-sm text-emerald-800 dark:text-emerald-200">
            ✓ All caught up — no pending questions. New ones appear after ingestion runs, continuity scans, or when
            duplicates are flagged.
          </div>
        )}
      </div>
    </main>
  );
}
