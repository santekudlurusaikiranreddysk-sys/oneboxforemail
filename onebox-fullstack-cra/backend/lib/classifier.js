const fetch = require('node-fetch');
const LABELS = ['Interested','Meeting Booked','Not Interested','Spam','Out of Office'];

async function classifyEmail(email) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    const text = (email.subject + ' ' + (email.body || '')).toLowerCase();
    if (text.includes('congrat') || text.includes('shortlist') || text.includes('interview') || text.includes('available')) return ['Interested'];
    if (text.includes('out of office') || text.includes('on leave')) return ['Out of Office'];
    if (text.includes('unsubscribe') || text.includes('buy now') || text.includes('sale')) return ['Spam'];
    return ['Not Interested'];
  }

  const prompt = `You are an email classifier. Return a JSON array of labels chosen from ${JSON.stringify(LABELS)} that apply to the email.\n\nEmail subject: ${email.subject}\nFrom: ${email.from}\nBody: ${email.body.slice(0, 800)}\n\nOnly return a JSON array of labels.`;
  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
      body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 60 })
    });
    const data = await resp.json();
    const text = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (text) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) return parsed.filter(l => LABELS.includes(l));
      } catch (e) {
        const found = LABELS.filter(l => (text||'').includes(l));
        if (found.length) return found;
      }
    }
  } catch (err) {
    console.warn('Classifier error', err);
  }
  return ['Not Interested'];
}

module.exports = { classifyEmail };
