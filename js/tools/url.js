/* FormatZ tool: URL Encoder & Decoder */
(function (box) {
    document.body.classList.add("app");
    box.innerHTML = `<div class="actions"><button class="btn" data-do="enc">Encode →</button><button class="btn" data-do="dec">← Decode</button><button class="btn" data-do="copy">Copy result</button><button class="btn" data-do="clear">Clear</button></div>
    <p id="message" role="status"></p><div class="panes"><div class="pane"><label for="input">Text or encoded text</label><textarea id="input"></textarea></div><div class="pane"><label for="output">Result</label><textarea id="output" readonly></textarea></div></div>`;
    const input = box.querySelector("#input"), output = box.querySelector("#output");
    const say = (t, s = "") => { box.querySelector("#message").textContent = t; box.dataset.state = s; };
    let again = false;
    box.onclick = async e => {
        const action = e.target.closest("[data-do]")?.dataset.do;
        if (!action) return;
        const value = input.value, coded = /%[0-9a-f]{2}/i.test(value);
        if (action === "clear") { input.value = output.value = ""; return say(""); }
        if (action === "copy") {
            if (!output.value) return say("⚠ There is no result yet.", "warning");
            try { await navigator.clipboard.writeText(output.value); return say("✓ Copied", "success"); }
            catch { return say("⚠ Copy was blocked.", "warning"); }
        }
        output.value = "";
        if (!value) return say("⚠ Please enter something first.", "warning");
        if (action === "enc" && coded && !again) { again = true; return say("⚠ This looks encoded already. Press Decode, or Encode again.", "warning"); }
        if (action === "dec" && !coded) return say("✕ Wrong button: nothing to decode. Press Encode for plain text.", "error");
        try { output.value = action === "enc" ? encodeURIComponent(value) : decodeURIComponent(value); say("✓ Done", "success"); }
        catch { say("✕ This text cannot be converted.", "error"); }
    };
    input.oninput = () => { again = false; output.value = ""; say(""); };
})(document.getElementById("workspace"));
