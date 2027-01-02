/* FormatZ's own file icons, drawn in code: a folded page, a symbol and a name tag */
const fzIcon = (() => {
    const colors = { red: "#e5484d", blue: "#3b82f6", green: "#16a34a", orange: "#f08c00", violet: "#7c5cff", teal: "#0d9488", pink: "#db2777", slate: "#64748b" };
    const glyphs = {
        lines: "M19 22h22M19 29h26M19 36h18", grid: "M18 20h28v20H18zM18 27h28M18 34h28M28 20v20",
        photo: "M17 40l10-12 8 9 5-5 7 8zM39 22a3 3 0 100 .1", note: "M27 38V21l15-3v17M27 38a4 3 0 11-.1 0M42 35a4 3 0 11-.1 0",
        play: "M26 20l16 11-16 11z", code: "M26 22l-9 9 9 9M38 22l9 9-9 9", lock: "M22 30h20v12H22zM26 30v-4a6 6 0 0112 0v4",
        zip: "M32 16v4M32 23v4M32 30v4M28 37h8v6h-8z", sum: "M41 20H23l10 11-10 11h18", chart: "M18 42h28M23 42V32M32 42V22M41 42V27",
        spark: "M32 16l4 11 11 4-11 4-4 11-4-11-11-4 11-4z", swap: "M19 25h24l-6-6M45 37H21l6 6", cut: "M22 22l20 16M22 40l20-16M20 20a3 3 0 100 .1M20 42a3 3 0 100 .1", plus: "M32 20v22M21 31h22"
    };
    const files = { pdf: ["red", "lines"], txt: ["slate", "lines"], md: ["slate", "code"], docx: ["blue", "lines"], pptx: ["orange", "chart"], html: ["orange", "code"],
        xlsx: ["green", "grid"], ods: ["green", "grid"], csv: ["teal", "grid"], tsv: ["teal", "grid"], json: ["violet", "code"], xml: ["violet", "code"],
        jpg: ["green", "photo"], png: ["blue", "photo"], webp: ["teal", "photo"], gif: ["orange", "photo"], bmp: ["red", "photo"], svg: ["orange", "photo"], ico: ["violet", "photo"],
        mp3: ["pink", "note"], wav: ["violet", "note"], m4a: ["pink", "note"], ogg: ["orange", "note"], flac: ["teal", "note"], aac: ["red", "note"],
        mp4: ["violet", "play"], webm: ["blue", "play"], mov: ["slate", "play"], zip: ["orange", "zip"] };
    // tools and categories: [label, colour, symbol]
    const named = { "pdf-to-word": ["DOC", "blue", "swap"], "word-to-pdf": ["PDF", "red", "swap"], "merge-pdf": ["PDF", "red", "plus"], "split-pdf": ["PDF", "red", "cut"],
        "compress-pdf": ["PDF", "red", "zip"], "crop-pdf": ["CROP", "red", "cut"], "rotate-pdf": ["TURN", "red", "swap"], "watermark-pdf": ["MARK", "red", "lines"],
        "page-numbers-pdf": ["123", "red", "lines"], "office-converter": ["DOC", "blue", "swap"], "format-converter": ["ANY", "violet", "swap"], "zip-files": ["ZIP", "orange", "zip"],
        "image-resize": ["SIZE", "blue", "photo"], "image-compressor": ["MIN", "teal", "photo"], "video-to-mp3": ["MP3", "violet", "play"], "audio-converter": ["WAV", "pink", "note"],
        "json-formatter": ["JSON", "violet", "code"], "xml-formatter": ["XML", "violet", "code"], base64: ["B64", "slate", "code"], "uuid-generator": ["UUID", "slate", "code"],
        "url-encoder": ["URL", "blue", "code"], "hash-generator": ["HASH", "slate", "lock"], "password-generator": ["KEY", "green", "lock"], "csv-viewer": ["CSV", "teal", "grid"],
        "color-picker": ["HEX", "pink", "photo"], "invoice-maker": ["BILL", "green", "lines"], "qr-code-generator": ["QR", "slate", "grid"], "word-counter": ["ABC", "blue", "lines"],
        "case-converter": ["Aa", "blue", "swap"], "unit-converter": ["UNIT", "teal", "swap"], "ai-text-summarizer": ["SUM", "violet", "lines"],
        documents: ["DOC", "blue", "lines"], images: ["IMG", "green", "photo"], audio: ["A/V", "pink", "note"], developer: ["DEV", "violet", "code"], ai: ["AI", "pink", "spark"],
        security: ["SAFE", "green", "lock"], data: ["DATA", "teal", "chart"], calculators: ["CALC", "orange", "sum"], internet: ["WEB", "blue", "code"], color: ["HEX", "pink", "photo"],
        business: ["BIZ", "slate", "chart"], education: ["EDU", "orange", "lines"], everyday: ["DAY", "teal", "plus"], maps: ["MAP", "green", "photo"], more: ["MORE", "slate", "plus"], all: ["ALL", "slate", "grid"] };
    return key => {
        if (!key) return "";
        let spec = named[key];
        const to = key.split("-to-")[1];
        if (!spec && files[to]) spec = [to.toUpperCase(), ...files[to]];
        if (!spec && key.endsWith("-calculator")) spec = [key.split("-")[0].slice(0, 4).toUpperCase(), "orange", key.startsWith("scientific") ? "sum" : "chart"];
        if (!spec && /^(merge|split)-/.test(key)) spec = [key.split("-")[1].replace("excel", "xls").slice(0, 4).toUpperCase(), "teal", key.startsWith("merge") ? "plus" : "cut"];
        if (!spec) return "";
        const [label, color, glyph] = spec;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M14 4h26l14 14v36a6 6 0 01-6 6H14a6 6 0 01-6-6V10a6 6 0 016-6z" fill="${colors[color]}"/>`
            + `<path d="M40 4l14 14H44a4 4 0 01-4-4z" fill="#fff" opacity=".55"/><path d="${glyphs[glyph]}" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`
            + `<rect x="3" y="43" width="46" height="15" rx="5" fill="#111827" stroke="#fff" stroke-width="1.5"/><text x="26" y="54.5" fill="#fff" font-family="Arial" font-weight="bold" font-size="11" text-anchor="middle">${label}</text></svg>`;
        return "data:image/svg+xml," + encodeURIComponent(svg);
    };
})();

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
        const set = (el, key) => {
            const url = fzIcon(key);
            if (!el || !url || el.dataset.ico === key) return;
            el.dataset.ico = key;
            el.style.setProperty("--ico", `url("${url}")`);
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
    let sound;
    addEventListener("pointerdown", () => { sound ||= window.AudioContext && new AudioContext(); sound?.resume(); }, true);
    function pop(delay, pitch) {
        if (!sound) return;
        const osc = sound.createOscillator(), gain = sound.createGain(), at = sound.currentTime + delay;
        osc.frequency.setValueAtTime(pitch, at);
        osc.frequency.exponentialRampToValueAtTime(90, at + 0.12);
        gain.gain.setValueAtTime(0.25, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.14);
        osc.connect(gain).connect(sound.destination);
        osc.start(at);
        osc.stop(at + 0.15);
    }
    function burst() {
        pop(0, 700); pop(0.09, 950); pop(0.18, 1250);
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const colours = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#14b8a6"];
        for (let i = 0; i < 110; i++) {
            const paper = document.createElement("span"), side = i % 2;
            paper.className = "fz-paper";
            paper.style.cssText = `left:${side ? 92 : 8}vw;background:${colours[i % colours.length]};width:${6 + Math.random() * 8}px;height:${10 + Math.random() * 8}px`;
            document.documentElement.appendChild(paper);
            const x = (side ? -1 : 1) * Math.random() * 60, up = -(40 + Math.random() * 55), spin = Math.random() * 900;
            paper.animate([{ transform: "translate(0,0) rotate(0)" },
                { transform: `translate(${x * 0.7}vw,${up}vh) rotate(${spin}deg) rotateX(180deg)`, offset: 0.4 },
                { transform: `translate(${x}vw,12vh) rotate(${spin * 2}deg) rotateX(720deg)`, opacity: 0.2 }],
                { duration: 4200 + Math.random() * 1600, easing: "cubic-bezier(.2,.6,.5,1)", fill: "forwards" }).onfinish = () => paper.remove();
        }
    }

    /* every plain file chooser becomes the same drag and drop box */
    function dropZones() {
        document.querySelectorAll("#workspace input[type=file]:not([hidden])").forEach(input => {
            if (input.closest("#drop, .fz-drop")) return;
            const many = input.multiple, zone = document.createElement("label"), title = document.createElement("strong"), hint = document.createElement("span");
            zone.className = "fz-drop";
            title.textContent = many ? "Choose files" : "Choose file";
            hint.textContent = "or drag and drop here";
            input.before(zone);
            zone.append(title, hint, input);
            input.addEventListener("change", () => hint.textContent = [...input.files].map(f => f.name).join(", ") || "or drag and drop here");
            zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("over"); });
            zone.addEventListener("dragleave", () => zone.classList.remove("over"));
            zone.addEventListener("drop", e => {
                e.preventDefault();
                zone.classList.remove("over");
                if (!e.dataTransfer.files.length) return;
                input.files = e.dataTransfer.files;
                input.dispatchEvent(new Event("change", { bubbles: true }));
            });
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

/* the floating background shapes use the same icons */
document.querySelectorAll("#fzbg b").forEach((item, i) => {
    const keys = ["a-to-pdf", "a-to-docx", "a-to-xlsx", "a-to-jpg", "a-to-mp3", "a-to-png", "a-to-csv", "a-to-json", "zip-files", "a-to-mp4", "a-to-html", "a-to-pptx", "a-to-txt", "a-to-svg"];
    item.textContent = "";
    item.style.cssText += `;width:46px;height:46px;background:url("${fzIcon(keys[i % keys.length])}") center/contain no-repeat`;
});

/* search box on tool pages */
(function () {
    const header = document.querySelector("header");
    if (!header || !document.getElementById("workspace") || typeof fzSearch !== "function") return;
    const wrap = document.createElement("div");
    wrap.className = "fz-search";
    wrap.innerHTML = '<input id="fzQ" type="search" placeholder="Search tools..." aria-label="Search tools" autocomplete="off"><div hidden></div>';
    header.insertBefore(wrap, header.querySelector("#megaBtn, #related, #fzTheme"));
    const input = wrap.firstChild, list = wrap.lastChild;
    let found = [];
    input.addEventListener("input", () => {
        found = fzSearch(input.value).slice(0, 8);
        list.replaceChildren(...found.map(t => Object.assign(document.createElement("a"), { href: "tool.html?id=" + t.id, textContent: t.name })));
        if (!found.length) list.textContent = "No tools found";
        list.hidden = !input.value.trim();
    });
    input.addEventListener("keydown", e => {
        if (e.key === "Enter" && found[0]) fzGo("tool.html?id=" + found[0].id);
        if (e.key === "Escape") list.hidden = true;
    });
    addEventListener("click", e => { if (!wrap.contains(e.target)) list.hidden = true; });
})();
