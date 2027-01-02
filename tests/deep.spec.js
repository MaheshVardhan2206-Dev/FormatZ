// Deep tests: enter values or real files, then check the result or the downloaded file.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const vm = require("vm");

test.beforeEach(async ({ page }) => page.addInitScript(() => {
    localStorage.setItem("fzConsent", "yes");
    delete window.showSaveFilePicker;
}));
const open = (page, id) => page.goto("/tool.html?id=" + id);
const fixture = name => "tests/fixtures/" + name;
const download = async (page, button) => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.click(button)]);
    return { name: file.suggestedFilename(), data: fs.readFileSync(await file.path()) };
};

/* calculators: default values and expected answers */
for (const [id, answer] of [["sip-calculator", "₹11,61,695"], ["swp-calculator", "₹7,46,315"], ["lumpsum-calculator", "₹3,10,585"],
    ["fd-calculator", "₹1,41,478"], ["rd-calculator", "₹3,59,664"], ["emi-calculator", "₹12,668"], ["ppf-calculator", "₹27,12,139"],
    ["cagr-calculator", "14.87%"], ["gst-calculator", "₹1,180"]]) {
    test(`${id} calculates ${answer}`, async ({ page }) => {
        await open(page, id);
        await expect(page.locator("#answer")).toContainText(answer);
    });
}

test("calculator rejects a negative value", async ({ page }) => {
    await open(page, "sip-calculator");
    await page.fill("#f0", "-5");
    await expect(page.locator("#message")).toContainText("Check the values");
});

test("scientific calculator", async ({ page }) => {
    await open(page, "scientific-calculator");
    await page.fill("#x", "sqrt(16)+sin(30)*2^3");
    await page.press("#x", "Enter");
    await expect(page.locator("#r")).toHaveValue("8");
});

test("grade, distance and unit calculators", async ({ page }) => {
    await open(page, "grade-calculator");
    await page.fill("#in", "85/100\n42/50");
    await page.click("#go");
    await expect(page.locator("#out")).toHaveValue(/84\.67%/);
    await open(page, "distance-calculator");
    await page.click("#go");
    await expect(page.locator("#r")).toHaveValue(/249\.79 km/);
    await open(page, "unit-converter");
    await page.selectOption("#type", "Temperature");
    await page.fill("#value", "100");
    await expect(page.locator("#result")).toHaveValue("212");
});

/* text and developer tools */
test("case, URL, hash and XML tools", async ({ page }) => {
    await open(page, "case-converter");
    await page.fill("#input", "hello world");
    await page.click('[data-mode="camelCase"]');
    await expect(page.locator("#output")).toHaveValue("helloWorld");
    await open(page, "url-encoder");
    await page.fill("#input", "a b&c");
    await page.click('[data-do="enc"]');
    await expect(page.locator("#output")).toHaveValue("a%20b%26c");
    await open(page, "hash-generator");
    await page.fill("#in", "abc");
    await page.click("#go");
    await expect(page.locator("#out")).toHaveValue("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    await open(page, "xml-formatter");
    await page.fill("#in", "<a><b>1</b></a>");
    await page.click("#go");
    await expect(page.locator("#out")).toHaveValue("<a>\n  <b>1</b>\n</a>");
});

test("UUID, password, QR, colour and invoice tools", async ({ page }) => {
    await open(page, "uuid-generator");
    await expect(page.locator("#list")).toHaveValue(/^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\n?){5}$/);
    await open(page, "password-generator");
    await expect(page.locator("#result")).toHaveValue(/^.{16}$/);
    await open(page, "qr-code-generator");
    await page.fill("#input", "https://example.com");
    await page.click('[data-do="make"]');
    expect((await download(page, '[data-do="download"]')).data.subarray(1, 4).toString()).toBe("PNG");
    await open(page, "color-picker");
    await page.fill("#hex", "#FF0000");
    await expect(page.locator("#r")).toHaveValue("255");
    await open(page, "invoice-maker");
    await page.fill("#in", "Design, 2, 500");
    await page.click("#go");
    await expect(page.locator("#sheet")).toContainText("1000.00");
});

/* images */
test("image resize and compressor produce smaller images", async ({ page }) => {
    await open(page, "image-resize");
    await page.setInputFiles("#file", fixture("s.png"));
    await expect(page.locator("#message")).toContainText("24 × 16");
    await page.fill("#w", "12");
    await expect(page.locator("#message")).toContainText("12 × 8");
    expect((await download(page, "#save")).name).toBe("s-formatz.png");
    await open(page, "image-compressor");
    await page.setInputFiles("#file", fixture("s.jpg"));
    expect((await download(page, "#save")).name).toBe("s-formatz.jpg");
});

/* every From → To pair of the Format Converter, with a real file */
const tools = vm.runInNewContext(fs.readFileSync("js/tool-data.js", "utf8") + ";FZ_TOOLS");
const magic = { pdf: "%PDF", png: "\x89PNG", docx: "PK", xlsx: "PK", ods: "PK", mp3: null, wav: "RIFF", bmp: "BM", webp: "RIFF" };
for (const tool of tools.filter(t => t.script.endsWith("/convert.js") && t.id.includes("-to-"))) {
    const [from, to] = tool.id.split("-to-");
    const printed = to === "pdf" && ["xlsx", "ods", "csv", "tsv", "json", "docx", "txt", "md", "html"].includes(from);
    test(`convert ${from} to ${to}`, async ({ page }) => {
        await open(page, tool.id);
        await page.setInputFiles("#file", fixture("s." + from));
        if (printed) {                         // these open the browser's print window
            await page.click("#go");
            return expect(page.locator("#message")).toContainText("Save as PDF");
        }
        const result = page.waitForEvent("download").then(async f => ({ name: f.suggestedFilename(), data: fs.readFileSync(await f.path()) }));
        const problem = page.locator('#workspace[data-state="error"]').waitFor().then(async () => ({ error: await page.locator("#message").textContent() }));
        result.catch(() => {});
        problem.catch(() => {});
        await page.click("#go");
        const out = await Promise.race([result, problem]);
        test.skip(/could not read this audio or video/.test(out.error || ""), "This test browser lacks the codec");
        expect(out.error).toBeUndefined();
        expect(out.name).toBe(from === "pdf" && to === "png" ? "s-1.png" : "s." + to);
        expect(out.data.length).toBeGreaterThan(0);
        if (magic[to]) expect(out.data.toString("latin1", 0, magic[to].length)).toBe(magic[to]);
    });
}

/* Office server: runs only when "node server/server.js" is started */
test("Office Converter makes a PDF", async ({ page, request }) => {
    const up = await request.get("http://127.0.0.1:8787/health").then(r => r.ok(), () => false);
    test.skip(!up, "Start node server/server.js to run this test");
    await open(page, "office-converter");
    await page.setInputFiles("#file", fixture("s.docx"));
    expect((await download(page, "#go")).data.toString("latin1", 0, 4)).toBe("%PDF");
});

test("search box on a tool page opens another tool", async ({ page }) => {
    await open(page, "word-counter");
    await page.fill("#fzQ", "merge pdf");
    await page.press("#fzQ", "Enter");
    await expect(page).toHaveURL(/id=merge-pdf/);
});
