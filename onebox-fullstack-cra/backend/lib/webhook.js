const fetch = require('node-fetch');
async function triggerWebhook(payload) {
  const url = process.env.EXTERNAL_WEBHOOK_URL || 'https://webhook.site/your-id';
  try {
    await fetch(url, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' } });
  } catch (err) { console.warn('Webhook failed', err); }
}
module.exports = { triggerWebhook };
