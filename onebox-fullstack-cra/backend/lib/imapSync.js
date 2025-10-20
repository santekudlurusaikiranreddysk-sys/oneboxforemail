const { ImapFlow } = require('imapflow');
const { indexEmail } = require('./elastic');
const { classifyEmail } = require('./classifier');
const { notifySlack } = require('./slack');
const { triggerWebhook } = require('./webhook');
const { v4: uuidv4 } = require('uuid');

function extractPlainText(source) {
  try {
    const str = source.toString('utf8');
    return str.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  } catch (e) {
    return '';
  }
}

async function handleMessage(accountId, folder, msg, logger) {
  const id = uuidv4();
  const subject = msg.envelope && msg.envelope.subject ? msg.envelope.subject : '(no-subject)';
  const from = msg.envelope && msg.envelope.from ? msg.envelope.from.map(f=>f.address).join(', ') : '';
  const to = msg.envelope && msg.envelope.to ? msg.envelope.to.map(t=>t.address).join(', ') : '';
  const date = msg.internalDate || new Date();
  const body = extractPlainText(msg.source || Buffer.from(''));
  const snippet = (body || '').slice(0, 300);

  const labels = await classifyEmail({ subject, from, to, body });
  const doc = { accountId, folder, subject, from, to, date, snippet, body, labels };

  await indexEmail(id, doc);

  if (labels.includes('Interested')) {
    await notifySlack({ subject, from, snippet, accountId });
    await triggerWebhook({ subject, from, snippet, accountId });
  }

  logger && logger.info({ accountId, subject, labels }, 'Indexed email');
}

async function startForAccount(acc, logger) {
  const client = new ImapFlow({ host: acc.host, port: acc.port, secure: acc.secure, auth: acc.auth });
  client.on('error', err => logger && logger.error({ err }, 'IMAP error'));
  await client.connect();
  logger && logger.info({ account: acc.id }, 'IMAP connected');

  const since = new Date(); since.setDate(since.getDate() - 30);

  for await (const mailbox of client.list()) {
    try {
      const lock = await client.getMailboxLock(mailbox.path);
      try {
        const search = await client.search({ since });
        for (const seq of search.slice(-500)) {
          const msg = await client.fetchOne(seq, { source: true, envelope: true, internalDate: true });
          await handleMessage(acc.id, mailbox.path, msg, logger);
        }
      } finally { lock.release(); }
    } catch (err) {
      logger && logger.warn({ mailbox: mailbox.path, err }, 'Failed to fetch mailbox');
    }
  }

  client.on('exists', async (seq) => {
    try {
      const msg = await client.fetchOne(seq, { source: true, envelope: true, internalDate: true });
      await handleMessage(acc.id, 'INBOX', msg, logger);
    } catch (err) { logger && logger.error(err); }
  });
}

async function startImapSync(accounts, logger) {
  for (const acc of accounts) {
    startForAccount(acc, logger).catch(err => logger && logger.error(err));
  }
}

module.exports = { startImapSync };
