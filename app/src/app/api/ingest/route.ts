import { runIngestion } from "@/lib/ingest";
import { operationResponse } from "@/lib/opStream";

export const maxDuration = 300;

export async function POST() {
  return operationResponse("ingest", (onLog) => runIngestion(onLog));
}
