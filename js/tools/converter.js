/* FormatZ converters: images, documents, audio and video. Files stay in the browser. */
(function (box) {
    document.body.classList.add("app");
    const id = new URLSearchParams(location.search).get("id");
    const kind = { "jpg-to-png": "image", "word-to-pdf": "doc", "audio-converter": "audio", "video-to-mp3": "video" }[id];
    // [value, label, available]
    const setup = {
        image: { accept: "image/*", hint: "JPG, PNG, WebP, GIF, BMP, SVG", out: [["png", "PNG", 1], ["jpg", "JPG", 1], ["webp", "WebP", 1], ["bmp", "BMP", 1], ["pdf", "PDF", 1], ["tiff", "TIFF", 1]] },
        doc: { accept: ".docx,.txt,.md", hint: "DOCX, TXT, MD", out: [["pdf", "PDF", 1], ["txt", "TXT", 1], ["html", "HTML", 1]] },
        audio: { accept: "audio/*", hint: "MP3, WAV, M4A, OGG, FLAC", out: [["mp3", "MP3", 1], ["wav", "WAV", 1], ["ogg", "OGG", 1], ["m4a", "M4A", 1]] },
        video: { accept: "video/*", hint: "MP4, WebM, MOV", out: [["mp3", "MP3 (audio)", 1], ["wav", "WAV (audio)", 1], ["mp4", "MP4 video", 1], ["webm", "WebM video", 1], ["gif", "GIF", 1]] }
    }[kind];

    box.innerHTML = `<label id="drop"><strong>Choose file</strong><span>or drag and drop (${setup.hint}, up to 25 MB)</span><input type="file" id="file" accept="${setup.accept}"></label>
        <div class="actions"><label>Convert to <select id="to">${setup.out.map(([v, n, ok]) => `<option value="${v}" ${ok ? "" : "disabled"}>${n}${ok ? "" : " (coming soon)"}</option>`).join("")}</select></label><button class="btn download" id="go">Convert and download</button></div>
        <p id="message" role="status"></p><iframe id="page" sandbox="allow-same-origin allow-modals" title="Preview" hidden></iframe>`;
    const $ = x => box.querySelector("#" + x);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };
    let file = null;

    const save = (blob, ext) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name.replace(/\.\w+$/, "") + "." + ext; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    const load = src => window.loaded?.[src] || ((window.loaded ||= {})[src] = new Promise((ok, fail) => { const s = document.createElement("script"); s.src = "js/vendor/" + src; s.onload = ok; s.onerror = fail; document.body.appendChild(s); }));
    const toBlob = (canvas, type) => new Promise((ok, fail) => canvas.toBlob(b => b ? ok(b) : fail(), type, 0.92));

    function bmp(ctx, w, h) {
        const px = ctx.getImageData(0, 0, w, h).data, row = Math.ceil(w * 3 / 4) * 4, size = 54 + row * h;
        const d = new DataView(new ArrayBuffer(size));
        d.setUint16(0, 0x424d); d.setUint32(2, size, true); d.setUint32(10, 54, true); d.setUint32(14, 40, true);
        d.setInt32(18, w, true); d.setInt32(22, h, true); d.setUint16(26, 1, true); d.setUint16(28, 24, true);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) d.setUint8(54 + (h - 1 - y) * row + x * 3 + c, px[(y * w + x) * 4 + 2 - c]);
        return new Blob([d], { type: "image/bmp" });
    }

    async function image(to) {
        const url = URL.createObjectURL(file), img = new Image();
        img.src = url;
        try { await img.decode(); } finally { URL.revokeObjectURL(url); }
        const c = document.createElement("canvas"), w = c.width = img.naturalWidth, h = c.height = img.naturalHeight;
        if (!w || w * h > 40e6) throw new Error("size");
        const ctx = c.getContext("2d");
        if (to === "jpg" || to === "bmp") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
        ctx.drawImage(img, 0, 0);
        if (to === "tiff") {
            const px = ctx.getImageData(0, 0, w, h).data, tags = [[256, w], [257, h], [258, 8], [259, 1], [262, 2], [273, 0], [277, 4], [278, h], [279, px.length], [338, 2]];
            const data = 8 + 2 + tags.length * 12 + 4 + 8, d = new DataView(new ArrayBuffer(data));
            d.setUint16(0, 0x4949, true); d.setUint16(2, 42, true); d.setUint32(4, 8, true); d.setUint16(8, tags.length, true);
            tags.forEach(([tag, value], i) => {
                const at = 10 + i * 12;
                d.setUint16(at, tag, true); d.setUint16(at + 2, 4, true); d.setUint32(at + 4, tag === 258 ? 4 : 1, true);
                if (tag === 258) { d.setUint16(at + 2, 3, true); d.setUint32(at + 8, data - 8, true); }
                else d.setUint32(at + 8, tag === 273 ? data : value, true);
            });
            for (let i = 0; i < 4; i++) d.setUint16(data - 8 + i * 2, 8, true);
            return save(new Blob([d, px], { type: "image/tiff" }), "tiff");
        }
        if (to === "bmp") return save(bmp(ctx, w, h), to);
        if (to !== "pdf") return save(await toBlob(c, to === "jpg" ? "image/jpeg" : "image/" + to), to);
        await load("pdf-lib.min.js");
        const pdf = await PDFLib.PDFDocument.create(), pic = await pdf.embedPng(await (await toBlob(c, "image/png")).arrayBuffer());
        pdf.addPage([w, h]).drawImage(pic, { x: 0, y: 0, width: w, height: h });
        save(new Blob([await pdf.save()], { type: "application/pdf" }), "pdf");
    }

    async function doc(to) {
        const escape = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
        let html, text;
        if (/\.docx$/i.test(file.name)) {
            await load("mammoth.browser.min.js");
            const arrayBuffer = await file.arrayBuffer();
            html = (await mammoth.convertToHtml({ arrayBuffer })).value.replace(/ href="(?!https?:|#)[^"]*"/gi, "");
            text = (await mammoth.extractRawText({ arrayBuffer })).value;
        } else {
            text = await file.text();
            html = `<pre style="white-space:pre-wrap;font:14px Arial">${escape(text)}</pre>`;
        }
        const full = `<!DOCTYPE html><meta charset="utf-8"><title>${escape(file.name)}</title><style>body{font-family:Arial;margin:32px;color:#000;background:#fff}img{max-width:100%}td{border:1px solid #999;padding:4px}</style>${html}`;
        if (to === "txt") return save(new Blob([text], { type: "text/plain" }), to);
        if (to === "html") return save(new Blob([full], { type: "text/html" }), to);
        // the browser's print window makes the PDF, so every language works
        $("page").hidden = false;
        await new Promise(ok => { $("page").onload = ok; $("page").srcdoc = full; });
        $("page").contentWindow.print();
        return "Choose 'Save as PDF' in the print window.";
    }

    // formats the browser cannot write itself are made with FFmpeg, which is large and loads once
    let ffmpeg;
    async function heavy(to) {
        if (!ffmpeg) {
            say("Loading the media engine (about 30 MB)...");
            await load("ffmpeg/ffmpeg.js");
            const engine = new FFmpegWASM.FFmpeg(), at = name => new URL("js/vendor/ffmpeg/" + name, location.href).href;
            await engine.load({ coreURL: at("ffmpeg-core.js"), wasmURL: at("ffmpeg-core.wasm") });
            ffmpeg = engine;
        }
        say("Converting. Video can take several minutes...");
        const input = "in." + file.name.split(".").pop().toLowerCase(), output = "out." + to;
        const options = { ogg: ["-vn", "-c:a", "libvorbis"], m4a: ["-vn", "-c:a", "aac"], mp4: ["-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:a", "aac"],
            webm: ["-c:v", "libvpx", "-b:v", "1M", "-c:a", "libvorbis"], gif: ["-t", "10", "-vf", "fps=10,scale=480:-1:flags=lanczos"] }[to];
        await ffmpeg.writeFile(input, new Uint8Array(await file.arrayBuffer()));
        try {
            if (await ffmpeg.exec(["-i", input, ...options, output])) throw new Error("ffmpeg");
            save(new Blob([await ffmpeg.readFile(output)]), to);
        } finally {
            await ffmpeg.deleteFile(input).catch(() => {});
            await ffmpeg.deleteFile(output).catch(() => {});
        }
    }

    async function sound(to) {
        if (!["mp3", "wav"].includes(to)) return heavy(to);
        const audio = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await file.arrayBuffer());
        const channels = Math.min(audio.numberOfChannels, 2);
        const data = Array.from({ length: channels }, (_, c) => Int16Array.from(audio.getChannelData(c), x => Math.max(-1, Math.min(1, x)) * 32767));
        if (to === "mp3") {
            await load("lame.min.js");
            const mp3 = new lamejs.Mp3Encoder(channels, 44100, 128), parts = [];
            for (let i = 0; i < audio.length; i += 1152) {
                parts.push(mp3.encodeBuffer(...data.map(d => d.subarray(i, i + 1152))));
                if (i % 576000 === 0) await new Promise(r => setTimeout(r));
            }
            parts.push(mp3.flush());
            return save(new Blob(parts, { type: "audio/mpeg" }), to);
        }
        const size = audio.length * channels * 2, v = new DataView(new ArrayBuffer(44 + size));
        const tag = (at, s) => [...s].forEach((ch, i) => v.setUint8(at + i, ch.charCodeAt(0)));
        tag(0, "RIFF"); v.setUint32(4, 36 + size, true); tag(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, channels, true);
        v.setUint32(24, 44100, true); v.setUint32(28, 44100 * channels * 2, true); v.setUint16(32, channels * 2, true); v.setUint16(34, 16, true); tag(36, "data"); v.setUint32(40, size, true);
        for (let i = 0, at = 44; i < audio.length; i++) for (let c = 0; c < channels; c++, at += 2) v.setInt16(at, data[c][i], true);
        save(new Blob([v], { type: "audio/wav" }), to);
    }

    function choose(f) {
        if (!f) return;
        if (f.size > 25 * 1024 * 1024) return say("⚠ File too large. No more than 25 MB is allowed.", "warning");
        file = f; $("page").hidden = true;
        say("✓ Selected: " + f.name, "success");
    }
    $("file").onchange = () => choose($("file").files[0]);
    addEventListener("dragover", e => e.preventDefault());
    addEventListener("drop", e => { e.preventDefault(); choose(e.dataTransfer.files[0]); });
    $("go").onclick = async () => {
        if (!file) return say("⚠ Choose a file first.", "warning");
        say("Converting...");
        try {
            const note = await { image, doc, audio: sound, video: sound }[kind]($("to").value);
            say("✓ " + (note || "Converted"), "success");
        } catch { say("✕ This file could not be converted.", "error"); }
    };
})(document.getElementById("workspace"));
