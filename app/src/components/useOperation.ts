"use client";

import { errMsg } from "@/lib/errmsg";
import { useState } from "react";

export type OpEvent = { file: string; status: string; detail?: string; phase?: string; current?: number; total?: number };

// One shared hook for every long-running NDJSON-streaming operation (ingest, reclassify,
// backfill, continuity scan) — replaces four copy-pasted reader loops. Only one operation can
// run at a time; the server enforces the same rule with a 409.
export function useOperation() {
  const [running, setRunning] = useState<string | null>(null);
  const [operationName, setOperationName] = useState<string | null>(null);
  const [events, setEvents] = useState<OpEvent[]>([]);
  const [showPanel, setShowPanel] = useState(false);

  async function run(name: string, url: string, onEvent?: (e: OpEvent) => void, body?: unknown) {
    if (running) return;
    setRunning(name);
    setOperationName(name);
    setEvents([]);
    setShowPanel(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        ...(body !== undefined
          ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
          : {}),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Request failed (${res.status})`);
      }
      if (!res.body) throw new Error("No response stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line) as OpEvent;
          setEvents((prev) => [...prev, e]);
          onEvent?.(e);
        }
      }
    } catch (err) {
      setEvents((prev) => [...prev, { file: name, status: "error", detail: errMsg(err) }]);
    } finally {
      setRunning(null);
    }
  }

  return { running, operationName, events, showPanel, setShowPanel, run };
}
