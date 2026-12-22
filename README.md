# NeonMind ✦

A polished, responsive AI chat app powered by Groq. NeonMind includes conversation history in your browser, starter prompts, response-style controls, and a tiny dependency-free Node.js server that keeps your Groq API key off the client.

## Run locally

Requires Node.js 20.6 or newer.

1. Copy `.env.example` to `.env`.
2. Add your Groq API key to `GROQ_API_KEY` in `.env`.
3. Run `npm start` and open [http://localhost:3000](http://localhost:3000).

The API key is used only by the local server and is excluded from Git. Never paste it into browser code or commit it. Set `GROQ_MODEL` or `PORT` in `.env` to override the defaults.

## Stack

- Vanilla HTML, CSS, and JavaScript
- Node.js built-in HTTP server and `fetch` (no runtime dependencies)
- Groq's OpenAI-compatible chat completions API

## Notes

Chat history is stored in this browser's local storage. Requests are sent to the server, which adds the system prompt and forwards messages to Groq. A Groq API key and network access are required for replies.
