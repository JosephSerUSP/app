import { errMsg } from "@/lib/errmsg";
import { NextResponse } from "next/server";
import { allChunks, getEntityById } from "@/lib/db";
import { embedText, cosineSimilarity } from "@/lib/embeddings";
import { chatAnswer, ChatSettings, DEFAULT_CHAT_SETTINGS } from "@/lib/llm";

export type ChatSourceEvent = { id: string | null; title: string; type?: string; status?: string; snippet: string };

// Streams the RAG pipeline's stages as NDJSON so the user watches the system think instead of
// staring at a generic spinner: searching → found (with the actual entries being consulted) →
// generating → answer. Errors arrive as a stage too, so mid-stream failures are never silent.
export type ChatStageEvent =
  | { stage: "searching" }
  | { stage: "found"; sources: ChatSourceEvent[]; count: number }
  | { stage: "generating" }
  | { stage: "answer"; answer: string; sources: ChatSourceEvent[]; citations: ChatSourceEvent[] }
  | { stage: "error"; error: string };

const SNIPPET_LENGTH = 220;

type HistoryMessage = { role: "user" | "assistant"; text: string };

export async function POST(req: Request) {
  const { question, settings, history } = (await req.json()) as {
    question: string;
    settings?: Partial<ChatSettings>;
    history?: HistoryMessage[];
  };
  if (!question || typeof question !== "string") {
    return NextResponse.json({ error: "Missing question" }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: ChatStageEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        send({ stage: "searching" });

        // A bare follow-up ("you sure?", "what?") carries almost no embeddable content on its
        // own and will retrieve whatever's semantically closest to those words, not to the
        // actual topic under discussion — folding in the last couple of turns keeps retrieval
        // anchored to the conversation instead of drifting to unrelated entries.
        const recentContext = (history ?? [])
          .slice(-4)
          .map((h) => h.text)
          .join("\n");
        const embeddingInput = recentContext ? `${recentContext}\n${question}` : question;

        const queryEmbedding = await embedText(embeddingInput);
        const chunks = allChunks();

        const ranked = chunks
          .map((c) => ({ ...c, score: cosineSimilarity(queryEmbedding, c.embedding) }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 8);

        const withEntities = ranked.map((r) => {
          const entity = r.entity_id ? getEntityById(r.entity_id) : undefined;
          return { text: r.text, source: entity?.title ?? r.source_file, status: entity?.status };
        });

        // One entry per ranked chunk, in the SAME order fed to chatAnswer — index i here is
        // exactly what the model means by citation "[i+1]" in its reply. This is what lets an
        // inline [n] marker be hoverable/clickable against the specific passage it cites, not
        // just the entity in general.
        const citations: ChatSourceEvent[] = ranked.map((r) => {
          const entity = r.entity_id ? getEntityById(r.entity_id) : undefined;
          return {
            id: entity?.id ?? null,
            title: entity?.title ?? r.source_file,
            type: entity?.type,
            status: entity?.status,
            snippet: r.text.length > SNIPPET_LENGTH ? r.text.slice(0, SNIPPET_LENGTH).trim() + "…" : r.text.trim(),
          };
        });

        // Deduped by entity, for the "Sources:" footer summary (a citation-numbers list would be
        // redundant there since the inline markers already do that job).
        const seen = new Set<string>();
        const sources: ChatSourceEvent[] = [];
        for (const c of citations) {
          const key = c.id ?? c.title;
          if (seen.has(key)) continue;
          seen.add(key);
          sources.push(c);
        }

        send({ stage: "found", sources, count: ranked.length });
        send({ stage: "generating" });

        const answer = await chatAnswer(question, withEntities, { ...DEFAULT_CHAT_SETTINGS, ...settings }, history ?? []);
        send({ stage: "answer", answer, sources, citations });
      } catch (err) {
        send({ stage: "error", error: errMsg(err) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" },
  });
}
