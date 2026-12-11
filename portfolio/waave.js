/* Waave case study: interactive phone screens.
   Each <div class="wv-phone" data-demo="..."> in waave.html is built here. */
(function () {
    "use strict";
    var phones = document.querySelectorAll(".wv-phone[data-demo]");
    if (!phones.length) return;

    /* ---------- helpers ---------- */
    var P = {
        back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
        food: '<path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M9 3v6M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
        bills: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
        shopping: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
        travel: '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 21v-3M16 21v-3"/>',
        groceries: '<path d="M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6"/>',
        health: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
        gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9C10 5 6 5 6 7.5S10 9 12 9c2 0 6 0 6-1.5S14 5 12 9"/>',
        music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
        home: '<path d="M4 11 12 4l8 7v9H4z"/>',
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        alert: '<path d="M12 4 2.5 20h19zM12 10v4M12 17h.01"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
        eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        eyeoff: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>',
        scan: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10"/>',
        send: '<path d="M7 17 17 7M8 7h9v9"/>',
        bank: '<path d="M3 10h18L12 4zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
        phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        minus: '<path d="M5 12h14"/>',
        arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
        jar: '<path d="M8 3h8v3H8zM7 6h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/>',
        grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
        chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
        target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
        wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
        spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
        del: '<path d="M9 5h11v14H9l-6-7z"/><path d="m12 9 5 6M17 9l-5 6"/>',
        signal: '<path d="M4 18v-2M9 18v-5M14 18V9M19 18V5"/>',
        battery: '<rect x="2" y="7" width="18" height="10" rx="2.5"/><path d="M22 10v4"/><rect x="4" y="9" width="12" height="6" rx="1" fill="currentColor" stroke="none"/>',
        wave: '<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0"/>'
    };
    function ic(n) { return '<svg class="wv-ic" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || "") + "</svg>"; }
    function inr(n) { return "₹" + Math.round(n).toLocaleString("en-IN"); }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function av(initials, color) { return '<span class="wv-av" style="background:' + color + '">' + initials + "</span>"; }
    function each(list, fn) { Array.prototype.forEach.call(list, fn); }

    function nav(active) {
        var items = [["home", "Home"], ["jar", "Jars"], ["grid", "Category"], ["chart", "Insights"]];
        return '<div class="wv-nav" aria-hidden="true">' + items.map(function (t) {
            return '<span class="' + (t[0] === active ? "is-on" : "") + '">' + ic(t[0]) + t[1] + "</span>";
        }).join("") + "</div>";
    }
    function chips(cats, wrap) {
        return '<div class="wv-chips' + (wrap ? " is-wrap" : "") + '" role="radiogroup" aria-label="Category">' +
            Object.keys(cats).map(function (k) {
                return '<button type="button" class="wv-chip" role="radio" aria-checked="false" data-cat="' + k + '">' + ic(cats[k].icon) + cats[k].name + "</button>";
            }).join("") + "</div>";
    }
    function keypad(live) {
        return '<div class="wv-keys"' + (live ? "" : ' aria-hidden="true"') + ">" +
            [1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "del"].map(function (k) {
                if (k === "") return "<span></span>";
                if (!live) return "<span>" + (k === "del" ? ic("del") : k) + "</span>";
                return '<button type="button" data-key="' + k + '"' + (k === "del" ? ' aria-label="Delete"' : "") + ">" + (k === "del" ? ic("del") : k) + "</button>";
            }).join("") + "</div>";
    }
    function budgetCats() {
        return {
            food: { name: "Food", icon: "food", limit: 3000, spent: 2900 },
            bills: { name: "Bills", icon: "bills", limit: 2500, spent: 1200 },
            shopping: { name: "Shopping", icon: "shopping", limit: 5000, spent: 3800 },
            travel: { name: "Travel", icon: "travel", limit: 10000, spent: 4000 },
            groceries: { name: "Groceries", icon: "groceries", limit: 1500, spent: 1450 }
        };
    }
    function verdict(c, amount) {
        var total = c.spent + amount, over = total - c.limit;
        var meta = "Limit " + inr(c.limit) + " · New total " + inr(total);
        if (over > 0) return { kind: "warn", icon: "alert", title: "Heads up!", text: "Paying now puts your " + c.name + " spend " + inr(over) + " over your limit.", meta: meta };
        return { kind: "ok", icon: "check", title: "Great!", text: "This keeps you within your " + c.name + " budget.", meta: meta };
    }
    function paintAlert(el, v) {
        el.className = "wv-alert is-" + v.kind;
        el.innerHTML = '<span class="wv-alert-ic">' + ic(v.icon) + "</span><span><b>" + v.title + "</b>" + v.text + "<small>" + v.meta + "</small></span>";
    }
    function selectRadio(group, btn) {
        each(group.querySelectorAll('[role="radio"]'), function (b) { b.setAttribute("aria-checked", String(b === btn)); });
        // keep the picked chip visible in a sideways-scrolling row, without moving the page
        if (group.scrollWidth > group.clientWidth) {
            var left = btn.offsetLeft - group.offsetLeft, right = left + btn.offsetWidth;
            if (left < group.scrollLeft + 14 || right > group.scrollLeft + group.clientWidth - 14) {
                group.scrollTo({ left: Math.max(0, left - (group.clientWidth - btn.offsetWidth) / 2), behavior: "smooth" });
            }
        }
    }
    function onVisible(el, fn) {
        if (!("IntersectionObserver" in window)) { fn(); return; }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
        }, { threshold: 0.5 });
        io.observe(el);
    }

    /* Builds the phone and returns a tiny API for switching screens */
    function mount(phone, views) {
        var names = Object.keys(views);
        phone.innerHTML = '<div class="wv-screen"><div class="wv-status" aria-hidden="true"><span>9:41</span><span>' + ic("signal") + ic("battery") + "</span></div>" +
            names.map(function (k) { return '<div class="wv-view" data-view="' + k + '">' + views[k] + "</div>"; }).join("") +
            '<div class="wv-toast" role="status" aria-live="polite"></div></div>';
        var toastTimer = 0;
        var ui = {
            q: function (s) { return phone.querySelector(s); },
            qa: function (s) { return phone.querySelectorAll(s); },
            show: function (name) {
                each(phone.querySelectorAll(".wv-view"), function (v) {
                    var on = v.getAttribute("data-view") === name;
                    v.classList.toggle("is-on", on);
                    v.inert = !on;
                    if (on) {
                        // replay the pop-in tick each time a success screen opens
                        each(v.querySelectorAll(".wv-tick"), function (t) { t.style.animation = "none"; void t.offsetWidth; t.style.animation = ""; });
                        each(v.querySelectorAll(".wv-scroll"), function (s) { s.scrollTop = 0; });
                    }
                });
                ui.current = name;
            },
            toast: function (msg) {
                var t = phone.querySelector(".wv-toast");
                t.textContent = msg;
                t.classList.add("is-on");
                clearTimeout(toastTimer);
                toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 1800);
            }
        };
        ui.show(names[0]);
        return ui;
    }

    /* ---------- 1. Onboarding: splash, then pick a goal ---------- */
    function onboarding(phone) {
        var goals = [["chart", "Track my spending"], ["wallet", "Build an emergency fund"], ["target", "Save for a goal"], ["spark", "Improve my money habits"]];
        var ui = mount(phone, {
            splash: '<button type="button" class="wv-splash" aria-label="Skip the intro"><span class="wv-logo">' + ic("wave") + "</span><b>waave</b><small>track. pay. thrive.</small></button>",
            goal: '<div class="wv-pad"><div class="wv-dots"><i class="is-on"></i><i></i><i></i></div>' +
                '<div class="wv-h1">What’s your main goal?</div><div class="wv-sub">We’ll shape your home screen around it.</div>' +
                '<div class="wv-goals">' + goals.map(function (g, i) {
                    return '<button type="button" class="wv-goal" aria-pressed="false" data-i="' + i + '">' + g[1] + '<span class="wv-goal-ic">' + ic(g[0]) + "</span></button>";
                }).join("") + '</div><button type="button" class="wv-btn" data-next disabled>Next</button></div>',
            done: '<div class="wv-pad wv-center"><span class="wv-tick">' + ic("check") + '</span><div class="wv-h1">You’re all set</div>' +
                '<div class="wv-sub" data-goal-text></div><button type="button" class="wv-link" data-again>Start again</button></div>'
        });
        var pick = null, timer = 0;
        function autoplay() { clearTimeout(timer); timer = setTimeout(function () { if (ui.current === "splash") ui.show("goal"); }, 1500); }
        ui.q(".wv-splash").addEventListener("click", function () { ui.show("goal"); });
        each(ui.qa(".wv-goal"), function (b) {
            b.addEventListener("click", function () {
                each(ui.qa(".wv-goal"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
                pick = goals[+b.getAttribute("data-i")][1];
                ui.q("[data-next]").disabled = false;
            });
        });
        ui.q("[data-next]").addEventListener("click", function () {
            ui.q("[data-goal-text]").textContent = "Goal: " + pick + ". It’s first on your home screen.";
            ui.show("done");
        });
        ui.q("[data-again]").addEventListener("click", function () {
            pick = null;
            each(ui.qa(".wv-goal"), function (x) { x.setAttribute("aria-pressed", "false"); });
            ui.q("[data-next]").disabled = true;
            ui.show("splash");
            autoplay();
        });
        onVisible(phone, autoplay);
    }

    /* ---------- 2. Account setup: verify, then link a bank ---------- */
    function setup(phone) {
        var banks = [["SBI", "3196", "#1f4ea3"], ["HDFC", "0721", "#004c8f"], ["ICICI", "4410", "#ae282e"]];
        var ui = mount(phone, {
            verify: '<div class="wv-pad"><div class="wv-dots"><i class="is-on"></i><i></i></div>' +
                '<div class="wv-h1">Verify your number</div><div class="wv-sub">We sent a 4-digit code to +91 98••• ••532</div>' +
                '<div class="wv-otp" aria-label="Code"><span></span><span></span><span></span><span></span></div>' +
                '<button type="button" class="wv-btn" data-fill>Fill in the code</button></div>',
            banks: '<div class="wv-pad"><div class="wv-dots"><i></i><i class="is-on"></i></div>' +
                '<div class="wv-h1">Link your bank</div><div class="wv-sub">Pick the account you pay with. We never see your PIN.</div>' +
                '<div class="wv-list" role="radiogroup" aria-label="Bank account">' + banks.map(function (b, i) {
                    return '<button type="button" class="wv-bank" role="radio" aria-checked="false" data-i="' + i + '"><span class="wv-bank-badge" style="background:' + b[2] + '">' + b[0].charAt(0) +
                        "</span><span><b>" + b[0] + " Bank</b><small>Savings ••" + b[1] + '</small></span><span class="wv-radio"></span></button>';
                }).join("") + '</div><button type="button" class="wv-btn" data-link disabled>Link account</button></div>',
            done: '<div class="wv-pad wv-center"><span class="wv-tick">' + ic("check") + '</span><div class="wv-h1" data-done-title></div>' +
                '<div class="wv-sub">UPI is ready. You can pay from the home screen.</div><button type="button" class="wv-link" data-again>Start again</button></div>'
        });
        var bank = null;
        var fill = ui.q("[data-fill]"), link = ui.q("[data-link]");
        fill.addEventListener("click", function () {
            fill.disabled = true;
            each(ui.qa(".wv-otp span"), function (s, i) {
                setTimeout(function () { s.textContent = "4817".charAt(i); s.classList.add("is-filled"); }, 160 * (i + 1));
            });
            setTimeout(function () { ui.show("banks"); }, 1100);
        });
        each(ui.qa(".wv-bank"), function (b) {
            b.addEventListener("click", function () {
                selectRadio(b.parentNode, b);
                bank = banks[+b.getAttribute("data-i")];
                link.disabled = false;
            });
        });
        link.addEventListener("click", function () {
            link.disabled = true;
            link.classList.add("is-loading");
            link.textContent = "Linking…";
            setTimeout(function () {
                ui.q("[data-done-title]").textContent = bank[0] + " ••" + bank[1] + " is linked";
                ui.show("done");
            }, 900);
        });
        ui.q("[data-again]").addEventListener("click", function () {
            bank = null;
            each(ui.qa(".wv-otp span"), function (s) { s.textContent = ""; s.classList.remove("is-filled"); });
            each(ui.qa(".wv-bank"), function (b) { b.setAttribute("aria-checked", "false"); });
            fill.disabled = false;
            link.classList.remove("is-loading");
            link.textContent = "Link account";
            link.disabled = true;
            ui.show("verify");
        });
    }

    /* ---------- 3. Paying: type an amount, pick a category, see the budget ---------- */
    function pay(phone) {
        var cats = budgetCats();
        var amount = "200", cat = null;
        var ui = mount(phone, {
            pay: '<div class="wv-pay"><div class="wv-top"><span class="wv-top-btn">' + ic("back") + "</span><b>Paying</b><span></span></div>" +
                '<div class="wv-payee">' + av("AS", "#ef4444") + "<b>Abeer Singh</b><small>+91 75604 84532</small></div>" +
                '<div class="wv-amount" aria-live="polite">₹<span data-amt>200</span></div>' +
                '<div class="wv-sheet"><span class="wv-label">Choose a category</span>' + chips(cats) +
                '<div class="wv-alert" data-alert></div>' +
                '<button type="button" class="wv-btn" data-pay disabled>Pick a category</button>' + keypad(true) + "</div></div>",
            success: '<div class="wv-pad wv-center"><span class="wv-tick">' + ic("check") + '</span><div class="wv-h1">Payment successful</div>' +
                '<div class="wv-amount-sm" data-s-amt></div><div class="wv-sub" data-s-meta></div>' +
                '<button type="button" class="wv-link" data-done>Make another payment</button></div>'
        });
        var alertEl = ui.q("[data-alert]"), btn = ui.q("[data-pay]");
        function value() { return parseInt(amount || "0", 10); }
        function update() {
            ui.q("[data-amt]").textContent = value().toLocaleString("en-IN");
            if (!cat) {
                alertEl.className = "wv-alert";
                alertEl.innerHTML = '<span class="wv-alert-ic">' + ic("info") + "</span><span>Pick a category to see how this payment fits your budget.</span>";
                btn.disabled = true;
                btn.textContent = "Pick a category";
                return;
            }
            paintAlert(alertEl, verdict(cats[cat], value()));
            btn.disabled = value() === 0;
            btn.textContent = "Pay " + inr(value());
        }
        each(ui.qa("[data-key]"), function (k) {
            k.addEventListener("click", function () {
                var key = k.getAttribute("data-key");
                if (key === "del") amount = amount.slice(0, -1);
                else if (amount.length < 5) amount = (amount === "0" ? "" : amount) + key;
                update();
            });
        });
        each(ui.qa(".wv-chip"), function (c) {
            c.addEventListener("click", function () { selectRadio(c.parentNode, c); cat = c.getAttribute("data-cat"); update(); });
        });
        btn.addEventListener("click", function () {
            var c = cats[cat];
            c.spent += value();
            ui.q("[data-s-amt]").textContent = inr(value()) + " to Abeer";
            ui.q("[data-s-meta]").textContent = c.name + ": " + inr(c.spent) + " of " + inr(c.limit) + " used this month";
            ui.show("success");
        });
        ui.q("[data-done]").addEventListener("click", function () { ui.show("pay"); update(); });
        update();
    }

    /* ---------- 4. Not now: pay first, sort it the next time you open the app ---------- */
    function later(phone) {
        var cats = budgetCats();
        var ui = mount(phone, {
            pay: '<div class="wv-pay"><div class="wv-top"><span class="wv-top-btn">' + ic("back") + "</span><b>Paying</b><span></span></div>" +
                '<div class="wv-payee">' + av("AJ", "#0ea5e9") + "<b>Alex Johnson</b><small>+91 75603 45532</small></div>" +
                '<div class="wv-amount">₹200</div>' +
                '<div class="wv-sheet"><div class="wv-note">In a hurry? Pay now and pick the category later.</div>' +
                '<button type="button" class="wv-btn" data-later>Categorise later ' + ic("arrow") + "</button>" + keypad(false) + "</div></div>",
            next: '<div class="wv-pad"><div class="wv-eyebrow">Next time you open waave</div><div class="wv-h1">Hello, Shayanth</div>' +
                '<div class="wv-card wv-prompt"><div class="wv-prompt-head">' + av("AJ", "#0ea5e9") + "<span><b>Alex Johnson · ₹200</b><small>Paid earlier today</small></span></div>" +
                '<span class="wv-label">Which category was this?</span>' + chips(cats, true) +
                '<div class="wv-alert" data-alert hidden></div></div>' +
                '<button type="button" class="wv-link" data-again>Start again</button></div>'
        });
        var alertEl = ui.q("[data-alert]");
        ui.q("[data-later]").addEventListener("click", function () { ui.show("next"); });
        each(ui.qa(".wv-chip"), function (c) {
            c.addEventListener("click", function () {
                selectRadio(c.parentNode, c);
                var cat = cats[c.getAttribute("data-cat")], total = cat.spent + 200, over = total - cat.limit;
                alertEl.hidden = false;
                if (over > 0) {
                    paintAlert(alertEl, { kind: "warn", icon: "alert", title: "Budget alert", text: cat.name + " went " + inr(over) + " over your " + inr(cat.limit) + " budget. Tweak your plan or keep an eye out.", meta: "Saved to " + cat.name });
                } else {
                    paintAlert(alertEl, { kind: "ok", icon: "check", title: "Sorted", text: "Saved to " + cat.name + ". You’ve used " + inr(total) + " of " + inr(cat.limit) + ".", meta: inr(cat.limit - total) + " left this month" });
                }
            });
        });
        ui.q("[data-again]").addEventListener("click", function () {
            each(ui.qa(".wv-chip"), function (c) { c.setAttribute("aria-checked", "false"); });
            alertEl.hidden = true;
            ui.show("pay");
        });
    }

    /* ---------- 5. Categories: tap one to change its limit, repeat and icon ---------- */
    function categories(phone) {
        var cats = [
            { name: "Food & Grocery", icon: "food", limit: 4000, spent: 2000, rec: "Monthly" },
            { name: "Travel", icon: "travel", limit: 10000, spent: 4000, rec: "Monthly" },
            { name: "Shopping", icon: "shopping", limit: 5000, spent: 1200, rec: "Monthly" }
        ];
        var iconSet = ["food", "travel", "shopping", "bills", "groceries", "health", "gift", "music", "home", "phone"];
        var ui = mount(phone, {
            list: '<div class="wv-scroll wv-pad"><div class="wv-title-c">Budget categories</div><div data-list></div>' +
                '<button type="button" class="wv-add" data-add>' + ic("plus") + "Add new category</button></div>" + nav("grid"),
            edit: '<div class="wv-pad"><div class="wv-top"><button type="button" class="wv-top-btn" data-back aria-label="Back">' + ic("back") + "</button><b>Edit category</b><span></span></div>" +
                '<div class="wv-field"><span>Name</span><b data-e-name></b></div>' +
                '<div class="wv-field"><span>Spending limit</span><span class="wv-step"><button type="button" data-step="-500" aria-label="Lower the limit">' + ic("minus") +
                '</button><b data-e-limit aria-live="polite"></b><button type="button" data-step="500" aria-label="Raise the limit">' + ic("plus") + "</button></span></div>" +
                '<div class="wv-field"><span>Repeats</span><span class="wv-seg" role="radiogroup" aria-label="Repeats"><button type="button" role="radio" data-rec="Weekly">Weekly</button><button type="button" role="radio" data-rec="Monthly">Monthly</button></span></div>' +
                '<span class="wv-label">Icon</span><div class="wv-icons" role="radiogroup" aria-label="Icon">' + iconSet.map(function (n) {
                    return '<button type="button" role="radio" data-icon="' + n + '" aria-label="' + n + '">' + ic(n) + "</button>";
                }).join("") + '</div><button type="button" class="wv-btn" data-save>Save</button></div>'
        });
        var list = ui.q("[data-list]"), editing = null, draft = null;
        function pct(c) { return Math.round(c.spent / c.limit * 100); }
        function renderList() {
            list.innerHTML = cats.map(function (c, i) {
                return '<button type="button" class="wv-cat" data-i="' + i + '"><span class="wv-cat-head"><span class="wv-cat-ic">' + ic(c.icon) + "</span><b>" + esc(c.name) +
                    "</b><span>" + pct(c) + '%</span></span><span class="wv-bar' + (c.spent > c.limit ? " is-over" : "") + '"><i style="width:' + Math.min(100, c.shown || 0) + '%"></i></span>' +
                    "<small>Remaining <b>" + inr(Math.max(0, c.limit - c.spent)) + "</b> of " + inr(c.limit) + " · " + c.rec + "</small></button>";
            }).join("");
            // bars grow from where they were to the new value
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    each(list.querySelectorAll(".wv-cat"), function (el, i) {
                        cats[i].shown = pct(cats[i]);
                        el.querySelector(".wv-bar i").style.width = Math.min(100, cats[i].shown) + "%";
                    });
                });
            });
        }
        function paintEdit() {
            ui.q("[data-e-name]").textContent = draft.name;
            ui.q("[data-e-limit]").textContent = inr(draft.limit);
            each(ui.qa("[data-rec]"), function (b) { b.setAttribute("aria-checked", String(b.getAttribute("data-rec") === draft.rec)); });
            each(ui.qa("[data-icon]"), function (b) { b.setAttribute("aria-checked", String(b.getAttribute("data-icon") === draft.icon)); });
        }
        list.addEventListener("click", function (e) {
            var card = e.target.closest(".wv-cat");
            if (!card) return;
            editing = +card.getAttribute("data-i");
            draft = Object.assign({}, cats[editing]);
            paintEdit();
            ui.show("edit");
        });
        each(ui.qa("[data-step]"), function (b) {
            b.addEventListener("click", function () { draft.limit = Math.max(500, draft.limit + +b.getAttribute("data-step")); paintEdit(); });
        });
        each(ui.qa("[data-rec]"), function (b) { b.addEventListener("click", function () { draft.rec = b.getAttribute("data-rec"); paintEdit(); }); });
        each(ui.qa("[data-icon]"), function (b) { b.addEventListener("click", function () { draft.icon = b.getAttribute("data-icon"); paintEdit(); }); });
        ui.q("[data-back]").addEventListener("click", function () { ui.show("list"); });
        ui.q("[data-save]").addEventListener("click", function () {
            cats[editing] = draft;
            renderList();
            ui.show("list");
            ui.toast(draft.name + " updated");
        });
        ui.q("[data-add]").addEventListener("click", function (e) {
            cats.push({ name: "Health", icon: "health", limit: 2000, spent: 0, rec: "Monthly" });
            e.currentTarget.hidden = true;
            renderList();
            ui.toast("Added Health");
        });
        onVisible(phone, renderList);
        each(cats, function (c) { c.shown = 0; });
        renderList();
    }

    /* ---------- 6. Jars: add money, or start a new jar ---------- */
    function jars(phone) {
        var data = [
            { name: "Laptop", saved: 25000, target: 100000, color: "green", days: "180/287 days" },
            { name: "Goa trip", saved: 58000, target: 200000, color: "yellow", days: "215/242 days" }
        ];
        var added = 0, color = "purple";
        var ui = mount(phone, {
            list: '<div class="wv-scroll wv-pad"><div class="wv-saved"><small>YOU SAVED</small><b data-total></b><span class="wv-up" data-month></span></div>' +
                '<div data-jars></div><button type="button" class="wv-add" data-new>' + ic("plus") + "Add new jar</button></div>" + nav("jar"),
            create: '<div class="wv-pad"><div class="wv-top"><button type="button" class="wv-top-btn" data-back aria-label="Back">' + ic("back") + "</button><b>Create jar</b><span></span></div>" +
                '<label class="wv-flabel" for="wv-jar-name">Jar name</label><input class="wv-input" id="wv-jar-name" data-name placeholder="Name your goal" maxlength="18" autocomplete="off">' +
                '<label class="wv-flabel" for="wv-jar-target">Target amount (₹)</label><input class="wv-input" id="wv-jar-target" data-target inputmode="numeric" placeholder="How much do you want to save?" maxlength="8" autocomplete="off">' +
                '<span class="wv-flabel">Colour</span><div class="wv-swatches" role="radiogroup" aria-label="Colour">' +
                [["purple", "#cdb2ff"], ["blue", "#2d6aff"], ["green", "#4fb37f"], ["yellow", "#fde35a"]].map(function (s) {
                    return '<button type="button" role="radio" aria-checked="' + (s[0] === color) + '" aria-label="' + s[0] + '" data-color="' + s[0] + '" style="background:' + s[1] + '"></button>';
                }).join("") + '</div><button type="button" class="wv-btn" data-create disabled>Create</button></div>'
        });
        var wrap = ui.q("[data-jars]");
        function jarHtml(j, i) {
            return '<div class="wv-jar is-' + j.color + '"><div class="wv-jar-row"><b>' + esc(j.name) + '</b><button type="button" class="wv-jar-add" data-add="' + i + '" aria-label="Add ₹1,000 to ' + esc(j.name) + '">+ ₹1,000</button></div>' +
                '<div class="wv-jar-amt"><span data-saved>' + inr(j.saved) + "</span> <small>/ " + inr(j.target) + '</small></div><span class="wv-bar"><i></i></span><small class="wv-jar-days">' + j.days + "</small></div>";
        }
        function totals() {
            ui.q("[data-total]").textContent = inr(data.reduce(function (s, j) { return s + j.saved; }, 0));
            ui.q("[data-month]").textContent = added ? "↑ " + inr(added) + " added just now" : "Across " + data.length + " jars";
        }
        function bar(i) {
            var el = wrap.children[i];
            el.querySelector("[data-saved]").textContent = inr(data[i].saved);
            el.querySelector(".wv-bar i").style.width = Math.min(100, data[i].saved / data[i].target * 100) + "%";
        }
        function grow() { requestAnimationFrame(function () { requestAnimationFrame(function () { data.forEach(function (j, i) { bar(i); }); }); }); }
        wrap.innerHTML = data.map(jarHtml).join("");
        totals();
        onVisible(phone, grow);
        wrap.addEventListener("click", function (e) {
            var b = e.target.closest("[data-add]");
            if (!b) return;
            var i = +b.getAttribute("data-add"), j = data[i];
            if (j.saved >= j.target) { ui.toast(j.name + " is full. Nice!"); return; }
            j.saved = Math.min(j.target, j.saved + 1000);
            added += 1000;
            bar(i);
            totals();
        });
        var nameIn = ui.q("[data-name]"), targetIn = ui.q("[data-target]"), create = ui.q("[data-create]");
        function valid() {
            targetIn.value = targetIn.value.replace(/\D/g, "");
            create.disabled = !(nameIn.value.trim() && +targetIn.value > 0);
        }
        nameIn.addEventListener("input", valid);
        targetIn.addEventListener("input", valid);
        each(ui.qa("[data-color]"), function (b) {
            b.addEventListener("click", function () { selectRadio(b.parentNode, b); color = b.getAttribute("data-color"); });
        });
        ui.q("[data-new]").addEventListener("click", function () { ui.show("create"); });
        ui.q("[data-back]").addEventListener("click", function () { ui.show("list"); });
        create.addEventListener("click", function () {
            data.push({ name: nameIn.value.trim(), saved: 0, target: +targetIn.value, color: color, days: "0/90 days" });
            wrap.insertAdjacentHTML("beforeend", jarHtml(data[data.length - 1], data.length - 1));
            nameIn.value = targetIn.value = "";
            valid();
            totals();
            ui.show("list");
            var scroller = ui.q('[data-view="list"] .wv-scroll');
            setTimeout(function () { scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" }); bar(data.length - 1); }, 350);
            ui.toast("Jar created");
        });
    }

    /* ---------- 7. Home: everything at a glance ---------- */
    function home(phone) {
        var people = [["Alex", "AJ", "#0ea5e9"], ["Surya", "SK", "#f59e0b"], ["Kanishka", "KM", "#10b981"], ["Abhay", "AR", "#8b5cf6"]];
        var bars = [30, 70, 600, 1100, 100, 50, 50];
        var ui = mount(phone, {
            home: '<div class="wv-scroll wv-home">' +
                '<div class="wv-hello"><span><small>Hello</small><b>Shayanth</b></span>' + av("S", "#6366f1") + "</div>" +
                '<div class="wv-cards" tabindex="0" aria-label="Balance and spending cards, scroll sideways">' +
                '<div class="wv-bal"><small>Your total balance</small><div class="wv-bal-row"><b data-bal>₹32,090</b><button type="button" class="wv-eye" data-eye aria-label="Hide balance" aria-pressed="false">' + ic("eye") +
                '</button></div><small class="wv-upd">Updated just now</small></div>' +
                '<div class="wv-spend"><small>Last 7 days spend</small><b>₹2,000</b><div class="wv-mini">' + bars.map(function (v, i) {
                    return '<span><i style="height:' + Math.max(4, Math.round(v / 1100 * 44)) + 'px"></i><em>' + "MTWTFSS".charAt(i) + "</em></span>";
                }).join("") + "</div></div></div>" +
                '<div class="wv-actions">' + [["scan", "Scan & pay"], ["send", "Send money"], ["bank", "Bank transfer"], ["phone", "Bill & recharge"]].map(function (a) {
                    return '<button type="button" class="wv-act" data-act="' + a[1] + '">' + ic(a[0]) + a[1] + "</button>";
                }).join("") + "</div>" +
                '<div class="wv-sec"><b>Recent</b><span>View all</span></div><div class="wv-people">' + people.map(function (p) {
                    return '<button type="button" class="wv-person" data-person="' + p[0] + '">' + av(p[1], p[2]) + p[0] + "</button>";
                }).join("") + "</div>" +
                '<div class="wv-sec"><b>Top categories</b><span>View all</span></div><div class="wv-tiles">' +
                '<div class="wv-tile"><b>Food &amp; Grocery</b><small><span>₹2,000 / 4,000</span><span>50%</span></small><span class="wv-bar"><i style="width:50%"></i></span></div>' +
                '<div class="wv-tile"><b>Travel</b><small><span>₹500 / 2,000</span><span>25%</span></small><span class="wv-bar"><i style="width:25%"></i></span></div></div>' +
                '<div class="wv-sec"><b>Savings jars</b><span>View all</span></div>' +
                '<div class="wv-mj is-green"><b>Laptop</b><span class="wv-bar"><i style="width:25%"></i></span><small>25%</small></div>' +
                '<div class="wv-mj is-yellow"><b>Goa trip</b><span class="wv-bar"><i style="width:29%"></i></span><small>29%</small></div>' +
                "</div>" + nav("home")
        });
        var eye = ui.q("[data-eye]"), bal = ui.q("[data-bal]");
        eye.addEventListener("click", function () {
            var hide = eye.getAttribute("aria-pressed") !== "true";
            eye.setAttribute("aria-pressed", String(hide));
            eye.setAttribute("aria-label", hide ? "Show balance" : "Hide balance");
            eye.innerHTML = ic(hide ? "eyeoff" : "eye");
            bal.textContent = hide ? "₹ ••,•••" : "₹32,090";
        });
        each(ui.qa("[data-act]"), function (b) { b.addEventListener("click", function () { ui.toast(b.getAttribute("data-act") + " opens the payment flow"); }); });
        each(ui.qa("[data-person]"), function (b) { b.addEventListener("click", function () { ui.toast("Pay " + b.getAttribute("data-person") + " again"); }); });
    }

    var builders = { onboarding: onboarding, setup: setup, pay: pay, later: later, categories: categories, jars: jars, home: home };
    each(phones, function (p) {
        var fn = builders[p.getAttribute("data-demo")];
        if (fn) fn(p);
    });
})();
