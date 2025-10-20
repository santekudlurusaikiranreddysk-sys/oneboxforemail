const fetch = require('node-fetch');
async function notifySlack({ subject, from, snippet, accountId }) {
  const webhook = process.env.SLACK_WEBHOOK_URL;
  if (!webhook) return;
  const payload = { text: `*Interested email* from ${from}\nSubject: ${subject}\nAccount: ${accountId}\nSnippet: ${snippet}` };
  try {
    await fetch(webhook, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' } });
  } catch (e) { console.warn('Slack notify failed', e); }
}
module.exports = { notifySlack };
