// themes.js - loaded AFTER app.js.
// 15 Home designs x 5 versions + 10 History/Balance designs, saved per user in users.theme_code.
// theme_code = "home-version-history", e.g. "4-12-15"
//   home 1..15 | version 10 Auto, 11 Day, 12 Night, 13 Ocean, 14 Sunset | history 10..19
(function () {
    "use strict";
    const DEFAULT_CODE = "1-10-10", LS_CODE = "att_theme";
    const uid = () => { try { return (JSON.parse(localStorage.getItem("auth_user") || "{}").id) || "u"; } catch (e) { return "u"; } };
    const pendKey = () => "att_theme_pending_" + uid();

    // ---------- colour helpers ----------
    const hex = h => { h = h.replace("#", ""); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
    const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t).toString(16).padStart(2, "0")).join(""); };
    const lum = h => { const [r, g, b] = hex(h).map(v => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const onCol = h => lum(h) > 0.6 ? "#111111" : "#ffffff";

    // ---------- the 15 Home designs ----------
    // P(accent, dayBg, daySurface, dayText, nightBg, nightSurface, nightText)
    const P = (ac, bg, sf, tx, nbg, nsf, ntx) => ({
        day: { bg, sf, sf2: mix(sf, bg, .5), tx, mu: mix(tx, bg, .45), bd: mix(tx, bg, .84), ac },
        night: { bg: nbg, sf: nsf, sf2: mix(nsf, nbg, .5), tx: ntx, mu: mix(ntx, nbg, .45), bd: mix(ntx, nbg, .82), ac: mix(ac, "#ffffff", .25) }
    });
    const HOMES = [
        { n: "Gradient Hero", r: 20, f: "'Segoe UI',Roboto,sans-serif", ...P("#667eea", "#eef0fb", "#ffffff", "#232850", "#0b0d1f", "#161a36", "#e6e8ff") },
        { n: "Round Punch", r: 24, f: "'Segoe UI',Roboto,sans-serif", ...P("#00897b", "#e8f5f3", "#ffffff", "#0d3b35", "#061a18", "#0e2a27", "#dff5f2") },
        { n: "Dark Neon", r: 18, f: "'Segoe UI',Roboto,sans-serif", ...P("#7c4dff", "#12142b", "#1b1f40", "#eaeaff", "#0a0b1a", "#14172f", "#eaeaff") },
        { n: "Minimal", r: 6, f: "'Helvetica Neue',Arial,sans-serif", ...P("#111111", "#ffffff", "#ffffff", "#111111", "#000000", "#0d0d0d", "#f2f2f2") },
        { n: "Big Tiles", r: 16, f: "'Segoe UI',Roboto,sans-serif", ...P("#ef6c00", "#fdf1e6", "#ffffff", "#3b2008", "#17100a", "#241810", "#fbeadb") },
        { n: "Timeline", r: 12, f: "'Segoe UI',Roboto,sans-serif", ...P("#3949ab", "#eceef8", "#ffffff", "#1c2350", "#0a0d1f", "#141a38", "#e3e6fb") },
        { n: "Glass", r: 22, f: "'Segoe UI',Roboto,sans-serif", glass: 1, ...P("#00acc1", "#c9f1f5", "rgba(255,255,255,.55)", "#06343b", "#071c24", "rgba(255,255,255,.1)", "#e0fbff") },
        { n: "Warm Split", r: 26, f: "'Segoe UI',Roboto,sans-serif", ...P("#f57c00", "#fff4e6", "#ffffff", "#3d2200", "#1a1108", "#271a0d", "#ffecd2") },
        { n: "Leave First", r: 14, f: "'Segoe UI',Roboto,sans-serif", ...P("#6a1b9a", "#f4ecf9", "#ffffff", "#2a0f3c", "#130a1a", "#1f1229", "#f0e3fa") },
        { n: "Week Strip", r: 16, f: "'Segoe UI',Roboto,sans-serif", ...P("#0288d1", "#e8f3fb", "#ffffff", "#0b2e44", "#07131c", "#0f2230", "#dff1fc") },
        { n: "Tall Bars", r: 10, f: "'Segoe UI',Roboto,sans-serif", ...P("#2e7d32", "#ecf5ec", "#ffffff", "#10301a", "#08130b", "#10231a", "#e0f5e3") },
        { n: "Bank Style", r: 14, f: "'Segoe UI',Roboto,sans-serif", ...P("#166534", "#eef4ef", "#ffffff", "#10261a", "#07120c", "#0f2418", "#e3f4e8") },
        { n: "Soft Bubble", r: 30, f: "'Trebuchet MS','Segoe UI',sans-serif", ...P("#d81b60", "#fdeef4", "#ffffff", "#47122a", "#1c0a12", "#2b1220", "#fde3ee") },
        { n: "Receipt", r: 0, f: "'Courier New',ui-monospace,monospace", mono: 1, ...P("#000000", "#ffffff", "#ffffff", "#000000", "#000000", "#000000", "#ffffff") },
        { n: "Compact Pills", r: 999, f: "'Segoe UI',Roboto,sans-serif", ...P("#455a64", "#eceff1", "#ffffff", "#1c2a30", "#0c1215", "#141d21", "#e3eaed") }
    ];
    const VERSIONS = [
        { id: 10, n: "Auto" }, { id: 11, n: "Day" }, { id: 12, n: "Night" },
        { id: 13, n: "Ocean", ac: "#1e88e5" }, { id: 14, n: "Sunset", ac: "#f4511e" }
    ];
    const HISTS = [
        { id: 10, n: "Classic list" }, { id: 11, n: "Cards" }, { id: 12, n: "Ledger" }, { id: 13, n: "Timeline" }, { id: 14, n: "Minimal lines" },
        { id: 15, n: "Colour rows" }, { id: 16, n: "Solid calendar" }, { id: 17, n: "Dot calendar" }, { id: 18, n: "Balance tiles" }, { id: 19, n: "Receipt" }
    ];

    // ---------- code ----------
    function parse(code) {
        const m = /^(\d{1,2})-(\d{2})-(\d{2})$/.exec(String(code || ""));
        if (m) { const h = +m[1], v = +m[2], s = +m[3]; if (h >= 1 && h <= 15 && v >= 10 && v <= 14 && s >= 10 && s <= 19) return { h, v, s }; }
        return { h: 1, v: 10, s: 10 };
    }
    const make = x => x.h + "-" + x.v + "-" + x.s;
    const valid = c => /^\d{1,2}-\d{2}-\d{2}$/.test(c || "") && make(parse(c)) === c;
    const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

    function resolve(x) {
        const d = HOMES[x.h - 1];
        let tok, dark = false;
        if (x.v === 10) { dark = !!(mq && mq.matches); tok = dark ? d.night : d.day; }
        else if (x.v === 11) tok = d.day;
        else if (x.v === 12) { tok = d.night; dark = true; }
        else {
            const ac = VERSIONS[x.v - 10].ac;
            const bgTint = x.v === 13 ? "#e3f0fc" : "#fde9e2";
            tok = Object.assign({}, d.day, { ac });
            if (!d.mono) { tok.bg = mix(bgTint, d.day.bg, .35); }
        }
        return { d, tok, dark };
    }

    // ---------- CSS ----------
    function css() {
        const B = "html body.th ";
        const ST = { present: "#4caf50", absent: "#f44336", leave: "#ff9800", travel: "#009688", holiday: "#9e9e9e", holidaywork: "#8e24aa", off: "#607d8b", inprogress: "#2196f3", adjustment: "#9c27b0", pending: "#bbb", none: "#bbb", future: "#ccc" };
        const stVars = Object.keys(ST).map(k => `${B}.history-item.st-${k},${B}.cal-cell.st-${k}{--st:${ST[k]}}`).join("\n");
        return `
${stVars}
${B}{background:var(--t-bg) !important;background-attachment:fixed !important;color:var(--t-tx);font-family:var(--t-f)}
${B}#appScreen{background:var(--t-sf) !important;color:var(--t-tx);border-radius:var(--t-r) !important}
${B}.nav-tabs{background:var(--t-sf) !important;border-color:var(--t-bd) !important}
${B}.tab-btn{color:var(--t-mu) !important;background:transparent !important}
${B}.tab-btn.active{background:var(--t-ac) !important;color:var(--t-on) !important}
${B}h2,${B}h3,${B}.ms-title,${B}.hi-date b,${B}.hi-title{color:var(--t-tx) !important}
${B}.home-top-bar{background:var(--t-hero) !important;box-shadow:var(--t-sh) !important;border-radius:var(--t-r) !important}
${B}.home-top-bar .home-time{color:var(--t-heroon) !important}
${B}.home-top-bar .home-time-period,${B}.home-top-bar .home-date{color:var(--t-heroon) !important;opacity:.85}
${B}.check-card{border-radius:var(--t-r) !important;box-shadow:var(--t-sh) !important}
${B}.check-card.check-in{background:linear-gradient(145deg,#43a047,#2e7d32) !important}
${B}.check-card.check-out{background:linear-gradient(145deg,#ef5350,#c62828) !important}
${B}.leave-btn{border-radius:calc(var(--t-r) * .7) !important}
${B}.entry-options-section,${B}.alarm-section,${B}.history-filters,${B}.month-summary,${B}.cal-day-detail,${B}.balance-card,${B}.history-item,${B}.card,${B}.settings-section,${B}.alarm-status{background:var(--t-sf2) !important;color:var(--t-tx) !important;border-color:var(--t-bd) !important}
${B}.entry-options-section,${B}.alarm-section,${B}.history-filters,${B}.month-summary,${B}.balance-card,${B}.cal-day-detail{border-radius:calc(var(--t-r) * .8) !important}
${B}.balance-label,${B}.balance-unit,${B}.balance-note,${B}.hi-date small,${B}.last-sync,${B}.mark-today-label{color:var(--t-mu) !important}
${B}.balance-value{color:var(--t-ac) !important}
${B}.hi-date span{color:var(--t-ac) !important}
${B}input,${B}select,${B}textarea{background:var(--t-sf) !important;color:var(--t-tx) !important;border-color:var(--t-bd) !important}
${B}.sync-btn{border-radius:calc(var(--t-r) * .7) !important}
${B}.filter-btn{border-radius:999px !important}
${B}.filter-btn.active,${B}.apply-range-btn{background:var(--t-ac) !important;color:var(--t-on) !important;border-color:var(--t-ac) !important}
${B}.month-label{color:var(--t-tx) !important}
${B}:is(.entry-options-header,.alarm-section summary,.collapsible-header){background:transparent !important;color:var(--t-tx) !important}
${B}.entry-options-title{color:var(--t-ac) !important}
${B}.alarm-section label,${B}.alarm-time-row label{color:var(--t-mu) !important}

/* ===== HOME DESIGNS ===== */
/* 1 Gradient Hero: base look */
/* 2 Round punch */
${B}[data-x]{}
body.th[data-home="2"] .home-top-bar{background:transparent !important;box-shadow:none !important;text-align:center;padding:6px 52px}
html body.th[data-home="2"] .home-top-bar .home-time,html body.th[data-home="2"] .home-top-bar .home-time-period,html body.th[data-home="2"] .home-top-bar .home-date{color:var(--t-tx) !important}
body.th[data-home="2"] .check-cards{display:grid;grid-template-columns:1fr 1fr;gap:14px}
body.th[data-home="2"] .check-card{aspect-ratio:1/1;border-radius:50% !important;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0}
/* 3 Dark neon */
html body.th[data-home="3"] .check-card.check-in,html body.th[data-home="3"] .check-card.check-out{background:transparent !important;border:2px solid #2ee66a;box-shadow:0 0 22px #2ee66a77 !important;color:#2ee66a}
html body.th[data-home="3"] .check-card.check-out{border-color:#ff4d6d;box-shadow:0 0 22px #ff4d6d77 !important;color:#ff4d6d}
body.th[data-home="3"] .check-card *{color:inherit !important}
body.th[data-home="3"] .home-top-bar{background:var(--t-sf2) !important;border:1px solid var(--t-ac)}
body.th[data-home="3"] .leave-btn{background:transparent !important;border:1.5px solid currentColor;box-shadow:none !important}
/* 4 Minimal */
body.th[data-home="4"] .home-top-bar{background:transparent !important;box-shadow:none !important;border-bottom:1px solid var(--t-bd);border-radius:0 !important}
html body.th[data-home="4"] .home-top-bar .home-time,html body.th[data-home="4"] .home-top-bar .home-time-period,html body.th[data-home="4"] .home-top-bar .home-date{color:var(--t-tx) !important}
html body.th[data-home="4"] .check-card.check-in,html body.th[data-home="4"] .check-card.check-out{background:var(--t-sf) !important;border:1px solid var(--t-tx);box-shadow:none !important}
body.th[data-home="4"] .check-card *{color:var(--t-tx) !important}
body.th[data-home="4"] .leave-btn{background:transparent !important;color:var(--t-tx) !important;border:1px solid var(--t-bd);box-shadow:none !important}
/* 5 Big tiles */
body.th[data-home="5"] .check-card{padding:12px 6px}
body.th[data-home="5"] .check-card .check-time{font-size:24px !important}
body.th[data-home="5"] .leave-grid{grid-template-columns:1fr 1fr !important;gap:10px !important}
body.th[data-home="5"] .leave-grid .leave-btn{padding:26px 6px !important;font-size:14px !important}
/* 6 Timeline */
body.th[data-home="6"] .check-cards{display:grid;grid-template-columns:1fr;gap:10px;border-left:3px solid var(--t-bd);padding-left:14px;margin-left:6px}
body.th[data-home="6"] .check-card{display:flex;flex-direction:row-reverse;justify-content:space-between;align-items:center;padding:14px 18px;position:relative}
body.th[data-home="6"] .check-card::before{content:"";position:absolute;left:-25px;top:calc(50% - 7px);width:14px;height:14px;border-radius:50%;background:var(--t-ac);border:3px solid var(--t-sf)}
/* 7 Glass */
body.th[data-home="7"]{background:linear-gradient(160deg,var(--t-bg),var(--t-ac)) !important}
body.th[data-home="7"] #appScreen{background:transparent !important}
body.th[data-home="7"] :is(.entry-options-section,.alarm-section,.nav-tabs,.history-item,.balance-card,.month-summary,.history-filters){background:rgba(255,255,255,.28) !important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.5) !important}
body.th[data-home="7"] .check-card{backdrop-filter:blur(8px);opacity:.96}
/* 8 Warm split */
body.th[data-home="8"] .home-top-bar{border-radius:0 0 36px 36px !important;margin:-14px -14px 0;padding:30px 58px 46px 22px}
body.th[data-home="8"] .home-time{font-size:54px !important;font-weight:300}
body.th[data-home="8"] .check-cards{margin-top:-30px;position:relative;z-index:2}
/* 9 Leave first */
body.th[data-home="9"] #homeTab.active{display:flex;flex-direction:column}
body.th[data-home="9"] .home-top-bar{order:0}body.th[data-home="9"] .today-status-line{order:1}
body.th[data-home="9"] .mark-today-label{order:2}body.th[data-home="9"] .leave-grid{order:3}
body.th[data-home="9"] .check-cards{order:4;margin-top:6px}body.th[data-home="9"] .entry-options-section{order:5}
body.th[data-home="9"] .sync-buttons{order:6}body.th[data-home="9"] .last-sync{order:7}body.th[data-home="9"] .alarm-section{order:8}
/* 10 Week strip */
#thWeek{display:none}
body.th[data-home="10"] #thWeek{display:flex;gap:5px;margin:0 0 12px}
#thWeek div{flex:1;text-align:center;background:var(--t-sf2);border:1px solid var(--t-bd);border-radius:12px;padding:6px 0;font-size:10px;color:var(--t-mu)}
#thWeek div b{display:block;font-size:15px;color:var(--t-tx)}
#thWeek div.on{background:var(--t-ac);border-color:var(--t-ac);color:var(--t-on)}#thWeek div.on b{color:var(--t-on)}
body.th[data-home="10"] .home-top-bar{padding:10px 58px 10px 16px}
/* 11 Tall bars */
body.th[data-home="11"] .check-cards{display:grid;grid-template-columns:1fr;gap:10px}
body.th[data-home="11"] .check-card{display:flex;flex-direction:row;justify-content:space-between;align-items:center;padding:24px 22px}
body.th[data-home="11"] .check-card .check-time{font-size:34px !important}
/* 12 Bank */
body.th[data-home="12"] .home-top-bar{background:var(--t-sf2) !important;border:1px solid var(--t-bd);border-left:6px solid var(--t-ac);box-shadow:none !important}
html body.th[data-home="12"] .home-top-bar .home-time,html body.th[data-home="12"] .home-top-bar .home-time-period,html body.th[data-home="12"] .home-top-bar .home-date{color:var(--t-tx) !important}
body.th[data-home="12"] .leave-grid{grid-template-columns:1fr 1fr !important}
body.th[data-home="12"] .leave-btn{text-align:left;padding:14px 12px !important;box-shadow:none !important}
/* 13 Soft bubble */
body.th[data-home="13"] .check-cards,body.th[data-home="13"] .leave-grid{gap:14px !important}
body.th[data-home="13"] .check-card,body.th[data-home="13"] .leave-btn{box-shadow:0 10px 26px rgba(0,0,0,.14) !important}
body.th[data-home="13"] .home-top-bar{padding:24px 58px 24px 24px}
/* 14 Receipt */
body.th[data-home="14"] *{border-radius:0 !important;box-shadow:none !important;text-shadow:none !important}
body.th[data-home="14"] .home-top-bar{background:transparent !important;border:1px dashed var(--t-tx)}
html body.th[data-home="14"] .home-top-bar .home-time,html body.th[data-home="14"] .home-top-bar .home-time-period,html body.th[data-home="14"] .home-top-bar .home-date{color:var(--t-tx) !important}
html body.th[data-home="14"] .check-card.check-in,html body.th[data-home="14"] .check-card.check-out,body.th[data-home="14"] .leave-btn,body.th[data-home="14"] .sync-btn{background:transparent !important;color:var(--t-tx) !important;border:1px dashed var(--t-tx)}
body.th[data-home="14"] .check-card *{color:var(--t-tx) !important}
/* 15 Compact pills */
body.th[data-home="15"] .home-top-bar{padding:8px 58px 8px 16px;margin-bottom:8px}
body.th[data-home="15"] .home-time{font-size:28px !important}
body.th[data-home="15"] .check-card{padding:8px 4px;border-radius:999px !important}
body.th[data-home="15"] .check-card .check-time{font-size:20px !important}
body.th[data-home="15"] .leave-btn{border-radius:999px !important;padding:8px 4px !important;font-size:11px !important}

/* ===== HISTORY / BALANCE DESIGNS ===== */
/* 10 Classic list: the app's own look */
/* 11 Cards */
body.th[data-hist="11"] .history-item{border:0 !important;box-shadow:0 8px 20px rgba(0,0,0,.12) !important;border-radius:20px !important;padding:16px !important;margin-bottom:12px}
body.th[data-hist="11"] .cal-cell{border-radius:14px}
/* 12 Ledger */
body.th[data-hist="12"] .history-item{border-radius:0 !important;border:0 !important;border-bottom:1px solid var(--t-bd) !important;background:transparent !important;padding:5px 6px !important;gap:8px !important;margin:0 !important}
body.th[data-hist="12"] .history-item:nth-child(even){background:var(--t-sf2) !important}
body.th[data-hist="12"] .hi-date b{font-size:15px}
body.th[data-hist="12"] .hi-date small,body.th[data-hist="12"] .hi-date span{display:inline;font-size:10px}
body.th[data-hist="12"] .cal-cell{border-radius:4px;padding:4px 0}
/* 13 Timeline */
body.th[data-hist="13"] .history-list{border-left:3px solid var(--t-bd);margin-left:10px;padding-left:16px}
body.th[data-hist="13"] .history-item{position:relative;border:0 !important;background:var(--t-sf2) !important}
body.th[data-hist="13"] .history-item::before{content:"";position:absolute;left:-26px;top:calc(50% - 7px);width:14px;height:14px;border-radius:50%;background:var(--st,#999);border:3px solid var(--t-sf)}
/* 14 Minimal lines */
body.th[data-hist="14"] .history-item{background:transparent !important;border:0 !important;border-bottom:1px solid var(--t-bd) !important;border-radius:0 !important;box-shadow:none !important}
body.th[data-hist="14"] .hi-pill{background:transparent !important;color:var(--st,#777) !important;font-weight:800}
body.th[data-hist="14"] .cal-cell{background:transparent !important;border:1px solid var(--t-bd);color:var(--t-tx) !important}
/* 15 Colour rows */
body.th[data-hist="15"] .history-item{background:var(--st,#999) !important;border:0 !important}
body.th[data-hist="15"] .history-item :is(.hi-date b,.hi-date span,.hi-date small,.hi-title,.hi-tags span,.hi-pill){color:#fff !important}
body.th[data-hist="15"] .hi-pill{background:rgba(255,255,255,.25) !important}
/* 16 Solid calendar */
body.th[data-hist="16"] .cal-cell:not(.empty):not(.st-future):not(.st-none):not(.st-pending){background:var(--st) !important;color:#fff !important;border-radius:6px}
body.th[data-hist="16"] .cal-grid{gap:3px}
body.th[data-hist="16"] .history-item{border-radius:10px !important}
/* 17 Dot calendar */
body.th[data-hist="17"] .cal-cell{background:transparent !important;color:var(--t-tx) !important;border:0 !important;position:relative}
body.th[data-hist="17"] .cal-cell:not(.empty)::after{content:"";display:block;width:9px;height:9px;border-radius:50%;background:var(--st,transparent);margin:2px auto 0}
body.th[data-hist="17"] .cal-cell.today{outline:2px solid var(--t-ac);border-radius:10px}
/* 18 Balance tiles */
body.th[data-hist="18"] #balanceTab{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:start}
body.th[data-hist="18"] #balanceTab>*{grid-column:1/-1}
body.th[data-hist="18"] #balanceTab>.balance-card{grid-column:auto;text-align:center;border-top:5px solid var(--t-ac) !important;margin:0}
body.th[data-hist="18"] .balance-value{font-size:34px !important}
/* 19 Receipt */
body.th[data-hist="19"] :is(.history-item,.balance-card,.month-summary,.cal-day-detail){font-family:'Courier New',ui-monospace,monospace !important;border-radius:0 !important;border:1px dashed var(--t-tx) !important;background:transparent !important;box-shadow:none !important}
body.th[data-hist="19"] .history-item{border-left:1px dashed var(--t-tx) !important}
body.th[data-hist="19"] .hi-pill{background:transparent !important;border:1px solid var(--t-tx);color:var(--t-tx) !important}
body.th[data-hist="19"] .cal-cell{background:transparent !important;border:1px dashed var(--t-tx) !important;color:var(--t-tx) !important;border-radius:0}

/* ===== appearance dialog ===== */
.adt-ov{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:flex-end;justify-content:center}
.adt-box{background:var(--t-sf,#fff);color:var(--t-tx,#222);width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;font-family:inherit}
.adt-box h3{margin:0 0 4px}.adt-box h4{margin:14px 0 6px;font-size:13px;color:var(--t-mu,#777);text-transform:uppercase;letter-spacing:.6px}
.adt-code{font-size:12px;color:var(--t-mu,#777)}
.adt-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.adt-th,.adt-chip{border:1px solid var(--t-bd,#ddd);background:var(--t-sf2,#f6f6f6);color:var(--t-tx,#222);border-radius:12px;padding:9px 10px;font-size:13px;cursor:pointer;text-align:left}
.adt-th.on,.adt-chip.on{border-color:var(--t-ac,#667eea);box-shadow:0 0 0 2px var(--t-ac,#667eea);font-weight:700}
.adt-sw{display:flex;gap:3px;margin-bottom:5px}.adt-sw i{width:18px;height:10px;border-radius:3px;display:block;border:1px solid #0002}
.adt-chips{display:flex;flex-wrap:wrap;gap:8px}.adt-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
.adt-act{display:flex;gap:10px;margin-top:16px}.adt-act button{flex:1;padding:12px;border-radius:12px;border:1px solid var(--t-bd,#ddd);background:var(--t-sf2,#f6f6f6);color:var(--t-tx,#222);font-size:15px}
.adt-act button.pri{background:var(--t-ac,#667eea);color:var(--t-on,#fff);border-color:var(--t-ac,#667eea);font-weight:700}
`;
    }

    // ---------- apply ----------
    let current = parse(localStorage.getItem(LS_CODE) || DEFAULT_CODE);
    function apply(x) {
        current = x;
        const { d, tok, dark } = resolve(x);
        const r = document.documentElement, set = (k, v) => r.style.setProperty(k, v);
        set("--t-bg", tok.bg); set("--t-sf", tok.sf); set("--t-sf2", tok.sf2); set("--t-tx", tok.tx); set("--t-mu", tok.mu); set("--t-bd", tok.bd);
        set("--t-ac", tok.ac); set("--t-on", onCol(tok.ac)); set("--t-r", d.r + "px"); set("--t-f", d.f);
        set("--t-hero", `linear-gradient(135deg,${tok.ac},${mix(tok.ac, "#000000", .35)})`); set("--t-heroon", onCol(mix(tok.ac, "#000000", .2)));
        set("--t-sh", d.mono ? "none" : "0 8px 20px rgba(0,0,0,.14)");
        const b = document.body;
        b.classList.add("th");
        b.dataset.home = String(x.h); b.dataset.hist = String(x.s);
        r.setAttribute("data-theme", dark ? "dark" : "light");
        try { localStorage.setItem("theme_pref", x.v === 10 ? "auto" : (dark ? "dark" : "light")); } catch (e) {}
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta && /^#/.test(tok.bg)) meta.setAttribute("content", tok.bg);
        drawWeek();
    }
    if (mq && mq.addEventListener) mq.addEventListener("change", () => { if (current.v === 10) apply(current); });

    // week strip (used by Home design 10)
    function drawWeek() {
        let w = document.getElementById("thWeek");
        if (!w) {
            const top = document.querySelector("#homeTab .home-top-bar");
            if (!top) return;
            w = document.createElement("div"); w.id = "thWeek"; top.parentNode.insertBefore(w, top.nextSibling);
        }
        const now = new Date(), start = new Date(now); start.setDate(now.getDate() - now.getDay());
        w.innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = new Date(start); d.setDate(start.getDate() + i);
            return `<div class="${d.toDateString() === now.toDateString() ? "on" : ""}">${"SMTWTFS"[i]}<b>${d.getDate()}</b></div>`; }).join("");
    }

    // ---------- save / load ----------
    function persist(code) { try { localStorage.setItem(LS_CODE, code); } catch (e) {} push(code); }
    async function push(code) {
        const token = localStorage.getItem("auth_token"); if (!token) return;
        try { localStorage.setItem(pendKey(), "1"); } catch (e) {}
        if (!navigator.onLine) return;
        try {
            const res = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ theme_code: code }) });
            if (res && res.ok) localStorage.removeItem(pendKey());
        } catch (e) {}
    }
    async function sync() {
        const token = localStorage.getItem("auth_token"); if (!token || !navigator.onLine) return;
        try {
            if (localStorage.getItem(pendKey())) { await push(localStorage.getItem(LS_CODE) || DEFAULT_CODE); return; }
            const res = await fetch("/api/settings", { headers: { Authorization: "Bearer " + token } });
            if (!res || !res.ok) return;
            const data = await res.json();
            if (data && data.success && valid(data.theme_code) && data.theme_code !== make(current)) {
                localStorage.setItem(LS_CODE, data.theme_code); apply(parse(data.theme_code));
            }
        } catch (e) {}
    }
    let syncedFor = null;
    setInterval(() => { const t = localStorage.getItem("auth_token"); if (t && t !== syncedFor) { syncedFor = t; sync(); } if (!t) syncedFor = null; }, 3000);
    window.addEventListener("online", sync);

    // ---------- Appearance dialog ----------
    let draft = null, original = null;
    window.showAppearance = function () {
        original = Object.assign({}, current); draft = Object.assign({}, current);
        const ov = document.createElement("div"); ov.className = "adt-ov"; ov.id = "adtOv";
        ov.addEventListener("click", e => { if (e.target === ov) window.cancelAppearance(); });
        ov.innerHTML = `<div class="adt-box"><h3>🎨 Appearance</h3><div class="adt-code" id="adtCode"></div>
            <h4>Home design</h4><div class="adt-grid" id="adtH"></div>
            <h4>Version</h4><div class="adt-chips" id="adtV"></div>
            <h4>History &amp; Balance design</h4><div class="adt-chips" id="adtS"></div>
            <div class="adt-act"><button onclick="cancelAppearance()">Cancel</button><button class="pri" onclick="saveAppearance()">Save</button></div></div>`;
        document.body.appendChild(ov); draw();
    };
    function draw() {
        const q = id => document.getElementById(id);
        q("adtH").innerHTML = HOMES.map((t, i) => `<button class="adt-th ${i + 1 === draft.h ? "on" : ""}" onclick="adtPick('h',${i + 1})"><span class="adt-sw">${[t.day.bg, t.day.sf.startsWith("#") ? t.day.sf : "#ffffff", t.day.ac].map(c => `<i style="background:${c}"></i>`).join("")}</span>${i + 1}. ${t.n}</button>`).join("");
        q("adtV").innerHTML = VERSIONS.map(v => `<button class="adt-chip ${v.id === draft.v ? "on" : ""}" onclick="adtPick('v',${v.id})">${v.ac ? `<span class="adt-dot" style="background:${v.ac}"></span>` : (v.id === 10 ? "◐ " : v.id === 11 ? "☀️ " : "🌙 ")}${v.n}</button>`).join("");
        q("adtS").innerHTML = HISTS.map(s => `<button class="adt-chip ${s.id === draft.s ? "on" : ""}" onclick="adtPick('s',${s.id})">${s.id - 9}. ${s.n}</button>`).join("");
        q("adtCode").textContent = "Theme code: " + make(draft) + "  (Auto follows your phone's day/night setting)";
    }
    window.adtPick = (k, v) => { draft[k] = v; apply(Object.assign({}, draft)); draw(); };
    window.cancelAppearance = () => { if (original) apply(original); const o = document.getElementById("adtOv"); if (o) o.remove(); };
    window.saveAppearance = () => { persist(make(draft)); const o = document.getElementById("adtOv"); if (o) o.remove(); };
    window.cycleTheme = window.showAppearance;   // the 🌓 button on Home now opens Appearance

    const st = document.createElement("style"); st.id = "attThemeCss"; st.textContent = css(); document.head.appendChild(st);
    const boot = () => apply(parse(localStorage.getItem(LS_CODE) || DEFAULT_CODE));
    if (document.body) boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
