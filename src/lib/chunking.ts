export function chunkText(text: string, maxChars = 1500, overlap = 200): string[] {
  const clean = text.replace(/\r\n/g, "\n");
  if (clean.length <= maxChars) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + maxChars, clean.length);
    if (end < clean.length) {
      const lastBreak = clean.lastIndexOf("\n\n", end);
      if (lastBreak > start + maxChars * 0.5) end = lastBreak;
    }
    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = end - overlap;
  }
  return chunks.filter((c) => c.length > 0);
}
