(() => {
    "use strict";
    const $ = (selector) => document.querySelector(selector);
    const $$ = (selector) => [...document.querySelectorAll(selector)];
    const SESSION_KEY = "sakuin-session-v1";
    let activeUser = null;
    try {
        activeUser = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    }
    catch { }
    if (!activeUser?.username) {
        location.replace("index.html");
        return;
    }
    const STORE = `sakuin-data-${String(activeUser.username).toLowerCase()}`;
    const PROFILE_PHOTO_KEY = `sakuin-profile-photo-${String(activeUser.username).toLowerCase()}`;
    let profilePhoto = localStorage.getItem(PROFILE_PHOTO_KEY) || "";
    const categories = {
        income: ["Gaji", "Freelance", "Hadiah", "Lainnya"],
        expense: ["Makanan", "Transportasi", "Belanja", "Hiburan", "Tagihan", "Pendidikan", "Kesehatan", "Lainnya"]
    };
    const categoryMeta = {
        "Makanan": ["🍜", "#68b98c"], "Transportasi": ["🚗", "#75a9d8"], "Belanja": ["🛍️", "#e7aa65"],
        "Hiburan": ["🎮", "#a58bd5"], "Tagihan": ["🧾", "#e47e7e"], "Pendidikan": ["📚", "#61b8b0"],
        "Kesehatan": ["💊", "#d98cae"], "Lainnya": ["✦", "#9aa99f"], "Gaji": ["💼", "#68b98c"],
        "Freelance": ["💻", "#75a9d8"], "Hadiah": ["🎁", "#e7aa65"]
    };
    const today = new Date();
    const iso = (date) => {
        const d = new Date(date);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const shiftDate = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };
    const monthKey = (date) => String(date).slice(0, 7);
    const number = (n) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Number(n) || 0);
    const money = (n) => `Rp${number(n)}`;
    let balancesHidden = localStorage.getItem("sakuin-balances-hidden") === "true";
    const displayBalance = n => balancesHidden ? "Rp••••••" : money(n);
    function updateBalanceVisibility() {
        const button = $("[data-toggle-balances]");
        if (button) {
            button.innerHTML = `<i class="fa-solid fa-eye${balancesHidden ? "-slash" : ""}" aria-hidden="true"></i>`;
            button.setAttribute("aria-label", balancesHidden ? "Tampilkan saldo" : "Sembunyikan saldo");
            button.title = balancesHidden ? "Tampilkan saldo" : "Sembunyikan saldo";
        }
        const total = $("#totalBalance");
        if (total?.dataset.value) total.textContent = balancesHidden ? "Rp••••••" : total.dataset.value;
        ["#monthIncome", "#monthExpense", "#remainingBudget"].forEach(selector => {
            const amount = $(selector);
            if (amount?.dataset.value) amount.textContent = balancesHidden ? "Rp••••••" : amount.dataset.value;
        });
        $$(".wallet-balance[data-value]").forEach(el => el.textContent = balancesHidden ? "Rp••••••" : el.dataset.value);
    }
    const prettyDate = (value) => new Date(value + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    const seed = () => ({
        user: "Aditya",
        wallets: [
            { id: 1, name: "Tunai", type: "Cash", balance: 850000, symbol: "◉" },
            { id: 2, name: "Bank BCA", type: "Bank", balance: 4250000, symbol: "▣" },
            { id: 3, name: "E-Wallet", type: "E-Wallet", balance: 675000, symbol: "▤" }
        ],
        transactions: [
            { id: 1, title: "Uang bulanan", category: "Gaji", type: "income", amount: 2500000, walletId: 2, date: shiftDate(-1), note: "" },
            { id: 2, title: "Makan siang", category: "Makanan", type: "expense", amount: 35000, walletId: 1, date: shiftDate(-1), note: "" },
            { id: 3, title: "Transportasi", category: "Transportasi", type: "expense", amount: 25000, walletId: 3, date: shiftDate(-2), note: "" },
            { id: 4, title: "Project website", category: "Freelance", type: "income", amount: 750000, walletId: 2, date: shiftDate(-4), note: "" },
            { id: 5, title: "Belanja kebutuhan", category: "Belanja", type: "expense", amount: 185000, walletId: 2, date: shiftDate(-5), note: "" },
            { id: 6, title: "Langganan internet", category: "Tagihan", type: "expense", amount: 150000, walletId: 2, date: shiftDate(-8), note: "" },
            { id: 7, title: "Kopi", category: "Makanan", type: "expense", amount: 28000, walletId: 3, date: shiftDate(-10), note: "" }
        ],
        budgets: [
            { id: 1, category: "Makanan", limit: 800000 },
            { id: 2, category: "Transportasi", limit: 350000 },
            { id: 3, category: "Belanja", limit: 500000 },
            { id: 4, category: "Hiburan", limit: 250000 }
        ],
        goals: [
            { id: 1, name: "Laptop baru", target: 8500000, saved: 3250000, emoji: "💻" },
            { id: 2, name: "Dana darurat", target: 5000000, saved: 2100000, emoji: "🛟" }
        ]
    });
    const emptyState = () => ({ user: activeUser.displayName || "Pengguna", wallets: [{ id: 1, name: "Tunai", type: "Cash", balance: 0, symbol: "◉" }], transactions: [], budgets: [], goals: [] });
    let state;
    try {
        state = JSON.parse(localStorage.getItem(STORE)) || emptyState();
    }
    catch {
        state = emptyState();
    }
    state.user = state.user || activeUser.displayName || "Pengguna";
    let cashChart, categoryChart, categoryChartMode = "all", editingId = null, modalKind = null, toastTimer;
    const categoryChartModes = ["all", "income", "expense"];
    const save = () => localStorage.setItem(STORE, JSON.stringify(state));
    const walletById = (id) => state.wallets.find(w => w.id === Number(id));
    const monthTransactions = () => state.transactions.filter(t => monthKey(t.date) === monthKey(iso(today)));
    const totals = () => {
        const tx = monthTransactions();
        return {
            income: tx.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0),
            expense: tx.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0),
            balance: state.wallets.reduce((s, w) => s + w.balance, 0),
            budget: state.budgets.reduce((s, b) => s + b.limit, 0)
        };
    };
    function toast(message) {
        const el = $("#toast");
        el.textContent = message;
        el.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
    }
    const pageFiles = { overview: "ringkasan.html", transactions: "transaksi.html", wallets: "dompet.html", budgets: "budget.html", savings: "tabungan.html" };
    function showPage(page) {
        const target = pageFiles[page];
        if (target && !location.pathname.endsWith("/" + target) && !location.pathname.endsWith(target)) {
            location.href = target;
            return;
        }
        $$(".page-content").forEach(el => el.classList.add("hidden"));
        $(`#${page}Page`)?.classList.remove("hidden");
        $$(".nav-link[data-page]").forEach(el => el.classList.toggle("active", el.dataset.page === page));
        const label = { overview: "Ringkasan", transactions: "Transaksi", wallets: "Dompet", budgets: "Budget", savings: "Tabungan" }[page];
        $("#breadcrumbPage").textContent = label;
        $("#sidebar").classList.remove("open");
        if (page === "overview")
            setTimeout(renderCharts, 40);
    }
    function renderOverview() {
        if (!$("#overviewPage")) return;
        const t = totals();
        $("#totalBalance").dataset.value = money(t.balance);
        $("#monthIncome").dataset.value = money(t.income);
        $("#monthExpense").dataset.value = money(t.expense);
        $("#remainingBudget").dataset.value = money(Math.max(0, t.budget - t.expense));
        const recent = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
        $("#recentTransactions").innerHTML = recent.length ? recent.map(t => transactionRow(t, false, true)).join("") : `<tr><td colspan="5">Belum ada transaksi.</td></tr>`;
        const preview = state.budgets.slice(0, 4);
        $("#budgetPreview").innerHTML = preview.length ? preview.map(b => {
            const used = spentFor(b.category), pct = Math.min(100, Math.round(used / b.limit * 100));
            return `<div><div class="budget-line-top"><strong>${b.category}</strong><span>${money(used)} / ${money(b.limit)}</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div></div>`;
        }).join("") : `<p class="muted">Belum ada budget.</p>`;
        renderCharts();
        updateBalanceVisibility();
    }
    function transactionRow(t, full = false, deletable = full) {
        const meta = categoryMeta[t.category] || ["✦", "#9aa99f"];
        const wallet = walletById(t.walletId);
        return `<tr><td><div class="transaction-name"><span class="category-icon">${meta[0]}</span>${escapeHtml(t.title)}</div></td><td>${escapeHtml(t.category)}</td>${full ? `<td>${escapeHtml(wallet?.name || "—")}</td>` : ""}<td>${prettyDate(t.date)}</td><td class="align-right ${t.type === "income" ? "amount-income" : "amount-expense"}">${t.type === "income" ? "+" : "−"} ${money(t.amount)}</td>${deletable ? `<td><button class="table-action" data-delete-transaction="${t.id}" aria-label="Hapus transaksi ${escapeHtml(t.title)}" title="Hapus transaksi">×</button></td>` : ""}</tr>`;
    }
    function renderCharts() {
        if (!window.Chart || !$("#cashflowChart") || !$("#categoryChart") || !$("#categoryLegend"))
            return;
        const period = $("#chartPeriod")?.value || "month";
        const labels = [], income = [], expense = [];
        const sumType = (items, type) => items.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
        if (period === "today") {
            const key = iso(today), items = state.transactions.filter(t => t.date === key);
            labels.push("Hari ini");
            income.push(sumType(items, "income"));
            expense.push(sumType(items, "expense"));
        }
        else if (period === "week" || period === "month") {
            const days = period === "week" ? 7 : 30;
            for (let i = days - 1; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const key = iso(d);
                const items = state.transactions.filter(t => t.date === key);
                labels.push(period === "week" ? d.toLocaleDateString("id-ID", { weekday: "short" }) : d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }));
                income.push(sumType(items, "income"));
                expense.push(sumType(items, "expense"));
            }
        }
        else {
            for (let i = 5; i >= 0; i--) {
                const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
                const key = monthKey(iso(d));
                const items = state.transactions.filter(t => monthKey(t.date) === key);
                labels.push(d.toLocaleDateString("id-ID", { month: "short" }));
                income.push(sumType(items, "income"));
                expense.push(sumType(items, "expense"));
            }
        }
        const gridColor = getComputedStyle(document.body).getPropertyValue("--line").trim();
        const textColor = getComputedStyle(document.body).getPropertyValue("--muted").trim();
        if (cashChart)
            cashChart.destroy();
        cashChart = new Chart($("#cashflowChart"), { type: "line", data: { labels, datasets: [{ label: "Pemasukan", data: income, borderColor: "#24a66e", backgroundColor: "#24a66e18", fill: true, tension: .4, borderWidth: 2, pointRadius: 3 }, { label: "Pengeluaran", data: expense, borderColor: "#e6a05b", backgroundColor: "#e6a05b12", fill: true, tension: .4, borderWidth: 2, pointRadius: 3 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 7, color: textColor, font: { size: 10 }, padding: 18 } }, tooltip: { callbacks: { label: c => `${c.dataset.label}: ${money(c.raw)}` } } }, scales: { x: { grid: { display: false }, ticks: { color: textColor, font: { size: 9 } } }, y: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 9 }, callback: v => v >= 1000000 ? `${(v / 1000000).toFixed(1)}jt` : v >= 1000 ? `${Math.round(v / 1000)}rb` : v } } } } });
        const modeTransactions = monthTransactions().filter(t => categoryChartMode === "all" || t.type === categoryChartMode);
        const grouped = {};
        modeTransactions.forEach(t => {
            const key = categoryChartMode === "all" ? `${t.type}:${t.category}` : t.category;
            grouped[key] = (grouped[key] || 0) + t.amount;
        });
        const entries = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
        const typeColorIndex = { income: 0, expense: 0 };
        const typeColors = {
            income: ["#168653", "#27a66d", "#45b982", "#70ca9b", "#9bd9b7"],
            expense: ["#c94f45", "#dd6954", "#e5825f", "#ed9c70", "#f2b68a"]
        };
        const colors = entries.map(([key]) => {
            if (categoryChartMode === "all") {
                const [type] = key.split(":");
                const color = typeColors[type][typeColorIndex[type] % typeColors[type].length];
                typeColorIndex[type]++;
                return color;
            }
            return (categoryMeta[key] || ["", "#9aa99f"])[1];
        });
        const chartTotal = modeTransactions.reduce((sum, t) => sum + t.amount, 0);
        const chartLabels = entries.map(([key]) => {
            if (categoryChartMode !== "all") return key;
            const [type, category] = key.split(":");
            return `${type === "income" ? "Pemasukan" : "Pengeluaran"} · ${category}`;
        });
        $("#donutTotal").textContent = money(chartTotal);
        $("#donutCaption").textContent = categoryChartMode === "all" ? "Total transaksi" : categoryChartMode === "income" ? "Total pemasukan" : "Total pengeluaran";
        $("#categoryChart").setAttribute("aria-label", `Grafik ${$("#donutCaption").textContent.toLowerCase()}`);
        if (categoryChart)
            categoryChart.destroy();
        categoryChart = new Chart($("#categoryChart"), { type: "doughnut", data: { labels: chartLabels, datasets: [{ data: entries.map(e => e[1]), backgroundColor: colors.length ? colors : ["#dfe9e2"], borderWidth: 0, hoverOffset: 4 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: "76%", plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${c.label}: ${money(c.raw)}` } } } } });
        const emptyMessage = categoryChartMode === "all" ? "Belum ada transaksi bulan ini." : categoryChartMode === "income" ? "Belum ada pemasukan bulan ini." : "Belum ada pengeluaran bulan ini.";
        $("#categoryLegend").innerHTML = entries.length ? entries.slice(0, 6).map(([key, val], index) => `<div class="legend-item"><span class="legend-dot" style="background:${colors[index]}"></span><span class="legend-label">${chartLabels[index]}</span><strong>${Math.round(val / Math.max(1, chartTotal) * 100)}%</strong></div>`).join("") : `<span class="muted">${emptyMessage}</span>`;
    }
    function spentFor(category) { return monthTransactions().filter(t => t.type === "expense" && t.category === category).reduce((s, t) => s + t.amount, 0); }
    function renderTransactions() {
        if (!$("#transactionsPage")) return;
        const query = $("#transactionSearch").value.toLowerCase(), type = $("#transactionTypeFilter").value, cat = $("#transactionCategoryFilter").value;
        const list = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).filter(t => (!query || `${t.title} ${t.category}`.toLowerCase().includes(query)) && (type === "all" || t.type === type) && (cat === "all" || t.category === cat));
        $("#transactionsTable").innerHTML = list.map(t => transactionRow(t, true)).join("");
        $("#transactionEmpty").classList.toggle("hidden", list.length > 0);
        const all = [...new Set([...categories.income, ...categories.expense])];
        $("#transactionCategoryFilter").innerHTML = '<option value="all">Semua kategori</option>' + all.map(c => `<option value="${c}">${c}</option>`).join("");
        $("#transactionCategoryFilter").value = cat;
    }
    function renderWallets() {
        if (!$("#walletGrid")) return;
        $("#walletGrid").innerHTML = state.wallets.map(w => {
            const icon = {
                Bank: "fa-solid fa-building-columns",
                Cash: "fa-solid fa-money-bill",
                "E-Wallet": "fa-solid fa-mobile-screen-button",
                Lainnya: "fa-solid fa-boxes-stacked"
            }[w.type] || "fa-solid fa-wallet";
            return `<article class="wallet-card"><div class="wallet-head"><span class="wallet-symbol"><i class="${icon}" aria-hidden="true"></i></span><span class="muted">${escapeHtml(w.type)}</span></div><h3>${escapeHtml(w.name)}</h3><p class="muted">Saldo tersedia</p><div class="wallet-balance" data-value="${money(w.balance)}">${displayBalance(w.balance)}</div><div class="wallet-actions"><button class="mini-action" data-edit-wallet="${w.id}">Edit</button><button class="mini-action" data-delete-wallet="${w.id}">Hapus</button></div></article>`;
        }).join("") || '<div class="empty-state">Belum ada dompet. Tambahkan dompet pertamamu.</div>';
    }
    function renderBudgets() {
        if (!$("#budgetGrid")) return;
        $("#budgetGrid").innerHTML = state.budgets.map(b => { const used = spentFor(b.category), pct = Math.min(100, Math.round(used / b.limit * 100)); const meta = categoryMeta[b.category] || ["✦", "#9aa99f"]; return `<article class="budget-card"><div class="budget-card-head"><h3>${escapeHtml(b.category)}</h3><span class="budget-emoji">${meta[0]}</span></div><div class="budget-numbers"><strong>${money(used)}</strong><span>dari ${money(b.limit)}</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${pct >= 100 ? "#e36e70" : "var(--green)"}"></div></div><p class="muted">${pct}% terpakai · ${money(Math.max(0, b.limit - used))} tersisa</p><div class="wallet-actions"><button class="mini-action" data-edit-budget="${b.id}">Edit</button><button class="mini-action" data-delete-budget="${b.id}">Hapus</button></div></article>`; }).join("") || '<div class="empty-state">Belum ada budget.</div>';
    }
    function renderSavings() {
        if (!$("#savingsGrid")) return;
        $("#savingsGrid").innerHTML = state.goals.map(g => { const pct = Math.min(100, Math.round(g.saved / g.target * 100)); return `<article class="goal-card">${g.image ? `<div class="goal-photo"><img src="${g.image}" alt="Motivasi ${escapeHtml(g.name)}"></div>` : ""}<div class="goal-top"><span class="goal-emoji">${g.emoji || "🎯"}</span><span class="muted">${pct}% tercapai</span></div><h3>${escapeHtml(g.name)}</h3><div class="goal-amount">${money(g.saved)} <span>/ ${money(g.target)}</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><div class="goal-foot"><span>${money(Math.max(0, g.target - g.saved))} lagi</span><span>Target ${money(g.target)}</span></div><div class="goal-actions"><button class="mini-action" data-contribute="${g.id}">＋ Tambah dana</button><button class="mini-action" data-edit-goal="${g.id}">Edit</button><button class="mini-action" data-delete-goal="${g.id}">Hapus</button></div></article>`; }).join("") || '<div class="empty-state">Belum ada tujuan tabungan.</div>';
    }
    function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
    function formatThousands(value) {
        const digits = String(value ?? "").replace(/\D/g, "");
        return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
    function field(label, name, type = "text", value = "", extra = "") {
        const numeric = type === "number";
        const inputType = numeric ? "text" : type;
        const inputValue = numeric ? formatThousands(value) : value;
        const numericAttributes = numeric ? 'inputmode="numeric" data-thousands="true" autocomplete="off"' : "";
        return `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${inputType}" value="${escapeHtml(inputValue)}" ${numericAttributes} ${numeric ? "" : extra} required></div>`;
    }
    function selectField(label, name, options, value) { return `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}" required>${options.map(o => `<option value="${escapeHtml(o.value)}" ${String(o.value) === String(value) ? "selected" : ""}>${escapeHtml(o.label)}</option>`).join("")}</select></div>`; }
    function openModal(kind, record = null, extra = {}) {
        modalKind = kind;
        editingId = record?.id ?? null;
        const titles = { transaction: record ? "Edit transaksi" : "Tambah transaksi", wallet: record ? "Edit dompet" : "Tambah dompet", budget: record ? "Edit budget" : "Buat budget", goal: record ? "Edit tujuan" : "Buat tujuan", contribution: "Tambah dana tabungan" };
        $("#modalTitle").textContent = titles[kind];
        let html = "";
        if (kind === "transaction") {
            const type = record?.type || "expense";
            html = selectField("Jenis transaksi", "type", [{ value: "expense", label: "Pengeluaran" }, { value: "income", label: "Pemasukan" }], type);
            html += field("Nama transaksi", "title", "text", record?.title || "", "class='full'");
            html += selectField("Kategori", "category", categories[type].map(x => ({ value: x, label: x })), record?.category || categories[type][0]);
            html += field("Jumlah (Rp)", "amount", "number", record?.amount || "", 'min="1"');
            html += selectField("Dompet", "walletId", state.wallets.map(w => ({ value: w.id, label: w.name })), record?.walletId || state.wallets[0]?.id);
            html += field("Tanggal", "date", "date", record?.date || iso(today));
        }
        else if (kind === "wallet") {
            html = field("Nama dompet", "name", "text", record?.name || "");
            html += selectField("Tipe dompet", "type", ["Cash", "Bank", "E-Wallet", "Lainnya"].map(x => ({ value: x, label: x })), record?.type || "Bank");
            html += field("Saldo awal (Rp)", "balance", "number", record?.balance ?? 0, 'min="0"');
        }
        else if (kind === "budget") {
            html = selectField("Kategori", "category", categories.expense.map(x => ({ value: x, label: x })), record?.category || "Makanan");
            html += field("Batas budget (Rp)", "limit", "number", record?.limit || "", 'min="1"');
        }
        else if (kind === "goal") {
            html = field("Nama tujuan", "name", "text", record?.name || "");
            html += field("Target tabungan (Rp)", "target", "number", record?.target || "", 'min="1"');
            html += field("Dana terkumpul (Rp)", "saved", "number", record?.saved ?? 0, 'min="0"');
            html += field("Emoji", "emoji", "text", record?.emoji || "🎯");
            html += `<div class="field full"><label for="f-goalImage">Gambar motivasi (opsional)</label><input id="f-goalImage" name="goalImage" type="file" accept="image/*"><small class="muted">Pilih foto yang mengingatkanmu pada tujuan tabungan. Gambar akan dikompres sebelum disimpan.</small>${record?.image ? `<label class="image-remove"><input type="checkbox" name="removeImage" value="yes"> Hapus gambar saat ini</label>` : ""}</div>`;
        }
        else if (kind === "contribution") {
            html = `<div class="field full"><label>Tujuan tabungan</label><input value="${escapeHtml(extra.goal?.name || "")}" disabled></div>`;
            html += field("Jumlah tambahan (Rp)", "amount", "number", "", "min='1'");
        }
        $("#modalFields").innerHTML = html;
        if (kind === "transaction") {
            const typeSelect = $("#f-type");
            const categorySelect = $("#f-category");
            typeSelect.addEventListener("change", () => {
                const options = categories[typeSelect.value];
                categorySelect.innerHTML = options.map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
                categorySelect.value = options[0];
            });
        }
        $("#modalBackdrop").classList.remove("hidden");
        $("#modalForm").dataset.kind = kind;
        $("#modalForm").dataset.goalId = extra.goal?.id || "";
    }
    function closeModal() { $("#modalBackdrop").classList.add("hidden"); $("#modalForm").reset(); editingId = null; modalKind = null; }
    function formData(form) {
        const data = Object.fromEntries(new FormData(form).entries());
        form.querySelectorAll("[data-thousands]").forEach(input => {
            data[input.name] = input.value.replace(/\./g, "");
        });
        return data;
    }
    async function optimizeGoalImage(file) {
        if (!file)
            return null;
        if (!file.type.startsWith("image/"))
            throw new Error("Pilih file gambar yang valid.");
        if (file.size > 10 * 1024 * 1024)
            throw new Error("Ukuran gambar maksimal 10 MB.");
        const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error("Gambar gagal dibaca.")); reader.readAsDataURL(file); });
        const img = await new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error("Format gambar tidak dapat dibaca.")); image.src = dataUrl; });
        const scale = Math.min(1, 900 / Math.max(img.width, img.height)), canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/webp", .76);
    }
    async function submitModal(event) {
        event.preventDefault();
        const form = $("#modalForm"), d = formData(form), kind = modalKind;
        const id = editingId || Date.now();
        if (kind === "transaction") {
            const record = { id, title: d.title.trim(), type: d.type, category: d.category, amount: Number(d.amount), walletId: Number(d.walletId), date: d.date, note: "" };
            if (!record.title || record.amount <= 0 || !walletById(record.walletId))
                return toast("Periksa kembali data transaksi.");
            if (editingId) {
                const old = state.transactions.find(t => t.id === editingId);
                if (old) {
                    const w = walletById(old.walletId);
                    if (w)
                        w.balance += old.type === "income" ? -old.amount : old.amount;
                }
            }
            const w = walletById(record.walletId);
            w.balance += record.type === "income" ? record.amount : -record.amount;
            if (editingId)
                state.transactions = state.transactions.map(t => t.id === editingId ? record : t);
            else
                state.transactions.push(record);
        }
        else if (kind === "wallet") {
            const record = { id, name: d.name.trim(), type: d.type, balance: Number(d.balance), symbol: d.type === "Cash" ? "◉" : d.type === "E-Wallet" ? "▤" : "▣" };
            if (!record.name || record.balance < 0)
                return toast("Periksa kembali data dompet.");
            if (editingId)
                state.wallets = state.wallets.map(w => w.id === editingId ? record : w);
            else
                state.wallets.push(record);
        }
        else if (kind === "budget") {
            const record = { id, category: d.category, limit: Number(d.limit) };
            if (record.limit <= 0)
                return toast("Masukkan batas budget yang valid.");
            if (editingId)
                state.budgets = state.budgets.map(b => b.id === editingId ? record : b);
            else
                state.budgets.push(record);
        }
        else if (kind === "goal") {
            const previous = editingId ? state.goals.find(g => g.id === editingId) : null;
            let image = previous?.image || "";
            try {
                if (d.goalImage?.size)
                    image = await optimizeGoalImage(d.goalImage);
            }
            catch (error) {
                return toast(error.message || "Gambar gagal diproses.");
            }
            if (d.removeImage)
                image = "";
            const record = { id, name: d.name.trim(), target: Number(d.target), saved: Number(d.saved), emoji: d.emoji || "🎯", image };
            if (!record.name || record.target <= 0 || record.saved < 0)
                return toast("Periksa kembali tujuan tabungan.");
            if (editingId)
                state.goals = state.goals.map(g => g.id === editingId ? record : g);
            else
                state.goals.push(record);
        }
        else if (kind === "contribution") {
            const goal = state.goals.find(g => g.id === Number(form.dataset.goalId)), amount = Number(d.amount);
            if (!goal || amount <= 0)
                return toast("Masukkan jumlah yang valid.");
            goal.saved += amount;
        }
        save();
        closeModal();
        renderAll();
        toast("Data berhasil disimpan.");
    }
    function renderAll() { renderOverview(); renderTransactions(); renderWallets(); renderBudgets(); renderSavings(); }
    function exportCsv() {
        const rows = [["Nama", "Jenis", "Kategori", "Dompet", "Tanggal", "Jumlah"], ...state.transactions.map(t => [t.title, t.type, t.category, walletById(t.walletId)?.name || "", t.date, t.amount])];
        const csv = rows.map(row => row.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
        const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }), url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url;
        a.download = "saku-in-transaksi.csv";
        a.click();
        URL.revokeObjectURL(url);
        toast("File CSV berhasil disiapkan.");
    }
    function paintAvatar(element, photo, fallback) {
        if (!element) return;
        element.replaceChildren();
        element.classList.toggle("has-profile-photo", Boolean(photo));
        if (photo) {
            const image = document.createElement("img");
            image.src = photo;
            image.alt = "";
            element.append(image);
        }
        else element.textContent = fallback;
    }
    function refreshProfileAvatars(photo = profilePhoto) {
        const initial = (state.user || "P").trim().charAt(0).toUpperCase() || "P";
        paintAvatar($("#sidebarAvatar"), photo, initial);
        paintAvatar($("#topAvatar"), photo, initial);
        paintAvatar($("#settingsAvatarPreview"), photo, initial);
        if ($("#topAvatar")) {
            $("#topAvatar").title = state.user;
            $("#topAvatar").setAttribute("aria-label", `Foto profil ${state.user}; buka menu akun`);
        }
    }
    function openSettings() {
        $("#settingsName").value = state.user;
        $("#settingsAvatarInput").value = "";
        $("#removeProfilePhoto").checked = false;
        refreshProfileAvatars();
        $("#settingsBackdrop").classList.remove("hidden");
    }
    function closeSettings() { $("#settingsBackdrop").classList.add("hidden"); }
    function init() {
        $("#todayLabel").textContent = today.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
        if ($("#welcomeName")) $("#welcomeName").textContent = state.user;
        $("#sidebarUser").textContent = state.user;
        refreshProfileAvatars();
        $("#menuUserName").textContent = state.user;
        const initialPage = document.body.dataset.page || "overview";
        showPage(initialPage);
        const closeAccountMenus = () => { $("#sidebarAccountMenu").classList.add("hidden"); $("#topAccountMenu").classList.add("hidden"); $("#profileMenuBtn").setAttribute("aria-expanded", "false"); $("#topAvatar").setAttribute("aria-expanded", "false"); };
        const toggleAccountMenu = (menu, button) => { const wasOpen = !menu.classList.contains("hidden"); closeAccountMenus(); if (!wasOpen) {
            menu.classList.remove("hidden");
            button.setAttribute("aria-expanded", "true");
        } };
        $("#profileMenuBtn").addEventListener("click", e => { e.stopPropagation(); toggleAccountMenu($("#sidebarAccountMenu"), $("#profileMenuBtn")); });
        $("#topAvatar").addEventListener("click", e => { e.stopPropagation(); toggleAccountMenu($("#topAccountMenu"), $("#topAvatar")); });
        document.addEventListener("click", e => { if (!e.target.closest(".account-menu") && !e.target.closest("#profileMenuBtn") && !e.target.closest("#topAvatar"))
            closeAccountMenus(); });
        document.addEventListener("click", e => { const action = e.target.closest("[data-account-action]")?.dataset.accountAction; if (!action)
            return; closeAccountMenus(); if (action === "settings")
            openSettings(); if (action === "theme")
            toggleTheme(); if (action === "logout")
            logout(); });
        $("#closeSettings").addEventListener("click", closeSettings);
        $("#cancelSettings").addEventListener("click", closeSettings);
        $("#settingsBackdrop").addEventListener("click", e => { if (e.target.id === "settingsBackdrop")
            closeSettings(); });
        $("#settingsThemeToggle").addEventListener("click", toggleTheme);
        $("#settingsAvatarInput").addEventListener("change", event => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            $("#removeProfilePhoto").checked = false;
            const reader = new FileReader();
            reader.onload = () => refreshProfileAvatars(String(reader.result || ""));
            reader.onerror = () => toast("Foto gagal dibaca.");
            reader.readAsDataURL(file);
        });
        $("#settingsForm").addEventListener("submit", async e => {
            e.preventDefault();
            const name = $("#settingsName").value.trim();
            if (!name) return;

            const file = $("#settingsAvatarInput").files?.[0];
            let nextPhoto = profilePhoto;
            try {
                if (file) nextPhoto = await optimizeGoalImage(file);
                else if ($("#removeProfilePhoto").checked) nextPhoto = "";
                if (nextPhoto) localStorage.setItem(PROFILE_PHOTO_KEY, nextPhoto);
                else localStorage.removeItem(PROFILE_PHOTO_KEY);
            }
            catch (error) {
                return toast(error.message || "Foto profil gagal disimpan. Coba pilih gambar yang lebih kecil.");
            }

            profilePhoto = nextPhoto;
            state.user = name;
            activeUser.displayName = name;
            localStorage.setItem(SESSION_KEY, JSON.stringify(activeUser));
            save();
            if ($("#welcomeName")) $("#welcomeName").textContent = name;
            $("#sidebarUser").textContent = name;
            $("#menuUserName").textContent = name;
            refreshProfileAvatars();
            closeSettings();
            toast("Pengaturan berhasil disimpan.");
        });
        const savedTheme = localStorage.getItem("sakuin-theme");
        if (savedTheme === "dark")
            document.body.classList.add("dark");
        updateThemeLabels();
        document.addEventListener("input", event => {
            const input = event.target.closest("[data-thousands]");
            if (!input) return;

            const cursor = input.selectionStart ?? input.value.length;
            const digitsBeforeCursor = input.value.slice(0, cursor).replace(/\D/g, "").length;
            input.value = formatThousands(input.value);

            let nextCursor = 0;
            let digitsSeen = 0;
            while (nextCursor < input.value.length && digitsSeen < digitsBeforeCursor) {
                if (/\d/.test(input.value[nextCursor])) digitsSeen++;
                nextCursor++;
            }
            input.setSelectionRange(nextCursor, nextCursor);
        });
        $$(".nav-link[data-page]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.page)));
        $$("[data-goto]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.goto)));
        $("#mobileMenu")?.addEventListener("click", () => $("#sidebar").classList.toggle("open"));
        $("#themeToggle")?.addEventListener("click", toggleTheme);
        $("#topThemeToggle")?.addEventListener("click", toggleTheme);
        $("#quickAddBtn")?.addEventListener("click", () => openModal("transaction"));
        $("#addTransactionBtn")?.addEventListener("click", () => openModal("transaction"));
        $("#addWalletBtn")?.addEventListener("click", () => openModal("wallet"));
        $("#addBudgetBtn")?.addEventListener("click", () => openModal("budget"));
        $("#addGoalBtn")?.addEventListener("click", () => openModal("goal"));
        $("#closeModal").addEventListener("click", closeModal);
        $("#cancelModal").addEventListener("click", closeModal);
        $("#modalBackdrop").addEventListener("click", e => { if (e.target.id === "modalBackdrop")
            closeModal(); });
        $("#modalForm").addEventListener("submit", submitModal);
        ["transactionSearch", "transactionTypeFilter", "transactionCategoryFilter"].forEach(id => $("#" + id)?.addEventListener(id === "transactionSearch" ? "input" : "change", renderTransactions));
        $("#chartPeriod")?.addEventListener("change", renderCharts);
        $("[data-toggle-balances]")?.addEventListener("click", () => {
            balancesHidden = !balancesHidden;
            localStorage.setItem("sakuin-balances-hidden", String(balancesHidden));
            updateBalanceVisibility();
        });
        const updateCategoryMode = mode => {
            categoryChartMode = mode;
            const activeIndex = categoryChartModes.indexOf(mode);
            $$("[data-chart-mode]").forEach(dot => {
                const isActive = dot.dataset.chartMode === mode;
                dot.classList.toggle("active", isActive);
                if (isActive) dot.setAttribute("aria-current", "true");
                else dot.removeAttribute("aria-current");
            });
            $$('[data-chart-step]').forEach(button => {
                const nextIndex = activeIndex + Number(button.dataset.chartStep);
                button.disabled = nextIndex < 0 || nextIndex >= categoryChartModes.length;
            });
            renderCharts();
        };
        $$("[data-chart-mode]").forEach(dot => dot.addEventListener("click", () => updateCategoryMode(dot.dataset.chartMode)));
        $$('[data-chart-step]').forEach(button => button.addEventListener("click", () => {
            const currentIndex = categoryChartModes.indexOf(categoryChartMode);
            const nextMode = categoryChartModes[currentIndex + Number(button.dataset.chartStep)];
            if (nextMode) updateCategoryMode(nextMode);
        }));
        const donut = $(".donut-wrap");
        let swipeStartX = 0;
        donut?.addEventListener("touchstart", event => { swipeStartX = event.changedTouches[0].clientX; }, { passive: true });
        donut?.addEventListener("touchend", event => {
            const deltaX = event.changedTouches[0].clientX - swipeStartX;
            if (Math.abs(deltaX) < 45) return;
            const currentIndex = categoryChartModes.indexOf(categoryChartMode);
            const nextMode = categoryChartModes[currentIndex + (deltaX < 0 ? 1 : -1)];
            if (nextMode) updateCategoryMode(nextMode);
        }, { passive: true });
        $("#exportCsvBtn")?.addEventListener("click", exportCsv);
        document.addEventListener("click", e => {
            const delTx = e.target.closest("[data-delete-transaction]");
            if (delTx) {
                const id = Number(delTx.dataset.deleteTransaction), tx = state.transactions.find(t => t.id === id);
                if (tx) {
                    const w = walletById(tx.walletId);
                    if (w)
                        w.balance += tx.type === "income" ? -tx.amount : tx.amount;
                    state.transactions = state.transactions.filter(t => t.id !== id);
                    save();
                    renderAll();
                    toast("Transaksi dihapus.");
                }
            }
            const editW = e.target.closest("[data-edit-wallet]");
            if (editW)
                openModal("wallet", state.wallets.find(x => x.id === Number(editW.dataset.editWallet)));
            const delW = e.target.closest("[data-delete-wallet]");
            if (delW) {
                const id = Number(delW.dataset.deleteWallet);
                if (state.transactions.some(t => t.walletId === id))
                    return toast("Dompet masih memiliki transaksi.");
                state.wallets = state.wallets.filter(w => w.id !== id);
                save();
                renderAll();
                toast("Dompet dihapus.");
            }
            const editB = e.target.closest("[data-edit-budget]");
            if (editB)
                openModal("budget", state.budgets.find(x => x.id === Number(editB.dataset.editBudget)));
            const delB = e.target.closest("[data-delete-budget]");
            if (delB) {
                state.budgets = state.budgets.filter(b => b.id !== Number(delB.dataset.deleteBudget));
                save();
                renderAll();
                toast("Budget dihapus.");
            }
            const editG = e.target.closest("[data-edit-goal]");
            if (editG)
                openModal("goal", state.goals.find(x => x.id === Number(editG.dataset.editGoal)));
            const delG = e.target.closest("[data-delete-goal]");
            if (delG) {
                state.goals = state.goals.filter(g => g.id !== Number(delG.dataset.deleteGoal));
                save();
                renderAll();
                toast("Tujuan dihapus.");
            }
            const addG = e.target.closest("[data-contribute]");
            if (addG)
                openModal("contribution", null, { goal: state.goals.find(g => g.id === Number(addG.dataset.contribute)) });
        });
        $("#logoutBtn").addEventListener("click", logout);
        renderAll();
    }
    function logout() { localStorage.removeItem(SESSION_KEY); location.href = "index.html"; }
    function toggleTheme() {
        const dark = document.body.classList.toggle("dark");
        localStorage.setItem("sakuin-theme", dark ? "dark" : "light");
        updateThemeLabels();
        renderCharts();
    }
    function updateThemeLabels() {
        const dark = document.body.classList.contains("dark");
        const themeIcon = $("#themeIcon");
        const topThemeToggle = $("#topThemeToggle");
        const settingsThemeToggle = $("#settingsThemeToggle");
        const icon = dark
            ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>'
            : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';

        if (themeIcon) themeIcon.innerHTML = icon;
        if ($("#themeLabel")) $("#themeLabel").textContent = dark ? "Mode terang" : "Mode gelap";
        if (topThemeToggle) {
            topThemeToggle.innerHTML = icon;
            topThemeToggle.setAttribute("aria-label", dark ? "Aktifkan mode terang" : "Aktifkan mode gelap");
            topThemeToggle.title = dark ? "Aktifkan mode terang" : "Aktifkan mode gelap";
        }
        if (settingsThemeToggle) settingsThemeToggle.textContent = dark ? "Gunakan mode terang" : "Gunakan mode gelap";
    }
    init();
})();
