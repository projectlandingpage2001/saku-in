(() => {
    "use strict";
    const $ = s => document.querySelector(s), ACCOUNTS = "sakuin-accounts-v1", SESSION = "sakuin-session-v1", LEGACY = "sakuin-prototype-v1";
    const accounts = () => { try {
        return JSON.parse(localStorage.getItem(ACCOUNTS)) || [];
    }
    catch {
        return [];
    } }, saveAccounts = a => localStorage.setItem(ACCOUNTS, JSON.stringify(a)), norm = s => String(s || "").trim().toLowerCase(), msg = (s, ok = false) => { $("#authMessage").textContent = s; $("#authMessage").classList.toggle("success", ok); };
    const toB64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    async function hash(p, saltText) { if (!crypto.subtle)
        throw Error("Buka aplikasi melalui Live Server atau localhost agar autentikasi dapat berjalan."); const salt = saltText ? fromB64(saltText) : crypto.getRandomValues(new Uint8Array(16)), key = await crypto.subtle.importKey("raw", new TextEncoder().encode(p), "PBKDF2", false, ["deriveBits"]), bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 180000, hash: "SHA-256" }, key, 256); return { salt: toB64(salt), hash: toB64(bits) }; }
    const DEMO_ACCOUNT = {
        displayName: "Demo Saku-in",
        email: "demo@sakuin.id",
        username: "demo_sakuin",
        password: "Sakuin123!"
    };
    async function seedDemoAccount() {
        const list = accounts();
        const existing = list.find(a => norm(a.email) === DEMO_ACCOUNT.email);
        if (existing) return;
        const credentials = await hash(DEMO_ACCOUNT.password);
        list.push({
            displayName: DEMO_ACCOUNT.displayName,
            email: DEMO_ACCOUNT.email,
            username: DEMO_ACCOUNT.username,
            salt: credentials.salt,
            passwordHash: credentials.hash,
            createdAt: new Date().toISOString(),
            isDemo: true
        });
        saveAccounts(list);
    }
    function enter(a) { localStorage.setItem(SESSION, JSON.stringify({ username: a.username, displayName: a.displayName, email: a.email })); const key = "sakuin-data-" + norm(a.username), migrationFlag = "sakuin-legacy-migrated-v1"; if (!localStorage.getItem(migrationFlag)) {
        if (!localStorage.getItem(key) && localStorage.getItem(LEGACY)) {
            try {
                const old = JSON.parse(localStorage.getItem(LEGACY));
                if (old && Array.isArray(old.wallets)) {
                    old.user = a.displayName;
                    localStorage.setItem(key, JSON.stringify(old));
                }
            }
            catch { }
        }
        localStorage.setItem(migrationFlag, "yes");
    } location.href = "ringkasan.html"; }
    function mode(m) { const reg = m === "register"; $("#loginForm").classList.toggle("hidden", reg); $("#registerForm").classList.toggle("hidden", !reg); $("#demoAccountNote")?.classList.toggle("hidden", reg); $("#loginTab").classList.toggle("active", !reg); $("#registerTab").classList.toggle("active", reg); $("#authEyebrow").textContent = reg ? "START YOUR JOURNEY" : "WELCOME BACK"; $("#authTitle").textContent = reg ? "Mulai atur tujuanmu." : "Senang melihatmu lagi."; $("#authSubtitle").textContent = reg ? "Buat akun untuk mulai membangun kebiasaan finansial yang lebih baik." : "Masuk untuk melanjutkan perjalanan finansialmu."; $("#authSwitch").innerHTML = reg ? 'Sudah punya akun? <button type="button" id="switchToLogin">Masuk</button>' : 'Belum punya akun? <button type="button" id="switchToRegister">Daftar sekarang</button>'; msg(""); $("#switchToLogin")?.addEventListener("click", () => mode("login")); $("#switchToRegister")?.addEventListener("click", () => mode("register")); }
    async function register(e) { e.preventDefault(); msg(""); const d = Object.fromEntries(new FormData(e.currentTarget)), name = d.displayName.trim(), email = norm(d.email), user = norm(d.username), pass = d.password; if (name.length < 2)
        return msg("Nama lengkap minimal 2 karakter."); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return msg("Format email belum valid."); if (!/^[a-z0-9_]{3,20}$/.test(user))
        return msg("Username harus 3–20 karakter: huruf, angka, atau garis bawah."); if (pass.length < 8)
        return msg("Password minimal 8 karakter."); if (pass !== d.confirmPassword)
        return msg("Konfirmasi password tidak cocok."); const list = accounts(); if (list.some(a => norm(a.email) === email))
        return msg("Email ini sudah terdaftar."); if (list.some(a => norm(a.username) === user))
        return msg("Username ini sudah digunakan."); const btn = $("#registerForm button[type=submit]"); btn.disabled = true; btn.textContent = "Menyiapkan akun..."; try {
        const h = await hash(pass);
        const a = { displayName: name, email, username: user, salt: h.salt, passwordHash: h.hash, createdAt: new Date().toISOString() };
        list.push(a);
        saveAccounts(list);
        enter(a);
    }
    catch (err) {
        msg(err.message || "Akun gagal dibuat.");
        btn.disabled = false;
        btn.innerHTML = 'Buat akun Saku-in <span>→</span>';
    } }
    async function login(e) { e.preventDefault(); msg(""); const d = Object.fromEntries(new FormData(e.currentTarget)), identity = norm(d.identity), a = accounts().find(x => norm(x.email) === identity || norm(x.username) === identity); if (!a)
        return msg("Akun tidak ditemukan. Periksa email atau username."); const btn = $("#loginForm button[type=submit]"); btn.disabled = true; btn.textContent = "Memeriksa akun..."; try {
        const h = await hash(d.password, a.salt);
        if (h.hash !== a.passwordHash) {
            msg("Password belum sesuai.");
            btn.disabled = false;
            btn.innerHTML = 'Masuk ke Saku-in <span>→</span>';
            return;
        }
        enter(a);
    }
    catch (err) {
        msg(err.message || "Login gagal.");
        btn.disabled = false;
        btn.innerHTML = 'Masuk ke Saku-in <span>→</span>';
    } }
    async function init() { try {
        if (JSON.parse(localStorage.getItem(SESSION) || "null")?.username) {
            location.replace("ringkasan.html");
            return;
        }
    }
    catch { } await seedDemoAccount(); $("#loginForm").addEventListener("submit", login); $("#registerForm").addEventListener("submit", register); $("#loginTab").addEventListener("click", () => mode("login")); $("#registerTab").addEventListener("click", () => mode("register")); document.querySelectorAll(".show-password").forEach(b => b.addEventListener("click", () => { const i = b.parentElement.querySelector("input"); const visible = i.type === "password"; i.type = visible ? "text" : "password"; b.innerHTML = visible ? '<i class="fa-solid fa-eye-slash" aria-hidden="true"></i>' : '<i class="fa-solid fa-eye" aria-hidden="true"></i>'; b.setAttribute("aria-label", visible ? "Sembunyikan password" : "Tampilkan password"); })); if (localStorage.getItem("sakuin-theme") === "dark")
        document.body.classList.add("auth-dark"); $("#authTheme").addEventListener("click", () => { document.body.classList.toggle("auth-dark"); localStorage.setItem("sakuin-theme", document.body.classList.contains("auth-dark") ? "dark" : "light"); }); }
    init().catch(error => msg(error.message || "Aplikasi gagal disiapkan."));
})();
