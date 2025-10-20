require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const pino = require('pino');
const { initElastic } = require('./lib/elastic');
const { startImapSync } = require('./lib/imapSync');
const routes = require('./lib/routes');

const logger = pino();
const app = express();
app.use(bodyParser.json());
app.use('/api', routes);

const PORT = process.env.PORT || 4000;

(async function main() {
  try {
    logger.info('Starting backend (Node.js)...');
    await initElastic();

    const accounts = [
      {
        id: 'account1',
        host: process.env.IMAP_HOST1 || 'imap.example.com',
        port: Number(process.env.IMAP_PORT1 || 993),
        secure: true,
        auth: { user: process.env.IMAP_USER1 || 'you@example.com', pass: process.env.IMAP_PASS1 || 'password' }
      },
      {
        id: 'account2',
        host: process.env.IMAP_HOST2 || 'imap2.example.com',
        port: Number(process.env.IMAP_PORT2 || 993),
        secure: true,
        auth: { user: process.env.IMAP_USER2 || 'you2@example.com', pass: process.env.IMAP_PASS2 || 'password2' }
      }
    ];

    startImapSync(accounts, logger).catch(err => logger.error(err));

    app.listen(PORT, () => {
      logger.info({ port: PORT }, 'Server listening');
    });
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
