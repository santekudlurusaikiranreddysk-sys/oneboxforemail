const express = require('express');
const { searchEmails } = require('./elastic');
const { suggestReply } = require('./rag');
const { upsertText } = require('./vectorstore');
const router = express.Router();

router.get('/emails', async (req, res) => {
  try {
    const q = String(req.query.q || '');
    const accountId = req.query.accountId ? String(req.query.accountId) : undefined;
    const folder = req.query.folder ? String(req.query.folder) : undefined;
    const results = await searchEmails(q, { accountId, folder });
    res.json(results);
  } catch (err) { res.status(500).json({ error: String(err) }); }
});

router.post('/knowledge', async (req, res) => {
  try {
    const id = req.body.id || String(Date.now());
    const text = req.body.text;
    if (!text) return res.status(400).json({ error: 'text required' });
    await upsertText(id, text);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: String(err) }); }
});

router.post('/suggest', async (req, res) => {
  try {
    const body = req.body.body;
    if (!body) return res.status(400).json({ error: 'body required' });
    const reply = await suggestReply(body);
    res.json({ reply });
  } catch (err) { res.status(500).json({ error: String(err) }); }
});

module.exports = router;
