/* FormatZ: top bar, sign-in (Firebase Authentication), profile, themes, shortcuts, guide, consent.
   Passwords go straight to Firebase. This site never stores them. */
(function () {
    const store = {
        get: k => { try { return localStorage.getItem(k); } catch { return null; } },
        set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } }
    };
    const make = (tag, props = {}, html = "") => { const el = Object.assign(document.createElement(tag), props); el.innerHTML = html; return el; };
    const go = href => window.fzGo ? fzGo(href) : (location.href = href);
    let auth = null, user = null;

    /* themes: dark, light, system */
    const themes = ["dark", "light", "system"];
    const applyTheme = () => {
        const t = store.get("fzTheme") || "dark";
        document.documentElement.classList.toggle("fz-light", t === "light" || (t === "system" && matchMedia("(prefers-color-scheme: light)").matches));
    };
    const setTheme = t => { store.set("fzTheme", t); applyTheme(); };
    matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyTheme);
    applyTheme();

    /* top bar */
    let header = document.querySelector("header");
    if (!header) { header = make("header"); document.body.prepend(header); }
    header.classList.add("fz-bar");
    if (!header.querySelector(".nav-links")) {
        const links = make("nav", { className: "fz-links" }, [["index.html", "Home"], ["tools.html", "All Tools"], ["tools.html#documents", "Categories"], ["index.html#about", "About"]]
            .map(([h, n]) => `<a href="${h}">${n}</a>`).join("") + '<button type="button" data-fz="guide">Help</button>');
        header.querySelector(".brand")?.after(links);
    }
    const mega = header.querySelector("#megaBtn");
    if (mega) mega.textContent = "☰ Menu";
    header.querySelector(".login-btn")?.remove();
    const theme = make("button", { type: "button", id: "fzTheme", title: "Change theme (D)" }, "◐");
    const account = make("button", { type: "button", id: "fzAccount" }, "Sign in");
    (header.querySelector(".nav-actions") || header).append(theme, account);

    /* one dialog for everything */
    const dialog = make("dialog", { id: "fzDialog" });
    document.body.appendChild(dialog);
    function open(title, html) {
        dialog.innerHTML = `<button type="button" class="x" data-fz="close" aria-label="Close">×</button><h2>${title}</h2>${html}<p id="fzMsg" role="status"></p>`;
        if (!dialog.open) dialog.showModal();
    }
    const msg = (text, state = "warning") => { const p = dialog.querySelector("#fzMsg"); if (p) { p.textContent = text; p.dataset.s = state; } };
    const value = id => dialog.querySelector("#" + id).value.trim();
    const friendly = e => ({
        "auth/invalid-credential": "Wrong email or password.",
        "auth/email-already-in-use": "That email already has an account. Sign in instead.",
        "auth/weak-password": "Use at least 8 characters.",
        "auth/invalid-email": "Check the email address.",
        "auth/popup-closed-by-user": "The sign-in window was closed.",
        "auth/unauthorized-domain": "Add this website under Authorized domains in Firebase.",
        "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase yet.",
        "auth/billing-not-enabled": "Phone sign-in needs a paid Firebase plan.",
        "auth/requires-recent-login": "For safety, sign out, sign in again, then retry.",
        "auth/too-many-requests": "Too many attempts. Try again later."
    }[e.code] || "Something went wrong. Please try again.");

    async function run(action, done) {
        if (!auth) return msg("Sign-in is not set up yet. Add your Firebase settings in js/firebase-config.js.");
        msg("Please wait...", "");
        try { await action(); if (done) msg(done, "success"); } catch (e) { msg(friendly(e), "error"); }
    }

    function signIn() {
        open("Welcome to FormatZ", `<button class="wide" data-fz="google">Continue with Google</button>
            <div class="two"><button class="wide" data-fz="github">GitHub</button><button class="wide" data-fz="microsoft">Microsoft</button></div>
            <form id="fzForm"><input id="email" type="email" autocomplete="username" placeholder="Email" required>
            <input id="password" type="password" autocomplete="current-password" placeholder="Password (8+ characters)" minlength="8" required>
            <button class="wide main">Sign in</button></form>
            <div class="two"><button class="link" data-fz="signup">Create account</button><button class="link" data-fz="reset">Forgot password?</button></div>
            <button class="wide" data-fz="phone">Use mobile number</button><button class="wide" data-fz="close">Continue without signing in</button>
            <small>By continuing you accept the <a href="terms.html">Terms and Privacy</a>.</small>`);
        dialog.querySelector("#fzForm").onsubmit = e => {
            e.preventDefault();
            run(async () => { await auth.signInWithEmailAndPassword(value("email"), value("password")); dialog.close(); });
        };
    }

    function phone() {
        open("Sign in with mobile", `<input id="mobile" type="tel" autocomplete="tel" placeholder="+91 98765 43210"><div id="captcha"></div>
            <button class="wide main" data-fz="sendcode">Send code</button><input id="code" inputmode="numeric" autocomplete="one-time-code" placeholder="6-digit code">
            <button class="wide" data-fz="checkcode">Verify</button><button class="link" data-fz="signin">Back</button>`);
    }
    let confirmation, captcha;

    function profile() {
        const email = user.providerData.some(p => p.providerId === "password");
        open("Profile and settings", `<label>Name<input id="name" maxlength="40" autocomplete="name"></label>
            <label>Profile photo (kept on this device)<input id="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>
            <button class="wide main" data-fz="save">Save</button>
            <label>Theme<select id="themePick">${themes.map(t => `<option>${t}</option>`).join("")}</select></label>
            ${email ? '<label>New password<input id="newpass" type="password" autocomplete="new-password" minlength="8"></label><button class="wide" data-fz="changepass">Change password</button>' : ""}
            ${user.email && !user.emailVerified ? '<button class="wide" data-fz="verify">Send verification email</button>' : ""}`);
        dialog.querySelector("#name").value = user.displayName || "";
        const pick = dialog.querySelector("#themePick");
        pick.value = store.get("fzTheme") || "dark";
        pick.onchange = () => setTheme(pick.value);
        dialog.querySelector("#photo").onchange = async e => {
            const file = e.target.files[0];
            if (!file || file.size > 5 * 1024 * 1024) return msg("Choose an image under 5 MB.");
            try {
                const img = await createImageBitmap(file), c = make("canvas", { width: 128, height: 128 }), s = Math.min(img.width, img.height);
                c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128);
                store.set("fzPhoto:" + user.uid, c.toDataURL("image/jpeg", 0.85));
                paint();
                msg("Photo saved on this device.", "success");
            } catch { msg("This image could not be read.", "error"); }
        };
    }

    const menu = make("div", { id: "fzMenu", hidden: true },
        '<button data-fz="profile">👤 Profile and settings</button><button data-fz="guide">❔ How to use</button><button data-fz="keys">⌨ Keyboard shortcuts</button><a href="terms.html">📄 Terms and privacy</a><button class="out" data-fz="logout">⏻ Log out</button>');
    document.body.appendChild(menu);

    function paint() {
        if (!user) { account.textContent = "Sign in"; menu.hidden = true; return; }
        const name = user.displayName || user.email || user.phoneNumber || "Account";
        const photo = store.get("fzPhoto:" + user.uid) || user.photoURL;
        const face = photo ? make("img", { src: photo, alt: "", referrerPolicy: "no-referrer" }) : make("i");
        if (!photo) face.textContent = name[0].toUpperCase();
        account.replaceChildren(face, make("span"));
        account.lastChild.textContent = name.split(/[@ ]/)[0] + " ▾";
    }

    const guide = () => open("How to use FormatZ", `<ol class="steps">
        <li><b>Find a tool</b> with search, the Menu button or All Tools.</li>
        <li><b>Add your input</b>: paste text, choose a file or drag it in.</li>
        <li><b>Press the main button</b>, then copy or download the result.</li>
        <li>Switch tools from the sidebar or Related tools.</li></ol><small>Signing in is optional. All tools work without it.</small>`);
    const keys = () => open("Keyboard shortcuts", [["/", "Search"], ["H", "Home"], ["T", "All tools"], ["D", "Change theme"], ["?", "Shortcuts"], ["Esc", "Close"]]
        .map(([k, n]) => `<p><kbd>${k}</kbd> ${n}</p>`).join(""));
    const nextTheme = () => { const t = themes[(themes.indexOf(store.get("fzTheme") || "dark") + 1) % 3]; setTheme(t); theme.title = `Theme: ${t} (D)`; };

    const provider = name => new firebase.auth[name]();
    const actions = {
        close: () => dialog.close(), signin: signIn, phone, guide, keys, profile,
        google: () => run(async () => { await auth.signInWithPopup(provider("GoogleAuthProvider")); dialog.close(); }),
        github: () => run(async () => { await auth.signInWithPopup(provider("GithubAuthProvider")); dialog.close(); }),
        microsoft: () => run(async () => { await auth.signInWithPopup(new firebase.auth.OAuthProvider("microsoft.com")); dialog.close(); }),
        signup: () => {
            const form = dialog.querySelector("#fzForm");
            if (!form.reportValidity()) return;
            run(async () => { const r = await auth.createUserWithEmailAndPassword(value("email"), value("password")); await r.user.sendEmailVerification(); }, "Account created. Check your email to verify it.");
        },
        reset: () => {
            if (!value("email")) return msg("Type your email above first.");
            run(() => auth.sendPasswordResetEmail(value("email")), "If that email has an account, a reset link is on its way.");
        },
        sendcode: () => run(async () => {
            captcha?.clear();
            captcha = new firebase.auth.RecaptchaVerifier("captcha", { size: "invisible" });
            confirmation = await auth.signInWithPhoneNumber(value("mobile").replace(/\s/g, ""), captcha);
        }, "Code sent."),
        checkcode: () => confirmation ? run(async () => { await confirmation.confirm(value("code")); dialog.close(); }) : msg("Send the code first."),
        save: () => run(async () => { await user.updateProfile({ displayName: value("name") }); paint(); }, "Saved."),
        changepass: () => value("newpass").length < 8 ? msg("Use at least 8 characters.") : run(() => user.updatePassword(value("newpass")), "Password changed."),
        verify: () => run(() => user.sendEmailVerification(), "Verification email sent."),
        logout: () => run(() => auth.signOut())
    };

    account.onclick = () => user ? (menu.hidden = !menu.hidden) : signIn();
    theme.onclick = nextTheme;
    addEventListener("click", e => {
        const target = e.target.closest("[data-fz]");
        if (target) { e.preventDefault(); menu.hidden = true; actions[target.dataset.fz](); }
        else if (!account.contains(e.target) && !menu.contains(e.target)) menu.hidden = true;
    });
    addEventListener("keydown", e => {
        if (e.key === "Escape") menu.hidden = true;
        if (dialog.open || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input,textarea,select,[contenteditable]")) return;
        const key = e.key.toLowerCase();
        if (key === "/") { const s = document.querySelector("#toolSearch, #q"); if (s) { e.preventDefault(); s.focus(); } else go("tools.html"); }
        if (key === "h") go("index.html");
        if (key === "t") go("tools.html");
        if (key === "d") nextTheme();
        if (key === "?") keys();
    });

    /* consent: only this device's storage is used until you sign in */
    if (!store.get("fzConsent")) {
        const bar = make("div", { id: "fzCookie" }, '<span>We use browser storage for your settings and sign-in. <a href="terms.html">Terms and Privacy</a></span><button type="button">Accept</button>');
        bar.querySelector("button").onclick = () => { store.set("fzConsent", "yes"); bar.remove(); };
        document.body.appendChild(bar);
    }

    /* Firebase loads only after you add your settings */
    const config = window.FZ_FIREBASE;
    if (config?.apiKey) {
        const load = src => new Promise((ok, fail) => { const s = make("script", { src, onload: ok, onerror: fail }); document.body.appendChild(s); });
        (async () => {
            if (!window.firebase) { await load("js/vendor/firebase-app-compat.js"); await load("js/vendor/firebase-auth-compat.js"); }
            firebase.initializeApp(config);
            auth = firebase.auth();
            auth.onAuthStateChanged(u => { user = u; paint(); });
        })().catch(() => console.warn("Sign-in could not start."));
    }
})();
