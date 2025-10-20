# Onebox Fullstack (Create React App frontend + Node backend)

Run everything locally:

1. Copy `backend/.env.example` -> `backend/.env` and set values.
2. Start Elasticsearch (in backend folder):
   docker-compose -f backend/docker-compose.elasticsearch.yml up -d
3. Install dependencies for both:
   npm run install-all
4. Start both dev servers:
   npm run dev

This runs the backend (on :4000) and CRA frontend (on :3000) with proxy to backend.
