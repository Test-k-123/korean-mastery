const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({
        ok: true,
        aiConfigured: Boolean(env.OPENAI_API_KEY),
        model: env.OPENAI_MODEL || "gpt-6.3-astra"
      });
    }

    if (url.pathname === "/api/tutor" && request.method === "POST") {
      if (!env.OPENAI_API_KEY) return json({ error: "AI tutor is not configured yet. Add OPENAI_API_KEY in Cloudflare Worker settings." }, 503);
      let body;
      try { body = await request.json(); }
      catch { return json({ error: "Invalid JSON request." }, 400); }

      const message = typeof body.message === "string" ? body.message.trim().slice(0, 1200) : "";
      const scenario = typeof body.scenario === "string" ? body.scenario.slice(0, 80) : "general conversation";
      const history = Array.isArray(body.history) ? body.history.slice(-8).map(item => ({
        role: item?.role === "assistant" ? "assistant" : "user",
        content: String(item?.content || "").slice(0, 800)
      })) : [];
      if (!message) return json({ error: "Please enter or say a Korean sentence." }, 400);

      const instructions = "You are Korean Mastery, a warm Korean speaking tutor for a complete beginner who learns in Hindi and English. Scenario: " + scenario + ". Reply briefly, encourage the learner to speak Korean, and correct errors gently. Include natural Korean text, simple romanization when useful, and explanations in simple English and Hindi. Never claim to hear audio unless a transcription is supplied. Return only valid JSON with keys korean and explanation.";
      let upstream;
      try {
        upstream = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: { "Authorization": "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: env.OPENAI_MODEL || "gpt-6.3-astra",
            instructions,
            input: [...history, { role: "user", content: message }],
            max_output_tokens: 350
          })
        });
      } catch {
        return json({ error: "Tutor service is temporarily unavailable." }, 502);
      }
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) return json({ error: "AI tutor request failed. Check the API key and model configuration." }, 502);
      const output = (data.output || []).flatMap(item => item.content || [])
        .filter(item => item.type === "output_text").map(item => item.text).join("\n").trim();
      try {
        const parsed = JSON.parse(output);
        return json({ korean: String(parsed.korean || ""), explanation: String(parsed.explanation || "") });
      } catch {
        return json({ korean: output || "다시 말해 주세요.", explanation: "Please try once more. / कृपया फिर कोशिश करें।" });
      }
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
    return env.ASSETS.fetch(request);
  }
};