import mongoose from "mongoose";
import { embeddings, llm } from "../config/langchain.js";
import { DocumentChunk, ChatMessage } from "../models/Document.js";

export async function answerQuestion(question, documentId) {
  const queryVector = await embeddings.embedQuery(question);


const raw = await DocumentChunk.collection.findOne({
  documentId: { $in: [documentId, new mongoose.Types.ObjectId(documentId)] }
});
console.log({
  idType: typeof raw?.documentId,
  schemaType: DocumentChunk.schema.path("documentId").instance
});
  const chunks = await DocumentChunk.aggregate([
    {
      $vectorSearch: {
        index: "vector_index",
        path: "embedding",
        queryVector,
        numCandidates: 100,
        limit: 5,
        filter: { documentId: new mongoose.Types.ObjectId(documentId) }
      }
    },
    { $project: { _id: 0, text: 1, chunkIndex: 1, score: { $meta: "vectorSearchScore" } } }
  ]);

    let answer = "No matching content found.";

  if (chunks.length) {
    const context = chunks.map(c => c.text).join("\n---\n");
    const response = await llm.invoke([
      ["system", `Answer only from the context below. If the answer isn't there, say you don't know.\n\nContext:\n${context}`],
      ["human", question]
    ]);
    answer = response.text;
  }
  await ChatMessage.create({ documentId, question, answer, embedding: queryVector });

  return { answer, sources: chunks };
}
