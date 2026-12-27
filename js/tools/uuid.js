/* FormatZ tool: UUID Generator */
(function (box) {
    document.body.classList.add("app");
    box.innerHTML = `<div class="actions"><label>How many (1-1000) <input id="count" type="number" value="5" min="1" max="1000"></label><button class="btn" data-do="make">Generate</button><button class="btn" data-do="copy">Copy all</button><button class="btn download" data-do="download">⬇ Download</button></div>
    <p id="message" role="status"></p><textarea id="list" readonly aria-label="UUIDs"></textarea>`;
    const count = box.querySelector("#count"), list = box.querySelector("#list");
    const say = (t, s = "") => { box.querySelector("#message").textContent = t; box.dataset.state = s; };
    function uuid() {
        const b = crypto.getRandomValues(new Uint8Array(16));
        b[6] = (b[6] & 15) | 64;              // version 4
        b[8] = (b[8] & 63) | 128;
        const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
        return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
    }
    function make() {
        const n = Number(count.value);
        if (!Number.isInteger(n) || n < 1 || n > 1000) return say("⚠ Enter a number from 1 to 1000.", "warning");
        list.value = Array.from({ length: n }, uuid).join("\n");
        say("");
    }
    box.onclick = async e => {
        const action = e.target.closest("[data-do]")?.dataset.do;
        if (action === "make") make();
        if (action === "copy") {
            try { await navigator.clipboard.writeText(list.value); say("✓ Copied", "success"); }
            catch { list.select(); say("⚠ Press Ctrl+C to copy.", "warning"); }
        }
        if (action === "download") {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([list.value], { type: "text/plain" }));
            a.download = "uuids.txt";
            a.click();
        }
    };
    make();
})(document.getElementById("workspace"));
