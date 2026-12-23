import { embeddings } from "../config/langchain.js";
import { DocumentChunk } from "../models/Document.js";

export async function embedAndStoreChunks(documentId, chunks, batchSize = 50) {
  const texts = chunks.filter(t => t.trim());

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const vectors = await embeddings.embedDocuments(batch);

    if (vectors.length !== batch.length || vectors.some(v => !v.length)) {
      throw new Error("Embedding failed for some chunks");
    }

    await DocumentChunk.insertMany(batch.map((text, j) => ({
      documentId,
      chunkIndex: i + j,
      text,
      embedding: vectors[j]
    })));
  }

  return texts.length;
}