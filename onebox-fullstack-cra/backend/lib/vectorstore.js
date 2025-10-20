const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const EMBED_FILE = path.join(__dirname, '..', 'embeddings.json');

function ensureStore() {
  if (!fs.existsSync(EMBED_FILE)) fs.writeFileSync(EMBED_FILE, '[]');
}

async function upsertText(id, text) {
  ensureStore();
  const store = JSON.parse(fs.readFileSync(EMBED_FILE, 'utf8'));
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    const existing = store.find(s => s.id === id);
    if (existing) existing.text = text; else store.push({ id, text, embedding: null });
    fs.writeFileSync(EMBED_FILE, JSON.stringify(store, null, 2));
    return;
  }
  const resp = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
    body: JSON.stringify({ model: 'text-embedding-3-small', input: text })
  });
  const data = await resp.json();
  const emb = data.data && data.data[0] && data.data[0].embedding;
  const existing = store.find(s => s.id === id);
  if (existing) existing.embedding = emb; else store.push({ id, text, embedding: emb });
  fs.writeFileSync(EMBED_FILE, JSON.stringify(store, null, 2));
}

function similarity(a,b) {
  if (!a || !b) return 0;
  const dot = a.reduce((s,v,i)=>s+v*b[i],0);
  const na = Math.sqrt(a.reduce((s,v)=>s+v*v,0));
  const nb = Math.sqrt(b.reduce((s,v)=>s+v*v,0));
  return dot/(na*nb);
}

async function querySimilarAsync(text, topK=3) {
  ensureStore();
  const store = JSON.parse(fs.readFileSync(EMBED_FILE, 'utf8'));
  const key = process.env.OPENAI_API_KEY;
  if (!key) return store.slice(0, topK);
  const resp = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
    body: JSON.stringify({ model: 'text-embedding-3-small', input: text })
  });
  const data = await resp.json();
  const emb = data.data && data.data[0] && data.data[0].embedding;
  const scored = store.map(s => ({ ...s, score: similarity(s.embedding, emb) }));
  scored.sort((a,b)=>b.score-a.score);
  return scored.slice(0, topK);
}

module.exports = { upsertText, querySimilarAsync };
