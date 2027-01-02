/* FormatZ: Office Converter. Sends the file to the local server (server/server.js). */
(function (box) {
    document.body.classList.add("app");
    const SERVER = "http://127.0.0.1:8787";
    const targets = {
        doc: ["pdf", "docx", "odt", "txt"], docx: ["pdf", "odt", "txt"], odt: ["pdf", "docx", "txt"], rtf: ["pdf", "docx"],
        xls: ["pdf", "xlsx", "ods", "csv"], xlsx: ["pdf", "ods", "csv"], ods: ["pdf", "xlsx", "csv"],
        ppt: ["pdf", "pptx", "odp"], pptx: ["pdf", "odp"], odp: ["pdf", "pptx"]
    };
    const accept = Object.keys(targets).map(x => "." + x).join(",");
    box.innerHTML = `<div class="card"><p id="server">Checking the conversion server...</p>
        <label id="drop"><strong>Choose an Office file</strong><span>or drag and drop (Word, Excel, PowerPoint, up to 25 MB)</span><input type="file" id="file" accept="${accept}"></label>
        <div class="actions"><label>Convert to <select id="to" disabled><option>choose a file first</option></select></label><button class="btn download" type="button" id="go">Convert and download</button></div>
        <p id="message" role="status"></p></div>`;
    const $ = x => box.querySelector("#" + x);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };
    let file = null, from = "";

    fetch(SERVER + "/health")
        .then(async r => $("server").textContent = r.ok ? "🟢 Conversion server is running" : "🔴 " + await r.text())
        .catch(() => $("server").textContent = "🔴 Server is not running. In your project folder run: node server/server.js");

    function choose(chosen) {
        if (!chosen) return;
        file = null;
        const ext = chosen.name.split(".").pop().toLowerCase();
        if (!targets[ext]) return say("✕ Choose a Word, Excel or PowerPoint file.", "error");
        if (chosen.size > 25 * 1024 * 1024) return say("⚠ No more than 25 MB is allowed.", "warning");
        file = chosen;
        from = ext;
        $("to").replaceChildren(...targets[ext].map(t => new Option(t.toUpperCase(), t)));
        $("to").disabled = false;
        say("✓ Selected: " + chosen.name, "success");
    }
    $("file").onchange = () => choose($("file").files[0]);
    addEventListener("dragover", e => e.preventDefault());
    addEventListener("drop", e => { e.preventDefault(); choose(e.dataTransfer.files[0]); });

    $("go").onclick = async () => {
        if (!file) return say("⚠ Choose a file first.", "warning");
        $("go").disabled = true;
        say("Converting...");
        try {
            const to = $("to").value;
            const response = await fetch(`${SERVER}/convert?from=${from}&to=${to}`, { method: "POST", body: file });
            if (!response.ok) say("✕ " + await response.text(), "error");
            else {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(await response.blob());
                a.download = file.name.replace(/\.\w+$/, "") + "." + to;
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                say("✓ Converted", "success");
            }
        } catch { say("✕ Server is not running. Start it with: node server/server.js", "error"); }
        $("go").disabled = false;
    };
})(document.getElementById("workspace"));
