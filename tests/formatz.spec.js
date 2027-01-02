const { test, expect } = require("@playwright/test");
const fs = require("fs");
const vm = require("vm");

// read the tool list, so new tools are tested automatically
const tools = vm.runInNewContext(fs.readFileSync("js/tool-data.js", "utf8") + ";FZ_TOOLS");
const open = (page, id) => page.goto("/tool.html?id=" + id);

test.beforeEach(async ({ page }) => page.addInitScript(() => localStorage.setItem("fzConsent", "yes")));

for (const tool of tools.filter(t => t.status === "available")) {
    test(`${tool.name} page loads`, async ({ page }) => {
        const errors = [];
        page.on("pageerror", e => errors.push(e.message));
        await open(page, tool.id);
        await expect(page.locator("#workspace > *").first()).toBeVisible();
        expect(errors).toEqual([]);
    });
}

test("JSON Formatter formats and rejects", async ({ page }) => {
    await open(page, "json-formatter");
    await page.fill("#input", '{"a":1}');
    await page.click('[data-do="format"]');
    await expect(page.locator("#output")).toContainText('"a": 1');
    await page.fill("#input", '{"a":}');
    await page.click('[data-do="format"]');
    await expect(page.locator("#message")).toContainText("Invalid JSON");
});

test("Text Encoder encodes", async ({ page }) => {
    await open(page, "base64");
    await page.fill("#input", "FormatZ");
    await page.click('[data-do="encode"]');
    await expect(page.locator("#output")).toHaveValue("Rm9ybWF0Wg==");
});

test("EMI and SIP give the right amounts", async ({ page }) => {
    await open(page, "emi-calculator");
    await expect(page.locator("#answer")).toContainText("₹12,668");
    await open(page, "sip-calculator");
    await expect(page.locator("#answer")).toContainText("₹11,61,695");
});

test("Image Converter downloads a JPG", async ({ page }) => {
    await open(page, "jpg-to-png");
    const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    await page.setInputFiles("#file", { name: "dot.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
    await page.selectOption("#to", "jpg");
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#go")]);
    expect(download.suggestedFilename()).toBe("dot.jpg");
});

test("PDF to Word and Merge PDF download files", async ({ page }) => {
    await open(page, "merge-pdf");
    await page.waitForFunction(() => window.PDFLib);
    const bytes = await page.evaluate(async () => {
        const doc = await PDFLib.PDFDocument.create();
        doc.addPage().drawText("Hello FormatZ");
        return Array.from(await doc.save());
    });
    const pdf = { name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from(bytes) };
    await page.setInputFiles("#files", [pdf, { ...pdf, name: "b.pdf" }]);
    await Promise.all([page.waitForEvent("download"), page.click("#go")]);
    await open(page, "pdf-to-word");
    await page.setInputFiles("#file", pdf);
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#go")]);
    expect(download.suggestedFilename()).toBe("a.docx");
});

test("More Tools opens the tools page", async ({ page }) => {
    await page.goto("/index.html");
    await page.locator('.category-card[data-category="more tools"]').click();
    await expect(page).toHaveURL(/tools\.html/);
    await expect(page.locator(".tool.group").first()).toBeVisible();
});

test("Calculators are grouped with a sidebar", async ({ page }) => {
    await page.goto("/tools.html");
    await page.locator(".tool.group", { hasText: "Calculators" }).click();
    await expect(page).toHaveURL(/tool\.html\?id=/);
    await page.locator(".siblings a", { hasText: "EMI Calculator" }).click();
    await expect(page.locator(".siblings a.active")).toHaveText("EMI Calculator");
    await expect(page.locator("#answer")).toContainText("₹12,668");
    await expect(page.locator(".siblings a", { hasText: "Grade Calculator" })).toBeVisible();
});

test("Related tools dropdown opens another tool", async ({ page }) => {
    await open(page, "merge-pdf");
    await page.selectOption("#related", "image-resize");
    await expect(page).toHaveURL(/id=image-resize/);
});

test("PDF and CSV pages show a file chooser", async ({ page }) => {
    for (const id of ["pdf-to-word", "compress-pdf", "csv-viewer"]) {
        await open(page, id);
        const box = await page.locator(".fz-drop").boundingBox();
        expect(box.width).toBeGreaterThan(50);
    }
});

test("CSV downloads as Excel", async ({ page }) => {
    await open(page, "csv-viewer");
    await page.fill("#in", "name,score\nAsha,90");
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#xlsx")]);
    expect(download.suggestedFilename()).toBe("data.xlsx");
});

test("Scientific keypad and mega menu work", async ({ page }) => {
    await open(page, "scientific-calculator");
    for (const k of ["5", "n!", "+", "2", "="]) await page.click(`[data-k="${k}"]`);
    await expect(page.locator("#r")).toHaveValue("122");
    await page.click("#megaBtn");
    await page.locator("#mega a", { hasText: "Merge PDF" }).click();
    await expect(page).toHaveURL(/id=merge-pdf/);
});

for (const [id, file] of [["split-pdf", "a-split.zip"], ["rotate-pdf", "a-rotate.pdf"], ["watermark-pdf", "a-watermark.pdf"],
    ["page-numbers-pdf", "a-page-numbers.pdf"], ["pdf-to-jpg", "a-jpg.zip"], ["jpg-to-pdf", "images.pdf"]]) {
    test(`${id} downloads a file`, async ({ page }) => {
        await open(page, id);
        let upload = { name: "dot.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") };
        if (id !== "jpg-to-pdf") {
            await page.addScriptTag({ url: "/js/vendor/pdf-lib.min.js" });
            const bytes = await page.evaluate(async () => {
                const doc = await PDFLib.PDFDocument.create();
                doc.addPage().drawText("one");
                doc.addPage().drawText("two");
                return Array.from(await doc.save());
            });
            upload = { name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from(bytes) };
        }
        await page.setInputFiles("#file", upload);
        const [download] = await Promise.all([page.waitForEvent("download"), page.click("#go")]);
        expect(download.suggestedFilename()).toBe(file);
    });
}

test("Top bar, sign-in dialog, theme and shortcuts work", async ({ page }) => {
    await page.addInitScript(() => { window.FZ_FIREBASE = { apiKey: "" }; });
    await page.goto("/tool.html?id=word-counter");
    await page.click("#fzAccount");
    await page.click('[data-fz="google"]');
    await expect(page.locator("#fzMsg")).toContainText("not set up");
    await page.click('#fzDialog .wide[data-fz="close"]');
    await page.click("#fzTheme");
    await expect(page.locator("html")).toHaveClass(/fz-light/);
    await page.locator("body").press("?");
    await expect(page.locator("#fzDialog")).toContainText("Keyboard shortcuts");
});

test("A signed-in user gets a profile menu and can log out", async ({ page }) => {
    await page.addInitScript(() => {
        let listener;
        const user = { uid: "1", displayName: "Mahesh", email: "m@example.com", emailVerified: true, providerData: [] };
        const auth = () => ({ onAuthStateChanged: f => { listener = f; f(user); }, signOut: async () => listener(null) });
        window.FZ_FIREBASE = { apiKey: "test" };
        window.firebase = { initializeApp() {}, auth };
    });
    await page.goto("/index.html");
    await expect(page.locator("#fzAccount")).toContainText("Mahesh");
    await page.click("#fzAccount");
    await page.click('#fzMenu [data-fz="logout"]');
    await expect(page.locator("#fzAccount")).toHaveText("Sign in");
});

test("Short words find tools, and the summarizer works", async ({ page }) => {
    await page.goto("/index.html");
    await page.fill("#toolSearch", "img");
    await expect(page.locator("#searchSuggestions")).toContainText("Image Resize");
    await open(page, "ai-text-summarizer");
    await page.fill("#in", "Cats like milk. Dogs like bones. Cats and dogs play.");
    await page.click("#go");
    await expect(page.locator("#out")).not.toHaveValue("");
});

test("Split PDF shows page previews you can pick", async ({ page }) => {
    await open(page, "split-pdf");
    await page.addScriptTag({ url: "/js/vendor/pdf-lib.min.js" });
    const bytes = await page.evaluate(async () => { const d = await PDFLib.PDFDocument.create(); d.addPage(); d.addPage(); return Array.from(await d.save()); });
    await page.setInputFiles("#file", { name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from(bytes) });
    await page.locator(".fz-pages figure").nth(1).click();
    await expect(page.locator("#pages")).toHaveValue("2");
});

test("Create account checks passwords and sends verification", async ({ page }) => {
    await page.addInitScript(() => {
        const user = { emailVerified: false, updateProfile: async p => window.fzName = p.displayName, sendEmailVerification: async () => window.fzSent = true };
        const auth = () => ({ onAuthStateChanged: f => f(null), createUserWithEmailAndPassword: async () => ({ user }), signOut: async () => {} });
        window.FZ_FIREBASE = { apiKey: "test" };
        window.firebase = { initializeApp() {}, auth };
    });
    await page.goto("/tools.html");
    await page.click("#fzAccount");
    await page.click('.tabs [data-fz="signup"]');
    await page.fill("#first", "Asha");
    await page.fill("#last", "Rao");
    await page.fill("#email", "a@example.com");
    await page.fill("#password", "secret123");
    await page.fill("#confirm", "secret124");
    await page.click("#fzForm .main");
    await expect(page.locator("#fzMsg")).toContainText("do not match");
    await page.fill("#confirm", "secret123");
    await page.click("#fzForm .main");
    await expect(page.locator("#fzMsg")).toContainText("Account created");
    expect(await page.evaluate(() => [window.fzName, window.fzSent])).toEqual(["Asha Rao", true]);
});

const pick = async (page, id, files) => {
    await open(page, id);
    await page.setInputFiles("#file", files.map(([name, text]) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) })));
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#go")]);
    return download;
};

test("Spreadsheet round trip keeps the data", async ({ page }) => {
    for (const type of ["xlsx", "ods"]) {
        const made = await pick(page, `csv-to-${type}`, [["a.csv", 'name,note\nAsha,"x, y"']]);
        const bytes = require("fs").readFileSync(await made.path());
        await open(page, `${type}-to-json`);
        await page.setInputFiles("#file", { name: "a." + type, mimeType: "application/zip", buffer: bytes });
        const [download] = await Promise.all([page.waitForEvent("download"), page.click("#go")]);
        expect(JSON.parse(require("fs").readFileSync(await download.path(), "utf8"))).toEqual([{ name: "Asha", note: "x, y" }]);
    }
});

test("Document, merge and split conversions download", async ({ page }) => {
    expect((await pick(page, "md-to-docx", [["a.md", "# Hi"]])).suggestedFilename()).toBe("a.docx");
    expect((await pick(page, "merge-csv", [["a.csv", "n\n1"], ["b.csv", "n\n2"]])).suggestedFilename()).toBe("merged.csv");
    expect((await pick(page, "split-text", [["a.txt", "1\n2\n3\n4"]])).suggestedFilename()).toBe("a-split.zip");
});

test("Preview shows the result before downloading", async ({ page }) => {
    await open(page, "csv-to-json");
    await page.setInputFiles("#file", { name: "a.csv", mimeType: "text/csv", buffer: Buffer.from("name\nAsha") });
    await page.click(".fz-look");
    await expect(page.locator("#fzPreview pre")).toContainText("Asha");
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#fzPreview .save")]);
    expect(download.suggestedFilename()).toBe("a.json");
});

test("Sidebar is A to Z and calculator results need no scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 650 });
    await open(page, "lumpsum-calculator");
    const names = await page.locator(".siblings a").allTextContents();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    const card = page.locator("#workspace .card");
    expect(await card.evaluate(c => c.scrollHeight - c.clientHeight)).toBeLessThan(3);
});

test("Format Converter switches formats and converts", async ({ page }) => {
    await open(page, "format-converter");
    await page.fill("#from", "CSV");
    await page.locator("#from").dispatchEvent("change");
    await expect(page).toHaveURL(/from=csv/);
    await page.fill("#to", "JSON");
    await page.locator("#to").dispatchEvent("change");
    await expect(page).toHaveURL(/to=json/);
    await page.setInputFiles("#file", { name: "a.csv", mimeType: "text/csv", buffer: Buffer.from("n\n1") });
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#go")]);
    expect(download.suggestedFilename()).toBe("a.json");
});

for (const compress of [false, true]) {
    test(`ZIP Creator makes a valid archive, compressed: ${compress}`, async ({ page }) => {
        await page.addInitScript(() => delete window.showSaveFilePicker);
        await open(page, "zip-files");
        await page.setInputFiles("#file", [{ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("hello ".repeat(500)) },
            { name: "తెలుగు.txt", mimeType: "text/plain", buffer: Buffer.from("x") }]);
        if (compress) await page.check("#compress");
        const [download] = await Promise.all([page.waitForEvent("download"), page.click("#go")]);
        const JSZip = require("../js/vendor/jszip.min.js");
        const zip = await JSZip.loadAsync(fs.readFileSync(await download.path()), { checkCRC32: true });
        expect(Object.keys(zip.files).sort()).toEqual(["a.txt", "తెలుగు.txt"].sort());
    });
}

test("Office Converter says when the server is off", async ({ page }) => {
    await page.route("http://127.0.0.1:8787/**", route => route.abort());
    await open(page, "office-converter");
    await expect(page.locator("#server")).toContainText("not running");
});

test("Every category has tools and home cards show icons", async ({ page }) => {
    await page.goto("/tools.html");
    for (const key of await page.locator("aside a[data-k]").evaluateAll(list => list.map(a => a.dataset.k))) {
        await page.goto("/tools.html#" + key);
        expect(await page.locator("#grid .tool").count(), key).toBeGreaterThan(0);
    }
    await page.goto("/index.html");
    const card = page.locator('.category-card[data-category="documents"]');
    await expect(card).toHaveAttribute("data-ico", "documents");
    expect(await card.evaluate(c => getComputedStyle(c, "::before").width)).toBe("46px");
});

test("Menu is short and each group scrolls by itself", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 650 });
    await page.goto("/tools.html");
    await page.click("#megaBtn");
    const menu = page.locator("#mega");
    expect(await menu.evaluate(m => m.scrollHeight - m.clientHeight)).toBeLessThan(3);
    const calculators = menu.locator("div", { hasText: "Calculators" }).locator("p");
    expect(await calculators.evaluate(p => p.clientHeight)).toBeLessThanOrEqual(180);
    expect(await calculators.evaluate(p => p.scrollHeight > p.clientHeight)).toBe(true);
    await expect(menu.locator("a", { hasText: "AI Assistant" })).toHaveCount(0);
});

test("My work keeps signed-in downloads for 24 hours", async ({ page }) => {
    await page.addInitScript(() => {
        const user = { uid: "u1", displayName: "Asha", email: "a@example.com", emailVerified: true, providerData: [] };
        window.FZ_FIREBASE = { apiKey: "test" };
        window.firebase = { initializeApp() {}, auth: () => ({ onAuthStateChanged: f => f(user) }) };
    });
    await open(page, "case-converter");
    await expect(page.locator("#fzAccount")).toContainText("Asha");
    await page.waitForFunction(() => window.fzRecord);
    await page.fill("#input", "hello");
    await page.click('[data-mode="UPPERCASE"]');
    await Promise.all([page.waitForEvent("download"), page.click('[data-do="download"]')]);
    await page.waitForTimeout(500);
    await page.click("#fzAccount");
    await page.click('#fzMenu [data-fz="work"]');
    await expect(page.locator("#fzWork .row-work")).toContainText("result.txt");
    await expect(page.locator("#fzWork .note")).toContainText("24 hours");
    const [again] = await Promise.all([page.waitForEvent("download"), page.click("#fzWork .row-work button")]);
    expect(again.suggestedFilename()).toBe("result.txt");
    await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 25 * 3600 * 1000; return window.fzShowWork(); });
    await expect(page.locator("#fzWork")).toContainText("Nothing yet");
});
