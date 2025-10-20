import React, { useEffect, useState } from 'react';
import axios from 'axios';

export default function App() {
  const [q, setQ] = useState('');
  const [emails, setEmails] = useState([]);
  const [account, setAccount] = useState('');
  const [folder, setFolder] = useState('');
  const [selected, setSelected] = useState(null);
  const [suggest, setSuggest] = useState('');

  async function search() {
    const params = { q };
    if (account) params.accountId = account;
    if (folder) params.folder = folder;
    const res = await axios.get('/api/emails', { params });
    setEmails(res.data);
  }

  useEffect(() => { search(); }, []);

  async function getSuggestion() {
    if (!selected) return;
    const res = await axios.post('/api/suggest', { body: selected.body });
    setSuggest(res.data.reply);
  }

  return (
    <div className="container">
      <h2>Onebox — Email Search</h2>
      <div className="controls">
        <input className="input" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} />
        <input className="input" placeholder="Account ID" value={account} onChange={e => setAccount(e.target.value)} />
        <input className="input" placeholder="Folder" value={folder} onChange={e => setFolder(e.target.value)} />
        <button className="btn" onClick={search}>Search</button>
      </div>

      <div className="layout">
        <div className="sidebar">
          <h3>Emails</h3>
          {emails.map(e => (
            <div key={e.id} className="email-row" onClick={() => setSelected(e)}>
              <div className="subject">{e.subject}</div>
              <div className="meta">{e.from} — {new Date(e.date).toLocaleString()}</div>
              <div className="snippet">{e.snippet}</div>
              <div className="labels">{(e.labels || []).join(', ')}</div>
            </div>
          ))}
        </div>

        <div className="content">
          {selected ? (
            <div>
              <h3>{selected.subject}</h3>
              <div><strong>From:</strong> {selected.from}</div>
              <div className="body">{selected.body}</div>
              <div style={{marginTop:10}}><button className="btn" onClick={getSuggestion}>Suggest Reply</button></div>
              {suggest && (
                <div className="suggestion">
                  <h4>Suggested Reply</h4>
                  <div className="box">{suggest}</div>
                </div>
              )}
            </div>
          ) : (
            <div>Select an email to view details</div>
          )}
        </div>
      </div>
    </div>
  );
}
