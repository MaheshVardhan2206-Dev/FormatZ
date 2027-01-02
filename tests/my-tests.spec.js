// Your own test cases. Copy a block, change the name and the steps.
const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => page.addInitScript(() => localStorage.setItem("fzConsent", "yes")));

// TC01: Word Counter counts words
test("TC01 Word Counter counts words", async ({ page }) => {
    await page.goto("/tool.html?id=word-counter");                       // 1. open the page
    await page.fill("#text", "Hello FormatZ world");                     // 2. type the input
    await expect(page.locator(".counts b").first()).toHaveText("3");     // 3. check the result
});

// TC02: searching "img" shows image tools
test("TC02 Search shows image tools", async ({ page }) => {
    await page.goto("/index.html");
    await page.fill("#toolSearch", "img");
    await expect(page.locator("#searchSuggestions")).toContainText("Image");
});
