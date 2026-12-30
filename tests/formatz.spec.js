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
    await page.selectOption("#related", "jpg-to-png");
    await expect(page).toHaveURL(/id=jpg-to-png/);
});

test("PDF and CSV pages show a file chooser", async ({ page }) => {
    for (const id of ["pdf-to-word", "compress-pdf", "csv-viewer"]) {
        await open(page, id);
        const box = await page.locator("#file").boundingBox();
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
