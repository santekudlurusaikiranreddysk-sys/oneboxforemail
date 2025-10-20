const fetch = require('node-fetch');
const { querySimilarAsync } = require('./vectorstore');

async function suggestReply(emailBody) {
  const sims = await querySimilarAsync(emailBody, 3);
  const context = sims.map(s=>s.text).join('\n---\n');
  const key = process.env.OPENAI_API_KEY;
  const prompt = `You are a helpful assistant that crafts concise email replies.\n\nContext docs:\n${context}\n\nIncoming email:\n${emailBody}\n\nGenerate a short professional reply. If the context indicates booking a meeting, include the booking link.`;
  if (!key) {
    if (emailBody.toLowerCase().includes('interview') || emailBody.toLowerCase().includes('shortlist')) {
      return "Thank you for shortlisting my profile! I'm available for a technical interview. You can book a slot here: https://cal.com/example";
    }
    return "Thanks for your message. I'll get back to you shortly.";
  }
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
    body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 200 })
  });
  const data = await resp.json();
  return data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || '';
}

module.exports = { suggestReply };
