import { useState } from "react";
import DropFileInput from "./DropFileInput.js";

const API = `${"https://chunkwise-fsh6.onrender.com" || "http://localhost:5000"}/api`;
const MAX_PDF_SIZE = 5 * 1024 * 1024;

export default function ChunkPicker({ onReady }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState("");
  const [activeMethod, setActiveMethod] = useState("");

  async function send(url, options, message) {
    setBusy(true);
    setStatus(message);
    try {
      const res = await fetch(`${API}${url}`, { method: "POST", ...options });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      return json;
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function onFileChange([file]) {
    setData(null);
    setMethod("");
    setActiveMethod("");
    onReady("");
    if (file.size > MAX_PDF_SIZE) {
      setStatus("PDF must be 5 MB or smaller.");
      return;
    }
    const body = new FormData();
    body.append("document", file);
    const json = await send("/compare", { body }, "Comparing strategies. This can take a few minutes.");
    if (json) {
      setData(json);
      setMethod(json.results[0]?.method || "");
      setStatus("Choose a strategy.");
    }
  }

  async function choose(method) {
    onReady("");
    setActiveMethod("");
    const json = await send("/ingest", {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileId: data.fileId, method })
    }, "Saving chunks...");
    if (json) {
      onReady(json.documentId);
      setActiveMethod(method);
      setStatus(`Ready to chat using ${method} chunking.`);
    }
  }

  return (
    <div className="upload-panel">
      <label htmlFor="pdf-attachment">Attach PDF (max 5 MB)</label>
      <DropFileInput onFileChange={onFileChange} disabled={busy} />
      <p className="upload-status" role="status">{status}</p>
      {data && (
        <section className="evaluation">
          <h3>Chunking strategy</h3>
          <div className="strategy-control">
            <select aria-label="Chunking strategy" value={method} disabled={busy}
              onChange={e => setMethod(e.target.value)}>
              {data.results.map(r => <option key={r.method} value={r.method}>{r.method}</option>)}
            </select>
            <button type="button" disabled={busy || !method || method === activeMethod}
              onClick={() => choose(method)}>Apply strategy</button>
          </div>
          <h3>Evaluation matrix</h3>
          <div className="table-scroll">
            <table className="evaluation-table">
              <thead>
                <tr><th>Strategy</th><th>Chunks</th><th>Hit@3</th><th>MRR</th><th>Context (chars)</th></tr>
              </thead>
              <tbody>
                {data.results.map((r, i) => (
                  <tr key={r.method} className={r.method === method ? "selected-strategy" : ""}>
                    <td>{r.method}{i === 0 && <small className="recommended">Best score</small>}</td>
                    <td>{r.chunks}</td><td>{r.hitRate.toFixed(2)}</td><td>{r.mrr.toFixed(2)}</td><td>{r.context}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="metric-note">Hit@3 measures evidence found in the top three results. MRR measures its rank. Higher is better for both. Context is the average number of retrieved characters.</p>
        </section>
      )}
    </div>
  );
}
