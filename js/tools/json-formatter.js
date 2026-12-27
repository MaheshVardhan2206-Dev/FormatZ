/* FormatZ tool: JSON Formatter. Runs in the browser; nothing is uploaded.
   Large text is kept in memory and only the visible lines are drawn, so the page stays responsive. */
(function (box) {
    const BIG_LINES = 2000;
    const BIG_CHARS = 100000;
    const ROW = 20;                       // height of one line in pixels
    const MAX_BYTES = 25 * 1024 * 1024;
    const TOO_BIG = "⚠ File too large. No more than 25 MB is allowed.";

    document.body.classList.add("app");     // fit the tool to one screen
    box.innerHTML = `
        <label id="drop" for="file">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4"/></svg>
            <strong>Choose file</strong>
            <span>or drag and drop (.json or .txt, up to 25 MB)</span>
            <input type="file" id="file" accept=".json,.txt,application/json">
        </label>
        <div class="actions">
            <button class="btn" type="button" data-do="format">Format</button>
            <button class="btn" type="button" data-do="minify">Minify</button>
            <button class="btn" type="button" data-do="copy">Copy result</button>
            <button class="btn" type="button" data-do="clear">Clear</button>
            <button class="btn download" type="button" data-do="download">⬇ Download result</button>
        </div>
        <p id="message" role="status"></p>
        <div class="panes">
            <div class="pane">
                <label for="input">Your JSON</label>
                <textarea id="input" spellcheck="false" wrap="off" placeholder='Paste here, e.g. {"name":"FormatZ","tools":28}'></textarea>
                <div id="bigview" class="view" tabindex="0" aria-label="Your JSON" hidden></div>
            </div>
            <div class="pane">
                <label title="Numbers over 15 digits may be rounded. Keep them in quotes.">Result</label>
                <div id="output" class="view" tabindex="0" aria-label="Result"></div>
            </div>
        </div>`;

    const $ = id => box.querySelector("#" + id);
    const input = $("input");

    // shows any number of lines by drawing only the ones on screen
    function viewer(el) {
        el.innerHTML = "<div><pre></pre></div>";
        const space = el.firstChild, pre = space.firstChild;
        let rows = [];
        const draw = () => {
            const start = Math.floor(el.scrollTop / ROW);
            pre.style.top = start * ROW + "px";
            pre.textContent = rows.slice(start, start + Math.ceil((el.clientHeight || 300) / ROW) + 5).join("\n");
        };
        el.addEventListener("scroll", draw);
        addEventListener("resize", draw);
        return text => {
            // very long lines are wrapped on screen only; copy and download keep them whole
            rows = text ? text.split("\n").flatMap(line => line.length > 500 ? line.match(/.{1,500}/g) : [line]) : [];
            space.style.height = rows.length * ROW + "px";
            el.scrollTop = 0;
            draw();
            return rows.length;
        };
    }
    const showInput = viewer($("bigview"));
    const showResult = viewer($("output"));
    let big = null;      // full text of a large input
    let result = "";     // full result, even when only a preview is shown
    let job = 0;         // ignores answers that arrive after the input changed
    let worker = null;

    const say = (text, state = "") => {
        $("message").textContent = text;
        box.dataset.state = state;
    };

    const isBig = text => text.length > BIG_CHARS || text.split("\n", BIG_LINES + 1).length > BIG_LINES;

    function reset() {
        job++;
        result = "";
        showResult("");
        if (worker) { worker.terminate(); worker = null; }
        say("");
    }

    function setBig(text) {
        big = text;
        input.hidden = text !== null;
        $("bigview").hidden = text === null;
        showInput(text || "");
    }

    // used for files, drops and large pastes: show it, then format it
    function load(text) {
        if (new Blob([text]).size > MAX_BYTES) return say(TOO_BIG, "warning");
        input.value = isBig(text) ? "" : text;
        setBig(isBig(text) ? text : null);
        convert(2);
    }

    async function openFile(file) {
        if (!file) return;
        if (file.size > MAX_BYTES) return say(TOO_BIG, "warning");
        load(await file.text());
        $("file").value = "";             // lets the same file be chosen again
    }

    function work(text, spaces) {
        try { return { out: JSON.stringify(JSON.parse(text), null, spaces) }; }
        catch (error) { return { error: error.message }; }
    }

    function finish(data, id) {
        if (id !== job) return;
        if (data.error) return say("✕ Invalid JSON: " + data.error, "error");
        result = data.out;
        const count = showResult(result);
        say(`✓ Valid JSON · ${count.toLocaleString()} lines`, "success");
    }

    function convert(spaces) {
        const text = big ?? input.value;
        reset();
        if (!text.trim()) return say("⚠ Please paste some JSON first.", "warning");
        const id = job;
        say("Working...");
        try {
            // a background worker keeps the page usable while it processes
            const code = `const work=${work.toString().replace(/^function work/, "function")};onmessage=e=>postMessage(work(e.data.text,e.data.spaces));`;
            const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
            worker = new Worker(url);
            URL.revokeObjectURL(url);
            worker.onmessage = e => finish(e.data, id);
            worker.onerror = () => finish(work(text, spaces), id);
            worker.postMessage({ text, spaces });
        } catch (error) {
            setTimeout(() => finish(work(text, spaces), id), 30);
        }
    }

    const actions = {
        format: () => convert(2),
        minify: () => convert(0),
        clear: () => { reset(); setBig(null); input.value = $("file").value = ""; input.focus(); },
        download: () => {
            if (!result) return say("⚠ There is no result to download yet.", "warning");
            const link = document.createElement("a");
            link.href = URL.createObjectURL(new Blob([result], { type: "application/json" }));
            link.download = "formatz.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        },
        copy: async () => {
            if (!result) return say("⚠ There is no result to copy yet.", "warning");
            try {
                await navigator.clipboard.writeText(result);
                say("✓ Copied", "success");
            } catch (error) {
                say("⚠ Copy was blocked. Use Download instead.", "warning");
            }
        }
    };

    box.addEventListener("click", event => {
        const button = event.target.closest("[data-do]");
        if (button) actions[button.dataset.do]();
    });

    input.addEventListener("paste", event => {
        const pasted = event.clipboardData.getData("text");
        const whole = input.value.slice(0, input.selectionStart) + pasted + input.value.slice(input.selectionEnd);
        if (!isBig(whole)) return;
        event.preventDefault();      // stop the browser drawing all of it
        load(whole);
    });

    $("file").addEventListener("change", () => openFile($("file").files[0]));

    // drag and drop anywhere on the page, so the browser never opens the file itself
    const drop = $("drop");
    const hasFiles = event => event.dataTransfer && [...event.dataTransfer.types].includes("Files");
    addEventListener("dragover", event => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        drop.classList.add("over");
    });
    addEventListener("dragleave", event => { if (!event.relatedTarget) drop.classList.remove("over"); });
    addEventListener("drop", event => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        drop.classList.remove("over");
        openFile(event.dataTransfer.files[0]);
    });

    input.addEventListener("input", reset);
})(document.getElementById("workspace"));
