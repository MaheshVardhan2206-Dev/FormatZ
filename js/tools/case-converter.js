/* FormatZ tool: Case Converter. Runs in the browser; nothing is uploaded. */
(function (box) {
    document.body.classList.add("app");
    const words = line => line.replace(/([a-z0-9])([A-Z])/g, "$1 $2").match(/[\p{L}\p{M}\p{N}]+/gu) || [];
    const cap = w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    const perLine = (text, fn) => text.split("\n").map(line => fn(words(line))).join("\n");
    const modes = {
        "UPPERCASE": t => t.toUpperCase(),
        "lowercase": t => t.toLowerCase(),
        "Title Case": t => t.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()),
        "Sentence case": t => t.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\S)/g, (m, a, b) => a + b.toUpperCase()),
        "camelCase": t => perLine(t, w => w.map((x, i) => i ? cap(x) : x.toLowerCase()).join("")),
        "snake_case": t => perLine(t, w => w.map(x => x.toLowerCase()).join("_"))
    };

    box.innerHTML = `
        <div class="actions">${Object.keys(modes).map(m => `<button class="btn" type="button" data-mode="${m}">${m}</button>`).join("")}</div>
        <div class="actions">
            <button class="btn" type="button" data-do="copy">Copy result</button>
            <button class="btn" type="button" data-do="clear">Clear</button>
            <button class="btn download" type="button" data-do="download">⬇ Download result</button>
        </div>
        <p id="message" role="status"></p>
        <div class="panes">
            <div class="pane"><label for="input">Your text</label><textarea id="input" placeholder="Type or paste your text"></textarea></div>
            <div class="pane"><label for="output">Result</label><textarea id="output" readonly></textarea></div>
        </div>`;

    const input = box.querySelector("#input"), output = box.querySelector("#output");
    const say = (text, state = "") => { box.querySelector("#message").textContent = text; box.dataset.state = state; };

    box.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button) return;
        const { mode, do: action } = button.dataset;
        if (mode) {
            if (!input.value.trim()) return say("⚠ Please enter some text first.", "warning");
            output.value = modes[mode](input.value);
            say("✓ Changed to " + mode, "success");
        } else if (action === "clear") {
            input.value = output.value = "";
            say("");
        } else if (!output.value) {
            say("⚠ There is no result yet.", "warning");
        } else if (action === "copy") {
            try { await navigator.clipboard.writeText(output.value); say("✓ Copied", "success"); }
            catch (error) { say("⚠ Copy was blocked. Use Download instead.", "warning"); }
        } else {
            const link = document.createElement("a");
            link.href = URL.createObjectURL(new Blob([output.value], { type: "text/plain" }));
            link.download = "result.txt";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        }
    });
    input.addEventListener("input", () => { output.value = ""; say(""); });
})(document.getElementById("workspace"));
