# cf_ai_health_assistant

Cloudflare AI Health Assistant built for the Cloudflare Software Engineering Internship optional AI assignment.

This is an AI-powered web application running entirely on Cloudflare Workers + Workers AI.  
It provides general advice about studying, wellness, and healthy routines (no medical diagnosis).

## Live Demo

Deployed Worker URL:

> https://cf-ai-health-assistant.nnellure2022.workers.dev

## Architecture

- **LLM**: Cloudflare Workers AI – `@cf/meta/llama-3.1-8b-instruct`
- **Workflow / Coordination**: Cloudflare Worker (`worker.js`) orchestrates:
  - handling HTTP requests
  - building prompts
  - calling Workers AI
  - saving and loading conversation history
- **User Input**: Simple chat UI served from `/` using HTML + JavaScript
- **Memory / State**: Cloudflare KV Namespace (`MEMORY_KV`) stores per-session conversation history

## How It Works

1. The user opens the Worker URL and sees a simple chat page.
2. When the user enters a question and clicks **Send**, the browser calls `/api/chat`.
3. The Worker:
   - loads previous history for the session from `MEMORY_KV`
   - builds a prompt with system instructions + conversation history + latest user message
   - calls `env.AI.run(MODEL_ID, { prompt })` using Workers AI
   - stores the updated history back in KV
   - returns the AI reply as JSON
4. The frontend appends the AI response to the chat log.

## Running / Re-deploying

This project was developed directly in the Cloudflare dashboard using:

- **Workers & Pages → Create Application → Start with Hello World**
- Add bindings:
  - Workers AI → variable name `AI`
  - KV Namespace → `cf_ai_health_memory`, bound as `MEMORY_KV`
- Replace `worker.js` with the code in this repository.
- Click **Deploy**.

Anyone with a Cloudflare account can reproduce the app by:

1. Creating a new Worker.
2. Configuring Workers AI + KV bindings as above.
3. Copy-pasting `worker.js` from this repo.
4. Deploying the Worker.

## Notes

- The assistant is intentionally limited to **general wellness and productivity advice**.
- It explicitly avoids performing medical diagnosis or emergency guidance.
- All code in this repository is original and written for this assignment.
