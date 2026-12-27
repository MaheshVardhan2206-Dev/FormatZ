/* FormatZ tools: Image Resize, Image Compressor, JPG to PNG. Images stay in the browser. */
(function (box) {
    document.body.classList.add("app");
    const mode = new URLSearchParams(location.search).get("id");
    const jpgOnly = mode === "jpg-to-png";
    const controls = {
        "image-resize": `<label>Width <input id="w" type="number" min="1"></label><label>Height <input id="h" type="number" min="1"></label><label><input id="keep" type="checkbox" checked> Keep shape</label>`,
        "image-compressor": `<label>Quality <input id="q" type="range" min="10" max="95" value="70"></label><label>Save as <select id="format"><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select></label>`,
        "jpg-to-png": ""
    }[mode];
    box.innerHTML = `<label id="drop"><strong>Choose image</strong><span>or drag and drop (${jpgOnly ? "JPG" : "JPG, PNG or WebP"}, up to 25 MB)</span><input type="file" id="file" accept="${jpgOnly ? "image/jpeg" : "image/jpeg,image/png,image/webp"}"></label>
    <div class="actions">${controls}<a class="btn download" id="save" hidden>⬇ Download</a></div>
    <p id="message" role="status"></p><div class="view qr"><img id="preview" alt="Result preview" hidden></div>`;
    const $ = id => box.querySelector("#" + id);
    const say = (t, s = "") => { $("message").textContent = t; box.dataset.state = s; };
    const kb = n => Math.round(n / 1024).toLocaleString() + " KB";
    let image = null, file = null, job = 0;

    function render() {
        if (!image) return;
        const id = ++job;
        $("save").hidden = $("preview").hidden = true;
        const w = mode === "image-resize" ? Number($("w").value) : image.width;
        const h = mode === "image-resize" ? Number($("h").value) : image.height;
        if (!(w >= 1 && h >= 1) || w * h > 40e6) return say("⚠ Enter a valid size, up to 40 megapixels.", "warning");
        const type = mode === "jpg-to-png" ? "image/png" : mode === "image-compressor" ? $("format").value : file.type;
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const draw = canvas.getContext("2d");
        if (type === "image/jpeg") { draw.fillStyle = "#fff"; draw.fillRect(0, 0, w, h); }   // JPG has no transparency
        draw.drawImage(image, 0, 0, w, h);
        canvas.toBlob(blob => {
            if (id !== job) return;
            if (!blob) return say("✕ Could not create the image.", "error");
            URL.revokeObjectURL($("save").href);
            $("save").href = $("preview").src = URL.createObjectURL(blob);
            $("save").download = file.name.replace(/\.\w+$/, "") + "-formatz." + blob.type.split("/")[1].replace("jpeg", "jpg");
            $("save").hidden = $("preview").hidden = false;
            const larger = mode === "image-compressor" && blob.size >= file.size;
            say(`${larger ? "⚠ Not smaller: try lower quality." : "✓ Ready."} ${kb(file.size)} → ${kb(blob.size)}, ${Math.round(w)} × ${Math.round(h)}`, larger ? "warning" : "success");
        }, type, mode === "image-compressor" ? $("q").value / 100 : 0.92);
    }

    async function open(chosen) {
        if (!chosen) return;
        const allowed = jpgOnly ? /^image\/jpeg$/ : /^image\/(jpeg|png|webp)$/;
        if (chosen.size > 25 * 1024 * 1024) return say("⚠ File too large. No more than 25 MB is allowed.", "warning");
        if (!allowed.test(chosen.type)) return say(`✕ Please choose a ${jpgOnly ? "JPG" : "JPG, PNG or WebP"} image.`, "error");
        try { image = await createImageBitmap(chosen); }
        catch { return say("✕ This image could not be read.", "error"); }
        file = chosen;
        if ($("w")) { $("w").value = image.width; $("h").value = image.height; }
        render();
    }

    $("file").onchange = () => open($("file").files[0]);
    addEventListener("dragover", e => e.preventDefault());
    addEventListener("drop", e => { e.preventDefault(); open(e.dataTransfer.files[0]); });
    box.addEventListener("input", e => {
        if (!image || e.target.id === "file") return;
        if ($("keep")?.checked && e.target.id === "w") $("h").value = Math.round(e.target.value * image.height / image.width) || "";
        if ($("keep")?.checked && e.target.id === "h") $("w").value = Math.round(e.target.value * image.width / image.height) || "";
        render();
    });
})(document.getElementById("workspace"));
