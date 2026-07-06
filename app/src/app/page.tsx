"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, ChatSettings, ChatSource, FocusedEntity, Page, View } from "@/components/types";
import { DEFAULT_CHAT_SETTINGS } from "@/components/types";
import { TopBar } from "@/components/TopBar";
import { ChatView, ThinkingState } from "@/components/ChatView";
import { CaptureView } from "@/components/CaptureView";
import { ReviewView } from "@/components/ReviewView";
import { WikiView } from "@/components/WikiView";
import { OperationPanel } from "@/components/OperationPanel";
import { useOperation } from "@/components/useOperation";

const CHAT_STORAGE_KEY = "sb-chat";
const SETTINGS_STORAGE_KEY = "sb-chat-settings";

export default function Home() {
  const [view, setView] = useState<View>("chat");
  const [pages, setPages] = useState<Page[]>([]);
  const [selectedPage, setSelectedPage] = useState<Page | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [thinking, setThinking] = useState<ThinkingState>(null);
  const [remainingQuestions, setRemainingQuestions] = useState(0);
  const [focusedEntity, setFocusedEntity] = useState<FocusedEntity | null>(null);
  const [chatSettings, setChatSettingsState] = useState<ChatSettings>(DEFAULT_CHAT_SETTINGS);
  const [restored, setRestored] = useState(false);

  // Persisted across sessions (unlike the chat transcript itself) since these are standing
  // preferences about how the assistant should behave, not conversation state.
  function setChatSettings(s: ChatSettings) {
    setChatSettingsState(s);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(s));
    } catch {}
  }
  const scrollRef = useRef<HTMLDivElement>(null);

  const op = useOperation();

  async function refreshPages() {
    const res = await fetch("/api/pages");
    const data = await res.json();
    setPages(data.pages ?? []);
    setSelectedPage((prev) => (prev ? (data.pages ?? []).find((p: Page) => p.id === prev.id) ?? null : null));
  }

  async function refreshRemainingCount() {
    const res = await fetch("/api/interview/next");
    const data = await res.json();
    setRemainingQuestions(data.remaining ?? 0);
  }

  useEffect(() => {
    refreshPages();
    refreshRemainingCount();
    // Restore the conversation after a refresh — losing an entire chat session to F5 is the
    // kind of trust-destroying accident a knowledge tool can't afford.
    try {
      const saved = sessionStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setMessages(parsed.messages ?? []);
        setFocusedEntity(parsed.focusedEntity ?? null);
      }
      const savedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (savedSettings) setChatSettingsState({ ...DEFAULT_CHAT_SETTINGS, ...JSON.parse(savedSettings) });
    } catch {}
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify({ messages, focusedEntity }));
    } catch {}
  }, [messages, focusedEntity, restored]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, thinking]);

  function enterFocusedChat(page: Page) {
    setFocusedEntity({ id: page.id, title: page.title });
    setMessages([{ role: "assistant", text: `Let's talk about "${page.title}". What would you like to add, fix, or clarify?` }]);
    setView("chat");
  }

  function exitFocusedChat() {
    setFocusedEntity(null);
    setMessages([]);
  }

  function clearChat() {
    setMessages(focusedEntity ? [{ role: "assistant", text: `Let's talk about "${focusedEntity.title}". What would you like to add, fix, or clarify?` }] : []);
  }

  function openEntity(page: Page) {
    setSelectedPage(page);
    setView("wiki");
  }

  function openSource(source: ChatSource) {
    if (!source.id) return;
    const page = pages.find((p) => p.id === source.id);
    if (page) openEntity(page);
  }

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    setLoading(true);

    if (focusedEntity) {
      const history = messages.map((m) => ({ role: m.role, text: m.text }));
      setMessages((m) => [...m, { role: "user", text }]);
      setThinking({ label: `Thinking about "${focusedEntity.title}"…` });
      try {
        const res = await fetch("/api/entities/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entityId: focusedEntity.id, message: text, history }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Request failed");
        setMessages((m) => [...m, { role: "assistant", text: data.reply }]);
        if (data.updatedEntity) {
          setMessages((m) => [
            ...m,
            {
              role: "assistant",
              text: `Updated "${data.updatedEntity.title}" — status: ${data.updatedEntity.status}, confidence: ${data.updatedEntity.confidence}%.`,
              kind: "update-ack",
            },
          ]);
          refreshPages();
        }
      } catch (err: any) {
        setMessages((m) => [...m, { role: "assistant", text: `Something went wrong: ${err?.message ?? String(err)}`, kind: "error" }]);
      } finally {
        setThinking(null);
        setLoading(false);
      }
      return;
    }

    // General chat streams its RAG stages so the user can watch the retrieval happen. History
    // is sent so short follow-ups ("you sure?", "what?") are understood as continuations of the
    // conversation rather than fresh standalone lookups.
    const chatHistory = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((m) => [...m, { role: "user", text }]);
    setThinking({ label: "Searching your wiki…" });
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, settings: chatSettings, history: chatHistory }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Request failed (${res.status})`);
      }
      if (!res.body) throw new Error("No response stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answered = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line);
          if (e.stage === "searching") setThinking({ label: "Searching your wiki…" });
          else if (e.stage === "found") setThinking({ label: `Found ${e.count} relevant passages`, sources: e.sources });
          else if (e.stage === "generating") setThinking((t) => ({ label: "Writing an answer…", sources: t?.sources }));
          else if (e.stage === "answer") {
            answered = true;
            setMessages((m) => [...m, { role: "assistant", text: e.answer, sources: e.sources, citations: e.citations }]);
          } else if (e.stage === "error") throw new Error(e.error);
        }
      }
      if (!answered) throw new Error("The response ended before an answer arrived");
    } catch (err: any) {
      setMessages((m) => [...m, { role: "assistant", text: `Something went wrong: ${err?.message ?? String(err)}`, kind: "error" }]);
    } finally {
      setThinking(null);
      setLoading(false);
    }
  }

  function runOperation(name: string, url: string) {
    op.run(name, url, (e) => {
      if (e.status === "done") {
        refreshPages();
        refreshRemainingCount();
      }
    });
  }

  function runCapture(name: string, url: string, body?: unknown) {
    op.run(
      name,
      url,
      (e) => {
        if (e.status === "done") {
          refreshPages();
          refreshRemainingCount();
        }
      },
      body
    );
  }

  function runReset() {
    setSelectedPage(null);
    op.run(
      "reset",
      "/api/wiki/reset",
      (e) => {
        if (e.status === "done") {
          refreshPages();
          refreshRemainingCount();
        }
      },
      { confirm: true }
    );
  }

  return (
    <div className="flex h-screen w-full flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <TopBar
          view={view}
          setView={setView}
          running={op.running}
          onRun={runOperation}
          onReset={runReset}
          pageCount={pages.length}
          pendingCount={remainingQuestions}
          hasEvents={op.events.length > 0}
          showPanel={op.showPanel}
          setShowPanel={op.setShowPanel}
        />
        {op.showPanel && op.events.length > 0 && (
          <OperationPanel events={op.events} running={!!op.running} onClose={() => op.setShowPanel(false)} />
        )}
      </div>
      <div className="flex flex-1 min-h-0">
        {view === "chat" ? (
          <ChatView
            messages={messages}
            input={input}
            setInput={setInput}
            sendMessage={sendMessage}
            loading={loading}
            thinking={thinking}
            scrollRef={scrollRef}
            focusedEntity={focusedEntity}
            exitFocusedChat={exitFocusedChat}
            clearChat={clearChat}
            settings={chatSettings}
            setSettings={setChatSettings}
            onOpenSource={openSource}
          />
        ) : view === "capture" ? (
          <CaptureView running={op.running} events={op.events} onRun={runCapture} onGoToReview={() => setView("review")} />
        ) : view === "review" ? (
          <ReviewView
            pages={pages}
            remaining={remainingQuestions}
            onAnswered={() => {
              refreshPages();
              refreshRemainingCount();
            }}
            onOpenEntity={openEntity}
          />
        ) : (
          <WikiView
            pages={pages}
            selectedPage={selectedPage}
            setSelectedPage={setSelectedPage}
            onRefresh={refreshPages}
            onEnterFocusedChat={enterFocusedChat}
          />
        )}
      </div>
    </div>
  );
}
