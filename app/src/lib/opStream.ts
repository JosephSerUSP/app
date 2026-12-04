import { errMsg } from "./errmsg";
import { NextResponse } from "next/server";
import { tryAcquireOperation, getActiveOperation, IngestLogEntry } from "./ingest";

// Shared plumbing for the long-running maintenance endpoints (ingest, reclassify, backfill,
// continuity scan): acquires the single-operation lock, streams NDJSON log events, and always
// releases the lock — even if the runner throws or the client disconnects mid-stream.
export function operationResponse(
  name: string,
  runner: (onLog: (e: IngestLogEntry) => void) => Promise<unknown>
): Response {
  const release = tryAcquireOperation(name);
  if (!release) {
    return NextResponse.json(
      { error: `"${getActiveOperation()}" is already running — wait for it to finish before starting another operation.` },
      { status: 409 }
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const onLog = (e: IngestLogEntry) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
        } catch {
          // Client disconnected — keep running to completion so the work isn't half-done,
          // but stop trying to stream.
        }
      };
      try {
        await runner(onLog);
      } catch (err) {
        onLog({ file: name, status: "error", detail: errMsg(err) });
      } finally {
        release();
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" },
  });
}
