/* FormatZ tool: Word Counter. Runs in the browser; nothing is uploaded. */
(function (box) {
    document.body.classList.add("app");
    const names = ["Words", "Characters", "No spaces", "Sentences", "Paragraphs", "Lines", "Reading time"];
    box.innerHTML = `
        <div class="counts">${names.map(n => `<div><b>0</b><span>${n}</span></div>`).join("")}</div>
        <div class="actions">
            <button class="btn" type="button" data-do="copy">Copy text</button>
            <button class="btn" type="button" data-do="clear">Clear</button>
            <span id="note" role="status"></span>
        </div>
        <textarea id="text" aria-label="Your text" placeholder="Type or paste your text here..."></textarea>`;

    const text = box.querySelector("#text");
    const note = box.querySelector("#note");
    const values = box.querySelectorAll(".counts b");
    // Segmenter counts words correctly in Telugu, Hindi and other languages too
    const segmenter = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "word" }) : null;
    let timer;

    function countWords(value) {
        if (!segmenter) return (value.match(/\S+/g) || []).length;
        let total = 0;
        for (const part of segmenter.segment(value)) if (part.isWordLike) total++;
        return total;
    }

    function update() {
        const value = text.value;
        const words = countWords(value);
        const results = [
            words,
            [...value].length,
            [...value.replace(/\s/g, "")].length,
            value.split(/[.!?।]+(?=\s|$)/).filter(s => s.trim()).length,
            value.split(/\n\s*\n/).filter(s => s.trim()).length,
            value ? value.split("\n").length : 0,
            Math.ceil(words / 200) + " min"      // about 200 words a minute
        ];
        results.forEach((result, i) => values[i].textContent = result.toLocaleString());
    }

    text.addEventListener("input", () => {
        note.textContent = "";
        clearTimeout(timer);
        timer = setTimeout(update, 150);        // wait for a pause, so long text stays smooth
    });

    box.addEventListener("click", async event => {
        const action = event.target.closest("[data-do]")?.dataset.do;
        if (action === "clear") {
            text.value = note.textContent = "";
            update();
            text.focus();
        }
        if (action === "copy") {
            if (!text.value) return note.textContent = "⚠ There is no text to copy.";
            try {
                await navigator.clipboard.writeText(text.value);
                note.textContent = "✓ Copied";
            } catch (error) {
                note.textContent = "⚠ Copy was blocked. Press Ctrl+A, then Ctrl+C.";
            }
        }
    });

    update();
})(document.getElementById("workspace"));
