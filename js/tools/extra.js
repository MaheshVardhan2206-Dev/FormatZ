/* FormatZ: Edit PDF, PDF Forms, OCR and AI Assistant */
(function (box) {
    document.body.classList.add("app");
    const id = new URLSearchParams(location.search).get("id");
    const $ = x => box.querySelector("#" + x);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };
    const load = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = "js/vendor/" + src; s.onload = ok; s.onerror = no; document.body.appendChild(s); });
    const save = (data, name, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    const card = (accept, controls, button) => box.innerHTML = `<div class="card wide"><input type="file" id="file" accept="${accept}">${controls}<div class="actions"><button class="btn download" type="button" id="go">${button}</button></div><p id="message" role="status"></p></div>`;
    const small = f => f && f.size <= 25 * 1024 * 1024;

    async function pdfTools(file) {
        if (!window.pdfjsLib) await load("pdf.min.js");
        if (!window.PDFLib) await load("pdf-lib.min.js");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "js/vendor/pdf.worker.min.js";
        return file.arrayBuffer();
    }

    if (id === "edit-pdf") {
        card("application/pdf", `<div class="tools"><select id="mode" aria-label="Tool"><option value="text">Add text</option><option value="cover">Cover with white box</option></select>
            <input id="words" class="pick" placeholder="Text to add (English)"><input id="size" class="pick" type="number" value="16" min="6" max="72" aria-label="Text size">
            <button class="btn" type="button" id="prev">◀</button><span id="num"></span><button class="btn" type="button" id="next">▶</button><button class="btn" type="button" id="undo">Undo</button></div>
            <p>Click the page to place. A white box only hides content; it does not delete it, so do not use it for secrets.</p><div class="sheet"><canvas id="page"></canvas></div>`, "Save PDF");
        let bytes, pdf, view, number = 1, turn = 0, name, edits = [];
        const draw = async () => {
            const mine = ++turn, page = await pdf.getPage(number);
            view = page.getViewport({ scale: 1.2 });
            const off = Object.assign(document.createElement("canvas"), { width: view.width, height: view.height });
            await page.render({ canvasContext: off.getContext("2d"), viewport: view }).promise;
            if (mine !== turn) return;
            const c = $("page"), g = c.getContext("2d");
            c.width = off.width; c.height = off.height;
            g.drawImage(off, 0, 0);
            for (const e of edits.filter(e => e.page === number)) {
                const [x, y] = view.convertToViewportPoint(e.x, e.y);
                if (e.text) { g.fillStyle = "#000"; g.font = `${e.size * 1.2}px Helvetica, Arial`; g.fillText(e.text, x, y); }
                else { g.fillStyle = "#fff"; g.strokeStyle = "#999"; g.fillRect(x, y - 24, 144, 24); g.strokeRect(x, y - 24, 144, 24); }
            }
            $("num").textContent = `${number} / ${pdf.numPages}`;
        };
        $("file").onchange = async () => {
            const file = $("file").files[0];
            if (!small(file)) return say("⚠ Choose a PDF up to 25 MB.", "warning");
            try {
                bytes = await pdfTools(file);
                pdf = await pdfjsLib.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
                name = file.name.replace(/\.pdf$/i, ""); number = 1; edits = [];
                await draw(); say("");
            } catch { pdf = null; say("✕ This PDF could not be opened.", "error"); }
        };
        $("page").onclick = e => {
            if (!pdf) return;
            const r = $("page").getBoundingClientRect(), text = $("mode").value === "text" ? $("words").value : "";
            if ($("mode").value === "text" && !/^[\x20-\x7E]+$/.test(text)) return say("⚠ Type some English text first.", "warning");
            const [x, y] = view.convertToPdfPoint((e.clientX - r.left) * $("page").width / r.width, (e.clientY - r.top) * $("page").height / r.height);
            edits.push({ page: number, x, y, text, size: Number($("size").value) || 16, angle: view.rotation });
            say(""); draw();
        };
        $("prev").onclick = () => { if (pdf && number > 1) { number--; draw(); } };
        $("next").onclick = () => { if (pdf && number < pdf.numPages) { number++; draw(); } };
        $("undo").onclick = () => { edits.pop(); if (pdf) draw(); };
        $("go").onclick = async () => {
            if (!edits.length) return say("⚠ Add something to the page first.", "warning");
            try {
                const { PDFDocument, StandardFonts, degrees, rgb } = PDFLib;
                const doc = await PDFDocument.load(bytes), font = await doc.embedFont(StandardFonts.Helvetica);
                for (const e of edits) {
                    const page = doc.getPage(e.page - 1), rotate = degrees(e.angle);
                    if (e.text) page.drawText(e.text, { x: e.x, y: e.y, size: e.size, font, rotate });
                    else page.drawRectangle({ x: e.x, y: e.y, width: 120, height: 20, color: rgb(1, 1, 1), rotate });
                }
                save(await doc.save(), name + "-edited.pdf", "application/pdf");
                say("✓ Saved", "success");
            } catch { say("✕ Could not save this PDF.", "error"); }
        };
    }

    if (id === "pdf-forms") {
        card("application/pdf", '<div id="fields"></div><label><input type="checkbox" id="flat"> Lock the answers (flatten)</label>', "Save filled PDF");
        let doc, form, name, inputs = [];
        $("file").onchange = async () => {
            const file = $("file").files[0];
            if (!small(file)) return say("⚠ Choose a PDF up to 25 MB.", "warning");
            inputs = []; doc = null; $("fields").replaceChildren();
            try {
                doc = await PDFLib.PDFDocument.load(await pdfTools(file)); form = doc.getForm(); name = file.name.replace(/\.pdf$/i, "");
                for (const field of form.getFields()) {
                    let input;
                    if (field instanceof PDFLib.PDFTextField) input = Object.assign(document.createElement("input"), { value: field.getText() || "" });
                    else if (field instanceof PDFLib.PDFCheckBox) input = Object.assign(document.createElement("input"), { type: "checkbox", checked: field.isChecked() });
                    else if (field.getOptions) { input = document.createElement("select"); ["", ...field.getOptions()].forEach(o => input.add(new Option(o))); input.value = [].concat(field.getSelected() || "")[0] || ""; }
                    else continue;
                    const label = document.createElement("label");
                    label.append(field.getName(), input);
                    $("fields").appendChild(label);
                    inputs.push([field, input]);
                }
                inputs.length ? say(`✓ ${inputs.length} fields found`, "success") : say("⚠ This PDF has no fillable fields. Use Edit PDF instead.", "warning");
            } catch { say("✕ This PDF could not be opened.", "error"); }
        };
        $("go").onclick = async () => {
            if (!inputs.length) return say("⚠ Choose a PDF form first.", "warning");
            try {
                for (const [field, input] of inputs) {
                    if (input.type === "checkbox") input.checked ? field.check() : field.uncheck();
                    else if (field instanceof PDFLib.PDFTextField) field.setText(input.value);
                    else if (input.value) field.select(input.value);
                }
                if ($("flat").checked) form.flatten();
                save(await doc.save(), name + "-filled.pdf", "application/pdf");
                say("✓ Saved", "success");
            } catch { say("✕ Use English text, and check that values fit the fields.", "error"); }
        };
    }

    if (id === "ocr") {
        card("image/png,image/jpeg,image/webp,application/pdf", '<p>Reads English text from photos and scanned PDFs, on your device. Check the result for mistakes.</p><textarea id="out" aria-label="Text found" rows="10"></textarea>', "Read text");
        $("go").onclick = async () => {
            const file = $("file").files[0];
            if (!small(file)) return say("⚠ Choose an image or PDF up to 25 MB.", "warning");
            $("go").disabled = true; say("Reading. The first time takes longer..."); $("out").value = "";
            let worker;
            try {
                if (!window.Tesseract) await load("ocr/tesseract.min.js");
                const folder = new URL("js/vendor/ocr", location.href).href;
                worker = await Tesseract.createWorker("eng", 1, { workerPath: folder + "/worker.min.js", corePath: folder, langPath: folder, workerBlobURL: false });
                const pages = [];
                if (/\.pdf$/i.test(file.name)) {
                    const pdf = await pdfjsLib_open(file);
                    for (let n = 1; n <= Math.min(pdf.numPages, 20); n++) {
                        const page = await pdf.getPage(n), view = page.getViewport({ scale: 2 }), c = Object.assign(document.createElement("canvas"), { width: view.width, height: view.height });
                        await page.render({ canvasContext: c.getContext("2d"), viewport: view }).promise;
                        say(`Reading page ${n}...`);
                        pages.push((await worker.recognize(c)).data.text);
                    }
                } else pages.push((await worker.recognize(file)).data.text);
                $("out").value = pages.join("\n").trim();
                $("out").value ? say("✓ Done", "success") : say("⚠ No text was found.", "warning");
            } catch { say("✕ Could not read this file. Open the site with Live Server.", "error"); }
            await worker?.terminate();
            $("go").disabled = false;
        };
        async function pdfjsLib_open(file) { const data = await pdfTools(file); return pdfjsLib.getDocument({ data, isEvalSupported: false }).promise; }
    }

    if (id === "ai-assistant") {
        box.innerHTML = `<div class="card wide"><p>Your text is sent through your local server to Anthropic's AI. Do not paste secrets. Answers can be wrong.</p>
            <div class="tools"><select id="task" aria-label="Task"><option value="summarize">Summarize</option><option value="rewrite">Improve writing</option><option value="translate">Translate</option><option value="ask">Ask or write</option></select>
            <input id="lang" class="pick" value="Telugu" aria-label="Translate to"></div><textarea id="in" rows="6" aria-label="Your text" placeholder="Type or paste here"></textarea>
            <div class="actions"><button class="btn download" type="button" id="go">Ask AI</button></div><p id="message" role="status"></p><textarea id="out" rows="8" readonly aria-label="Answer"></textarea></div>`;
        $("go").onclick = async () => {
            if (!$("in").value.trim()) return say("⚠ Type something first.", "warning");
            $("go").disabled = true; say("Thinking..."); $("out").value = "";
            try {
                const r = await fetch("http://127.0.0.1:8787/ai", { method: "POST", body: JSON.stringify({ task: $("task").value, lang: $("lang").value, text: $("in").value }) });
                const text = await r.text();
                if (r.ok) { $("out").value = text; say("✓ Done", "success"); } else say("✕ " + text, "error");
            } catch { say("✕ Server is not running. Start it with: node server/server.js", "error"); }
            $("go").disabled = false;
        };
    }
})(document.getElementById("workspace"));
