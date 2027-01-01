/* FormatZ finance calculators. Results are estimates, not financial advice. */
(function (box) {
    document.body.classList.add("app");
    const loan = (p, r, n) => { const i = r / 1200; return i ? p * i * (1 + i) ** n / ((1 + i) ** n - 1) : p / n; };
    // each tool: fields [label, default], then a function returning [label, value] rows
    const tools = {
        "sip-calculator": [[["Monthly investment (₹)", 5000], ["Expected return (% a year)", 12], ["Years", 10], ["Inflation (% a year)", 6]], (p, r, y, f) => {
            const i = r / 1200, n = y * 12, total = i ? p * ((1 + i) ** n - 1) / i * (1 + i) : p * n;
            return [["Invested", p * n], ["Estimated returns", total - p * n], ["Maturity value", total], ["Value in today's money", total / (1 + f / 100) ** y]];
        }],
        "swp-calculator": [[["Total investment (₹)", 1000000], ["Monthly withdrawal (₹)", 8000], ["Expected return (% a year)", 8], ["Years", 10], ["Inflation (% a year)", 6]], (p, w, r, y, f) => {
            let left = p, taken = 0, months = 0;
            while (months < y * 12 && left > 0) { const out = Math.min(w, left); left = (left - out) * (1 + r / 1200); taken += out; months++; }
            return [["Total withdrawn", taken], ["Balance at end", left], ["Months paid", months + " of " + y * 12], ["Balance in today's money", left / (1 + f / 100) ** y]];
        }],
        "lumpsum-calculator": [[["Investment (₹)", 100000], ["Expected return (% a year)", 12], ["Years", 10], ["Inflation (% a year)", 6]], (p, r, y, f) => {
            const total = p * (1 + r / 100) ** y;
            return [["Invested", p], ["Estimated returns", total - p], ["Maturity value", total], ["Value in today's money", total / (1 + f / 100) ** y]];
        }],
        "fd-calculator": [[["Deposit (₹)", 100000], ["Interest (% a year)", 7], ["Years", 5]], (p, r, y) => {
            const total = p * (1 + r / 400) ** (4 * y);
            return [["Deposit", p], ["Interest earned", total - p], ["Maturity value", total]];
        }],
        "rd-calculator": [[["Monthly deposit (₹)", 5000], ["Interest (% a year)", 7], ["Years", 5]], (p, r, y) => {
            let total = 0;
            for (let m = 1; m <= y * 12; m++) total += p * (1 + r / 400) ** (m / 3);
            return [["Deposited", p * y * 12], ["Interest earned", total - p * y * 12], ["Maturity value", total]];
        }],
        "emi-calculator": [[["Loan amount (₹)", 1000000], ["Interest (% a year)", 9], ["Years", 10]], (p, r, y) => {
            const emi = loan(p, r, y * 12);
            return [["Monthly EMI", emi], ["Total interest", emi * y * 12 - p], ["Total payment", emi * y * 12]];
        }],
        "ppf-calculator": [[["Yearly deposit (₹, max 150000)", 100000], ["Interest (% a year)", 7.1], ["Years", 15]], (p, r, y) => {
            let total = 0;
            for (let n = 0; n < y; n++) total = (total + Math.min(p, 150000)) * (1 + r / 100);
            return [["Deposited", Math.min(p, 150000) * y], ["Interest earned", total - Math.min(p, 150000) * y], ["Maturity value", total]];
        }],
        "cagr-calculator": [[["Starting value (₹)", 100000], ["Final value (₹)", 200000], ["Years", 5]], (a, b, y) =>
            [["CAGR", (((b / a) ** (1 / y) - 1) * 100).toFixed(2) + "%"], ["Total gain", b - a]]],
        "gst-calculator": [[["Amount before GST (₹)", 1000], ["GST rate (%)", 18]], (a, r) =>
            [["GST amount", a * r / 100], ["Total with GST", a * (1 + r / 100)]]]
    };
    const [fields, work] = tools[new URLSearchParams(location.search).get("id")];
    box.innerHTML = `<div class="card">${fields.map(([name, value], i) => `<div class="row"><label for="f${i}">${name}</label><input id="f${i}" type="number" min="0" value="${value}"></div>`).join("")}
        <div id="answer"></div><p id="message" role="status"></p><p>Estimate only. Actual rates, taxes and bank rules differ.</p></div>`;
    function run() {
        const values = fields.map((f, i) => { const raw = box.querySelector("#f" + i).value; return raw === "" ? NaN : Number(raw); });
        const years = fields.findIndex(f => f[0] === "Years");
        const bad = values.some(v => !(v >= 0 && v <= 1e12)) || (years >= 0 && !(Number.isInteger(values[years]) && values[years] >= 1 && values[years] <= 60));
        const rows = bad ? [] : work(...values);
        const valid = !bad && rows.every(([, v]) => typeof v === "string" ? !/NaN|Infinity/.test(v) : Number.isFinite(v));
        box.querySelector("#answer").innerHTML = valid ? rows.map(([n, v]) => `<div class="out"><span>${n}</span><b>${typeof v === "string" ? v : "₹" + Math.round(v).toLocaleString("en-IN")}</b></div>`).join("") : "";
        if (valid && rows.length >= 3 && typeof rows[2][1] === "number" && rows[2][1] > 0 && !rows[0][0].startsWith("Total w") && !rows[0][0].startsWith("Monthly")) {
            const part = Math.min(100, rows[0][1] / rows[2][1] * 100);
            box.querySelector("#answer").insertAdjacentHTML("beforeend", `<div id="donut" role="img" aria-label="${Math.round(part)}% is your own money" style="background:conic-gradient(var(--a) ${part}%,var(--b) 0)"></div>`);
        }
        box.querySelector("#message").textContent = valid ? "" : "⚠ Check the values. Years must be a whole number from 1 to 60.";
        box.dataset.state = valid ? "" : "warning";
    }
    // a slider under every number
    fields.forEach(([name, start], i) => {
        const input = box.querySelector("#f" + i), slider = document.createElement("input");
        slider.type = "range";
        slider.setAttribute("aria-label", name + " slider");
        slider.min = name === "Years" ? 1 : 0;
        slider.max = name === "Years" ? 40 : name.includes("%") ? 30 : start * 10;
        slider.step = name.includes("%") ? 0.1 : name === "Years" ? 1 : Math.max(1, start / 50);
        slider.value = start;
        input.parentElement.after(slider);
        slider.oninput = () => input.value = slider.value;
        input.addEventListener("input", () => slider.value = input.value);
    });
    box.addEventListener("input", run);
    run();
})(document.getElementById("workspace"));
