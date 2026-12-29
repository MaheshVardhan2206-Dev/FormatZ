/* FormatZ tool: Scientific Calculator */
(function (box) {
    document.body.classList.add("app");
    const keys = ["MC", "MR", "M+", "M-", "(", ")", "⌫", "C",
        "sin(", "cos(", "tan(", "π", "7", "8", "9", "÷",
        "asin(", "acos(", "atan(", "e", "4", "5", "6", "×",
        "ln(", "log(", "√(", "^", "1", "2", "3", "−",
        "x²", "n!", "1/x", "Deg", "0", ".", "=", "+"];
    const style = k => k === "=" ? "eq" : k === "C" || k === "⌫" ? "red" : /^[÷×−+^]$/.test(k) ? "op" : "";
    box.innerHTML = `<div class="card"><input id="x" class="screen" aria-label="Sum" placeholder="0"><input id="r" class="screen" aria-label="Answer" readonly>
        <div class="keys">${keys.map(k => `<button type="button" class="${style(k)}" data-k="${k}">${k}</button>`).join("")}</div><p id="message" role="status"></p></div>`;
    const x = box.querySelector("#x"), r = box.querySelector("#r");
    let memory = 0, degrees = true;

    function calculate(text) {
        let code = text.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "pi").replace(/√/g, "sqrt");
        code = code.replace(/(\d+)!/g, "fact($1)");
        const word = /\b(asin|acos|atan|sin|cos|tan|sqrt|log|ln|fact|pi|e)\b/g;
        // only numbers, operators and the names above may run
        if (!/^[\d+\-*/().^\s]*$/.test(code.replace(word, ""))) throw new Error("bad");
        const unit = degrees ? Math.PI / 180 : 1;
        const names = {
            sin: v => Math.sin(v * unit), cos: v => Math.cos(v * unit), tan: v => Math.tan(v * unit),
            asin: v => Math.asin(v) / unit, acos: v => Math.acos(v) / unit, atan: v => Math.atan(v) / unit,
            sqrt: Math.sqrt, log: Math.log10, ln: Math.log, pi: Math.PI, e: Math.E,
            fact: n => { if (n > 170) return Infinity; let p = 1; for (let i = 2; i <= n; i++) p *= i; return p; }
        };
        const result = Function(...Object.keys(names), `"use strict";return (${code.replace(/\^/g, "**")})`)(...Object.values(names));
        if (!Number.isFinite(result)) throw new Error("bad");
        return Number(result.toPrecision(12));
    }
    function solve() {
        try { r.value = calculate(x.value); box.querySelector("#message").textContent = ""; }
        catch { r.value = ""; box.querySelector("#message").textContent = "✕ Check the sum."; }
    }
    box.addEventListener("click", event => {
        const button = event.target.closest("[data-k]");
        if (!button) return;
        const k = button.dataset.k;
        if (k === "=") solve();
        else if (k === "C") x.value = r.value = "";
        else if (k === "⌫") x.value = x.value.slice(0, -1);
        else if (k === "Deg" || k === "Rad") { degrees = !degrees; button.textContent = button.dataset.k = degrees ? "Deg" : "Rad"; }
        else if (k === "MC") memory = 0;
        else if (k === "MR") x.value += memory;
        else if (k === "M+") memory += Number(r.value);
        else if (k === "M-") memory -= Number(r.value);
        else if (k === "x²") x.value += "^2";
        else if (k === "n!") x.value += "!";
        else if (k === "1/x") x.value = `1/(${x.value})`;
        else x.value += k;
    });
    x.onkeydown = e => { if (e.key === "Enter") solve(); };
})(document.getElementById("workspace"));
