const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const STYLES = {
  balanced: 'Be helpful, clear, and thoughtful. Use concise formatting when it improves readability.',
  creative: 'Be imaginative, vivid, and original while staying useful and accurate.',
  concise: 'Answer directly and briefly. Prefer the shortest complete answer.'
};
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function readJson(req, maxBytes = 32_768) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > maxBytes) throw Object.assign(new Error('Request is too large.'), { status: 413 });
  }
  try {
    return JSON.parse(body);
  } catch {
    throw Object.assign(new Error('Request body must be valid JSON.'), { status: 400 });
  }
}

function serveStatic(req, res) {
  let requestedPath;
  try {
    requestedPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  if (requestedPath === '/') requestedPath = '/index.html';
  const filePath = path.resolve(PUBLIC_DIR, `.${requestedPath}`);
  if (!filePath.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[path.extname(filePath)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/chat') {
    if (!process.env.GROQ_API_KEY) {
      sendJson(res, 503, { error: 'Add GROQ_API_KEY to your .env file, then restart NeonMind.' });
      return;
    }
    try {
      const body = await readJson(req);
      const style = body.style in STYLES ? body.style : 'balanced';
      if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 30) {
        sendJson(res, 400, { error: 'Send between 1 and 30 chat messages.' });
        return;
      }
      const messages = body.messages.map((message) => {
        if (!message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string' || !message.content.trim() || message.content.length > 8_000) {
          throw Object.assign(new Error('Each message needs a user/assistant role and 1–8,000 characters of text.'), { status: 400 });
        }
        return { role: message.role, content: message.content };
      });
      if (messages.at(-1).role !== 'user') {
        sendJson(res, 400, { error: 'The latest message must be from you.' });
        return;
      }

      const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [{ role: 'system', content: `You are NeonMind, a friendly and capable AI assistant. ${STYLES[style]}` }, ...messages],
          temperature: style === 'creative' ? 0.9 : 0.7
        }),
        signal: AbortSignal.timeout(60_000)
      });
      const result = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const detail = result.error?.message || `Groq returned HTTP ${upstream.status}.`;
        sendJson(res, upstream.status === 429 ? 429 : 502, { error: detail });
        return;
      }
      const reply = result.choices?.[0]?.message?.content;
      if (typeof reply !== 'string' || !reply.trim()) {
        sendJson(res, 502, { error: 'Groq returned an empty reply. Please try again.' });
        return;
      }
      sendJson(res, 200, { reply, model: MODEL });
    } catch (error) {
      if (res.headersSent) return;
      if (error.name === 'TimeoutError' || error.name === 'AbortError') {
        sendJson(res, 504, { error: 'The request took too long. Please try again.' });
      } else {
        sendJson(res, error.status || 500, { error: error.status ? error.message : 'Something went wrong while contacting Groq.' });
      }
    }
    return;
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(req, res);
    return;
  }
  res.writeHead(405, { Allow: 'GET, HEAD, POST' }).end('Method not allowed');
});

server.listen(PORT, () => {
  console.log(`NeonMind is ready at http://localhost:${PORT}`);
});
