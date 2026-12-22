# NeonMind ✦

A polished Groq-powered AI chat app with Supabase email accounts, cloud-synced chats and profiles, five conversation modes, light/dark themes, and a custom favicon. The small Node.js server keeps the Groq API key off the browser and verifies signed-in users before forwarding chat requests.

## What you need

- Node.js 20.6 or newer
- A Groq API key
- A Supabase project

## Set up Supabase

1. Create a Supabase project.
2. In **Project Settings → API**, copy the **Project URL** and the **anon/public key**. Do not use the `service_role` key in this app.
3. Open the Supabase **SQL Editor**, paste in [`supabase/schema.sql`](supabase/schema.sql), and run it. The schema enables row-level security so accounts can access only their own profile and chats.
4. In **Authentication → URL Configuration**, set the Site URL to your app address. For local development, use `http://localhost:3000`. Add the hosted URL to the redirect URLs when you deploy.
5. In **Authentication → Providers → Email**, decide whether to require email confirmation. If enabled, users must confirm their email before signing in.

## Run locally

1. Copy `.env.example` to `.env`.
2. Set `GROQ_API_KEY`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` in `.env`.
3. Run `npm start` and open [http://localhost:3000](http://localhost:3000).
4. Create an account in NeonMind. Your chats and profile are saved to Supabase and will sync anywhere this app is deployed.

The Supabase anon/public key is designed for browser use and is protected by the database's row-level security policies. Never add a Supabase `service_role` key or Groq API key to frontend code or commit secrets. `.env` is ignored by Git.

## Deploy for cross-device access

Deploy this repository as a Node web service on a host such as Render. Set the start command to `npm start`, then add `GROQ_API_KEY`, `GROQ_MODEL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` as the host's environment variables. Set `PORT` only if the host requires it. Update Supabase's Site URL and redirect URLs to the deployed address.

## Features

- Email sign-up/sign-in and profile editing
- Cloud-persisted profiles and chats with per-user row-level security
- Editable usernames, a dedicated profile page, and 50 unlockable achievements on their own page
- A dedicated credits page with a back-to-chat link
- Conversation modes: General, Schoolwork, Work, Writing, and Coding
- User-selectable dark and light themes, saved to the profile
- Optional automatic web search for factual questions, with source links attached to replies. Only the latest question is sent to DuckDuckGo; switch Web search off in the composer to disable it.
- Accurate, legible Manrope body text and Outfit display typography
- Responsive interface, animated pastel ambient graphics, first-prompt chat summaries, conversation starters, larger response controls, Markdown-formatted replies, and custom brand assets/favicon
- Official NeonMind transparent wordmark variants and a cropped brand icon favicon
- No server-side npm dependencies; uses Node.js built-ins and Supabase's browser client
