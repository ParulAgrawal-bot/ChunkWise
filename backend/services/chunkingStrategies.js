import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { embeddings } from "../config/langchain.js";

const MAX = 1000;
const recursive = new RecursiveCharacterTextSplitter({ chunkSize: MAX, chunkOverlap: 150 });

const toSentences = t => t.split(/(?<=[.!?])\s+/).filter(s => s.trim());

// merge small pieces up to MAX, and split oversized ones
async function pack(pieces) {
  const out = [];
  let current = "";
  for (const piece of pieces) {
    if (current && current.length + piece.length > MAX) { out.push(current); current = ""; }
    if (piece.length > MAX) out.push(...await recursive.splitText(piece));
    else current += (current ? "\n" : "") + piece;
  }
  if (current) out.push(current);
  return out;
}

// 1. Fixed size: cuts every N characters, even mid-word
const fixed = async text => {
  const out = [];
  for (let i = 0; i < text.length; i += MAX - 150) out.push(text.slice(i, i + MAX));
  return out;
};

// 2. Sentence window: 5 sentences with 1 overlapping
const sentenceWindow = async text => {
  const s = toSentences(text), out = [];
  for (let i = 0; i < s.length; i += 4) out.push(s.slice(i, i + 5).join(" "));
  return out;
};

// 3. Paragraph: keeps paragraphs together
const paragraph = text => pack(text.split(/\n\s*\n/).filter(p => p.trim()));

// 4. Heading based: new chunk at lines that look like headings
const heading = async text => {
  const sections = text.split(/\n(?=(?:\d+(?:\.\d+)*\.?\s+[A-Z]|[A-Z][A-Z &]{4,}\n))/);
  const out = [];
  for (const section of sections) out.push(...await recursive.splitText(section));
  return out;
};

// 5. Semantic: new chunk where the topic changes
const semantic = async text => {
  const s = toSentences(text);
  if (s.length < 3) return pack(s);
  const v = await embeddings.embedDocuments(s);
  if (v.some(x => !x.length)) throw new Error("Embedding failed");
  const sims = v.slice(1).map((x, i) => x.reduce((sum, n, j) => sum + n * v[i][j], 0));
  const threshold = [...sims].sort((a, b) => a - b)[Math.floor(sims.length * 0.15)];
  const groups = [s[0]];
  sims.forEach((sim, i) => {
    if (sim <= threshold) groups.push(s[i + 1]);
    else groups[groups.length - 1] += " " + s[i + 1];
  });
  const out = [];
  for (const g of groups) out.push(...await recursive.splitText(g));
  return out;
};
export async function embedAll(texts) {
  const out = [];
  for (let i = 0; i < texts.length; i += 20) {
    const batch = texts.slice(i, i + 20);
    for (let attempt = 1; ; attempt++) {
      const v = await embeddings.embedDocuments(batch);
      if (v.length === batch.length && v.every(x => x.length)) { out.push(...v); break; }
      if (attempt === 4) {
        await embeddings.embedQuery(batch[0]); // shows the real API error
        throw new Error("Embedding failed. Check your Gemini quota.");
      }
      await new Promise(r => setTimeout(r, attempt * 20000));
    }
  }
  return out;
}
export const methods = {
  fixed: { splitText: fixed },
  recursive,                      // 6. paragraphs, then lines, then words
  sentence: { splitText: sentenceWindow },
  paragraph: { splitText: paragraph },
  heading: { splitText: heading },
  semantic: { splitText: semantic }
};
