const HTML_PAGE = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>Cloudflare AI Health Assistant</title>
    <style>
      body { font-family: Arial, sans-serif; max-width: 800px; margin: 30px auto; }
      #log { width: 100%; height: 300px; }
      #inputRow { margin-top: 10px; display: flex; gap: 8px; }
      #msg { flex: 1; }
      button { padding: 6px 12px; }
    </style>
  </head>
  <body>
    <h2>Cloudflare AI Health Assistant</h2>
    <p>Ask general questions about studying, wellness, and healthy routines.
       This app does <strong>not</strong> provide medical diagnosis.</p>

    <textarea id="log" readonly></textarea>

    <div id="inputRow">
      <input id="msg" placeholder="Ask a question..." />
      <button onclick="send()">Send</button>
    </div>

    <script>
      const session = crypto.randomUUID();

      async function send() {
        const box = document.getElementById("msg");
        const log = document.getElementById("log");
        const text = box.value.trim();
        if (!text) return;

        log.value += "\\nYou: " + text;
        box.value = "";

        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ input: text, session })
          });

          const data = await res.json();
          log.value += "\\nAI: " + data.reply + "\\n";
        } catch (e) {
          log.value += "\\n[Error] Could not reach AI service.\\n";
        }

        log.scrollTop = log.scrollHeight;
      }
    </script>
  </body>
</html>`;

const MODEL_ID = "@cf/meta/llama-3.1-8b-instruct";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Serve UI
    if (request.method === "GET" && url.pathname === "/") {
      return new Response(HTML_PAGE, {
        headers: { "Content-Type": "text/html; charset=UTF-8" }
      });
    }

    // Handle chat
    if (request.method === "POST" && url.pathname === "/api/chat") {
      try {
        const { input, session } = await request.json();
        const key = session || "default-session";

        // Load memory
        const history = (await env.MEMORY_KV.get(key)) || "";

        const prompt =
          "You are a friendly health and study assistant. " +
          "Give general wellness and productivity advice. " +
          "Do NOT give medical diagnoses or emergency instructions.\n\n" +
          "Conversation so far:\n" +
          history +
          "\nUser: " +
          input +
          "\nAssistant:";

        // Call Workers AI (official style: prompt-based)
        const raw = await env.AI.run(MODEL_ID, { prompt });

        // Workers AI usually returns a string; fall back if it's an object
        let reply;
        if (typeof raw === "string") {
          reply = raw;
        } else if (raw && typeof raw === "object" && raw.response) {
          reply = raw.response;
        } else {
          reply = JSON.stringify(raw);
        }

        // Save new memory
        const newHistory =
          history + "\nUser: " + input + "\nAssistant: " + reply;
        await env.MEMORY_KV.put(key, newHistory);

        return new Response(JSON.stringify({ reply }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        console.error("AI error:", e);
        return new Response(
          JSON.stringify({
            reply: "There was an error calling the AI service. Please try again."
          }),
          { headers: { "Content-Type": "application/json" }, status: 500 }
        );
      }
    }

    // Fallback
    return new Response("Not found", { status: 404 });
  }
};
