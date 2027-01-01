/* FormatZ: ZIP Creator. Streams files into a ZIP64 archive, so size is not limited by memory
   where the browser can save straight to disk (Chrome and Edge on a computer). */
(function (box) {
    document.body.classList.add("app");
    const MEMORY_LIMIT = 500 * 1024 * 1024, DISK_LIMIT = 100 * 1024 ** 3;
    box.innerHTML = `<div class="card"><label id="drop"><strong>Choose files</strong><span>or drag and drop files and folders here</span><input type="file" id="file" multiple></label>
        <input type="file" id="folder" webkitdirectory hidden>
        <label><input type="checkbox" id="compress"> Compress (smaller but slower)</label>
        <div class="actions"><button class="btn" type="button" id="pickFolder">📁 Add folder</button><button class="btn" type="button" id="empty">Clear</button><button class="btn download" type="button" id="go">Create ZIP</button></div>
        <progress id="bar" max="1" value="0" hidden></progress><p id="message" role="status"></p></div>`;
    const $ = x => box.querySelector("#" + x);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };
    const nice = n => n < 1024 ** 2 ? Math.ceil(n / 1024) + " KB" : n < 1024 ** 3 ? (n / 1024 ** 2).toFixed(1) + " MB" : (n / 1024 ** 3).toFixed(2) + " GB";
    const items = new Map();       // path inside the zip -> File

    function add(file, path) {
        let name = path || file.webkitRelativePath || file.name, n = 1;
        while (items.has(name)) name = `${++n}-${path || file.webkitRelativePath || file.name}`;
        items.set(name, file);
    }
    const total = () => [...items.values()].reduce((s, f) => s + f.size, 0);
    const summary = () => say(items.size ? `✓ ${items.size} files, ${nice(total())}` : "", items.size ? "success" : "");

    // walk folders that are dragged in
    async function walk(entry, prefix) {
        if (entry.isFile) return add(await new Promise((ok, no) => entry.file(ok, no)), prefix + entry.name);
        const reader = entry.createReader();
        for (;;) {
            const batch = await new Promise((ok, no) => reader.readEntries(ok, no));
            if (!batch.length) return;
            for (const child of batch) await walk(child, prefix + entry.name + "/");
        }
    }

    const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    const crc32 = (crc, data) => { for (let i = 0; i < data.length; i++) crc = table[(crc ^ data[i]) & 255] ^ (crc >>> 8); return crc; };
    // builds a little-endian record from [size, value] pairs
    function record(...fields) {
        const out = new Uint8Array(fields.reduce((s, f) => s + f[0], 0)), view = new DataView(out.buffer);
        let at = 0;
        for (const [size, value] of fields) {
            if (size === 2) view.setUint16(at, value, true);
            else if (size === 4) view.setUint32(at, value, true);
            else view.setBigUint64(at, BigInt(value), true);
            at += size;
        }
        return out;
    }

    async function writeZip(write, compress) {
        const all = total(), entries = [], MAX = 0xffffffff;
        let offset = 0, done = 0;
        const put = async data => { await write(data); offset += data.length; };
        for (const [path, file] of items) {
            const name = new TextEncoder().encode(path), d = new Date(file.lastModified);
            const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
            const date = (Math.max(0, d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
            const e = { name, time, date, method: compress ? 8 : 0, offset, size: 0, packed: 0 };
            await put(record([4, 0x04034b50], [2, 45], [2, 0x0808], [2, e.method], [2, time], [2, date], [4, 0], [4, MAX], [4, MAX], [2, name.length], [2, 20]));
            await put(name);
            await put(record([2, 1], [2, 16], [8, 0], [8, 0]));
            let crc = MAX;
            let stream = file.stream().pipeThrough(new TransformStream({ transform(chunk, out) {
                crc = crc32(crc, chunk);
                e.size += chunk.length;
                done += chunk.length;
                $("bar").value = all ? done / all : 1;
                out.enqueue(chunk);
            } }));
            if (compress) stream = stream.pipeThrough(new CompressionStream("deflate-raw"));
            const reader = stream.getReader();
            for (let part = await reader.read(); !part.done; part = await reader.read()) { e.packed += part.value.length; await put(part.value); }
            e.crc = (crc ^ MAX) >>> 0;
            await put(record([4, 0x08074b50], [4, e.crc], [8, e.packed], [8, e.size]));
            entries.push(e);
        }
        const start = offset;
        for (const e of entries) {
            await put(record([4, 0x02014b50], [2, 45], [2, 45], [2, 0x0808], [2, e.method], [2, e.time], [2, e.date], [4, e.crc], [4, MAX], [4, MAX], [2, e.name.length], [2, 28], [2, 0], [2, 0], [2, 0], [4, 0], [4, MAX]));
            await put(e.name);
            await put(record([2, 1], [2, 24], [8, e.size], [8, e.packed], [8, e.offset]));
        }
        const end = offset, length = end - start, count = entries.length;
        await put(record([4, 0x06064b50], [8, 44], [2, 45], [2, 45], [4, 0], [4, 0], [8, count], [8, count], [8, length], [8, start]));
        await put(record([4, 0x07064b50], [4, 0], [8, end], [4, 1]));
        await put(record([4, 0x06054b50], [2, 0], [2, 0], [2, 0xffff], [2, 0xffff], [4, MAX], [4, MAX], [2, 0]));
    }

    async function create() {
        if (!items.size) return say("⚠ Add files or a folder first.", "warning");
        const size = total(), disk = !!window.showSaveFilePicker;
        if (size > (disk ? DISK_LIMIT : MEMORY_LIMIT)) return say(disk ? "⚠ No more than 100 GB." : "⚠ This browser can zip up to 500 MB. Use Chrome or Edge on a computer for bigger files.", "warning");
        let file = null;
        if (disk) {
            try { file = await showSaveFilePicker({ suggestedName: "formatz.zip", types: [{ accept: { "application/zip": [".zip"] } }] }); }
            catch { return say(""); }
        }
        $("go").disabled = true;
        $("bar").hidden = false;
        say(`Zipping ${nice(size)}. Keep this tab open.`);
        let out = null;
        try {
            const parts = [];
            out = file && await file.createWritable();
            await writeZip(data => out ? out.write(data) : parts.push(data.slice()), $("compress").checked);
            if (out) await out.close();
            else {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob(parts, { type: "application/zip" }));
                a.download = "formatz.zip";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            }
            say("✓ ZIP created", "success");
        } catch {
            await out?.abort().catch(() => {});
            say("✕ Could not finish. Check free disk space and that the files still exist.", "error");
        }
        $("go").disabled = false;
        $("bar").hidden = true;
    }

    $("file").onchange = $("folder").onchange = e => { [...e.target.files].forEach(f => add(f)); e.target.value = ""; summary(); };
    $("pickFolder").onclick = () => $("folder").click();
    $("empty").onclick = () => { items.clear(); summary(); };
    $("go").onclick = create;
    addEventListener("dragover", e => e.preventDefault());
    addEventListener("drop", async e => {
        e.preventDefault();
        const entries = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
        const plain = [...e.dataTransfer.files];
        try {
            if (entries.length) for (const entry of entries) await walk(entry, "");
            else plain.forEach(f => add(f));
            summary();
        } catch { say("✕ Some files could not be read.", "error"); }
    });
})(document.getElementById("workspace"));
