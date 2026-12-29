/* FormatZ tools: PDF to Word (text only), Compress PDF, Text Summarizer. Files stay in the browser. */
(function (box) {
    document.body.classList.add("app");
    const id = new URLSearchParams(location.search).get("id");
    const $ = x => box.querySelector("#" + x);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };

    if (id === "ai-text-summarizer") {
        box.innerHTML = `<div class="actions"><label>Sentences <input id="n" type="number" value="3" min="1" max="20"></label><button class="btn download" id="go">Summarize</button></div><p id="message" role="status"></p>
            <div class="panes"><div class="pane"><label for="in">Your text</label><textarea id="in"></textarea></div><div class="pane"><label for="out">Key sentences</label><textarea id="out" readonly></textarea></div></div>`;
        $("go").onclick = () => {
            const sentences = $("in").value.match(/[^.!?।]+[.!?।]*/g)?.map(s => s.trim()).filter(Boolean) || [];
            if (sentences.length < 2) return say("⚠ Enter at least two sentences.", "warning");
            const words = s => (s.toLowerCase().match(/[\p{L}\p{M}]{4,}/gu) || []), count = {};
            sentences.forEach(s => words(s).forEach(w => count[w] = (count[w] || 0) + 1));
            // sentences whose words appear often across the text score highest
            const keep = sentences.map((s, i) => [i, words(s).reduce((a, w) => a + count[w], 0) / (words(s).length || 1)])
                .sort((a, b) => b[1] - a[1]).slice(0, Math.max(1, Number($("n").value) || 3)).map(x => x[0]).sort((a, b) => a - b);
            $("out").value = keep.map(i => sentences[i]).join(" ");
            say("✓ Picked from your own sentences (no AI).", "success");
        };
        return;
    }

    const word = id === "pdf-to-word";
    const load = src => new Promise((ok, fail) => { const s = document.createElement("script"); s.src = "js/vendor/" + src; s.onload = ok; s.onerror = fail; document.body.appendChild(s); });
    let libs;
    box.innerHTML = `<div class="card"><p>${word ? "Extracts the text into a Word file. Images, tables and layout are not kept; scanned PDFs will not work." : "Turns each page into a compressed picture. Text can no longer be selected or searched. Best for scanned PDFs."}</p>
        <input type="file" id="file" class="pick" accept="application/pdf" aria-label="Choose PDF"><div class="actions"><button class="btn download" id="go">${word ? "Convert to Word" : "Compress PDF"}</button></div><p id="message" role="status"></p></div>`;
    const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    const xml = t => t.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;");

    async function toWord(pdf) {
        let body = "", letters = 0;
        for (let n = 1; n <= pdf.numPages; n++) {
            let line = "";
            const lines = [];
            for (const item of (await (await pdf.getPage(n)).getTextContent()).items) {
                line += item.str;
                if (item.hasEOL) { lines.push(line); line = ""; }
            }
            lines.push(line);
            letters += lines.join("").trim().length;
            if (n > 1) body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
            body += lines.map(l => `<w:p><w:r><w:t xml:space="preserve">${xml(l)}</w:t></w:r></w:p>`).join("");
        }
        if (!letters) throw new Error("No text found. This looks like a scanned PDF.");
        const zip = new JSZip(), ns = "http://schemas.openxmlformats.org";
        zip.file("[Content_Types].xml", `<?xml version="1.0"?><Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
        zip.file("_rels/.rels", `<?xml version="1.0"?><Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
        zip.file("word/document.xml", `<?xml version="1.0"?><w:document xmlns:w="${ns}/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`);
        return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    }

    async function compress(pdf) {
        const out = await PDFLib.PDFDocument.create();
        for (let n = 1; n <= pdf.numPages; n++) {
            say(`Compressing page ${n} of ${pdf.numPages}...`);
            const page = await pdf.getPage(n), size = page.getViewport({ scale: 1 }), view = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement("canvas");
            canvas.width = view.width; canvas.height = view.height;
            await page.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise;
            const jpg = await out.embedJpg(canvas.toDataURL("image/jpeg", 0.6));
            out.addPage([size.width, size.height]).drawImage(jpg, { x: 0, y: 0, width: size.width, height: size.height });
        }
        return new Blob([await out.save()], { type: "application/pdf" });
    }

    $("go").onclick = async () => {
        const file = $("file").files[0];
        if (!file) return say("⚠ Choose a PDF first.", "warning");
        if (file.size > 25 * 1024 * 1024) return say("⚠ File too large. No more than 25 MB is allowed.", "warning");
        $("go").disabled = true;
        try {
            say("Working...");
            libs ||= (async () => { await load("pdf.min.js"); await load(word ? "jszip.min.js" : "pdf-lib.min.js"); })();
            await libs;
            pdfjsLib.GlobalWorkerOptions.workerSrc = "js/vendor/pdf.worker.min.js";
            const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
            const blob = await (word ? toWord : compress)(pdf);
            if (!word && blob.size >= file.size) say("⚠ This PDF is already small; compressing would make it bigger.", "warning");
            else {
                save(blob, file.name.replace(/\.pdf$/i, "") + (word ? ".docx" : "-compressed.pdf"));
                say(`✓ Done: ${Math.round(file.size / 1024)} KB → ${Math.round(blob.size / 1024)} KB`, "success");
            }
        } catch (e) {
            say("✕ " + (e.message.startsWith("No text") ? e.message : "This PDF is damaged or password-protected."), "error");
        }
        $("go").disabled = false;
    };
})(document.getElementById("workspace"));
