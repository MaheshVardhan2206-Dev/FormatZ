/* FormatZ tools (10). Everything runs in the browser; nothing is uploaded. */
(function (box) {
    document.body.classList.add("app");
    const $ = id => box.querySelector("#" + id);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };
    const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    const msg = '<p id="message" role="status"></p>';
    const btn = (id, text) => `<button class="btn" type="button" id="${id}">${text}</button>`;
    const panes = (label, hint, out = '<textarea id="out" readonly></textarea>') =>
        `<div class="panes"><div class="pane"><label for="in">${label}</label><textarea id="in" spellcheck="false" placeholder="${hint}"></textarea></div><div class="pane"><label>Result</label>${out}</div></div>`;
    const card = html => `<div class="card">${html}${msg}</div>`;
    const field = (id, label, extra = "") => `<div class="row"><label for="${id}">${label}</label><input id="${id}" ${extra}></div>`;
    const tooBig = files => [...files].reduce((n, f) => n + f.size, 0) > 25 * 1024 * 1024;

    function xml(text) {
        const doc = new DOMParser().parseFromString(text, "application/xml");
        if (doc.getElementsByTagName("parsererror").length) throw new Error("Invalid XML");
        const write = new XMLSerializer();
        const walk = (node, pad) => {
            const kids = [...node.childNodes].filter(n => n.nodeType !== 3 || n.textContent.trim());
            // elements holding text are left exactly as they are
            if (node.nodeType !== 1 || !kids.length || kids.some(k => k.nodeType === 3)) return pad + write.serializeToString(node);
            const whole = write.serializeToString(node.cloneNode(false));
            const open = whole.replace(/\/>$|><\/[^>]+>$/, ">");
            return `${pad}${open}\n${kids.map(k => walk(k, pad + "  ")).join("\n")}\n${pad}</${node.nodeName}>`;
        };
        const head = (text.match(/^\s*(<\?xml[^>]*\?>)/) || [])[1];
        return (head ? head + "\n" : "") + [...doc.childNodes].map(n => walk(n, "")).join("\n");
    }

    function csv(text) {
        const rows = [[""]];
        let quoted = false;
        for (let i = 0; i < text.length; i++) {
            const c = text[i], row = rows[rows.length - 1];
            if (c === '"') { if (quoted && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else quoted = !quoted; }
            else if (c === "," && !quoted) row.push("");
            else if (c === "\n" && !quoted) rows.push([""]);
            else if (c !== "\r" || quoted) row[row.length - 1] += c;
        }
        return rows.filter(r => r.length > 1 || r[0]);
    }

    // only numbers, operators and these names are accepted, so no other code can run
    function calc(expr) {
        const names = { sin: "S", cos: "C", tan: "T", sqrt: "Math.sqrt", log: "Math.log10", ln: "Math.log", pi: "Math.PI", e: "Math.E" };
        const word = /\b(sin|cos|tan|sqrt|log|ln|pi|e)\b/g;
        if (!/^[\d+\-*/().^\s]*$/.test(expr.replace(word, ""))) throw new Error("bad");
        const code = expr.replace(word, w => names[w]).replace(/\^/g, "**");
        const d = Math.PI / 180;
        const r = Function("S", "C", "T", `"use strict";return (${code})`)(x => Math.sin(x * d), x => Math.cos(x * d), x => Math.tan(x * d));
        if (!Number.isFinite(r)) throw new Error("bad");
        return Number(r.toPrecision(12));
    }

    function km(a, b) {
        const read = s => { const p = s.split(",").map(x => x.trim() === "" ? NaN : Number(x)); if (p.length !== 2 || !(Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180)) throw new Error("bad"); return p.map(x => x * Math.PI / 180); };
        const [a1, o1] = read(a), [a2, o2] = read(b);
        const h = Math.sin((a2 - a1) / 2) ** 2 + Math.cos(a1) * Math.cos(a2) * Math.sin((o2 - o1) / 2) ** 2;
        return 12742 * Math.asin(Math.sqrt(h));
    }

    const tools = {
        "xml-formatter"() {
            box.innerHTML = `<div class="actions">${btn("go", "Format")}${btn("copy", "Copy result")}</div>${msg}${panes("Your XML", "&lt;a&gt;&lt;b&gt;1&lt;/b&gt;&lt;/a&gt;")}`;
            $("go").onclick = () => { $("out").value = ""; if (!$("in").value.trim()) return say("⚠ Please paste XML first.", "warning"); try { $("out").value = xml($("in").value); say("✓ Valid XML", "success"); } catch { say("✕ Invalid XML", "error"); } };
            $("copy").onclick = () => navigator.clipboard.writeText($("out").value).then(() => say("✓ Copied", "success"), () => say("⚠ Copy was blocked.", "warning"));
        },
        "hash-generator"() {
            box.innerHTML = `<div class="actions"><select id="type"><option>SHA-256</option><option>SHA-1</option><option>SHA-384</option><option>SHA-512</option></select>${btn("go", "Create hash")}</div>${msg}${panes("Your text", "Type or paste text")}`;
            $("go").onclick = async () => { try { const h = await crypto.subtle.digest($("type").value, new TextEncoder().encode($("in").value)); $("out").value = [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, "0")).join(""); say("✓ Done", "success"); } catch { say("✕ Open the site with Live Server or HTTPS.", "error"); } };
        },
        "csv-viewer"() {
            box.innerHTML = `<div class="actions"><input type="file" id="file" class="pick" accept=".csv,text/csv">${btn("go", "Show table")}</div>${msg}${panes("CSV text", "name,score", '<div class="view" id="table"></div>')}`;
            const show = () => {
                const rows = csv($("in").value), table = document.createElement("table");
                rows.slice(0, 500).forEach(r => { const tr = table.insertRow(); r.forEach(c => tr.insertCell().textContent = c); });
                $("table").replaceChildren(table);
                rows.length ? say(`✓ ${rows.length} rows${rows.length > 500 ? ", showing the first 500" : ""}`, "success") : say("⚠ Add some CSV first.", "warning");
            };
            $("go").onclick = show;
            $("file").onchange = async () => { const f = $("file").files[0]; if (!f) return; if (tooBig([f])) return say("⚠ No more than 25 MB.", "warning"); $("in").value = await f.text(); show(); };
        },
        "color-picker"() {
            box.innerHTML = card(`<input type="color" id="c" value="#8a8a8a" aria-label="Pick a color">` + field("hex", "HEX", "readonly") + field("rgb", "RGB", "readonly") + field("hsl", "HSL", "readonly"));
            const show = () => {
                const v = $("c").value, [r, g, b] = [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
                const [x, y, z] = [r / 255, g / 255, b / 255], max = Math.max(x, y, z), d = max - Math.min(x, y, z), l = max - d / 2;
                const h = !d ? 0 : max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
                $("hex").value = v.toUpperCase(); $("rgb").value = `rgb(${r}, ${g}, ${b})`;
                $("hsl").value = `hsl(${Math.round(h * 60)}, ${d ? Math.round(d / (1 - Math.abs(2 * l - 1)) * 100) : 0}%, ${Math.round(l * 100)}%)`;
            };
            $("c").oninput = show; show();
        },
        "grade-calculator"() {
            box.innerHTML = `<div class="actions">${btn("go", "Calculate grade")}</div>${msg}${panes("One subject per line: marks or marks/total", "85/100&#10;42/50&#10;78")}`;
            $("go").onclick = () => {
                const marks = $("in").value.trim().split(/\n+/).map(l => l.split("/").map(Number)).map(([m, t = 100]) => [m, t]);
                if (!$("in").value.trim() || marks.some(([m, t]) => !(m >= 0 && t > 0 && m <= t))) return say("⚠ Check your marks, for example 85/100.", "warning");
                const [m, t] = marks.reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]), p = m / t * 100;
                $("out").value = `Total: ${m} / ${t}\nPercentage: ${p.toFixed(2)}%\nGrade: ${p >= 90 ? "A" : p >= 80 ? "B" : p >= 70 ? "C" : p >= 60 ? "D" : "F"}`;
                say("✓ Done", "success");
            };
        },
        "scientific-calculator"() {
            box.innerHTML = card(field("x", "Sum", 'placeholder="sqrt(16) + sin(30) * 2^3"') + `<div class="actions">${btn("go", "=")}</div>` + field("r", "Answer", "readonly") + "<p>Use sin, cos, tan (degrees), sqrt, log, ln, pi, e and ^. Write 2*pi, not 2pi.</p>");
            const go = () => { try { $("r").value = calc($("x").value); say(""); } catch { $("r").value = ""; say("✕ Check the sum.", "error"); } };
            $("go").onclick = go; $("x").onkeydown = e => { if (e.key === "Enter") go(); };
        },
        "distance-calculator"() {
            box.innerHTML = card(field("a", "From (lat, lon)", 'value="17.3850, 78.4867"') + field("b", "To (lat, lon)", 'value="16.5062, 80.6480"') + `<div class="actions">${btn("go", "Calculate")}</div>` + field("r", "Distance", "readonly") + "<p>Straight-line distance, not road distance.</p>");
            $("go").onclick = () => { try { const d = km($("a").value, $("b").value); $("r").value = `${d.toFixed(2)} km (${(d / 1.609344).toFixed(2)} miles)`; say(""); } catch { say("⚠ Enter latitude, longitude.", "warning"); } };
        },
        "invoice-maker"() {
            box.innerHTML = `<div class="actions">${btn("go", "Preview")}${btn("print", "Print / Save as PDF")}<label>Tax % <input id="tax" type="number" value="0" min="0"></label><input id="who" class="pick" placeholder="Customer name"></div>${msg}${panes("Items: name, quantity, price", "Website design, 1, 5000", '<div class="view" id="sheet"></div>')}`;
            const make = () => {
                const items = $("in").value.trim().split(/\n+/).map(l => { const p = l.split(","); return [p.slice(0, -2).join(",").trim(), Number(p.at(-2)), Number(p.at(-1))]; });
                if (items.some(([n, q, p]) => !n || !(q > 0) || !(p >= 0))) { say("⚠ Each line needs: name, quantity, price.", "warning"); return false; }
                const table = document.createElement("table");
                const add = cells => { const tr = table.insertRow(); cells.forEach(c => tr.insertCell().textContent = c); };
                add(["Item", "Qty", "Price", "Amount"]);
                items.forEach(([n, q, p]) => add([n, q, p.toFixed(2), (q * p).toFixed(2)]));
                const sum = items.reduce((s, [, q, p]) => s + q * p, 0), tax = sum * Number($("tax").value) / 100;
                add(["", "", "Subtotal", sum.toFixed(2)]); add(["", "", "Tax", tax.toFixed(2)]); add(["", "", "Total", (sum + tax).toFixed(2)]);
                const title = document.createElement("h2"); title.textContent = `Invoice · ${$("who").value || "Customer"} · ${new Date().toLocaleDateString("en-IN")}`;
                $("sheet").replaceChildren(title, table); say("✓ Invoice ready", "success"); return true;
            };
            $("go").onclick = make; $("print").onclick = () => { if (make()) print(); };
        },
        "merge-pdf"() {
            const lib = document.createElement("script"); lib.src = "js/vendor/pdf-lib.min.js"; document.body.appendChild(lib);
            box.innerHTML = card(`<label>Choose two or more PDFs, in order (25 MB total)</label><input type="file" id="files" class="pick" accept="application/pdf" multiple><div class="actions">${btn("go", "Merge and download")}</div>`);
            $("go").onclick = async () => {
                const files = [...$("files").files];
                if (files.length < 2) return say("⚠ Choose at least two PDF files.", "warning");
                if (tooBig(files)) return say("⚠ No more than 25 MB in total.", "warning");
                try {
                    say("Merging...");
                    const out = await PDFLib.PDFDocument.create();
                    for (const f of files) { const src = await PDFLib.PDFDocument.load(await f.arrayBuffer()); (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p)); }
                    save(new Blob([await out.save()], { type: "application/pdf" }), "merged.pdf");
                    say(`✓ Merged ${files.length} files`, "success");
                } catch { say("✕ A file is damaged or password-protected.", "error"); }
            };
        },
        "audio-converter"() {
            box.innerHTML = card(`<label>Choose an audio file (up to 25 MB). It is saved as WAV.</label><input type="file" id="file" class="pick" accept="audio/*"><div class="actions">${btn("go", "Convert to WAV")}</div>`);
            $("go").onclick = async () => {
                const f = $("file").files[0];
                if (!f) return say("⚠ Choose an audio file first.", "warning");
                if (tooBig([f])) return say("⚠ No more than 25 MB.", "warning");
                const audio = new AudioContext();
                try {
                    say("Converting...");
                    const a = await audio.decodeAudioData(await f.arrayBuffer()), ch = a.numberOfChannels, size = a.length * ch * 2;
                    const view = new DataView(new ArrayBuffer(44 + size));
                    const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
                    text(0, "RIFF"); view.setUint32(4, 36 + size, true); text(8, "WAVEfmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, ch, true);
                    view.setUint32(24, a.sampleRate, true); view.setUint32(28, a.sampleRate * ch * 2, true); view.setUint16(32, ch * 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, size, true);
                    const data = Array.from({ length: ch }, (_, c) => a.getChannelData(c));
                    for (let i = 0, at = 44; i < a.length; i++) for (let c = 0; c < ch; c++, at += 2) view.setInt16(at, Math.max(-1, Math.min(1, data[c][i])) * 32767, true);
                    save(new Blob([view], { type: "audio/wav" }), f.name.replace(/\.\w+$/, "") + ".wav");
                    say("✓ Converted", "success");
                } catch { say("✕ This audio format could not be read.", "error"); }
                audio.close();
            };
        }
    };
    tools[new URLSearchParams(location.search).get("id")]?.();
})(document.getElementById("workspace"));
