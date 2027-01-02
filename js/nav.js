/* FormatZ: page transitions and scrollbar, shared by every page */
(function () {
    const style = document.createElement("style");
    style.textContent = `
    ::-webkit-scrollbar{width:10px;height:10px}
    ::-webkit-scrollbar-track{background:#0a0a0a}
    ::-webkit-scrollbar-thumb{background:linear-gradient(#777,#333);border-radius:20px;border:2px solid #0a0a0a}
    ::-webkit-scrollbar-thumb:hover{background:linear-gradient(#fff,#888)}
    @supports not selector(::-webkit-scrollbar){*{scrollbar-width:thin;scrollbar-color:#555 #0a0a0a}}
    #fzwipe{position:fixed;inset:0;z-index:9999;pointer-events:none;display:none}
    #fzwipe.cover,#fzwipe.reveal{display:flex}
    #fzwipe i{flex:1;background:linear-gradient(180deg,#222,#050505 30%,#050505 70%,#222);border-block:3px solid #ddd}
    #fzwipe b{position:absolute;inset:0;display:grid;place-items:center;font:italic 900 72px Arial;color:#fff;text-shadow:0 0 30px #fff}
    #fzwipe.cover i{animation:fzcover .45s cubic-bezier(.7,0,.2,1) both;animation-delay:calc(var(--n)*50ms)}
    #fzwipe.reveal i{animation:fzreveal .55s cubic-bezier(.7,0,.2,1) both;animation-delay:calc(var(--n)*50ms)}
    #fzwipe.cover b{animation:fzlogo .4s .25s both}
    #fzwipe.reveal b{animation:fzlogo .3s reverse both}
    @keyframes fzcover{from{transform:translateY(105%)}to{transform:none}}
    @keyframes fzreveal{from{transform:none}to{transform:translateY(-105%)}}
    @keyframes fzlogo{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
    main{animation:fzrise .6s .15s ease backwards}
    @keyframes fzrise{from{opacity:0;transform:translateY(30px)}}
    @media (prefers-reduced-motion:reduce){#fzwipe{display:none!important}main{animation:none}}
    `;
    document.documentElement.appendChild(style);

    const wipe = document.createElement("div");
    wipe.id = "fzwipe";
    wipe.innerHTML = [0,1,2,3,4].map(n => `<i style="--n:${n}"></i>`).join("") + "<b>FZ</b>";
    document.documentElement.appendChild(wipe);

    try {
        if (sessionStorage.getItem("fzwipe")) {
            sessionStorage.removeItem("fzwipe");
            wipe.className = "reveal";
            setTimeout(() => wipe.className = "", 900);
        }
    } catch (e) {}

    // page change with the transition, for links and for scripts
    window.fzGo = href => {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) { location.href = href; return; }
        wipe.className = "cover";
        try { sessionStorage.setItem("fzwipe", "1"); } catch (err) {}
        setTimeout(() => location.href = href, 700);
    };

    document.addEventListener("click", e => {
        const link = e.target.closest("a[href]");
        if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || link.target || link.closest(".siblings")) return;
        const href = link.getAttribute("href");
        if (!/\.html([?#].*)?$/.test(href) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        e.preventDefault();
        fzGo(href);
    });

    // clear the overlay when returning with the browser Back button
    addEventListener("pageshow", e => { if (e.persisted) wipe.className = ""; });
})();

/* colour theme, animated background and the "All tools" menu */
(function () {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "css/theme.css";
    document.documentElement.appendChild(css);

    addEventListener("DOMContentLoaded", () => {
        const bg = document.createElement("div");
        bg.id = "fzbg";
        bg.setAttribute("aria-hidden", "true");
        bg.innerHTML = "<i></i><i></i><i></i>" + ["📄", "🖼️", "🎵", "🎬", "📊", "🔐", "🧮", "💰", "🎨", "✂️", "📈", "🔳", "📝", "🗜️"]
            .map((t, n) => `<b style="left:${2 + n * 7}%;animation-duration:${16 + (n * 7) % 13}s;animation-delay:-${n * 3}s">${t}</b>`).join("");
        document.documentElement.appendChild(bg);

        const header = document.querySelector("header");
        if (!header || typeof FZ_TOOLS === "undefined") return;
        const button = document.createElement("button"), menu = document.createElement("nav");
        button.id = "megaBtn";
        button.type = "button";
        button.textContent = "☰ All tools";
        button.setAttribute("aria-expanded", "false");
        menu.id = "mega";
        menu.hidden = true;
        menu.innerHTML = FZ_CATEGORIES.map(c => {
            const list = FZ_TOOLS.filter(t => !t.hidden && fzGroup(t) === c.id).sort((a, b) => a.script.endsWith("convert.js") - b.script.endsWith("convert.js"));
            return list.length ? `<div><strong>${c.name}</strong><p>${list.map(t => `<a href="tool.html?id=${t.id}">${t.name}</a>`).join("")}</p></div>` : "";
        }).join("");
        header.insertBefore(button, header.querySelector("#related, .nav-actions"));
        document.body.appendChild(menu);
        const toggle = open => { menu.hidden = !open; button.setAttribute("aria-expanded", open); };
        button.onclick = () => toggle(menu.hidden);
        addEventListener("keydown", e => { if (e.key === "Escape") toggle(false); });
        addEventListener("click", e => { if (e.target !== button && !menu.contains(e.target)) toggle(false); });
    });
})();

/* top bar, account and settings on every page */
addEventListener("DOMContentLoaded", () => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "css/account.css";
    document.head.appendChild(css);
    const settings = document.createElement("script");
    settings.src = "js/firebase-config.js";
    settings.onload = () => {
        const app = document.createElement("script");
        app.src = "js/account.js";
        document.body.appendChild(app);
    };
    document.body.appendChild(settings);
});
addEventListener("DOMContentLoaded", () => {
    const script = document.createElement("script");
    script.src = "js/ui.js";
    document.body.appendChild(script);
});
addEventListener("DOMContentLoaded", () => {
    const script = document.createElement("script");
    script.src = "js/history.js";
    document.body.appendChild(script);
});
