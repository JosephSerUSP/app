import { errMsg } from "@/lib/errmsg";
import { NextResponse } from "next/server";
import { mergeEntities, applyMerge, MergePlan } from "@/lib/merge";

// Accepts either a previously previewed plan (applied as-is, no further LLM calls) or just the
// two ids (plans and applies in one shot, kept for programmatic use).
export async function POST(req: Request) {
  const { sourceId, targetId, plan } = (await req.json()) as { sourceId?: string; targetId?: string; plan?: MergePlan };
  try {
    if (plan) {
      if (!plan.sourceId || !plan.targetId || typeof plan.mergedContent !== "string") {
        return NextResponse.json({ error: "Invalid merge plan" }, { status: 400 });
      }
      const keptId = await applyMerge(plan);
      return NextResponse.json({ ok: true, keptId });
    }
    if (!sourceId || !targetId) return NextResponse.json({ error: "Missing sourceId or targetId" }, { status: 400 });
    const keptId = await mergeEntities(sourceId, targetId);
    return NextResponse.json({ ok: true, keptId });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 400 });
  }
}
