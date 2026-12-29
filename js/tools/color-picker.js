/* FormatZ tool: Colour Picker */
(function (box) {
    document.body.classList.add("app");
    const basic = "f08784 eb3324 774342 8e403a 3a0603 9ffcfd 73fbfd 3282f6 0023f5 001a96 17417b 000d7b fefd90 fffd55 f19c59 ef8750 784315 807e26 7f81f7 732bf5 3a7ebb 020448 580f5c 3a083e a1fb8e a2fa4e 75f94c 75fa61 75fa8d 818049 f08bba ee8af8 ea3ff7 ea3680 7f82bb 75163f 377e22 367e45 367e7f 507e7f 183e0c 173f3f 741b7c 39107b 000000 808080 c0c0c0 ffffff".split(" ");
    box.innerHTML = `<div class="card picker"><div class="top"><div id="field" title="Click or drag"><i id="dot"></i></div><div id="shown"></div>
        <input type="range" id="light" min="0" max="100" value="100" aria-label="Brightness">
        <div class="values"><input id="hex" aria-label="HEX" maxlength="7"><label>R <input id="r" type="number" min="0" max="255"></label><label>G <input id="g" type="number" min="0" max="255"></label><label>B <input id="b" type="number" min="0" max="255"></label><button class="btn" id="copy">Copy HEX</button></div></div>
        <p>Basic colours</p><div class="swatches" id="basic"></div><p>Customised colours <button class="btn" id="add">+</button></p><div class="swatches" id="custom"></div><p id="message" role="status"></p></div>`;
    const $ = id => box.querySelector("#" + id);
    let h = 0, s = 1, v = 1, custom = [];
    try { custom = JSON.parse(localStorage.getItem("fzColors")) || []; } catch {}

    const rgb = (h, s, v) => [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); });
    const hex = c => "#" + c.map(x => x.toString(16).padStart(2, "0")).join("").toUpperCase();

    function show(skip) {
        const c = rgb(h, s, v), code = hex(c);
        $("shown").style.background = code;
        $("dot").style.left = h / 3.6 + "%"; $("dot").style.top = (1 - s) * 100 + "%";
        $("light").value = v * 100;
        $("light").style.background = `linear-gradient(#000, ${hex(rgb(h, s, 1))})`;
        if (skip !== "hex") $("hex").value = code;
        ["r", "g", "b"].forEach((id, i) => { if (skip !== id) $(id).value = c[i]; });
    }
    function set([r, g, b], skip) {
        const x = [r, g, b].map(n => n / 255), max = Math.max(...x), d = max - Math.min(...x);
        if (d) h = 60 * (max === x[0] ? ((x[1] - x[2]) / d + 6) % 6 : max === x[1] ? (x[2] - x[0]) / d + 2 : (x[0] - x[1]) / d + 4);
        s = max ? d / max : 0; v = max;
        show(skip);
    }
    const fromHex = t => set([1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16)));
    function swatches(id, list, size) {
        $(id).replaceChildren(...Array.from({ length: size }, (_, i) => {
            const b = document.createElement("button");
            if (list[i]) { b.style.background = list[i]; b.title = list[i]; b.onclick = () => fromHex(list[i]); }
            return b;
        }));
    }

    function pick(e) {
        const r = $("field").getBoundingClientRect(), clamp = n => Math.max(0, Math.min(1, n));
        h = clamp((e.clientX - r.left) / r.width) * 360;
        s = 1 - clamp((e.clientY - r.top) / r.height);
        if (!v) v = 1;
        show();
    }
    $("field").onpointerdown = e => { $("field").setPointerCapture(e.pointerId); pick(e); };
    $("field").onpointermove = e => { if (e.buttons) pick(e); };
    $("light").oninput = () => { v = $("light").value / 100; show(); };
    $("hex").oninput = () => { if (/^#[0-9a-f]{6}$/i.test($("hex").value)) set([1, 3, 5].map(i => parseInt($("hex").value.slice(i, i + 2), 16)), "hex"); };
    ["r", "g", "b"].forEach(id => $(id).oninput = () => set(["r", "g", "b"].map(k => Math.max(0, Math.min(255, Number($(k).value) || 0))), id));
    $("add").onclick = () => {
        custom = [hex(rgb(h, s, v)), ...custom].slice(0, 12);
        try { localStorage.setItem("fzColors", JSON.stringify(custom)); } catch {}
        swatches("custom", custom, 12);
    };
    $("copy").onclick = () => navigator.clipboard.writeText($("hex").value).then(() => $("message").textContent = "✓ Copied", () => $("message").textContent = "Copy was blocked.");
    swatches("basic", basic.map(c => "#" + c), basic.length);
    swatches("custom", custom, 12);
    set([138, 43, 226]);
})(document.getElementById("workspace"));
