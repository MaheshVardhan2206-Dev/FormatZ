/* FormatZ: format conversion, merge and split. Files stay in the browser. */
(function (box) {
    document.body.classList.add("app");
    const id = window.fzPair || new URLSearchParams(location.search).get("id");
    const [a, b] = id.split("-to-");
    const merge = id.startsWith("merge-"), split = id.startsWith("split-");
    const kind = b ? null : id.split("-")[1];
    const accept = b ? (a === "jpg" ? ".jpg,.jpeg" : a === "html" ? ".html,.htm" : "." + a)
        : { images: ".jpg,.jpeg,.png,.webp", image: ".jpg,.jpeg,.png,.webp", text: ".txt,.md", csv: ".csv", excel: ".xlsx" }[kind];
    const extra = { "split-csv": ["Rows per file", 1000], "split-text": ["Lines per file", 1000], "split-image": ["Pieces across and down", 2] }[id];

    box.innerHTML = `<div class="card"><label id="drop"><strong>Choose ${split ? "a file" : "files"}</strong><span>or drag and drop (${accept}, up to 25 MB)</span><input type="file" id="file" accept="${accept}" ${split ? "" : "multiple"}></label>
        ${extra ? `<label>${extra[0]} <input id="n" class="pick" type="number" min="2" value="${extra[1]}"></label>` : ""}
        <div class="actions"><button class="btn download" type="button" id="go">${b ? "Convert to " + b.toUpperCase() : merge ? "Merge" : "Split"} and download</button></div>
        <p id="message" role="status"></p><iframe id="page" sandbox="allow-same-origin allow-modals" title="Print preview" hidden></iframe></div>`;
    const $ = x => box.querySelector("#" + x);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };
    const fail = text => { throw Object.assign(new Error(text), { shown: true }); };
    let files = [];

    const libs = {};
    const load = src => libs[src] ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "js/vendor/" + src; s.onload = ok; s.onerror = no; document.body.appendChild(s); });
    const blobOf = (text, type = "text/plain") => new Blob([text], { type });
    const esc = t => String(t).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
    const stem = f => f.name.replace(/\.\w+$/, "");
    const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
    const toBlob = (c, type) => new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error()), type, 0.92));
    const xmlOf = text => new DOMParser().parseFromString(text, "application/xml");
    const tags = (node, name) => [...node.getElementsByTagNameNS("*", name)];

    async function zipOf(entries, mimeType) {
        await load("jszip.min.js");
        const zip = new JSZip();
        entries.forEach(([name, data]) => zip.file(name, data));
        return zip.generateAsync({ type: "blob", mimeType });
    }
    const ns = "http://schemas.openxmlformats.org", head = '<?xml version="1.0" encoding="UTF-8"?>';
    function office(part, type, extraFiles, overrides = "") {
        return zipOf([["[Content_Types].xml", `${head}<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/${part}" ContentType="application/vnd.openxmlformats-officedocument.${type}.main+xml"/>${overrides}</Types>`],
            ["_rels/.rels", `${head}<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="${part}"/></Relationships>`], ...extraFiles]);
    }
    const docx = text => office("word/document.xml", "wordprocessingml.document", [["word/document.xml",
        `${head}<w:document xmlns:w="${ns}/wordprocessingml/2006/main"><w:body>${text.split("\n").map(l => `<w:p><w:r><w:t xml:space="preserve">${esc(l)}</w:t></w:r></w:p>`).join("")}</w:body></w:document>`]]);

    /* spreadsheets: a book is a list of { name, rows } */
    function parseCsv(text, sep) {
        const rows = [[""]];
        let quoted = false;
        for (let i = 0; i < text.length; i++) {
            const c = text[i], row = rows[rows.length - 1];
            if (c === '"' && (quoted || !row[row.length - 1])) { if (quoted && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else quoted = !quoted; }
            else if (c === sep && !quoted) row.push("");
            else if (c === "\n" && !quoted) rows.push([""]);
            else if (c !== "\r" || quoted) row[row.length - 1] += c;
        }
        return rows.filter(r => r.length > 1 || r[0]);
    }
    const toCsv = (rows, sep) => rows.map(r => r.map(v => v.includes(sep) || /["\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(sep)).join("\r\n");

    async function readBook(file, type) {
        if (type === "csv" || type === "tsv") return [{ name: "Sheet1", rows: parseCsv((await file.text()).replace(/^\uFEFF/, ""), type === "csv" ? "," : "\t") }];
        if (type === "json") {
            let data;
            try { data = JSON.parse(await file.text()); } catch { fail("This is not valid JSON."); }
            const list = Array.isArray(data) ? data : [data];
            const cell = v => v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
            if (list.every(Array.isArray)) return [{ name: "Sheet1", rows: list.map(r => r.map(cell)) }];
            const keys = [...new Set(list.flatMap(o => Object.keys(o || {})))];
            return [{ name: "Sheet1", rows: [keys, ...list.map(o => keys.map(k => cell(o?.[k])))] }];
        }
        await load("jszip.min.js");
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        const read = async path => zip.file(path) ? xmlOf(await zip.file(path).async("string")) : fail("This file could not be read.");
        if (type === "ods") return tags(await read("content.xml"), "table").map(t => ({
            name: t.getAttribute("table:name") || "Sheet",
            rows: tags(t, "table-row").map(r => tags(r, "table-cell").flatMap(c => Array(Math.min(+c.getAttribute("table:number-columns-repeated") || 1, 50)).fill(tags(c, "p").map(p => p.textContent).join("\n"))))
                .map(r => { while (r.length && !r[r.length - 1]) r.pop(); return r; }).filter(r => r.length)
        }));
        const shared = zip.file("xl/sharedStrings.xml") ? tags(await read("xl/sharedStrings.xml"), "si").map(s => tags(s, "t").map(t => t.textContent).join("")) : [];
        const links = Object.fromEntries(tags(await read("xl/_rels/workbook.xml.rels"), "Relationship").map(r => [r.getAttribute("Id"), r.getAttribute("Target")]));
        const book = [];
        for (const sheet of tags(await read("xl/workbook.xml"), "sheet")) {
            const target = links[sheet.getAttribute("r:id")];
            const xml = await read(target.startsWith("/") ? target.slice(1) : "xl/" + target);
            const rows = tags(xml, "row").map(r => {
                const out = [];
                tags(r, "c").forEach(c => {
                    const letters = (c.getAttribute("r") || "").replace(/\d/g, "");
                    const col = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : out.length;
                    const t = c.getAttribute("t"), v = tags(c, "v")[0]?.textContent ?? "";
                    out[col] = t === "s" ? shared[+v] : t === "inlineStr" ? tags(c, "t").map(x => x.textContent).join("") : v;
                });
                return Array.from(out, v => v ?? "");
            });
            book.push({ name: sheet.getAttribute("name"), rows });
        }
        return book;
    }

    const isNumber = v => /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(v);
    function xlsx(book) {
        const cell = v => isNumber(v) ? `<c><v>${v}</v></c>` : `<c t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
        const used = new Set();
        const names = book.map((s, i) => { let n = s.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 27) || "Sheet"; if (used.has(n.toLowerCase())) n += " " + (i + 1); used.add(n.toLowerCase()); return n; });
        return office("xl/workbook.xml", "spreadsheetml.sheet", [
            ["xl/workbook.xml", `${head}<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
            ["xl/_rels/workbook.xml.rels", `${head}<Relationships xmlns="${ns}/package/2006/relationships">${book.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}</Relationships>`],
            ...book.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, `${head}<worksheet xmlns="${ns}/spreadsheetml/2006/main"><sheetData>${s.rows.map(r => `<row>${r.map(cell).join("")}</row>`).join("")}</sheetData></worksheet>`])
        ], book.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join(""));
    }
    function ods(book) {
        const o = "urn:oasis:names:tc:opendocument:xmlns:", mime = "application/vnd.oasis.opendocument.spreadsheet";
        const tables = book.map(s => `<table:table table:name="${esc(s.name)}">${s.rows.map(r => `<table:table-row>${r.map(v => `<table:table-cell office:value-type="${isNumber(v) ? `float" office:value="${v}` : "string"}"><text:p>${esc(v)}</text:p></table:table-cell>`).join("")}</table:table-row>`).join("")}</table:table>`).join("");
        return zipOf([["mimetype", mime],
            ["META-INF/manifest.xml", `${head}<manifest:manifest xmlns:manifest="${o}manifest:1.0"><manifest:file-entry manifest:full-path="/" manifest:media-type="${mime}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/></manifest:manifest>`],
            ["content.xml", `${head}<office:document-content xmlns:office="${o}office:1.0" xmlns:table="${o}table:1.0" xmlns:text="${o}text:1.0" office:version="1.2"><office:body><office:spreadsheet>${tables}</office:spreadsheet></office:body></office:document-content>`]], mime);
    }
    const htmlTable = book => book.map(s => `<h2>${esc(s.name)}</h2><table>${s.rows.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</table>`).join("");
    const fullPage = (title, body) => `<!DOCTYPE html><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:Arial;margin:32px;color:#000;background:#fff}table{border-collapse:collapse}td{border:1px solid #999;padding:4px 8px}img{max-width:100%}pre{white-space:pre-wrap}</style>${body}`;

    async function printPdf(html) {
        $("page").hidden = false;
        await new Promise(ok => { $("page").onload = ok; $("page").srcdoc = html; });
        $("page").contentWindow.print();
        return null;
    }

    async function fromTable(file) {
        const book = await readBook(file, a), rows = book[0]?.rows || [];
        if (!rows.length) fail("No data found in this file.");
        if (b === "xlsx") return xlsx(book);
        if (b === "ods") return ods(book);
        if (b === "csv") return blobOf("\uFEFF" + toCsv(rows, ","), "text/csv");
        if (b === "tsv") return blobOf(toCsv(rows, "\t"));
        if (b === "json") {
            const [keys, ...rest] = rows;
            return blobOf(JSON.stringify(rest.map(r => Object.fromEntries(keys.map((k, i) => [k || "column" + (i + 1), r[i] ?? ""]))), null, 2), "application/json");
        }
        const page = fullPage(file.name, htmlTable(book));
        return b === "html" ? blobOf(page, "text/html") : printPdf(page);
    }

    async function fromDocument(file) {
        let text = "", html = "";
        if (a === "docx") {
            await load("mammoth.browser.min.js");
            const arrayBuffer = await file.arrayBuffer();
            html = (await mammoth.convertToHtml({ arrayBuffer })).value.replace(/ href="(?!https?:|#)[^"]*"/gi, "");
            text = (await mammoth.extractRawText({ arrayBuffer })).value;
        } else if (a === "pptx") {
            await load("jszip.min.js");
            const zip = await JSZip.loadAsync(await file.arrayBuffer());
            const slides = zip.file(/^ppt\/slides\/slide\d+\.xml$/).sort((x, y) => parseInt(x.name.match(/\d+/)) - parseInt(y.name.match(/\d+/)));
            const parts = await Promise.all(slides.map(async (s, i) => `Slide ${i + 1}\n` + tags(xmlOf(await s.async("string")), "p").map(p => tags(p, "t").map(t => t.textContent).join("")).filter(Boolean).join("\n")));
            text = parts.join("\n\n");
        } else if (a === "pdf") {
            const pdf = await openPdf(file);
            for (let n = 1; n <= pdf.numPages; n++) text += (await (await pdf.getPage(n)).getTextContent()).items.map(i => i.str + (i.hasEOL ? "\n" : "")).join("") + "\n\n";
        } else {
            text = await file.text();
            if (a === "html") {
                const doc = new DOMParser().parseFromString(text, "text/html");
                doc.querySelectorAll("script,iframe,object,embed,meta,link").forEach(n => n.remove());
                doc.querySelectorAll("*").forEach(n => [...n.attributes].forEach(x => { if (/^on/i.test(x.name) || /^\s*javascript:/i.test(x.value)) n.removeAttribute(x.name); }));
                html = doc.body.innerHTML;
                doc.querySelectorAll("p,div,br,li,tr,h1,h2,h3,h4").forEach(n => n.after("\n"));
                doc.querySelectorAll("style").forEach(n => n.remove());
                text = doc.body.textContent.replace(/\n{3,}/g, "\n\n").trim();
            }
            if (a === "md") {
                html = esc(text).replace(/^(#{1,6}) (.*)$/gm, (m, h, t) => `<h${h.length}>${t}</h${h.length}>`).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^[-*] (.*)$/gm, "• $1").replace(/\n\n/g, "<p>");
                html = `<div style="white-space:pre-wrap">${html}</div>`;
                text = text.replace(/^#{1,6} /gm, "").replace(/\*\*(.+?)\*\*/g, "$1");
            }
        }
        if (!text.trim() && !html) fail("No text found. Scanned files need OCR, which is not available yet.");
        if (b === "txt") return blobOf(text);
        if (b === "docx") return docx(text);
        const page = fullPage(file.name, html || `<pre style="font-family:Arial">${esc(text)}</pre>`);
        return b === "html" ? blobOf(page, "text/html") : printPdf(page);
    }

    async function openPdf(file) {
        await load("pdf.min.js");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "js/vendor/pdf.worker.min.js";
        return pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    }

    async function picture(file) {
        const url = URL.createObjectURL(file), img = new Image();
        img.src = url;
        try { await img.decode(); } catch { fail("This image could not be read."); } finally { URL.revokeObjectURL(url); }
        if (!img.naturalWidth || img.naturalWidth * img.naturalHeight > 40e6) fail("The image has no size or is over 40 megapixels.");
        return img;
    }

    async function fromImage(file) {
        const img = await picture(file);
        const scale = b === "ico" ? Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight)) : 1;
        const c = canvasOf(Math.round(img.naturalWidth * scale) || 1, Math.round(img.naturalHeight * scale) || 1), g = c.getContext("2d");
        if (b === "jpg" || b === "bmp") { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); }
        g.drawImage(img, 0, 0, c.width, c.height);
        if (b === "jpg") return toBlob(c, "image/jpeg");
        if (b === "png" || b === "webp") return toBlob(c, "image/" + b);
        const png = await (await toBlob(c, "image/png")).arrayBuffer();
        if (b === "ico") {
            const h = new DataView(new ArrayBuffer(22));
            h.setUint16(2, 1, true); h.setUint16(4, 1, true); h.setUint8(6, c.width % 256); h.setUint8(7, c.height % 256);
            h.setUint16(10, 1, true); h.setUint16(12, 32, true); h.setUint32(14, png.byteLength, true); h.setUint32(18, 22, true);
            return new Blob([h, png], { type: "image/x-icon" });
        }
        if (b === "pdf") {
            await load("pdf-lib.min.js");
            const pdf = await PDFLib.PDFDocument.create();
            pdf.addPage([c.width, c.height]).drawImage(await pdf.embedPng(png), { x: 0, y: 0, width: c.width, height: c.height });
            return new Blob([await pdf.save()], { type: "application/pdf" });
        }
        const px = g.getImageData(0, 0, c.width, c.height).data, row = Math.ceil(c.width * 3 / 4) * 4, size = 54 + row * c.height, d = new DataView(new ArrayBuffer(size));
        d.setUint16(0, 0x424d); d.setUint32(2, size, true); d.setUint32(10, 54, true); d.setUint32(14, 40, true);
        d.setInt32(18, c.width, true); d.setInt32(22, c.height, true); d.setUint16(26, 1, true); d.setUint16(28, 24, true);
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) for (let k = 0; k < 3; k++) d.setUint8(54 + (c.height - 1 - y) * row + x * 3 + k, px[(y * c.width + x) * 4 + 2 - k]);
        return new Blob([d], { type: "image/bmp" });
    }

    async function fromSound(file) {
        let audio;
        try { audio = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await file.arrayBuffer()); }
        catch { fail("Your browser could not read this audio or video format."); }
        const ch = Math.min(audio.numberOfChannels, 2);
        const data = Array.from({ length: ch }, (_, c) => Int16Array.from(audio.getChannelData(c), x => Math.max(-1, Math.min(1, x)) * 32767));
        if (b === "mp3") {
            await load("lame.min.js");
            const mp3 = new lamejs.Mp3Encoder(ch, 44100, 128), parts = [];
            for (let i = 0; i < audio.length; i += 1152) {
                parts.push(mp3.encodeBuffer(...data.map(d => d.subarray(i, i + 1152))));
                if (i % 576000 === 0) await new Promise(r => setTimeout(r));
            }
            parts.push(mp3.flush());
            return new Blob(parts, { type: "audio/mpeg" });
        }
        const size = audio.length * ch * 2, v = new DataView(new ArrayBuffer(44 + size));
        const tag = (at, s) => [...s].forEach((x, i) => v.setUint8(at + i, x.charCodeAt(0)));
        tag(0, "RIFF"); v.setUint32(4, 36 + size, true); tag(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
        v.setUint32(24, 44100, true); v.setUint32(28, 44100 * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); tag(36, "data"); v.setUint32(40, size, true);
        for (let i = 0, at = 44; i < audio.length; i++) for (let c = 0; c < ch; c++, at += 2) v.setInt16(at, data[c][i], true);
        return new Blob([v], { type: "audio/wav" });
    }

    async function joinOrCut() {
        const n = extra ? Math.floor(Number($("n").value)) : 0, first = files[0];
        if (extra && !(n >= 2 && (id !== "split-image" || n <= 8))) fail(id === "split-image" ? "Use a number from 2 to 8." : "Enter a number of 2 or more.");
        if (merge && files.length < 2) fail("Choose at least two files.");
        if (id === "merge-images") {
            const list = await Promise.all(files.map(picture));
            const c = canvasOf(Math.max(...list.map(i => i.naturalWidth)), list.reduce((s, i) => s + i.naturalHeight, 0));
            if (c.width * c.height > 40e6 || c.height > 32000) fail("The joined image would be too large.");
            let y = 0;
            list.forEach(i => { c.getContext("2d").drawImage(i, 0, y); y += i.naturalHeight; });
            return [await toBlob(c, "image/png"), "merged.png"];
        }
        if (id === "merge-text") return [blobOf((await Promise.all(files.map(f => f.text()))).join("\n")), "merged.txt"];
        if (id === "merge-csv") {
            const all = await Promise.all(files.map(async f => (await readBook(f, "csv"))[0].rows));
            const header = JSON.stringify(all[0][0]);
            return [blobOf(toCsv(all.flatMap((r, i) => i && JSON.stringify(r[0]) === header ? r.slice(1) : r), ","), "text/csv"), "merged.csv"];
        }
        if (id === "merge-excel") {
            const books = await Promise.all(files.map(async f => (await readBook(f, "xlsx")).map(s => ({ name: `${stem(f)} ${s.name}`, rows: s.rows }))));
            return [await xlsx(books.flat()), "merged.xlsx"];
        }
        const parts = [];
        if (id === "split-image") {
            const img = await picture(first), w = Math.floor(img.naturalWidth / n), h = Math.floor(img.naturalHeight / n);
            if (!w || !h) fail("The image is too small for that many pieces.");
            for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
                const c = canvasOf(w, h);
                c.getContext("2d").drawImage(img, x * w, y * h, w, h, 0, 0, w, h);
                parts.push([`${stem(first)}-${y + 1}-${x + 1}.png`, await toBlob(c, "image/png")]);
            }
        } else if (id === "split-excel") {
            for (const [i, s] of (await readBook(first, "xlsx")).entries()) parts.push([`${i + 1}-${s.name.replace(/[\\/:*?"<>|]/g, "_")}.xlsx`, await xlsx([s])]);
        } else {
            const csv = id === "split-csv", all = csv ? (await readBook(first, "csv"))[0].rows : (await first.text()).split("\n");
            const header = csv ? all.shift() : null;
            if (Math.ceil(all.length / n) > 500) fail("That makes over 500 files. Use a bigger number.");
            for (let i = 0; i < all.length; i += n) {
                const piece = all.slice(i, i + n);
                parts.push([`${stem(first)}-${parts.length + 1}.${csv ? "csv" : "txt"}`, csv ? toCsv([header, ...piece], ",") : piece.join("\n")]);
            }
        }
        if (!parts.length) fail("There is nothing to split.");
        return [await zipOf(parts), stem(first) + "-split.zip"];
    }

    function save(blob, name) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    async function work() {
        if (!b) return save(...await joinOrCut());
        const convert = ["xlsx", "ods", "csv", "tsv", "json"].includes(a) ? fromTable : ["docx", "txt", "md", "html", "pdf", "pptx"].includes(a) ? fromDocument
            : ["jpg", "png", "webp", "gif", "bmp", "svg"].includes(a) ? fromImage : fromSound;
        const out = [];
        if (a === "pdf" && b === "png") {
            for (const file of files) {
                const pdf = await openPdf(file);
                if (pdf.numPages > 100) fail("Use a PDF with 100 pages or fewer.");
                for (let n = 1; n <= pdf.numPages; n++) {
                    const page = await pdf.getPage(n), view = page.getViewport({ scale: 2 }), c = canvasOf(view.width, view.height);
                    await page.render({ canvasContext: c.getContext("2d"), viewport: view }).promise;
                    out.push([`${stem(file)}-${n}.png`, await toBlob(c, "image/png")]);
                }
            }
        } else {
            if (b === "pdf" && files.length > 1 && a !== "jpg" && !["png", "webp", "gif", "bmp", "svg"].includes(a)) fail("Convert one file at a time to PDF.");
            for (const file of files) {
                const blob = await convert(file);
                if (!blob) return "Choose 'Save as PDF' in the print window.";
                out.push([`${stem(file)}.${b}`, blob]);
            }
        }
        const used = new Set();
        out.forEach((o, i) => { if (used.has(o[0])) o[0] = `${i + 1}-${o[0]}`; used.add(o[0]); });
        if (out.length === 1) save(out[0][1], out[0][0]);
        else save(await zipOf(out), "formatz-converted.zip");
    }

    function choose(list) {
        const all = [...list];
        if (!all.length) return;
        files = [];
        if (all.reduce((s, f) => s + f.size, 0) > 25 * 1024 * 1024) return say("⚠ No more than 25 MB is allowed.", "warning");
        const wrong = all.find(f => !accept.split(",").some(x => f.name.toLowerCase().endsWith(x)));
        if (wrong) return say(`✕ ${wrong.name} is not a ${accept} file.`, "error");
        files = split ? all.slice(0, 1) : all;
        say("✓ Selected: " + files.map(f => f.name).join(", "), "success");
    }
    $("file").onchange = () => choose($("file").files);
    addEventListener("dragover", e => e.preventDefault());
    addEventListener("drop", e => { e.preventDefault(); choose(e.dataTransfer.files); });
    $("go").onclick = async () => {
        if (!files.length) return say("⚠ Choose a file first.", "warning");
        $("go").disabled = true;
        $("page").hidden = true;
        say("Working...");
        try { const note = await work(); say("✓ " + (note || "Downloaded"), "success"); }
        catch (e) { say("✕ " + (e.shown ? e.message : "This file is damaged or not supported."), "error"); }
        $("go").disabled = false;
    };
})(document.getElementById("engine") || document.getElementById("workspace"));
