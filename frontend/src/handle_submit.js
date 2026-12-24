import { useState } from "react";

export default function FileUpload(files) {
  const [fileList, setFileList] = useState(files ?? null);
  const [status, setStatus] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] ?? null;
    setFileList(selected);
    setStatus("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fileList) {
      setStatus("Please select a file first.");
      return;
    }

    const formData = new FormData();
    formData.append("document", fileList); // Field name the backend expects
    formData.append("title", fileList.name); // Optional extra text fields

    setIsUploading(true);
    try {
      const response = await fetch(`${"https://chunkwise-fsh6.onrender.com"  || "http://localhost:5000"}/api/chat`,  {
        method: "POST",
        body: formData,
        // Do NOT set Content-Type manually.
      });

      if (!response.ok) {
        throw new Error(`Upload failed (${response.status})`);
      }

      const data = await response.json();
      setStatus(`Uploaded: ${data.filename ?? fileList.name}`);
      setFileList(null);
    } catch (err) {
      setStatus(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} action="/api/upload" method="POST" encType="multipart/form-data">
      <input
        type="file"
        accept=".pdf,.doc,.docx,.png,.jpg"
        onChange={handleFileChange}
        name="document"
      />
      <button type="submit" disabled={!fileList || isUploading}>
        {isUploading ? "Uploading..." : "Upload"}
      </button>
      {status && <p>{status}</p>}
    </form>
  );
}
