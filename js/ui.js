/* FormatZ: colourful icons, click animations, drag and drop, PDF page previews */
(function () {
    const icons = {
        "format-converter": "🔁", "zip-files": "🗜️",
        "pdf-to-word": "📝", "word-to-pdf": "📑", "merge-pdf": "🧩", "compress-pdf": "🗜️", "split-pdf": "✂️", "rotate-pdf": "🔄", "watermark-pdf": "💧",
        "page-numbers-pdf": "🔢", "pdf-to-jpg": "🏞️", "jpg-to-pdf": "📕", "crop-pdf": "📐", "image-resize": "↔️", "image-compressor": "📦", "jpg-to-png": "🖼️",
        "video-to-mp3": "🎬", "audio-converter": "🎵", "json-formatter": "🧾", "xml-formatter": "🏷️", "base64": "🔐", "uuid-generator": "🆔", "url-encoder": "🔗",
        "ai-text-summarizer": "✨", "hash-generator": "#️⃣", "password-generator": "🔑", "csv-viewer": "📊", "color-picker": "🎨", "invoice-maker": "🧾",
        "qr-code-generator": "🔳", "word-counter": "🔤", "case-converter": "🔠", "unit-converter": "📏", "scientific-calculator": "🧮", "grade-calculator": "🎓",
        "distance-calculator": "🗺️", "sip-calculator": "📈", "swp-calculator": "💸", "lumpsum-calculator": "💰", "fd-calculator": "🏦", "rd-calculator": "🪙",
        "emi-calculator": "🏠", "ppf-calculator": "🛡️", "cagr-calculator": "🚀", "gst-calculator": "🧾",
        all: "🧰", documents: "📄", images: "🖼️", audio: "🎧", developer: "💻", ai: "🤖", security: "🔒", data: "📊", calculators: "🧮",
        internet: "🌐", color: "🎨", business: "💼", education: "🎓", everyday: "⏰", maps: "📍", more: "➕"
    };
    const idOf = a => new URL(a.href, location.href).searchParams.get("id");
    function decorate() {
        const types = { jpg: "🖼️", png: "🖼️", webp: "🖼️", bmp: "🖼️", ico: "🔷", gif: "🖼️", svg: "🖼️", pdf: "📕", txt: "📃", html: "🌐", docx: "📘", md: "📝", pptx: "📙",
            xlsx: "📗", ods: "📗", csv: "📊", tsv: "📊", json: "🧾", mp3: "🎵", wav: "🎧" };
        const set = (el, key) => {
            const icon = icons[key] || types[(key || "").split("-to-")[1]] || (key?.startsWith("merge-") ? "🧩" : key?.startsWith("split-") ? "✂️" : "");
            if (el && icon && el.dataset.ico !== icon) el.dataset.ico = icon;
        };
        document.querySelectorAll(".siblings a, #mega a, a.tool:not(.group), a.popular-tool").forEach(a => set(a, idOf(a)));
        document.querySelectorAll("a.tool.group").forEach(a => set(a, (FZ_CATEGORIES.find(c => c.name === a.querySelector("h3")?.textContent) || {}).id));
        document.querySelectorAll("aside a[data-k]").forEach(a => set(a, a.dataset.k));
        document.querySelectorAll(".category-card").forEach(a => set(a, a.dataset.category.split(" ")[0]));
        const id = new URLSearchParams(location.search).get("id");
        set(document.getElementById("name"), id);
    }

    function ripple(e) {
        const el = e.target.closest("button, .btn, a.tool, .category-card, .siblings a");
        if (!el) return;
        const dot = document.createElement("span");
        dot.className = "fz-ripple";
        dot.style.left = e.clientX + "px";
        dot.style.top = e.clientY + "px";
        document.documentElement.appendChild(dot);
        setTimeout(() => dot.remove(), 600);
    }
    function burst() {
        for (let i = 0; i < 18; i++) {
            const bit = document.createElement("span");
            bit.className = "fz-bit";
            bit.textContent = ["✨", "🎉", "⭐", "✅"][i % 4];
            bit.style.left = 20 + Math.random() * 60 + "vw";
            bit.style.animationDelay = Math.random() * 0.3 + "s";
            document.documentElement.appendChild(bit);
            setTimeout(() => bit.remove(), 1800);
        }
    }

    /* every plain file chooser also accepts drag and drop */
    function dropZones() {
        const input = document.querySelector("#workspace .card input[type=file]:not(#drop input)");
        const card = input?.closest(".card");
        if (!card || card.dataset.drop) return;
        card.dataset.drop = "1";
        card.insertAdjacentHTML("afterbegin", '<p class="fz-hint">📥 Drag and drop your file here, or choose it below</p>');
        card.addEventListener("dragover", e => { e.preventDefault(); card.classList.add("over"); });
        card.addEventListener("dragleave", () => card.classList.remove("over"));
        card.addEventListener("drop", e => {
            e.preventDefault();
            card.classList.remove("over");
            if (!e.dataTransfer.files.length) return;
            input.files = e.dataTransfer.files;
            input.dispatchEvent(new Event("change", { bubbles: true }));
        });
    }

    /* page thumbnails for PDF tools; on Split, click pages to choose them */
    let turn = 0;
    async function preview(list) {
        const card = document.querySelector("#workspace .card"), pdfs = [...list].filter(f => /\.pdf$/i.test(f.name));
        if (!card || !pdfs.length || /zip-files/.test(location.search) || pdfs.some(f => f.size > 25 * 1024 * 1024)) return;
        const mine = ++turn;
        card.querySelector(".fz-pages")?.remove();
        const strip = document.createElement("div");
        strip.className = "fz-pages";
        card.querySelector(".actions").before(strip);
        card.classList.add("wide");
        try {
            if (!window.pdfjsLib) await new Promise((ok, fail) => { const s = document.createElement("script"); s.src = "js/vendor/pdf.min.js"; s.onload = ok; s.onerror = fail; document.body.appendChild(s); });
            pdfjsLib.GlobalWorkerOptions.workerSrc = "js/vendor/pdf.worker.min.js";
            const split = new URLSearchParams(location.search).get("id") === "split-pdf";
            for (const file of pdfs) {
                const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
                const count = pdfs.length > 1 ? 1 : Math.min(pdf.numPages, 40);
                for (let n = 1; n <= count && mine === turn; n++) {
                    const page = await pdf.getPage(n), view = page.getViewport({ scale: 110 / page.getViewport({ scale: 1 }).width });
                    const item = document.createElement("figure"), canvas = document.createElement("canvas");
                    canvas.width = view.width; canvas.height = view.height;
                    await page.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise;
                    const label = document.createElement("figcaption");
                    label.textContent = pdfs.length > 1 ? file.name : n;
                    item.append(canvas, label);
                    if (split) item.onclick = () => {
                        item.classList.toggle("picked");
                        document.getElementById("pages").value = [...strip.querySelectorAll(".picked figcaption")].map(c => c.textContent).join(",");
                    };
                    strip.appendChild(item);
                }
            }
        } catch { strip.textContent = "Preview is not available for this file."; }
    }
    addEventListener("change", e => { if (e.target.type === "file") preview(e.target.files); }, true);
    addEventListener("drop", e => { if (document.querySelector("#workspace #drop") && e.dataTransfer?.files.length) preview(e.dataTransfer.files); }, true);

    document.addEventListener("pointerdown", ripple);
    let last = "";
    new MutationObserver(() => {
        decorate();
        dropZones();
        const box = document.getElementById("workspace");
        const state = box?.dataset.state || "";
        if (state === "success" && last !== "success") burst();
        last = state;
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"] });
    decorate();
    dropZones();
})();

/* Preview: see the finished file before saving it */
(function () {
    let wanted = false;
    const load = src => new Promise((ok, fail) => { const s = document.createElement("script"); s.src = "js/vendor/" + src; s.onload = ok; s.onerror = fail; document.body.appendChild(s); });
    const el = (tag, props) => Object.assign(document.createElement(tag), props);

    async function show(blob, name) {
        const dialog = el("dialog", { id: "fzPreview" }), body = el("div", { className: "body", textContent: "Loading preview..." });
        const save = el("button", { type: "button", className: "save", textContent: "⬇ Download" }), close = el("button", { type: "button", textContent: "Close" });
        const url = URL.createObjectURL(blob);
        save.onclick = () => el("a", { href: url, download: name }).click();
        close.onclick = () => dialog.close();
        dialog.onclose = () => { dialog.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); };
        const bar = el("div", { className: "bar" });
        bar.append(el("strong", { textContent: name }), save, close);
        dialog.append(bar, body);
        document.body.appendChild(dialog);
        dialog.showModal();
        const ext = name.split(".").pop().toLowerCase();
        const text = t => body.replaceChildren(el("pre", { textContent: t.slice(0, 20000) }));
        try {
            if (/^(png|jpg|jpeg|webp|bmp|ico|gif)$/.test(ext)) body.replaceChildren(el("img", { src: url, alt: name }));
            else if (/^(mp3|wav)$/.test(ext)) body.replaceChildren(el("audio", { src: url, controls: true }));
            else if (ext === "pdf") {
                if (!window.pdfjsLib) await load("pdf.min.js");
                pdfjsLib.GlobalWorkerOptions.workerSrc = "js/vendor/pdf.worker.min.js";
                const pdf = await pdfjsLib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
                body.replaceChildren();
                for (let n = 1; n <= Math.min(pdf.numPages, 20) && dialog.open; n++) {
                    const page = await pdf.getPage(n), view = page.getViewport({ scale: 1.2 }), canvas = el("canvas", { width: view.width, height: view.height });
                    await page.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise;
                    body.appendChild(canvas);
                }
            } else if (/^(zip|docx|xlsx|ods)$/.test(ext)) {
                if (!window.JSZip) await load("jszip.min.js");
                const zip = await JSZip.loadAsync(await blob.arrayBuffer());
                const part = zip.file("word/document.xml") || zip.file("content.xml") || zip.file("xl/worksheets/sheet1.xml");
                if (ext === "zip" || !part) return text("Files inside:\n\n" + Object.keys(zip.files).join("\n"));
                const xml = await part.async("string");
                const lines = xml.replace(/<\/(w:p|text:p|row|table:table-row)>/g, "\n").replace(/<\/(c|table:table-cell)>/g, "\t").replace(/<[^>]*>/g, "");
                text(new DOMParser().parseFromString(lines, "text/html").documentElement.textContent);
            } else text(await blob.text());
        } catch { body.textContent = "Preview is not available. You can still download the file."; }
    }

    const realClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
        if (!wanted || !this.download || !/^(blob|data):/.test(this.href)) return realClick.call(this);
        wanted = false;
        const name = this.download;
        fetch(this.href).then(r => r.blob()).then(b => show(b, name));
    };
    // a normal click on any other button downloads as usual
    addEventListener("click", e => { if (e.isTrusted && !e.target.closest(".fz-look")) wanted = false; }, true);

    function addButtons() {
        document.querySelectorAll("#workspace .actions button").forEach(button => {
            if (button.dataset.look || button.classList.contains("fz-look") || !/download|convert|compress|merge|split/i.test(button.textContent)) return;
            button.dataset.look = "1";
            const look = el("button", { type: "button", className: "btn fz-look", textContent: "👁 Preview" });
            look.onclick = () => { wanted = true; button.click(); };
            button.before(look);
        });
    }
    new MutationObserver(addButtons).observe(document.body, { childList: true, subtree: true });
    addButtons();
    document.querySelector(".siblings a.active")?.scrollIntoView({ block: "nearest" });
})();
