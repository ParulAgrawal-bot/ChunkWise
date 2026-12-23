import fs from "fs/promises";
import { PDFParse } from "pdf-parse";
import { llm } from "../config/langchain.js";
import { methods, embedAll } from "./chunkingStrategies.js";
export { methods };

const clean = s => s.toLowerCase().replace(/\s+/g, " ").trim();
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

export async function extractText(filePath) {
  const parser = new PDFParse({ data: await fs.readFile(filePath) });
  try {
    const { text } = await parser.getText();
    if (!text.trim()) throw new Error("No text found in PDF");
    return text;
  } finally {
    await parser.destroy();
  }
}

export async function compare(filePath) {
  const text = await extractText(filePath);
  const res = await llm.invoke(`Write 10 questions about this document. Return only a JSON array of
{"question","evidence"}, where evidence is 3-8 consecutive words copied exactly from it.\n\n${text.slice(0, 60000)}`);
  const tests = JSON.parse(res.text.slice(res.text.indexOf("["), res.text.lastIndexOf("]") + 1))
    .filter(t => clean(text).includes(clean(t.evidence)));
  if (!tests.length) throw new Error("Could not create test questions. Try again.");

  const queries = await embedAll(tests.map(t => t.question));
  const results = [];
  for (const [method, splitter] of Object.entries(methods)) {
    console.log("Testing", method);
    const chunks = (await splitter.splitText(text)).filter(c => c.trim());
    const vectors = await embedAll(chunks);
    let hits = 0, mrr = 0, chars = 0;
    tests.forEach((t, q) => {
      const top = chunks.map((c, i) => ({ c, s: dot(queries[q], vectors[i]) }))
        .sort((a, b) => b.s - a.s).slice(0, 3);
      const rank = top.findIndex(x => clean(x.c).includes(clean(t.evidence))) + 1;
      if (rank) { hits++; mrr += 1 / rank; }
      chars += top.reduce((n, x) => n + x.c.length, 0);
    });
    results.push({ method, chunks: chunks.length, hitRate: hits / tests.length,
      mrr: mrr / tests.length, context: Math.round(chars / tests.length) });
  }
  return results.sort((a, b) => b.hitRate - a.hitRate || b.mrr - a.mrr || a.context - b.context);
}
