/* CareRelay case study: live prototypes.
   Each <div class="cr-stage" data-cr="..."> in carerelay.html is built here. */
(function () {
    "use strict";
    var W = 1040, H = 660;

    /* ---------- helpers ---------- */
    function each(list, fn) { Array.prototype.forEach.call(list, fn); }
    function rng(seed) {
        var a = 0;
        for (var i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) | 0;
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function onVisible(el, fn) {
        if (!("IntersectionObserver" in window)) { fn(); return; }
        var io = new IntersectionObserver(function (en) {
            if (en.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
        }, { threshold: 0.45 });
        io.observe(el);
    }
    function Timers() {
        var list = [];
        return {
            after: function (ms, fn) { list.push(setTimeout(fn, ms)); },
            every: function (ms, fn) { list.push(setInterval(fn, ms)); },
            clear: function () { list.forEach(function (t) { clearTimeout(t); clearInterval(t); }); list = []; }
        };
    }
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function mmss(s) { return Math.floor(s / 60) + ":" + pad(s % 60); }

    function chrome(url) {
        return '<div class="cr-chrome" aria-hidden="true"><i></i><i></i><i></i><span>' + url + "</span><em></em></div>";
    }
    function topbar(o) {
        return '<div class="cr-top"><span class="cr-logo"><i></i>CareRelay</span>' +
            (o.tabs ? '<span class="cr-tabs" aria-hidden="true">' + o.tabs.map(function (t, i) { return '<span class="' + (i ? "" : "is-on") + '">' + t + "</span>"; }).join("") + "</span>" : '<span class="cr-ctx">' + o.ctx + "</span>") +
            '<span class="cr-live">' + o.live + '</span><span class="cr-user">' + o.user + '<span class="cr-av">' + o.av + "</span></span></div>";
    }

    /* Builds the scaled stage: stage > sizer > app. Returns the app element and a toast. */
    function stage(el, html, label) {
        el.innerHTML = '<div class="cr-sizer"><div class="cr-app" role="group" aria-label="' + label + '">' + html + '<div class="cr-toast" role="status" aria-live="polite"></div></div></div>';
        var sizer = el.firstChild, app = sizer.firstChild;
        function fit() {
            var s = Math.max(0.56, Math.min(1, el.clientWidth / W));
            app.style.setProperty("--s", s);
            sizer.style.width = Math.round(W * s) + "px";
            sizer.style.height = Math.round(H * s) + "px";
        }
        fit();
        if ("ResizeObserver" in window) new ResizeObserver(fit).observe(el);
        return { app: app, q: function (s) { return app.querySelector(s); }, qa: function (s) { return app.querySelectorAll(s); }, toast: toaster(app) };
    }
    function toaster(app) {
        var t = 0;
        return function (msg) {
            var el = app.querySelector(".cr-toast");
            el.textContent = msg;
            el.classList.add("is-on");
            clearTimeout(t);
            t = setTimeout(function () { el.classList.remove("is-on"); }, 2000);
        };
    }
    function replayBtn(stageEl, fn) {
        var b = stageEl.parentNode.querySelector("[data-replay]");
        if (b) b.addEventListener("click", fn);
    }

    /* A small line chart that redraws to fit its box. spec() returns what to draw. */
    function chart(box, spec, onDrag) {
        var geo = null;
        function draw() {
            var s = spec(), w = box.clientWidth, h = box.clientHeight;
            if (!w || !h) return;
            var L = 34, R = s.drag ? 48 : 10, T = 10, B = s.xl ? 22 : 8, iw = w - L - R, ih = h - T - B;
            var n = s.n || s.series[0].d.length;
            function X(i) { return L + (n <= 1 ? 0 : i * iw / (n - 1)); }
            function Y(v) { return T + (1 - (v - s.ymin) / (s.ymax - s.ymin)) * ih; }
            geo = { T: T, ih: ih, h: h, s: s };
            var o = "";
            (s.yl || []).forEach(function (v) {
                o += '<line class="grid" x1="' + L + '" x2="' + (L + iw) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 8) + '" y="' + Y(v) + '" text-anchor="end" dominant-baseline="central">' + v + "</text>";
            });
            if (s.band) o += '<rect class="band" x="' + L + '" width="' + iw + '" y="' + Y(s.band[1]) + '" height="' + (Y(s.band[0]) - Y(s.band[1])) + '" rx="6"/>';
            (s.xl || []).forEach(function (t, i, a) {
                o += '<text x="' + (L + (i + 0.5) * iw / a.length) + '" y="' + (h - 4) + '" text-anchor="middle">' + t + "</text>";
            });
            (s.lims || []).forEach(function (v) { o += '<line class="lim" x1="' + L + '" x2="' + (L + iw) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>'; });
            s.series.forEach(function (sr) {
                var d = "", pen = false;
                sr.d.forEach(function (v, i) {
                    if (v == null) { pen = false; return; }
                    d += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1);
                    pen = true;
                });
                o += '<path class="ln ' + (sr.cls || "") + '" d="' + d + '"/>';
            });
            (s.dots || []).forEach(function (i) { o += '<circle class="hit" cx="' + X(i) + '" cy="' + Y(s.series[0].d[i]) + '" r="4.5"/>'; });
            if (s.drag) {
                var y = Y(s.drag);
                o += '<rect class="drag" x="' + L + '" y="' + T + '" width="' + (iw + R) + '" height="' + ih + '" fill="transparent"/>';
                o += '<g class="handle drag"><rect x="' + (L + iw + 6) + '" y="' + (y - 11) + '" width="40" height="22" rx="11"/><text x="' + (L + iw + 26) + '" y="' + y + '">' + s.drag + "</text></g>";
            }
            box.innerHTML = '<svg class="cr-chart" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">' + o + "</svg>";
        }
        if ("ResizeObserver" in window) new ResizeObserver(draw).observe(box);
        if (onDrag) {
            var dragging = false;
            function valueAt(e) {
                var r = box.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * geo.h;
                return geo.s.ymin + (1 - (y - geo.T) / geo.ih) * (geo.s.ymax - geo.s.ymin);
            }
            box.addEventListener("pointerdown", function (e) {
                if (!geo || !e.target.closest(".drag")) return;
                dragging = true;
                box.setPointerCapture(e.pointerId);
                onDrag(valueAt(e));
            });
            box.addEventListener("pointermove", function (e) { if (dragging) onDrag(valueAt(e)); });
            box.addEventListener("pointerup", function () { dragging = false; });
            box.addEventListener("pointercancel", function () { dragging = false; });
        }
        draw();
        return draw;
    }

    /* ---------- the ward ---------- */
    var VDEF = [
        ["hr", "Heart rate", "bpm", "Limit 50–110"],
        ["spo2", "Blood oxygen", "%", "Limit 92+"],
        ["bp", "Blood pressure", "", "mmHg"],
        ["temp", "Temperature", "°C", "Limit 35–38"],
        ["br", "Breathing", "/min", "Limit 12–20"]
    ];
    function ward() {
        return [
            { id: "me", name: "Margaret Ellis", init: "ME", sub: "78 · Heart failure, type 2 diabetes · 14 Elm Grove, Bristol", note: "All normal", st: "ok", v: { hr: 76, spo2: 96, bp: 128, dia: 82, temp: 36.8, br: 16 } },
            { id: "jo", name: "James Okoro", init: "JO", sub: "82 · COPD · 3 Harbour Court, Bristol", note: "All normal", st: "ok", v: { hr: 71, spo2: 94, bp: 138, dia: 84, temp: 36.6, br: 18 } },
            { id: "rc", name: "Rita Chen", init: "RC", sub: "74 · High blood pressure · 9 Mill Lane, Bath", note: "Low battery", st: "amber", v: { hr: 88, spo2: 97, bp: 146, dia: 90, temp: 36.7, br: 15 } },
            { id: "tm", name: "Tom Murphy", init: "TM", sub: "69 · Atrial fibrillation · 22 Park Row, Bristol", note: "All normal", st: "ok", v: { hr: 75, spo2: 97, bp: 124, dia: 80, temp: 36.5, br: 14 } },
            { id: "dn", name: "Dana Novak", init: "DN", sub: "71 · Type 2 diabetes · 5 Quay Street, Bristol", note: "All normal", st: "ok", v: { hr: 70, spo2: 98, bp: 122, dia: 78, temp: 36.9, br: 15 } },
            { id: "lh", name: "Leila Haddad", init: "LH", sub: "80 · Heart failure · 41 Hill Road, Bristol", note: "Offline 2 h", st: "grey", v: null },
            { id: "kb", name: "Kofi Brown", init: "KB", sub: "76 · COPD · 8 Dock Lane, Bristol", note: "All normal", st: "ok", v: { hr: 81, spo2: 93, bp: 132, dia: 82, temp: 36.6, br: 19 } }
        ];
    }
    function sparks(p) {
        var r = rng(p.id), out = {};
        VDEF.forEach(function (d) {
            var base = p.v ? p.v[d[0]] : 0, amp = { hr: 3, spo2: .6, bp: 3, temp: .12, br: .8 }[d[0]];
            out[d[0]] = [];
            for (var i = 0; i < 18; i++) out[d[0]].push(base + (r() - .5) * 2 * amp);
        });
        return out;
    }
    function sparkPath(a) {
        var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a), span = (hi - lo) || 1;
        return a.map(function (v, i) { return (i ? "L" : "M") + (i * 100 / (a.length - 1)).toFixed(1) + " " + (19 - (v - lo) / span * 16).toFixed(1); }).join("");
    }
    function fmtV(k, v, p) {
        if (!p.v) return "—";
        if (k === "bp") return Math.round(v) + "/" + p.v.dia;
        if (k === "temp") return v.toFixed(1);
        return Math.round(v);
    }

    /* the nurse's screen, shared by the first two demos */
    function nurseHTML(clock) {
        return chrome("app.carerelay.health/ward-4") +
            topbar({ ctx: "Ward 4 · Home monitoring", live: "Live · 12 devices online", user: 'Priya Shah, nurse · <span data-t>' + clock + "</span>", av: "PS" }) +
            '<div class="cr-banner" data-banner role="status" aria-live="polite"></div>' +
            '<div class="cr-body is-nurse"><div class="cr-col">' +
            '<div class="cr-card"><div class="cr-ph"><span class="cr-av is-lg" data-p-av></span><div><div class="cr-ph-name" data-p-name></div><div class="cr-ph-sub" data-p-sub></div></div><span class="cr-chip" data-p-chip></span></div></div>' +
            '<div class="cr-vitals" data-vitals>' + VDEF.map(function (d) {
                return '<div class="cr-vital" data-k="' + d[0] + '"><small>' + d[1] + '</small><div class="cr-v"><span data-n></span><em>' + d[2] + '</em></div><svg viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke"/></svg><span class="cr-lim">' + d[3] + "</span></div>";
            }).join("") + "</div>" +
            '<div class="cr-card cr-grow" style="display:flex;flex-direction:column"><div class="cr-card-h"><span data-c-title></span><small data-c-note></small></div><div class="cr-grow" data-chart></div></div>' +
            '</div><div class="cr-card" style="display:flex;flex-direction:column;min-height:0"><div class="cr-card-h">My patients<small data-needs>All calm</small></div><div class="cr-list" data-list></div></div></div>';
    }
    function nurse(ui, patients) {
        var sp = {}, sel = patients[0].id;
        patients.forEach(function (p) { sp[p.id] = sparks(p); });
        function get(id) { return patients.filter(function (p) { return p.id === id; })[0]; }
        function chipFor(p) {
            if (p.alert) return ["is-red", "Heart rate high"];
            if (p.st === "amber") return ["is-amber", "Device battery 8%"];
            if (p.st === "grey") return ["is-grey", "Offline for 2 hours"];
            return ["", p.resolved ? "Resolved" : "All normal"];
        }
        function paintPatient() {
            var p = get(sel), c = chipFor(p);
            ui.q("[data-p-av]").textContent = p.init;
            ui.q("[data-p-name]").textContent = p.name;
            ui.q("[data-p-sub]").textContent = p.sub;
            var chip = ui.q("[data-p-chip]");
            chip.className = "cr-chip " + c[0];
            chip.textContent = c[1];
            paintVitals();
        }
        function paintVitals() {
            var p = get(sel);
            each(ui.qa(".cr-vital"), function (el) {
                var k = el.getAttribute("data-k"), a = sp[p.id][k];
                el.querySelector("[data-n]").textContent = fmtV(k, a[a.length - 1], p);
                el.querySelector("path").setAttribute("d", p.v ? sparkPath(a) : "");
                el.classList.toggle("is-red", !!(p.alert && k === "hr"));
                el.classList.toggle("is-off", !p.v);
            });
        }
        function paintList(animate) {
            var list = ui.q("[data-list]"), before = {};
            if (animate) each(list.children, function (r) { before[r.getAttribute("data-id")] = r.getBoundingClientRect().top; });
            var order = patients.slice().sort(function (a, b) { return (b.alert ? 1 : 0) - (a.alert ? 1 : 0); });
            list.innerHTML = order.map(function (p) {
                var dot = p.alert ? "is-red" : p.st === "amber" ? "is-amber" : p.st === "grey" ? "is-grey" : "";
                var note = p.alert ? "Heart rate " + Math.round(sp[p.id].hr[sp[p.id].hr.length - 1]) : p.note;
                return '<button type="button" class="cr-row' + (p.alert ? " is-alert" : "") + (p.id === sel ? " is-on" : "") + '" data-id="' + p.id + '" aria-pressed="' + (p.id === sel) + '"><i class="cr-dot ' + dot + '"></i><span><b>' + p.name + "</b><small>" + note + "</small></span></button>";
            }).join("");
            var n = patients.filter(function (p) { return p.alert; }).length;
            ui.q("[data-needs]").textContent = n ? n + " needs you" : "All calm";
            if (animate) each(list.children, function (r) {
                var was = before[r.getAttribute("data-id")];
                if (was == null) return;
                var s = parseFloat(ui.app.style.getPropertyValue("--s")) || 1;
                var dy = (was - r.getBoundingClientRect().top) / s;
                if (!dy) return;
                r.style.transform = "translateY(" + dy + "px)";
                r.classList.remove("cr-flip");
                requestAnimationFrame(function () { requestAnimationFrame(function () { r.classList.add("cr-flip"); r.style.transform = ""; }); });
            });
        }
        ui.q("[data-list]").addEventListener("click", function (e) {
            var r = e.target.closest(".cr-row");
            if (!r) return;
            sel = r.getAttribute("data-id");
            paintList();
            paintPatient();
            api.onSelect && api.onSelect(sel);
        });
        var api = {
            sp: sp, get: get,
            get sel() { return sel; },
            select: function (id) { sel = id; paintList(); paintPatient(); },
            paint: function (animate) { paintList(animate); paintPatient(); },
            vitals: paintVitals,
            push: function (id, k, v) { var a = sp[id][k]; a.push(v); a.shift(); }
        };
        paintList();
        paintPatient();
        return api;
    }

    /* ---------- 1. Calm by default ---------- */
    function calm(el) {
        var ui = stage(el, nurseHTML("13:55"), "Live nurse dashboard on a normal afternoon");
        var pts = ward(), n = nurse(ui, pts);
        var weeks = {};
        function week(p) {
            if (weeks[p.id]) return weeks[p.id];
            var r = rng(p.id + "w"), base = p.v ? p.v.hr : 72, d = [];
            for (var i = 0; i < 168; i++) {
                var hod = i % 24, v = base + 6 * Math.sin((hod - 9) / 24 * Math.PI * 2) + (r() - .5) * 7;
                d.push(p.v || i < 166 ? Math.round(v * 10) / 10 : null);
            }
            return (weeks[p.id] = d);
        }
        ui.q("[data-c-title]").textContent = "Heart rate, last 7 days";
        ui.q("[data-c-note]").textContent = "Shaded: usual range";
        // redraw when the selected patient changes
        var redraw = chart(ui.q("[data-chart]"), function () {
            var p = n.get(n.sel);
            return { ymin: 40, ymax: 120, yl: [60, 90], band: [60, 90], xl: ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"], series: [{ d: week(p) }] };
        });
        n.onSelect = function () { redraw(); };
        // readings tick over quietly while it's on screen
        var live = false;
        onVisible(el, function () { live = true; });
        setInterval(function () {
            if (!live || document.hidden) return;
            pts.forEach(function (p) {
                if (!p.v) return;
                n.push(p.id, "hr", p.v.hr + (Math.random() - .5) * 4);
                n.push(p.id, "spo2", Math.min(99, p.v.spo2 + (Math.random() - .5) * 1.2));
                n.push(p.id, "br", p.v.br + (Math.random() - .5) * 1.6);
            });
            n.vitals();
        }, 2000);
    }

    /* ---------- 2. The alert finds the nurse ---------- */
    function alertDemo(el) {
        var ui = stage(el, nurseHTML("14:00"), "Live nurse dashboard as Margaret's heart rate climbs");
        var T = Timers(), pts, n, hour, state, left;
        var banner = ui.q("[data-banner]");
        ui.q("[data-c-title]").textContent = "Heart rate, last hour";
        ui.q("[data-c-note]").textContent = "Dashed line: her 110 limit";
        function setBanner(cls, html) {
            banner.className = "cr-banner is-on " + cls;
            banner.innerHTML = html;
        }
        var redraw;
        function reset() {
            T.clear();
            pts = ward();
            // Margaret sits mid-list so you can see her jump to the top
            var me = pts.shift();
            pts.splice(3, 0, me);
            var old = ui.q("[data-list]");
            old.replaceWith(old.cloneNode(false)); // drops the last run's click handler
            n = nurse(ui, pts);
            n.select("me");
            var r = rng("hour");
            hour = [];
            for (var i = 0; i < 44; i++) hour.push(75 + (r() - .5) * 6);
            state = "calm";
            banner.className = "cr-banner";
            ui.q("[data-t]").textContent = "14:00";
            if (!redraw) redraw = chart(ui.q("[data-chart]"), function () {
                return { n: 60, ymin: 50, ymax: 140, yl: [60, 110, 130], lims: [110], series: [{ d: hour, cls: state === "calm" ? "" : "is-red" }] };
            });
            redraw();
        }
        function climb() {
            var k = 0;
            T.every(150, function () {
                if (hour.length >= 60) return;
                k++;
                var t = k / 16, v = 77 + 51 * (t * t * (3 - 2 * t)) + (Math.random() - .5) * 2;
                hour.push(v);
                n.push("me", "hr", v);
                if (v > 110 && state === "calm") fire();
                if (state !== "calm") {
                    var cur = ui.q("[data-hr]"), row = ui.q('.cr-row[data-id="me"] small');
                    if (cur) cur.textContent = Math.round(v);
                    if (row && n.get("me").alert) row.textContent = "Heart rate " + Math.round(v);
                }
                n.vitals();
                redraw();
            });
        }
        function fire() {
            state = "alert";
            left = 8;
            n.get("me").alert = true;
            ui.q("[data-t]").textContent = "14:01";
            n.paint(true);
            setBanner("", '<b>Margaret Ellis · heart rate <span data-hr>112</span> bpm</b><span class="cr-bsub">Above her 110 limit</span><span class="cr-count" data-left>Passes to Sarah (supervisor) in 0:08</span>' +
                '<button type="button" class="cr-btn is-light" data-ack>Acknowledge</button><button type="button" class="cr-btn is-ghost" data-esc>Escalate</button>');
            T.every(1000, function () {
                if (state !== "alert") return;
                left--;
                var l = ui.q("[data-left]");
                if (l) l.textContent = "Passes to Sarah (supervisor) in " + mmss(Math.max(0, left));
                if (left <= 0) passed("No response in 8 seconds");
            });
        }
        function ack() {
            state = "ack";
            setBanner("is-calm", '<b>You’re with Margaret</b><span class="cr-bsub">Acknowledged at 14:01 · Sarah has been told</span><span class="cr-count"></span>' +
                '<button type="button" class="cr-btn is-light" data-call>Call Margaret</button><button type="button" class="cr-btn is-ghost" data-resolve>Mark resolved</button>');
        }
        function passed(why) {
            state = "passed";
            setBanner("is-amber", '<b>Passed to Sarah Walsh</b><span class="cr-bsub">' + why + ". She sees everything you’ve seen.</span><span class=\"cr-count\"></span>" +
                '<button type="button" class="cr-btn is-light" data-ack>Take it back</button>');
        }
        function resolve() {
            state = "done";
            var me = n.get("me");
            me.alert = false;
            me.resolved = true;
            me.note = "Resolved 14:03";
            n.paint(true);
            banner.className = "cr-banner";
            ui.toast("Logged to Margaret’s record");
        }
        banner.addEventListener("click", function (e) {
            var b = e.target.closest("button");
            if (!b) return;
            if (b.hasAttribute("data-ack")) ack();
            else if (b.hasAttribute("data-esc")) passed("You passed it on");
            else if (b.hasAttribute("data-resolve")) resolve();
            else if (b.hasAttribute("data-call")) ui.toast("Calling Margaret…");
        });
        reset();
        onVisible(el, function () { T.after(900, climb); });
        replayBtn(el, function () { reset(); T.after(500, climb); });
    }

    /* ---------- 3. The supervisor picks it up ---------- */
    function supervisor(el) {
        var html = chrome("app.carerelay.health/ward-4/supervisor") +
            topbar({ ctx: "Ward 4 · Supervisor", live: "Live · 3 nurses on shift", user: "Sarah Walsh, supervisor · 14:02", av: "SW" }) +
            '<div class="cr-banner" data-banner role="status" aria-live="polite"></div>' +
            '<div class="cr-body is-sup"><div class="cr-card"><div class="cr-card-h">What’s happened so far</div><div class="cr-tl" data-tl></div></div>' +
            '<div class="cr-col"><div class="cr-card"><div class="cr-ph"><span class="cr-av is-lg">ME</span><div><div class="cr-ph-name">Margaret Ellis</div><div class="cr-ph-sub">78 · Heart failure · Priya’s patient</div></div><span class="cr-chip is-red">Heart rate high</span></div></div>' +
            '<div class="cr-vitals" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="cr-vital is-red"><small>Heart rate</small><div class="cr-v"><span>128</span><em>bpm</em></div><span class="cr-lim">Limit 50–110</span></div><div class="cr-vital"><small>Blood oxygen</small><div class="cr-v"><span>95</span><em>%</em></div><span class="cr-lim">Limit 92+</span></div></div>' +
            '<div class="cr-card"><div class="cr-card-h">Notes from Priya’s last check-in</div><div class="cr-note">Mon: oxygen dipped after climbing the stairs. Her daughter visits most afternoons; her number is on file.</div></div></div></div>';
        var ui = stage(el, html, "Live supervisor dashboard when an alert is passed up");
        var T = Timers(), banner = ui.q("[data-banner]"), tl = ui.q("[data-tl]"), state, left;
        function item(cls, title, meta) {
            var d = document.createElement("div");
            d.className = cls;
            d.innerHTML = "<b>" + title + "</b><small>" + meta + "</small>";
            tl.appendChild(d);
            requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add("is-in"); }); });
            return d;
        }
        function setBanner(cls, html) { banner.className = "cr-banner is-on " + cls; banner.innerHTML = html; }
        function reset() {
            T.clear();
            tl.innerHTML = "";
            banner.className = "cr-banner";
            state = "idle";
        }
        function run() {
            state = "open";
            left = 8;
            setBanner("is-amber", '<b>Passed to you: Margaret Ellis</b><span class="cr-bsub">Priya didn’t respond within 8 seconds</span><span class="cr-count" data-left>Goes to Dr Osei in 0:08</span>' +
                '<button type="button" class="cr-btn is-light" data-take>I’ll take it</button><button type="button" class="cr-btn is-ghost" data-doc>Pass to doctor</button>');
            var steps = [
                ["is-red", "Heart rate went to 128 bpm", "14:01:52 · above her 110 limit"],
                ["", "Alert sent to Priya Shah", "14:01:52 · on a call with another patient"],
                ["", "No response after 8 seconds", "14:02:00 · nothing tried yet"],
                ["is-amber", "Passed to you", '14:02:00 · goes to Dr Osei in <span data-left2>0:08</span> if no one takes it']
            ];
            steps.forEach(function (s, i) { T.after(250 + i * 380, function () { item(s[0], s[1], s[2]); }); });
            T.after(1700, function () {
                T.every(1000, function () {
                    if (state !== "open") return;
                    left--;
                    var a = ui.q("[data-left]"), b = ui.q("[data-left2]");
                    if (a) a.textContent = "Goes to Dr Osei in " + mmss(Math.max(0, left));
                    if (b) b.textContent = mmss(Math.max(0, left));
                    if (left <= 0) toDoctor("Nobody took it in time");
                });
            });
        }
        function take() {
            state = "taken";
            item("is-green", "Sarah took it", "14:02:0" + (8 - Math.max(0, left)) + " · Priya and Dr Osei have been told");
            setBanner("is-ok", '<b>You’ve got Margaret</b><span class="cr-bsub">Priya and Dr Osei can see you’re on it</span><span class="cr-count"></span>' +
                '<button type="button" class="cr-btn is-light" data-call>Call her daughter</button><button type="button" class="cr-btn is-ghost" data-resolve>Mark resolved</button>');
        }
        function toDoctor(why) {
            state = "doctor";
            item("is-red", "Passed to Dr Osei", "14:02:08 · " + why);
            setBanner("is-calm", '<b>Dr Osei has it now</b><span class="cr-bsub">You can still help: she can see you were alerted</span><span class="cr-count"></span><button type="button" class="cr-btn is-light" data-take>I’ll take it after all</button>');
        }
        banner.addEventListener("click", function (e) {
            var b = e.target.closest("button");
            if (!b) return;
            if (b.hasAttribute("data-take")) take();
            else if (b.hasAttribute("data-doc")) toDoctor("Sarah passed it on");
            else if (b.hasAttribute("data-call")) ui.toast("Calling her daughter…");
            else if (b.hasAttribute("data-resolve")) {
                state = "done";
                item("is-green", "Resolved", "14:06 · heart rate settling at 96");
                banner.className = "cr-banner";
                ui.toast("Logged to Margaret’s record");
            }
        });
        reset();
        onVisible(el, function () { T.after(500, run); });
        replayBtn(el, function () { reset(); T.after(300, run); });
    }

    /* ---------- 4. The doctor moves her limit ---------- */
    function limit(el) {
        // a week of her heart rate, hourly, with four bumps
        var r = rng("margaret-week"), wk = [];
        for (var i = 0; i < 168; i++) wk.push(94 + 5 * Math.sin((i % 24 - 10) / 24 * Math.PI * 2) + (r() - .5) * 6);
        [[30, 113], [75, 112], [118, 119], [150, 107]].forEach(function (b) {
            var lift = b[1] - wk[b[0]];
            for (var j = -5; j <= 5; j++) {
                var k = b[0] + j;
                if (k >= 0 && k < 168) wk[k] += lift * Math.exp(-(j * j) / 5);
            }
        });
        var ox = [];
        for (i = 0; i < 168; i++) ox.push(96.4 + (r() - .5) * 1.6 - (Math.abs(i - 60) < 4 ? 3.2 * (1 - Math.abs(i - 60) / 4) : 0));
        var saved = 110, lim = 110, view = "7d";
        function episodes(l) {
            var idx = [];
            for (var k = 0; k < wk.length; k++) if (wk[k] > l && (k === 0 || wk[k - 1] <= l)) idx.push(k);
            return idx;
        }
        var html = chrome("app.carerelay.health/patients/margaret-ellis") +
            topbar({ ctx: "Patients / Margaret Ellis", live: "Updated 4s ago", user: "Dr Amara Osei", av: "AO" }) +
            '<div class="cr-body is-doc"><div class="cr-col">' +
            '<div style="display:flex;align-items:center;gap:12px"><div><div class="cr-ph-name">Margaret Ellis</div><div class="cr-ph-sub">78 · Heart failure, type 2 diabetes</div></div>' +
            '<span class="cr-seg" role="group" aria-label="Time range" style="margin-left:auto"><button type="button" data-view="24h" aria-pressed="false">24 hours</button><button type="button" data-view="7d" aria-pressed="true">7 days</button></span></div>' +
            '<div class="cr-card cr-grow" style="display:flex;flex-direction:column"><div class="cr-card-h">Heart rate<small>Drag the red line to move her limit</small></div><div class="cr-grow" data-hr style="touch-action:none"></div></div>' +
            '<div class="cr-card" style="height:150px;display:flex;flex-direction:column"><div class="cr-card-h">Blood oxygen<small>Dashed line: 92% limit</small></div><div class="cr-grow" data-ox></div></div>' +
            '</div><div class="cr-card"><div class="cr-card-h">Change heart rate limit</div>' +
            '<div class="cr-range-head"><small>Alert above</small></div><div class="cr-big"><span data-val>110</span><em>bpm</em></div>' +
            '<input type="range" min="95" max="135" step="1" value="110" data-range aria-label="Heart rate limit in beats per minute">' +
            '<div class="cr-scale"><span>95</span><span>135</span></div>' +
            '<div class="cr-effect" data-effect aria-live="polite"></div>' +
            '<label class="cr-lbl" for="cr-reason">Reason (saved to her record)</label><input class="cr-input" id="cr-reason" data-reason value="Resting rate higher since new medication" autocomplete="off">' +
            '<button type="button" class="cr-btn is-wide" data-save style="margin-top:14px" disabled>Save limit</button><div class="cr-saved" data-saved>Saved</div></div></div>';
        var ui = stage(el, html, "Live patient page where the doctor changes a heart rate limit");
        function slice(a) { return view === "7d" ? a : a.slice(144); }
        var drawHR = chart(ui.q("[data-hr]"), function () {
            var d = slice(wk), off = view === "7d" ? 0 : 144;
            var dots = episodes(lim).filter(function (k) { return k >= off; }).map(function (k) { return k - off; });
            return { ymin: 70, ymax: 130, yl: [80, 100, 120], xl: view === "7d" ? ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"] : ["00:00", "06:00", "12:00", "18:00"], lims: [lim], drag: lim, dots: dots, series: [{ d: d }] };
        }, function (v) { set(Math.round(v)); });
        var drawOX = chart(ui.q("[data-ox]"), function () {
            return { ymin: 88, ymax: 100, yl: [92, 96], lims: [92], series: [{ d: slice(ox) }] };
        });
        function set(v) {
            lim = Math.max(95, Math.min(135, v));
            ui.q("[data-range]").value = lim;
            ui.q("[data-val]").textContent = lim;
            var now = episodes(saved).length, then = episodes(lim).length, diff = now - then;
            var e = "At <b>" + lim + "</b>, she’d have had <b>" + then + "</b> alert" + (then === 1 ? "" : "s") + " this week.";
            if (lim !== saved) e += diff > 0 ? ' <span class="is-down">' + diff + " fewer than at " + saved + ".</span>" : diff < 0 ? ' <span class="is-up">' + (-diff) + " more than at " + saved + ".</span>" : " The same as at " + saved + ".";
            ui.q("[data-effect]").innerHTML = e;
            ui.q("[data-save]").disabled = lim === saved;
            ui.q("[data-saved]").classList.remove("is-on");
            drawHR();
        }
        ui.q("[data-range]").addEventListener("input", function (e) { set(+e.target.value); });
        each(ui.qa("[data-view]"), function (b) {
            b.addEventListener("click", function () {
                view = b.getAttribute("data-view");
                each(ui.qa("[data-view]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
                drawHR();
                drawOX();
            });
        });
        ui.q("[data-save]").addEventListener("click", function () {
            saved = lim;
            set(lim);
            var s = ui.q("[data-saved]");
            s.textContent = "Saved to her record · " + saved + " bpm · “" + (ui.q("[data-reason]").value.trim() || "No reason given") + "”";
            s.classList.add("is-on");
            ui.toast("Limit saved. The nurses will see it straight away.");
        });
        set(110);
    }

    /* ---------- 5. The doctor's whole picture ---------- */
    function overview(el) {
        var rows = [
            { n: "Margaret Ellis", w: 4, hr: "128 bpm", st: ["is-red", "With Priya"], alert: true, lim: [50, 110, 92, 35, 38] },
            { n: "Ade Bello", w: 2, hr: "74 bpm", st: ["is-red", "Passed to you"], alert: true, lim: [45, 100, 92, 35, 38] },
            { n: "James Okoro", w: 4, hr: "71 bpm", st: ["", "Normal"], lim: [50, 110, 88, 35, 38] },
            { n: "Rita Chen", w: 4, hr: "88 bpm", st: ["is-amber", "Low battery"], lim: [55, 115, 92, 35, 38] },
            { n: "Sam Price", w: 1, hr: "66 bpm", st: ["", "Normal"], lim: [45, 105, 93, 35, 38] },
            { n: "Nina Kaur", w: 1, hr: "79 bpm", st: ["", "Normal"], lim: [50, 110, 92, 35, 38] },
            { n: "Tom Murphy", w: 4, hr: "75 bpm", st: ["", "Normal"], lim: [50, 120, 92, 35, 38] },
            { n: "Kofi Brown", w: 2, hr: "81 bpm", st: ["", "Normal"], lim: [50, 110, 88, 35, 38] },
            { n: "Leila Haddad", w: 4, hr: "—", st: ["is-grey", "Offline 2 h"], lim: [50, 110, 92, 35, 38] }
        ];
        var html = chrome("app.carerelay.health/overview") +
            topbar({ tabs: ["Overview", "Patients", "Settings"], live: "Live · 4 wards", user: "Dr Amara Osei · 14:02", av: "AO" }) +
            '<div class="cr-body is-doc" style="grid-template-rows:auto minmax(0,1fr)">' +
            '<div class="cr-stats" style="grid-column:1/-1"><div class="cr-stat"><small>Monitored</small><b>34</b></div>' +
            '<button type="button" class="cr-stat is-red" data-alerts aria-pressed="false"><small>Active alerts · tap to filter</small><b>2</b></button>' +
            '<div class="cr-stat"><small>Passed up to you</small><b>1</b></div><div class="cr-stat"><small>Avg time to respond</small><b>5.8<em>s</em></b></div></div>' +
            '<div class="cr-card" style="display:flex;flex-direction:column;min-height:0"><div class="cr-card-h"><span>Patients · <span data-scope>all wards</span></span>' +
            '<span class="cr-seg" role="group" aria-label="Ward">' + ["All", "Ward 1", "Ward 2", "Ward 4"].map(function (t, i) { return '<button type="button" data-ward="' + (i ? t.slice(5) : "") + '" aria-pressed="' + !i + '">' + t + "</button>"; }).join("") + "</span></div>" +
            '<div class="cr-scroll cr-grow"><table class="cr-table"><thead><tr><th>Patient</th><th>Ward</th><th>Heart rate</th><th>Status</th></tr></thead><tbody data-rows></tbody></table></div></div>' +
            '<div class="cr-card"><div class="cr-card-h"><span>Limits · <span data-who></span></span></div><div class="cr-ph-sub" style="margin:-4px 0 14px">Alerts fire when a reading goes past these.</div>' +
            '<div class="cr-field"><span class="cr-lbl">Heart rate (bpm)</span><div class="cr-pair"><input class="cr-input" data-l="0" inputmode="numeric" aria-label="Heart rate low"> to <input class="cr-input" data-l="1" inputmode="numeric" aria-label="Heart rate high"></div></div>' +
            '<div class="cr-field"><span class="cr-lbl">Blood oxygen (%)</span><div class="cr-pair"><input class="cr-input" data-l="2" inputmode="numeric" aria-label="Blood oxygen minimum"><span>or more</span></div></div>' +
            '<div class="cr-field"><span class="cr-lbl">Temperature (°C)</span><div class="cr-pair"><input class="cr-input" data-l="3" inputmode="decimal" aria-label="Temperature low"> to <input class="cr-input" data-l="4" inputmode="decimal" aria-label="Temperature high"></div></div>' +
            '<button type="button" class="cr-btn is-wide" data-save style="margin-top:18px" disabled>Save limits</button></div></div>';
        var ui = stage(el, html, "Live doctor overview across every ward");
        var sel = 0, ward = "", alertsOnly = false;
        function paintRows() {
            ui.q("[data-rows]").innerHTML = rows.map(function (r, i) {
                if ((ward && String(r.w) !== ward) || (alertsOnly && !r.alert)) return "";
                var dot = r.st[0] === "is-red" ? "is-red" : r.st[0] === "is-amber" ? "is-amber" : r.st[0] === "is-grey" ? "is-grey" : "";
                return '<tr class="' + (r.alert ? "is-alert " : "") + (i === sel ? "is-on" : "") + '" data-i="' + i + '" tabindex="0"><td><span class="cr-pname"><i class="cr-dot ' + dot + '" style="width:8px;height:8px;border-radius:50%;background:' + (dot ? "" : "var(--cr-green)") + '"></i>' + r.n + "</span></td><td>Ward " + r.w + '</td><td style="' + (r.alert && r.hr !== "74 bpm" ? "color:var(--cr-red)" : "") + '">' + r.hr + '</td><td><span class="cr-tag ' + r.st[0] + '">' + r.st[1] + "</span></td></tr>";
            }).join("");
            each(ui.qa(".cr-table .cr-dot"), function (d) {
                if (d.classList.contains("is-red")) d.style.background = "var(--cr-red)";
                if (d.classList.contains("is-amber")) d.style.background = "var(--cr-amber)";
                if (d.classList.contains("is-grey")) d.style.background = "#c3c8d0";
            });
            ui.q("[data-scope]").textContent = alertsOnly ? "active alerts" : ward ? "ward " + ward : "all wards";
        }
        function paintLimits() {
            var r = rows[sel];
            ui.q("[data-who]").textContent = r.n;
            each(ui.qa("[data-l]"), function (inp) { inp.value = r.lim[+inp.getAttribute("data-l")]; });
            ui.q("[data-save]").disabled = true;
        }
        function pick(i) { sel = i; paintRows(); paintLimits(); }
        ui.q("[data-rows]").addEventListener("click", function (e) { var tr = e.target.closest("tr"); if (tr) pick(+tr.getAttribute("data-i")); });
        ui.q("[data-rows]").addEventListener("keydown", function (e) { var tr = e.target.closest("tr"); if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(+tr.getAttribute("data-i")); } });
        each(ui.qa("[data-ward]"), function (b) {
            b.addEventListener("click", function () {
                ward = b.getAttribute("data-ward");
                each(ui.qa("[data-ward]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
                paintRows();
            });
        });
        ui.q("[data-alerts]").addEventListener("click", function (e) {
            alertsOnly = !alertsOnly;
            e.currentTarget.setAttribute("aria-pressed", String(alertsOnly));
            paintRows();
        });
        each(ui.qa("[data-l]"), function (inp) {
            inp.addEventListener("input", function () {
                var r = rows[sel];
                ui.q("[data-save]").disabled = Array.prototype.every.call(ui.qa("[data-l]"), function (x) { return x.value === String(r.lim[+x.getAttribute("data-l")]); });
            });
        });
        ui.q("[data-save]").addEventListener("click", function () {
            var r = rows[sel];
            each(ui.qa("[data-l]"), function (x) { var v = parseFloat(x.value); if (!isNaN(v)) r.lim[+x.getAttribute("data-l")] = v; });
            paintLimits();
            ui.toast("Limits saved for " + r.n);
        });
        pick(0);
    }

    /* ---------- 6. SOS on a desk and on a phone, kept in sync ---------- */
    function sos(pair) {
        var C = 2 * Math.PI * 58;
        function screenHTML() {
            return '<div class="cr-sos" data-sos><span class="cr-sos-tag" data-tag></span><div class="cr-sos-name" data-name></div><div class="cr-sos-sub" data-sub></div>' +
                '<div class="cr-ring" data-ring><svg viewBox="0 0 132 132" aria-hidden="true"><circle class="bg" cx="66" cy="66" r="58"/><circle class="fg" cx="66" cy="66" r="58" stroke-dasharray="' + C.toFixed(1) + '"/></svg><div><b data-sec>0:08</b><small>then to Sarah</small></div></div>' +
                '<button type="button" class="cr-btn is-light" data-main></button><div class="cr-sos-links" data-links></div></div>';
        }
        var desk = stage(pair.querySelector("[data-cr-desk]"), chrome("app.carerelay.health/ward-4") + screenHTML(), "Live SOS screen on a desktop");
        var phoneEl = pair.querySelector("[data-cr-phone]");
        phoneEl.innerHTML = '<div class="cr-app" role="group" aria-label="Live SOS screen on a phone">' + screenHTML() + '<div class="cr-toast" role="status" aria-live="polite"></div></div>';
        var phone = { app: phoneEl.firstChild, toast: toaster(phoneEl.firstChild) };
        var views = [desk, phone], T = Timers(), state, left;
        var S = {
            count: { cls: "", tag: "SOS · pressed 14:06", name: "James Okoro needs help", sub: "82 · lives alone · 3 Harbour Court, flat 12, Bristol BS1 4QT", main: "I’m responding", links: ["Call James", "Call 999", "Pass to Sarah now"], ring: true },
            resp: { cls: "is-ok", tag: "You’re responding · 14:06", name: "You’re on it", sub: "Sarah has been told. James can see help is coming.", main: "Mark resolved", links: ["Call James", "Call 999", "Hand to Sarah"] },
            passed: { cls: "is-amber", tag: "Passed to Sarah · 14:06", name: "Sarah Walsh has it", sub: "Nobody responded in 8 seconds. She sees that you were alerted.", main: "I can take it", links: ["Call James"] },
            done: { cls: "is-done", tag: "Resolved · 14:09", name: "James is OK", sub: "A fall in the kitchen, no injury. Logged to his record.", main: "Replay", links: [] }
        };
        function render() {
            var s = S[state];
            views.forEach(function (v) {
                var root = v.app.querySelector("[data-sos]");
                root.className = "cr-sos " + s.cls;
                root.querySelector("[data-tag]").textContent = s.tag;
                root.querySelector("[data-name]").textContent = s.name;
                root.querySelector("[data-sub]").textContent = s.sub;
                root.querySelector("[data-ring]").hidden = !s.ring;
                root.querySelector("[data-main]").textContent = s.main;
                root.querySelector("[data-links]").innerHTML = s.links.map(function (l) { return '<button type="button" data-link>' + l + "</button>"; }).join("");
            });
            ring();
        }
        function ring() {
            views.forEach(function (v) {
                v.app.querySelector("[data-sec]").textContent = mmss(Math.max(0, left));
                v.app.querySelector(".fg").style.strokeDashoffset = (C * (1 - Math.max(0, left) / 8)).toFixed(1);
            });
        }
        function start() {
            T.clear();
            state = "count";
            left = 8;
            render();
            T.every(1000, function () {
                if (state !== "count") return;
                left--;
                ring();
                if (left <= 0) { state = "passed"; render(); }
            });
        }
        views.forEach(function (v) {
            v.app.addEventListener("click", function (e) {
                var b = e.target.closest("button");
                if (!b) return;
                if (b.hasAttribute("data-main")) {
                    if (state === "count" || state === "passed") state = "resp";
                    else if (state === "resp") state = "done";
                    else if (state === "done") { start(); return; }
                    render();
                } else if (b.hasAttribute("data-link")) {
                    var t = b.textContent;
                    if (/Sarah/.test(t)) { state = "passed"; render(); }
                    else v.toast(t.replace("Call", "Calling") + "…");
                }
            });
        });
        left = 8;
        state = "count";
        render();
        onVisible(pair, start);
        replayBtn(pair, start);
    }

    /* ---------- boot ---------- */
    var builders = { calm: calm, alert: alertDemo, supervisor: supervisor, limit: limit, overview: overview };
    each(document.querySelectorAll(".cr-stage[data-cr]"), function (el) {
        var fn = builders[el.getAttribute("data-cr")];
        if (fn) fn(el);
    });
    each(document.querySelectorAll("[data-cr-sos]"), sos);
})();
