/* FormatZ tool: Password Generator. Uses the browser's secure random numbers; nothing is stored. */
(function (box) {
    document.body.classList.add("app");
    const sets = {
        "A-Z": "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
        "a-z": "abcdefghijklmnopqrstuvwxyz",
        "0-9": "0123456789",
        "Symbols": "!@#$%^&*()-_=+[]{};:,.?"
    };

    box.innerHTML = `
        <div class="card">
            <input id="result" class="big" readonly aria-label="Generated password">
            <label for="length">Length: <b id="size">16</b></label>
            <input type="range" id="length" min="8" max="64" value="16">
            <div class="options">${Object.keys(sets).map(k => `<label><input type="checkbox" value="${k}" checked> ${k}</label>`).join("")}</div>
            <div class="actions">
                <button class="btn download" type="button" data-do="new">Generate new</button>
                <button class="btn" type="button" data-do="copy">Copy password</button>
            </div>
            <p id="message" role="status"></p>
        </div>`;

    const $ = id => box.querySelector("#" + id);
    const say = (text, state = "") => { $("message").textContent = text; box.dataset.state = state; };

    // an unbiased secure random number from 0 to max - 1
    function random(max) {
        const limit = Math.floor(4294967296 / max) * max;
        const n = new Uint32Array(1);
        do crypto.getRandomValues(n); while (n[0] >= limit);
        return n[0] % max;
    }

    function generate() {
        const chosen = [...box.querySelectorAll("[type=checkbox]:checked")].map(c => sets[c.value]);
        $("size").textContent = $("length").value;
        if (!chosen.length) { $("result").value = ""; return say("⚠ Select at least one option.", "warning"); }
        const all = chosen.join("");
        const chars = chosen.map(s => s[random(s.length)]);        // one of each kind
        while (chars.length < +$("length").value) chars.push(all[random(all.length)]);
        for (let i = chars.length - 1; i > 0; i--) {               // shuffle
            const j = random(i + 1);
            [chars[i], chars[j]] = [chars[j], chars[i]];
        }
        $("result").value = chars.join("");
        say("");
    }

    box.addEventListener("input", generate);
    box.addEventListener("click", async event => {
        const action = event.target.closest("[data-do]")?.dataset.do;
        if (action === "new") generate();
        if (action === "copy") {
            if (!$("result").value) return say("⚠ There is no password to copy.", "warning");
            try { await navigator.clipboard.writeText($("result").value); say("✓ Copied", "success"); }
            catch (error) { $("result").select(); say("⚠ Press Ctrl+C to copy.", "warning"); }
        }
    });
    generate();
})(document.getElementById("workspace"));
