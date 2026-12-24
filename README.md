# Junior Jobs Assistant · AI Connect demo

[![CI](https://github.com/TyomPapiyan/aiconnect-jobs-demo/actions/workflows/ci.yml/badge.svg)](https://github.com/TyomPapiyan/aiconnect-jobs-demo/actions/workflows/ci.yml)

A small page that answers questions about internships and junior roles with the visitor's **own** AI account through [AI Connect](https://github.com/tensorpass/aiconnect). The model streams its answer and calls one tool, `search_jobs`, that searches the site's job catalog.

What it shows:

- **Streaming:** the answer appears token by token (`onText`).
- **One tool call:** `search_jobs` is a `ToolSource` that runs in the page itself, so a single read-only tool needs no MCP server.
- **Arguments checked before use:** the model's arguments go through `parseQuery` (types, allowed levels, `limit` range); a bad argument comes back to the model as a JSON error it can fix.
- **Tests without a wallet:** the tests replace the model with a scripted `ProviderSession`, so the full loop (tool call → tool result → streamed answer) runs in CI with the real `runConversation` of the SDK.

The job catalog in `src/jobs.ts` is invented sample data.

## Run it

Needs Node.js 24 or later.

```bash
npm install
npm test          # unit tests with Node's own test runner
npm run typecheck # TypeScript, strict
npm run dev       # http://localhost:5173
```

To get answers, install the AI Wallet extension (Chrome or Firefox) and connect your AI account, or sign in with OpenRouter on the page.

Optional: create a site key with `npx @tensorpass/aiconnect site-key <domain>` and put it in `.env.local` as `VITE_TENSORPASS_SITE_KEY` (see `.env.example`). Without it the page still works with AI Wallet and writes a warning to the console.

## Files

| File | What it does |
| --- | --- |
| `src/jobs.ts` | Sample catalog and `searchJobs` (keyword match on title, company and skills, then level and remote filters) |
| `src/jobTools.ts` | The `search_jobs` tool definition, argument checks and the in-page `ToolSource` |
| `src/assistant.ts` | System prompt and `askJobAssistant`, a thin wrapper over `runConversation` |
| `src/main.ts` | Connection states, sign in buttons, the form and the streamed answer |
| `test/assistant.test.ts` | Tests for search, argument checks, the tool source and the full conversation loop |

## Limits

- The catalog is static; a real site would back `search_jobs` with its API or an MCP server (`McpToolSource`).
- The transcript lives in memory and is lost on reload.

License: MIT.
