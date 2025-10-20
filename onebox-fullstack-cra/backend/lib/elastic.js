const { Client } = require('@elastic/elasticsearch');
const ES_INDEX = 'emails';
let client;

async function initElastic() {
  client = new Client({ node: process.env.ELASTIC_URL || 'http://localhost:9200' });
  const exists = await client.indices.exists({ index: ES_INDEX });
  if (!exists) {
    await client.indices.create({ index: ES_INDEX, body: {
      mappings: {
        properties: {
          accountId: { type: 'keyword' },
          folder: { type: 'keyword' },
          subject: { type: 'text' },
          from: { type: 'text' },
          to: { type: 'text' },
          date: { type: 'date' },
          snippet: { type: 'text' },
          body: { type: 'text' },
          labels: { type: 'keyword' }
        }
      }
    }});
  }
}

function getClient() { if (!client) throw new Error('Elastic not initialized'); return client; }

async function indexEmail(id, doc) {
  const c = getClient();
  await c.index({ index: ES_INDEX, id, document: doc });
}

async function searchEmails(q, filters = {}) {
  const c = getClient();
  const must = [];
  if (q) {
    must.push({ multi_match: { query: q, fields: ['subject^3', 'from', 'to', 'snippet', 'body'] } });
  }
  if (filters.accountId) must.push({ term: { accountId: filters.accountId } });
  if (filters.folder) must.push({ term: { folder: filters.folder } });

  const resp = await c.search({ index: ES_INDEX, query: { bool: { must } }, size: 50 });
  return resp.hits.hits.map(h => ({ id: h._id, ...h._source }));
}

module.exports = { initElastic, indexEmail, searchEmails };
