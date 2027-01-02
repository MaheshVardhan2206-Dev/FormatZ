/* FormatZ "My work": downloads made while signed in, kept on this device for 24 hours. */
(function () {
    const DAY = 24 * 60 * 60 * 1000, MAX_FILE = 50 * 1024 * 1024, MAX_ITEMS = 30;

    const open = () => new Promise((ok, fail) => {
        const request = indexedDB.open("fz-history", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("files", { keyPath: "id", autoIncrement: true });
        request.onsuccess = () => ok(request.result);
        request.onerror = () => fail(request.error);
    });
    async function run(mode, action) {
        const db = await open();
        return new Promise((ok, fail) => {
            const tx = db.transaction("files", mode), result = action(tx.objectStore("files"));
            tx.oncomplete = () => { db.close(); ok(result.result); };
            tx.onerror = tx.onabort = () => { db.close(); fail(tx.error); };
        });
    }
    // removes expired files and anything over the item limit, then returns what is left
    async function list() {
        const all = (await run("readonly", s => s.getAll())).sort((a, b) => b.time - a.time);
        const keep = [], drop = [], count = {};
        for (const item of all) {
            count[item.uid] = (count[item.uid] || 0) + 1;
            (Date.now() - item.time < DAY && count[item.uid] <= MAX_ITEMS ? keep : drop).push(item);
        }
        if (drop.length) await run("readwrite", s => { drop.forEach(item => s.delete(item.id)); return {}; });
        return keep;
    }

    window.fzRecord = link => {
        const uid = window.fzUser;
        if (!uid || !link.download || !/^(blob|data):/.test(link.href)) return;
        const name = link.download;
        fetch(link.href).then(r => r.blob()).then(async blob => {
            if (blob.size > MAX_FILE) return;
            await run("readwrite", s => s.add({ uid, name, blob, time: Date.now() }));
            await list();
        }).catch(() => {});        // history must never stop a download
    };
    addEventListener("click", e => {
        const link = e.isTrusted && e.target.closest?.("a[download]");
        if (link && !link.closest("#fzWork")) window.fzRecord(link);
    }, true);

    const el = (tag, props) => Object.assign(document.createElement(tag), props);
    window.fzShowWork = async () => {
        document.getElementById("fzWork")?.remove();
        const dialog = el("dialog", { id: "fzWork" }), rows = el("div", {});
        const close = el("button", { type: "button", textContent: "Close" }), clear = el("button", { type: "button", textContent: "Delete all" });
        close.onclick = () => dialog.remove();
        dialog.onclose = () => dialog.remove();
        dialog.append(el("h2", { textContent: "My work" }),
            el("p", { className: "note", textContent: "Note: files are kept for 24 hours, only on this device and browser, then deleted. Up to 30 files, 50 MB each. Use Delete all on a shared computer." }),
            rows, clear, close);
        document.body.appendChild(dialog);
        dialog.showModal();
        const draw = async () => {
            const mine = (await list()).filter(item => item.uid === window.fzUser);
            rows.replaceChildren(...mine.map(item => {
                const row = el("div", { className: "row-work" }), text = el("span", {});
                const hours = Math.max(1, Math.ceil((item.time + DAY - Date.now()) / 3600000));
                text.append(el("b", { textContent: item.name }), el("small", { textContent: `${Math.ceil(item.blob.size / 1024)} KB · expires in ${hours} h` }));
                const again = el("button", { type: "button", textContent: "⬇ Download" });
                again.onclick = () => {
                    const url = URL.createObjectURL(item.blob), a = el("a", { href: url, download: item.name });
                    a.dispatchEvent(new MouseEvent("click"));       // not recorded a second time
                    setTimeout(() => URL.revokeObjectURL(url), 2000);
                };
                row.append(text, again);
                return row;
            }));
            if (!mine.length) rows.textContent = "Nothing yet. Files you download while signed in will appear here.";
        };
        clear.onclick = async () => {
            const uid = window.fzUser, mine = (await list()).filter(item => item.uid === uid);
            await run("readwrite", s => { mine.forEach(item => s.delete(item.id)); return {}; });
            draw();
        };
        draw().catch(() => rows.textContent = "History is not available in this browser.");
    };
    list().catch(() => {});
})();
