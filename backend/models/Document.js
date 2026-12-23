import mongoose from 'mongoose';

const documentChunkSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true
  },
  text: {
    type: String,
    required: true
  },
  chunkIndex: {
    type: Number,
    required: true
  },
  embedding: {
    type: [Number],
    required: false // We'll store embeddings in ChromaDB
  }
});

const documentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  filename: {
    type: String,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  metadata: {
    type: Map,
    of: String,
    default: new Map()
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

documentSchema.index({ content: 'text' });
const chatMessageSchema = new mongoose.Schema({
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  question: { type: String, required: true },
  answer: { type: String, required: true },
  embedding: { type: [Number], required: true }
}, { timestamps: true });

const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
const Document = mongoose.model('Document', documentSchema);
const DocumentChunk = mongoose.model('DocumentChunk', documentChunkSchema);
export{
  Document,
  DocumentChunk,
  ChatMessage
};

