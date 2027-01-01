/* FormatZ: choose From and To, then the shared converter does the work */
(function (box) {
    document.body.classList.add("app");
    const formats = {};          // from -> [to, ...], read from the tool directory
    FZ_TOOLS.filter(t => t.script.endsWith("/convert.js") && t.id.includes("-to-")).forEach(t => {
        const [from, to] = t.id.split("-to-");
        (formats[from] ||= []).push(to);
    });
    const query = new URLSearchParams(location.search);
    const from = formats[query.get("from")] ? query.get("from") : "docx";
    const to = formats[from].includes(query.get("to")) ? query.get("to") : formats[from][0];
    const list = (id, values) => `<datalist id="${id}">${values.sort().map(v => `<option value="${v.toUpperCase()}"></option>`).join("")}</datalist>`;

    box.innerHTML = `<div class="picks">
        <label>From <input id="from" class="pick" list="froms" value="${from.toUpperCase()}" autocomplete="off"></label><b>→</b>
        <label>To <input id="to" class="pick" list="tos" value="${to.toUpperCase()}" autocomplete="off"></label>
        <small>Click a box and type to search</small>${list("froms", Object.keys(formats))}${list("tos", [...formats[from]])}</div>
        <div id="engine"></div>`;

    box.querySelectorAll(".picks input").forEach(input => {
        const before = input.value;
        input.onfocus = () => input.value = "";               // shows the whole list again
        input.onblur = () => { if (!input.value) input.value = before; };
        input.onchange = () => {
            const value = input.value.trim().toLowerCase();
            const source = input.id === "from" ? value : from;
            const target = input.id === "to" ? value : to;
            if (!formats[source] || (input.id === "to" && !formats[source].includes(target))) return input.value = before;
            location.replace(`tool.html?id=format-converter&from=${source}&to=${target}`);
        };
    });
    window.fzPair = `${from}-to-${to}`;
    const engine = document.createElement("script");
    engine.src = "js/tools/convert.js";
    document.body.appendChild(engine);
})(document.getElementById("workspace"));
