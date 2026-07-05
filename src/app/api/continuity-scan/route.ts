import { runContinuityScan } from "@/lib/ingest";
import { operationResponse } from "@/lib/opStream";

export const maxDuration = 300;

export async function POST() {
  return operationResponse("continuity-scan", (onLog) => runContinuityScan(onLog));
}
