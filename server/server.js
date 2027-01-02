/* FormatZ local conversion server. Needs Node.js and LibreOffice. No other packages.
   Start:  node server/server.js        It listens on this computer only. */
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const { pathToFileURL } = require("url");

const PORT = 8787;
const MAX_BYTES = 25 * 1024 * 1024;

// which target formats each source format may become
const ALLOWED = {
    doc: ["pdf", "docx", "odt", "txt"], docx: ["pdf", "odt", "txt"], odt: ["pdf", "docx", "txt"], rtf: ["pdf", "docx"],
    xls: ["pdf", "xlsx", "ods", "csv"], xlsx: ["pdf", "ods", "csv"], ods: ["pdf", "xlsx", "csv"],
    ppt: ["pdf", "pptx", "odp"], pptx: ["pdf", "odp"], odp: ["pdf", "pptx"]
};

const soffice = [
    process.env.SOFFICE,
    "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
    "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe",
    "/Applications/LibreOffice.app/Contents/MacOS/soffice",
    "/usr/bin/soffice"
].find(file => file && fs.existsSync(file));

let queue = Promise.resolve();      // LibreOffice converts one file at a time

function convert(folder, input, to) {
    const profile = pathToFileURL(path.join(folder, "profile")).href;
    const args = [`-env:UserInstallation=${profile}`, "--headless", "--norestore", "--convert-to", to, "--outdir", path.join(folder, "out"), input];
    return new Promise((resolve, reject) => execFile(soffice, args, { timeout: 120000, windowsHide: true }, error => error ? reject(error) : resolve()));
}

function reply(res, status, text) {
    res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(text);
}

// AI: the key stays on this computer, in the ANTHROPIC_API_KEY environment variable
const TASKS = { summarize: () => "Summarize this text clearly and briefly.", rewrite: () => "Improve the grammar and clarity of this text. Reply with the new text only.",
    translate: lang => `Translate this text into ${lang}. Reply with the translation only.`, ask: () => "Help with this request." };

async function askAI(req, res) {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) return reply(res, 503, "AI is not set up. Set ANTHROPIC_API_KEY, then restart the server");
    let raw = "";
    for await (const chunk of req) { raw += chunk; if (raw.length > 100000) return reply(res, 413, "The text is too long"); }
    let data;
    try { data = JSON.parse(raw); } catch { return reply(res, 400, "Bad request"); }
    const { task, text, lang } = data || {};
    if (!Object.hasOwn(TASKS, task) || typeof text !== "string" || !text.trim() || text.length > 20000) return reply(res, 400, "Send up to 20,000 characters");
    try {
        const answer = await fetch(process.env.AI_URL || "https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
            body: JSON.stringify({ model: process.env.AI_MODEL || "claude-haiku-5-5", max_tokens: 2000,
                system: TASKS[task](String(lang || "English").replace(/[^\p{L}\p{M} ]/gu, "").slice(0, 30)),
                messages: [{ role: "user", content: text }] }),
            signal: AbortSignal.timeout(90000)
        });
        const body = await answer.json();
        if (!answer.ok) return reply(res, 502, body.error?.message || "The AI service refused the request");
        reply(res, 200, body.content.filter(c => c.type === "text").map(c => c.text).join(""));
    } catch { reply(res, 502, "Could not reach the AI service"); }
}

const server = http.createServer((req, res) => {
    // only pages opened on this computer may use the server
    const origin = req.headers.origin || "";
    const localPage = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const localHost = [`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host);
    if (!localHost || (origin && !localPage)) return reply(res, 403, "Not allowed");
    if (localPage) res.setHeader("Access-Control-Allow-Origin", origin);
    if (req.method === "OPTIONS") {
        res.writeHead(204, { "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type" });
        return res.end();
    }

    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (url.pathname === "/health") return reply(res, soffice ? 200 : 503, soffice ? "ok" : "LibreOffice was not found");
    if (req.method === "POST" && url.pathname === "/ai") return localPage ? askAI(req, res) : reply(res, 403, "Not allowed");
    if (req.method !== "POST" || url.pathname !== "/convert") return reply(res, 404, "Not found");
    if (!soffice) return reply(res, 503, "LibreOffice was not found");

    const from = (url.searchParams.get("from") || "").toLowerCase();
    const to = (url.searchParams.get("to") || "").toLowerCase();
    if (!Object.hasOwn(ALLOWED, from) || !ALLOWED[from].includes(to)) return reply(res, 400, "This conversion is not supported");

    const chunks = [];
    let size = 0;
    req.on("data", chunk => {
        size += chunk.length;
        if (size <= MAX_BYTES) chunks.push(chunk);
    });
    req.on("end", () => {
        if (!size) return reply(res, 400, "The file is empty");
        if (size > MAX_BYTES) return reply(res, 413, "No more than 25 MB is allowed");
        queue = queue.then(async () => {
            const folder = await fs.promises.mkdtemp(path.join(os.tmpdir(), "formatz-"));
            try {
                const input = path.join(folder, "input." + from);     // our own name, never the user's
                await fs.promises.writeFile(input, Buffer.concat(chunks));
                await convert(folder, input, to);
                const result = await fs.promises.readFile(path.join(folder, "out", "input." + to));
                res.writeHead(200, { "Content-Type": "application/octet-stream" });
                res.end(result);
            } catch (error) {
                console.error("Conversion failed:", error.message);
                reply(res, 500, "The file could not be converted. It may be damaged or password-protected");
            } finally {
                await fs.promises.rm(folder, { recursive: true, force: true }).catch(() => {});   // delete the files
            }
        }).catch(error => console.error(error));
    });
});

server.listen(PORT, "127.0.0.1", () => {
    console.log(`FormatZ server: http://127.0.0.1:${PORT}`);
    console.log(soffice ? `LibreOffice: ${soffice}` : "LibreOffice was NOT found. Install it, then start this again.");
});
