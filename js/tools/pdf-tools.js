/* FormatZ: Split, Rotate, Watermark, Page Numbers, PDF to JPG, JPG to PDF. Files stay in the browser. */
(function (box) {
    document.body.classList.add("app");
    const id = new URLSearchParams(location.search).get("id");
    const images = id === "jpg-to-pdf";
    const extra = {
        "split-pdf": '<label>Pages <input id="pages" class="pick" placeholder="e.g. 1-3,5 (empty = every page)"></label>',
        "rotate-pdf": '<label>Turn <select id="angle"><option value="90">90° right</option><option value="180">180°</option><option value="270">90° left</option></select></label>',
        "crop-pdf": '<label>Trim from each edge (%) <input id="trim" class="pick" type="number" value="5" min="1" max="40"></label>',
        "watermark-pdf": '<label>Watermark text <input id="mark" class="pick" value="CONFIDENTIAL" maxlength="40"></label>'
    }[id] || "";
    box.innerHTML = `<div class="card"><label id="drop"><strong>Choose ${images ? "images" : "PDF"}</strong><span>or drag and drop (up to 25 MB)</span><input type="file" id="file" accept="${images ? "image/jpeg,image/png" : "application/pdf"}" ${images ? "multiple" : ""}></label>
        ${extra}<div class="actions"><button class="btn download" type="button" id="go">Create and download</button></div><p id="message" role="status"></p></div>`;
    const $ = x => box.querySelector("#" + x);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };
    let files = [];

    const load = src => new Promise((ok, fail) => { const s = document.createElement("script"); s.src = "js/vendor/" + src; s.onload = ok; s.onerror = fail; document.body.appendChild(s); });
    const save = (data, name, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    const savePdf = async (doc, name) => save(await doc.save(), name, "application/pdf");
    const fail = text => { throw Object.assign(new Error(text), { shown: true }); };

    function choose(list) {
        const all = [...list];
        if (!all.length) return;
        if (all.reduce((n, f) => n + f.size, 0) > 25 * 1024 * 1024) return say("⚠ No more than 25 MB is allowed.", "warning");
        if (!all.every(f => images ? /^image\/(jpeg|png)$/.test(f.type) : /\.pdf$/i.test(f.name))) return say(`✕ Please choose ${images ? "JPG or PNG images" : "a PDF file"}.`, "error");
        files = images ? all : all.slice(0, 1);
        say(`✓ Selected: ${files.map(f => f.name).join(", ")}`, "success");
    }

    // "1-3,5" becomes [0, 1, 2, 4]
    function pageList(text, total) {
        const out = [];
        for (const part of text.split(",")) {
            const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
            const from = m && +m[1], to = m && +(m[2] || m[1]);
            if (!m || from < 1 || to < from || to > total) fail(`Use page numbers from 1 to ${total}, such as 1-3,5.`);
            for (let p = from; p <= to; p++) out.push(p - 1);
        }
        return out;
    }

    async function imagesToPdf() {
        const doc = await PDFLib.PDFDocument.create();
        for (const file of files) {
            const bitmap = await createImageBitmap(file);
            const canvas = document.createElement("canvas");
            canvas.width = bitmap.width; canvas.height = bitmap.height;
            const draw = canvas.getContext("2d");
            draw.fillStyle = "#fff"; draw.fillRect(0, 0, canvas.width, canvas.height);
            draw.drawImage(bitmap, 0, 0);
            const picture = await doc.embedJpg(canvas.toDataURL("image/jpeg", 0.92));
            doc.addPage([canvas.width, canvas.height]).drawImage(picture, { x: 0, y: 0, width: canvas.width, height: canvas.height });
        }
        await savePdf(doc, "images.pdf");
    }

    async function toJpg(data, name) {
        await load("pdf.min.js"); await load("jszip.min.js");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "js/vendor/pdf.worker.min.js";
        const pdf = await pdfjsLib.getDocument({ data, isEvalSupported: false }).promise;
        if (pdf.numPages > 100) fail("Use a PDF with 100 pages or fewer.");
        const zip = new JSZip();
        for (let n = 1; n <= pdf.numPages; n++) {
            say(`Converting page ${n} of ${pdf.numPages}...`);
            const page = await pdf.getPage(n), view = page.getViewport({ scale: 2 });
            const canvas = document.createElement("canvas");
            canvas.width = view.width; canvas.height = view.height;
            await page.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise;
            const blob = await new Promise(ok => canvas.toBlob(ok, "image/jpeg", 0.9));
            if (pdf.numPages === 1) return save(blob, name + ".jpg", "image/jpeg");
            zip.file(`${name}-${n}.jpg`, blob);
        }
        save(await zip.generateAsync({ type: "blob" }), name + "-jpg.zip", "application/zip");
    }

    async function work() {
        if (images) { await load("pdf-lib.min.js"); return imagesToPdf(); }
        const data = await files[0].arrayBuffer(), name = files[0].name.replace(/\.pdf$/i, "");
        if (id === "pdf-to-jpg") return toJpg(data, name);
        await load("pdf-lib.min.js");
        const { PDFDocument, StandardFonts, degrees, rgb } = PDFLib;
        const doc = await PDFDocument.load(data), pages = doc.getPages();

        if (id === "split-pdf") {
            const copy = async list => { const out = await PDFDocument.create(); (await out.copyPages(doc, list)).forEach(p => out.addPage(p)); return out; };
            const wanted = $("pages").value.trim();
            if (wanted) return savePdf(await copy(pageList(wanted, pages.length)), name + "-pages.pdf");
            if (pages.length > 100) fail("Enter the pages you want; this PDF has over 100.");
            await load("jszip.min.js");
            const zip = new JSZip();
            for (let i = 0; i < pages.length; i++) zip.file(`${name}-${i + 1}.pdf`, await (await copy([i])).save());
            return save(await zip.generateAsync({ type: "blob" }), name + "-split.zip", "application/zip");
        }
        if (id === "crop-pdf") {
            const t = Number($("trim").value) / 100;
            if (!(t > 0 && t <= 0.4)) fail("Enter a trim between 1 and 40.");
            pages.forEach(p => { const b = p.getCropBox(); p.setCropBox(b.x + b.width * t, b.y + b.height * t, b.width * (1 - 2 * t), b.height * (1 - 2 * t)); });
        }
        else if (id === "rotate-pdf") pages.forEach(p => p.setRotation(degrees((p.getRotation().angle + Number($("angle").value)) % 360)));
        else {
            const font = await doc.embedFont(StandardFonts.HelveticaBold), mark = id === "watermark-pdf";
            const text = mark ? $("mark").value.trim() : "";
            if (mark && !text) fail("Enter the watermark text.");
            if (mark && !/^[\x20-\x7E]+$/.test(text)) fail("Use English letters, numbers and symbols only.");
            pages.forEach((page, i) => {
                const { width, height } = page.getSize();
                if (mark) {
                    const size = Math.min(width, height) / Math.max(6, text.length) * 1.4, w = font.widthOfTextAtSize(text, size), a = Math.PI / 4;
                    page.drawText(text, { x: width / 2 - w / 2 * Math.cos(a), y: height / 2 - w / 2 * Math.sin(a), size, font, rotate: degrees(45), color: rgb(0.5, 0.5, 0.5), opacity: 0.3 });
                } else {
                    const label = `${i + 1} / ${pages.length}`;
                    page.drawText(label, { x: (width - font.widthOfTextAtSize(label, 11)) / 2, y: 20, size: 11, font });
                }
            });
        }
        await savePdf(doc, `${name}-${id.replace("-pdf", "")}.pdf`);
    }

    $("file").onchange = () => choose($("file").files);
    addEventListener("dragover", e => e.preventDefault());
    addEventListener("drop", e => { e.preventDefault(); choose(e.dataTransfer.files); });
    $("go").onclick = async () => {
        if (!files.length) return say("⚠ Choose a file first.", "warning");
        $("go").disabled = true;
        say("Working...");
        try { await work(); say("✓ Downloaded", "success"); }
        catch (e) { say("✕ " + (e.shown ? e.message : "This file is damaged or password-protected."), "error"); }
        $("go").disabled = false;
    };
})(document.getElementById("workspace"));
