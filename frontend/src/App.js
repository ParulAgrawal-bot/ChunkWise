//App.js
import { useState } from 'react';
import './App.css';
import ChunkPicker from './ChunkPicker.js';
import Chat from './chat.js';

function App() {
    const [documentId, setDocumentId] = useState('');

    return (
        <div className="studio">
            <header className="studio-bar">
                <div className="studio-brand">
                    <span className="brand-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h5" />
                        </svg>
                    </span>
                    <span>Document Studio</span>
                </div>
                <span className="workspace-tag">PDF workspace</span>
            </header>
            <main className="box">
                <div className="page-intro">
                    <div className="eyebrow"><span /> DOCUMENT WORKSPACE</div>
                    <h1>Read, search, and ask.</h1>
                    <p>Upload a PDF and explore its contents through questions.</p>
                </div>
                <div className="workspace-panels">
                    <section className="workspace-card chat-panel">
                        <div className="card-heading">
                            <span className="card-number">01</span>
                            <div><h2>Document chat</h2><p>Attach a PDF, pick a chunking strategy, then ask.</p></div>
                        </div>
                        <ChunkPicker onReady={setDocumentId} />
                        <Chat key={documentId} documentId={documentId} />
                    </section>
                </div>
            </main>
        </div>
    );
}

export default App;
