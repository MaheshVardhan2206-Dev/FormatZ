const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
    testDir: "tests",
    reporter: [["list"], ["html", { open: "never" }]],
    use: { baseURL: "http://127.0.0.1:5599", screenshot: "only-on-failure" },
    webServer: { command: "npx http-server -p 5599 -c-1 -s", url: "http://127.0.0.1:5599", reuseExistingServer: false }
});
