import "dotenv/config";
import fs from "fs/promises";
import { PDFParse } from "pdf-parse";
import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const llm = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash",
  apiKey: process.env.GOOGLE_API_KEY
});

const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001",
  apiKey: process.env.GOOGLE_API_KEY
});

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200
});

const createDocumentChunks = async (filePath) => {
  const parser = new PDFParse({ data: await fs.readFile(filePath) });
  try {
    const { text } = await parser.getText();
    return await textSplitter.splitText(text);
  } finally {
    await parser.destroy();
  }
};

export { llm, embeddings, createDocumentChunks };