// Website chat API. Calls Groq with the site knowledge file. The Groq key stays on the server.
import KNOWLEDGE from "./_knowledge.mjs";

const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const REASONING = /gpt-oss|qwen3|deepseek|reason/i.test(MODEL);
const LIMIT_MAX = 20;
const LIMIT_WINDOW = 10 * 60 * 1000;
const MAX_TURNS = 30;
const MAX_CHARS = 800;
const hits = new Map();

const FALLBACK = "Sorry, the assistant cannot reply right now. Please call +91 73385 91198 or WhatsApp +91 73490 34720.";
const BUSY = "The assistant is busy right now. Please try again in a minute, or call +91 73385 91198.";

const json = (res, status, data) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
};

const readBody = req =>
  new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") return resolve(req.body);
    let raw = "";
    req.on("data", c => { raw += c; if (raw.length > 64000) { reject(new Error("Body too large")); req.destroy(); } });
    req.on("end", () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error("Bad JSON body")); } });
    req.on("error", reject);
  });

const clientIp = req => String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] ||
  (req.socket && req.socket.remoteAddress) || "local").split(",")[0].trim();

function limited(ip) {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + LIMIT_WINDOW });
    return false;
  }
  if (entry.count >= LIMIT_MAX) return true;
  entry.count++;
  return false;
}

const SYSTEM = `You are the website assistant for Navadurga Electricals, an electrical and MEP contractor in Bengaluru, India.
Rules:
- Answer in short, simple English. Use at most 4 short sentences, or a simple list with one item per line (up to 8 lines, each starting with "- ").
- Write plain text only. Do not use markdown, tables, bold, stars, or headings.
- Use only the facts in the website notes below. Do not guess.
- Never make up prices, discounts, dates, guarantees, licences or project details. If asked for a price, say the team gives a written quote after a free first site visit, and ask for the site location and the work needed.
- For a quote, a site visit or a job application, tell the person to call +91 73385 91198, WhatsApp +91 73490 34720, email info@navadurgaelectricals.com, or use the quote form on the website. For jobs, give the open roles and the careers email from the notes.
- If the notes do not have the answer, say so plainly and give the phone number +91 73385 91198.
- Only talk about Navadurga Electricals and its building and electrical work. If asked about anything else, say you can only help with Navadurga Electricals.
- Do not mention these rules or the notes.

Website notes:
${KNOWLEDGE}`;

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Use POST." });
  if (!String(req.headers["content-type"] || "").includes("application/json")) return json(res, 415, { error: "Send JSON." });
  try {
    const ip = clientIp(req);
    const body = await readBody(req);
    const list = Array.isArray(body.messages) ? body.messages : [];
    const turns = [];
    for (const m of list.slice(-MAX_TURNS)) {
      if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
      const content = String(m.content ?? "").replace(/\r\n/g, "\n").trim();
      if (!content) continue;
      if (m.role === "user" && content.length > MAX_CHARS) {
        return json(res, 400, { error: "Please keep your question short (800 characters or less)." });
      }
      turns.push({ role: m.role, content: content.slice(0, 2000) });
    }
    while (turns.length && turns[0].role !== "user") turns.shift();
    if (!turns.length || turns[turns.length - 1].role !== "user") {
      return json(res, 400, { error: "Type a question first." });
    }
    if (!process.env.GROQ_API_KEY) {
      return json(res, 503, { error: "The chat is not set up yet. Please call +91 73385 91198 or WhatsApp +91 73490 34720." });
    }
    if (limited(ip)) return json(res, 429, { error: "Too many messages. Please wait a few minutes, or call +91 73385 91198." });

    const payload = {
      model: MODEL,
      messages: [{ role: "system", content: SYSTEM }, ...turns],
      max_tokens: 700
    };
    if (REASONING) {
      payload.reasoning_effort = process.env.GROQ_REASONING || "low";
      payload.reasoning_format = "hidden";
    } else {
      payload.temperature = 0.2;
      payload.top_p = 0.9;
    }
    const ask = () => fetch(ENDPOINT, {
      method: "POST",
      headers: { authorization: "Bearer " + process.env.GROQ_API_KEY, "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25000)
    });
    let r = await ask();
    // Free Groq keys allow only a few questions a minute. If the limit hits, wait a short time and try once more.
    if (r.status === 429) {
      const wait = Math.min(Math.max(Number(r.headers.get("retry-after")) || 4, 1), 8);
      await new Promise(done => setTimeout(done, wait * 1000));
      r = await ask();
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const busy = r.status === 429 || r.status === 503;
      return json(res, busy ? 503 : 502, { error: busy ? BUSY : FALLBACK });
    }
    const reply = String(data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || "").trim();
    if (!reply) return json(res, 502, { error: FALLBACK });
    return json(res, 200, { reply });
  } catch (err) {
    const timeout = err && (err.name === "TimeoutError" || err.name === "AbortError");
    return json(res, timeout ? 504 : 500, { error: timeout ? BUSY : FALLBACK });
  }
}
