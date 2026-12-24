import { useState } from "react";

export default function Chat({ documentId }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setAnswer("");
    try {
      const res = await fetch(`${"https://chunkwise-fsh6.onrender.com"  || "http://localhost:5000"}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, documentId })
      });
      const data = await res.json();
      setAnswer(res.ok ? data.answer : data.error);
    } catch {
      setAnswer("Could not reach the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about your PDF" />
      <button disabled={loading || !documentId || !question.trim()}>
        {loading ? "Thinking..." : "Ask"}
      </button>
      <p aria-live="polite">{answer}</p>
    </form>
  );
}
