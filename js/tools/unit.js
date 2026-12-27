/* FormatZ tool: Unit Converter */
(function (box) {
    document.body.classList.add("app");
    // size of each unit in metres or kilograms
    const types = {
        Length: { Millimetre: 0.001, Centimetre: 0.01, Metre: 1, Kilometre: 1000, Inch: 0.0254, Foot: 0.3048, Mile: 1609.344 },
        Weight: { Gram: 0.001, Kilogram: 1, Tonne: 1000, Ounce: 0.028349523125, Pound: 0.45359237 },
        Temperature: { Celsius: 0, Fahrenheit: 0, Kelvin: 0 }
    };
    const options = list => Object.keys(list).map(k => `<option>${k}</option>`).join("");
    box.innerHTML = `<div class="card"><label>Type <select id="type">${options(types)}</select></label>
        <div class="row"><input id="value" type="number" value="1" aria-label="Value"><select id="from" aria-label="From"></select></div>
        <div class="row"><input id="result" readonly aria-label="Result"><select id="to" aria-label="To"></select></div></div>`;
    const $ = id => box.querySelector("#" + id);
    function convert() {
        const raw = $("value").value, v = Number(raw), from = $("from").value, to = $("to").value;
        let r;
        if ($("type").value === "Temperature") {
            const c = from === "Celsius" ? v : from === "Kelvin" ? v - 273.15 : (v - 32) * 5 / 9;
            r = to === "Celsius" ? c : to === "Kelvin" ? c + 273.15 : c * 9 / 5 + 32;
        } else {
            const units = types[$("type").value];
            r = v * units[from] / units[to];
        }
        $("result").value = raw === "" ? "" : Number(r.toPrecision(10));
    }
    function fill() {
        $("from").innerHTML = $("to").innerHTML = options(types[$("type").value]);
        $("to").selectedIndex = 1;
        convert();
    }
    $("type").onchange = fill;
    box.oninput = e => { if (e.target.id !== "type") convert(); };
    fill();
})(document.getElementById("workspace"));
