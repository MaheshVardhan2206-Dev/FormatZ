/* FormatZ tool: Text Encoder & Decoder (Base64). Runs in the browser; nothing is uploaded. */
(function (box) {
    document.body.classList.add("app");
    box.innerHTML = `
        <div class="actions">
            <button class="btn" type="button" data-do="encode">Encode →</button>
            <button class="btn" type="button" data-do="decode">← Decode</button>
            <button class="btn" type="button" data-do="copy">Copy result</button>
            <button class="btn" type="button" data-do="clear">Clear</button>
            <button class="btn download" type="button" data-do="download">⬇ Download result</button>
        </div>
        <p id="message" role="status"></p>
        <div class="panes">
            <div class="pane">
                <label for="input">Your text or Base64 code</label>
                <textarea id="input" spellcheck="false" placeholder="Plain text: press Encode. Base64 code: press Decode."></textarea>
            </div>
            <div class="pane">
                <label for="output">Result</label>
                <textarea id="output" spellcheck="false" readonly></textarea>
            </div>
        </div>`;

    const input = box.querySelector("#input");
    const output = box.querySelector("#output");
    const say = (text, state = "") => {
        box.querySelector("#message").textContent = text;
        box.dataset.state = state;
    };

    // text is turned into UTF-8 bytes first, so every language works
    function encode(text) {
        const bytes = new TextEncoder().encode(text);
        let binary = "";
        for (let i = 0; i < bytes.length; i += 8192) {
            binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        }
        return btoa(binary);
    }

    function decode(text) {
        const clean = text.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
        const bytes = Uint8Array.from(atob(clean), c => c.charCodeAt(0));
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }

    // returns the decoded text only when the input really is Base64, otherwise null
    function tryDecode(text) {
        const clean = text.replace(/\s/g, "");
        if (clean.length < 4 || !/^[A-Za-z0-9+\/_-]+={0,2}$/.test(clean) || clean.length % 4 === 1) return null;
        try { return decode(clean); } catch (error) { return null; }
    }

    let confirmEncode = false;     // set after warning that the input is already encoded

    function done(result, message) {
        output.value = result;
        say(message, "success");
    }

    const actions = {
        encode() {
            output.value = "";
            if (!input.value.trim()) return say("⚠ Please enter some text first.", "warning");
            const clean = input.value.trim();
            if (!confirmEncode && clean.length >= 8 && clean.length % 4 === 0 && tryDecode(clean) !== null) {
                confirmEncode = true;
                return say("⚠ This already looks encoded. Press Decode, or press Encode again to encode it anyway.", "warning");
            }
            confirmEncode = false;
            done(encode(input.value), "✓ Encoded");
        },
        decode() {
            output.value = "";
            if (!input.value.trim()) return say("⚠ Please paste a Base64 code first.", "warning");
            const result = tryDecode(input.value);
            if (result === null) return say("✕ Wrong button: this is not Base64 code. For plain text, press Encode.", "error");
            done(result, "✓ Decoded");
        },
        clear() {
            input.value = output.value = "";
            say("");
            input.focus();
        },
        async copy() {
            if (!output.value) return say("⚠ There is no result to copy yet.", "warning");
            try {
                await navigator.clipboard.writeText(output.value);
                say("✓ Copied", "success");
            } catch (error) {
                say("⚠ Copy was blocked. Use Download instead.", "warning");
            }
        },
        download() {
            if (!output.value) return say("⚠ There is no result to download yet.", "warning");
            const link = document.createElement("a");
            link.href = URL.createObjectURL(new Blob([output.value], { type: "text/plain" }));
            link.download = "result.txt";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        }
    };

    box.addEventListener("click", event => {
        const button = event.target.closest("[data-do]");
        if (button) actions[button.dataset.do]();
    });
    // dim Decode while the input cannot be decoded (it still explains why when clicked)
    const decodeButton = box.querySelector('[data-do="decode"]');
    function changed() {
        confirmEncode = false;
        output.value = "";
        say("");
        decodeButton.classList.toggle("dim", tryDecode(input.value) === null);
    }
    input.addEventListener("input", changed);
    box.addEventListener("click", event => {
        if (event.target.closest('[data-do="clear"]')) changed();
    });
    changed();
})(document.getElementById("workspace"));
