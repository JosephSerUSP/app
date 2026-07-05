"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import type { ChatMessage, ChatSettings, ChatSource, FocusedEntity } from "./types";
import { DEFAULT_CHAT_SETTINGS, STATUS_STYLES, TYPE_LABELS } from "./types";

export type ThinkingState = { label: string; sources?: ChatSource[] } | null;

// A source chip with a hovering legend: what entry it is, its type/fidelity, and the actual
// retrieved passage that made it relevant — a bare name (or a bare "[5]") told you nothing about
// why the model cited it or whether it's worth following. Clicking jumps straight to the entry
// in the Wiki view. Two visual variants share the same hover card: "chip" for the footer's named
// source list, "citation" for an inline [n] marker in the reply text itself.
function SourceChip({
  source,
  onOpen,
  variant = "chip",
  label,
}: {
  source: ChatSource;
  onOpen?: (s: ChatSource) => void;
  variant?: "chip" | "citation";
  label?: string;
}) {
  const [hover, setHover] = useState(false);
  const openable = !!source.id && !!onOpen;

  const trigger =
    variant === "citation" ? (
      <sup
        role={openable ? "button" : undefined}
        tabIndex={openable ? 0 : undefined}
        onClick={openable ? () => onOpen!(source) : undefined}
        onKeyDown={openable ? (e) => e.key === "Enter" && onOpen!(source) : undefined}
        className={`text-[0.7em] font-medium not-italic mx-px ${
          openable ? "cursor-pointer text-blue-500 hover:text-blue-600" : "text-zinc-400"
        }`}
      >
        [{label}]
      </sup>
    ) : openable ? (
      <button
        onClick={() => onOpen!(source)}
        className="underline decoration-dotted decoration-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
      >
        {source.title}
      </button>
    ) : (
      <span className="decoration-dotted">{source.title}</span>
    );

  return (
    <span className="relative inline-block" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {trigger}
      {hover && (
        <div className="absolute z-30 bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-64 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-lg p-2.5 text-xs text-left normal-case not-italic font-normal">
          <div className="flex items-center gap-1.5 mb-1">
            {source.status && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_STYLES[source.status]?.dot ?? "bg-zinc-400"}`} />}
            <span className="font-semibold text-zinc-700 dark:text-zinc-200">{source.title}</span>
          </div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-400 mb-1.5">
            {source.type ? TYPE_LABELS[source.type] ?? source.type : "Source file"}
            {source.status && ` · ${STATUS_STYLES[source.status]?.label ?? source.status}`}
          </div>
          <p className="text-zinc-500 dark:text-zinc-400 leading-snug">&ldquo;{source.snippet}&rdquo;</p>
          {openable && <div className="mt-1.5 text-[10px] text-blue-500">Click to open →</div>}
        </div>
      )}
    </span>
  );
}

// Rewrites "[1]" / "[1, 2]" citation groups into individual markdown links with a fake "cite:n"
// href, one per number — react-markdown then parses these as normal links, and the custom `a`
// renderer below swaps each one for a hoverable SourceChip. Only matches all-digit bracket
// groups, so it can't misfire on ordinary bracketed text.
function linkifyCitations(text: string): string {
  return text.replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, (_match, nums: string) =>
    nums
      .split(",")
      .map((n) => `[[${n.trim()}]](cite:${n.trim()})`)
      .join("")
  );
}

// react-markdown strips any href whose scheme isn't in its safe-list (http/https/mailto/etc),
// replacing it with "" — which silently ate our "cite:n" links until this was added. Only
// widens the allow-list for our own synthetic scheme; everything else still goes through the
// default-equivalent allow-list.
const ALLOWED_URL_PROTOCOLS = /^(https?|mailto|tel):/i;
export function chatUrlTransform(url: string): string {
  if (url.startsWith("cite:")) return url;
  if (ALLOWED_URL_PROTOCOLS.test(url) || url.startsWith("#") || url.startsWith("/")) return url;
  return "";
}

function makeCitationLinkRenderer(citations: ChatSource[] | undefined, onOpen?: (s: ChatSource) => void) {
  return function CitationLink({ href, children }: { href?: string; children?: React.ReactNode }) {
    const match = href?.match(/^cite:(\d+)$/);
    if (!match) {
      return (
        <a href={href} target="_blank" rel="noreferrer" className="underline">
          {children}
        </a>
      );
    }
    const source = citations?.[Number(match[1]) - 1];
    if (!source) return <sup className="text-[0.7em] text-zinc-400 mx-px">[{match[1]}]</sup>;
    return <SourceChip source={source} onOpen={onOpen} variant="citation" label={match[1]} />;
  };
}

type SliderDef = {
  key: keyof ChatSettings;
  label: string;
  low: string;
  high: string;
  hint: string;
};

const SLIDERS: SliderDef[] = [
  {
    key: "proactivity",
    label: "Proactivity",
    low: "Answer only",
    high: "Drives conversation",
    hint: "How much the assistant volunteers connections and follow-up questions vs. just answering what was asked.",
  },
  {
    key: "verbosity",
    label: "Length",
    low: "Terse",
    high: "Exhaustive",
    hint: "How much detail and elaboration replies include.",
  },
  {
    key: "speculation",
    label: "Speculation",
    low: "Strictly cited",
    high: "Freely creative",
    hint: "How willing the assistant is to synthesize, speculate, and brainstorm beyond what's directly documented.",
  },
  {
    key: "formality",
    label: "Tone",
    low: "Casual",
    high: "Formal",
    hint: "How casual vs. professional the assistant's register is.",
  },
];

function SettingsSlider({ def, value, onChange }: { def: SliderDef; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-medium" title={def.hint}>
          {def.label}
        </span>
        <span className="text-zinc-400">{value}</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={def.label}
        className="w-full accent-blue-500"
      />
      <div className="flex items-center justify-between text-[10px] text-zinc-400 -mt-1">
        <span>{def.low}</span>
        <span>{def.high}</span>
      </div>
    </div>
  );
}

export function ChatView({
  messages,
  input,
  setInput,
  sendMessage,
  loading,
  thinking,
  scrollRef,
  focusedEntity,
  exitFocusedChat,
  clearChat,
  settings,
  setSettings,
  onOpenSource,
}: {
  messages: ChatMessage[];
  input: string;
  setInput: (s: string) => void;
  sendMessage: () => void;
  loading: boolean;
  thinking: ThinkingState;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  focusedEntity: FocusedEntity | null;
  exitFocusedChat: () => void;
  clearChat: () => void;
  settings: ChatSettings;
  setSettings: (s: ChatSettings) => void;
  onOpenSource?: (s: ChatSource) => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <main className="flex-1 flex flex-col min-w-0">
      <div className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between px-4 py-2 text-sm">
          <span className="text-zinc-500">
            {focusedEntity
              ? `Focused on "${focusedEntity.title}" — your messages here can update its wiki page.`
              : "Ask about your projects — answers are grounded in your wiki."}
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSettingsOpen(!settingsOpen)}
              className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
              aria-expanded={settingsOpen}
            >
              ⚙ Conversation settings {settingsOpen ? "▴" : "▾"}
            </button>
            {messages.length > 0 && (
              <button onClick={clearChat} className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300">
                Clear
              </button>
            )}
            {focusedEntity && (
              <button
                onClick={exitFocusedChat}
                className="rounded-full px-3 py-1 text-xs font-medium bg-blue-500 text-white hover:bg-blue-600"
              >
                Exit focus
              </button>
            )}
          </div>
        </div>
        {settingsOpen && (
          <div className="px-4 pb-4">
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 max-w-xl">
              {SLIDERS.map((def) => (
                <SettingsSlider
                  key={def.key}
                  def={def}
                  value={settings[def.key]}
                  onChange={(v) => setSettings({ ...settings, [def.key]: v })}
                />
              ))}
            </div>
            <button
              onClick={() => setSettings(DEFAULT_CHAT_SETTINGS)}
              className="mt-2 text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 underline"
            >
              Reset to defaults
            </button>
          </div>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <p className="text-sm text-zinc-500">
            Ask about your projects, e.g. &quot;What Trickster-type characters have I designed?&quot;
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`max-w-2xl ${m.role === "user" ? "ml-auto text-right" : ""}`}>
            <div
              className={`inline-block rounded-lg px-4 py-2 text-sm text-left ${
                m.role === "user"
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 whitespace-pre-wrap"
                  : m.kind === "update-ack"
                  ? "bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-800"
                  : m.kind === "error"
                  ? "bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-800"
                  : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
              }`}
            >
              {m.role === "assistant" ? (
                <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-headings:mt-2 prose-headings:mb-1">
                  <ReactMarkdown urlTransform={chatUrlTransform} components={{ a: makeCitationLinkRenderer(m.citations, onOpenSource) }}>
                    {linkifyCitations(m.text)}
                  </ReactMarkdown>
                </div>
              ) : (
                m.text
              )}
            </div>
            {m.subtext && <div className="text-xs text-zinc-500 mt-1 italic">{m.subtext}</div>}
            {/* Only shown when the reply actually cites something ([1], [2]...) — otherwise this
                turn wasn't really a wiki lookup, and listing retrieved-but-unused entries as
                "Sources" is just noise (e.g. under a plain conversational reply). Each chip
                carries its own hover legend and jumps to the entry on click. */}
            {m.sources && m.sources.length > 0 && /\[\d+\]/.test(m.text) && (
              <div className="text-xs text-zinc-500 mt-1 flex flex-wrap items-center gap-x-1">
                <span>Sources:</span>
                {m.sources.map((s, si) => (
                  <span key={s.id ?? s.title}>
                    <SourceChip source={s} onOpen={onOpenSource} />
                    {si < m.sources!.length - 1 && ","}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {thinking && (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <span className="inline-block w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span>{thinking.label}</span>
            {thinking.sources && thinking.sources.length > 0 && (
              <span className="text-xs text-zinc-400">
                — consulting {thinking.sources.slice(0, 5).map((s) => s.title).join(", ")}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="border-t border-zinc-200 dark:border-zinc-800 p-4 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder={focusedEntity ? `Say something about "${focusedEntity.title}"…` : "Ask your second brain…"}
          aria-label="Chat message"
          className="flex-1 rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm"
        />
        <button
          onClick={sendMessage}
          disabled={loading}
          className="rounded bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </main>
  );
}
