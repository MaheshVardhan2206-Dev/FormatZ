/* FormatZ tool: QR Code Generator. Made in the browser with js/vendor/qrcode.js (MIT). */
(function (box) {
    document.body.classList.add("app");
    box.innerHTML = `
        <div class="actions">
            <button class="btn" type="button" data-do="make">Create QR code</button>
            <button class="btn" type="button" data-do="clear">Clear</button>
            <button class="btn download" type="button" data-do="download">⬇ Download PNG</button>
        </div>
        <p id="message" role="status"></p>
        <div class="panes">
            <div class="pane"><label for="input">Link or text</label><textarea id="input" placeholder="https://example.com"></textarea></div>
            <div class="pane"><label>QR code</label><div class="view qr"><canvas id="code" hidden></canvas></div></div>
        </div>`;

    const input = box.querySelector("#input"), canvas = box.querySelector("#code");
    const say = (text, state = "") => { box.querySelector("#message").textContent = text; box.dataset.state = state; };

    function make() {
        canvas.hidden = true;
        if (!input.value.trim()) return say("⚠ Please enter a link or text first.", "warning");
        try {
            qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
            const qr = qrcode(0, "M");
            qr.addData(input.value);
            qr.make();
            const count = qr.getModuleCount(), cell = 10, margin = 4 * cell;
            canvas.width = canvas.height = count * cell + margin * 2;
            const draw = canvas.getContext("2d");
            draw.fillStyle = "#fff";                        // black on white scans best
            draw.fillRect(0, 0, canvas.width, canvas.height);
            draw.fillStyle = "#000";
            for (let r = 0; r < count; r++)
                for (let c = 0; c < count; c++)
                    if (qr.isDark(r, c)) draw.fillRect(margin + c * cell, margin + r * cell, cell, cell);
            canvas.hidden = false;
            say("✓ QR code created. Scan it to check.", "success");
        } catch (error) {
            say("✕ That text is too long for a QR code.", "error");
        }
    }

    const library = document.createElement("script");
    library.src = "js/vendor/qrcode.js";
    document.body.appendChild(library);

    box.addEventListener("click", event => {
        const action = event.target.closest("[data-do]")?.dataset.do;
        if (action === "make") make();
        if (action === "clear") { input.value = ""; canvas.hidden = true; say(""); }
        if (action === "download") {
            if (canvas.hidden) return say("⚠ Create a QR code first.", "warning");
            const link = document.createElement("a");
            link.href = canvas.toDataURL("image/png");
            link.download = "qr-code.png";
            link.click();
        }
    });
    input.addEventListener("input", () => { canvas.hidden = true; say(""); });
})(document.getElementById("workspace"));
