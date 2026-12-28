/* Merhi: page script. Every text and every number on the page is drawn by a function, so a language switch
   or a new price from the market can redraw it. The 3D bar lives in gold-bar.js; this file only starts it. */
{
  const MT = window.MT, OZ = MT.OZ, P = MT.products, root = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } } };

  const S = {
    lang: root.lang === "ar" ? "ar" : "en", xau: MT.snapshot.xau, xag: MT.snapshot.xag, state: "wait", at: new Date(MT.snapshot.at),
    open: null, cat: "local", calc: { id: "m24", w: 10, u: "g" }, order: null, tv: { m: "xau", i: "15", on: false }
  };
  try { const o = JSON.parse(store.get("mt-open") || "null"); if (o && o.xau > 0 && o.xag > 0) S.open = o; } catch (e) { /* start fresh */ }

  const t = (k, v = {}) => (MT.words[S.lang][k] ?? MT.words.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x]);
  const usd = (n, d = 2) => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const smart = (n) => usd(n, n >= 10000 ? 0 : 2);
  const clock = (d, sec) => d.toLocaleTimeString("en-US", sec ? { hour: "numeric", minute: "2-digit", second: "2-digit" } : { hour: "numeric", minute: "2-digit" });
  const day = (d) => d.toLocaleDateString(S.lang === "ar" ? "ar-LB" : "en-US", { month: "short", day: "numeric" });
  const ltr = (s) => "\u2066" + s + "\u2069";
  const wa = (text) => "https://wa.me/" + MT.contact.wa + "?text=" + encodeURIComponent(text);
  const spot = (m) => (m === "au" ? S.xau : S.xag);
  const worth = (p) => (p.g * p.f * spot(p.m)) / OZ;
  const fineOf = (f) => String(+(f * 1000).toFixed(1));
  const unitWord = { g: "uG", oz: "uOz", kg: "uKg" };
  const weightOf = (w) => { const [n, u] = w.split(" "); return S.lang === "ar" ? `${n} ${t(unitWord[u])}` : w; };
  const nameOf = (p) => t(p.kind === "coin" ? "goldCoin" : p.m === "au" ? "goldBar" : "silverBar", { w: weightOf(p.w) });

  /* ---------- Numbers that roll: only the digits that changed move, and the figure warms or cools for a moment ---------- */
  const shown = new Map();
  function num(el, text, value) {
    if (el.dataset.v === text) return;
    const old = el.dataset.v || "", pad = text.length - old.length, was = shown.get(el);
    el.innerHTML = Array.from(text, (c, i) => `<i${old && c !== old[i - pad] && /\d/.test(c) ? ' class="roll"' : ""}>${c}</i>`).join("");
    el.dataset.v = text;
    if (was != null && value != null && value !== was && !reduce) { el.classList.remove("up", "down"); void el.offsetWidth; el.classList.add(value > was ? "up" : "down"); }
    if (value != null) shown.set(el, value);
  }

  /* Every live figure on the page has a key; paint() fills whatever carries data-n="key" */
  function figures() {
    const g = S.xau / OZ, s = S.xag / OZ, c = MT.calc.find((x) => x.id === S.calc.id);
    const grams = (parseFloat(S.calc.w) || 0) * (S.calc.u === "g" ? 1 : S.calc.u === "oz" ? OZ : 1000);
    const f = { xau: [S.xau, usd(S.xau)], xauG: [g, usd(g)], xauKg: [g * 1000, usd(g * 1000, 0)], xag: [S.xag, usd(S.xag, 3)], xagG: [s, usd(s, 3)], xagKg: [s * 1000, usd(s * 1000, 0)],
      k24: [g, usd(g)], k22: [g * 0.9167, usd(g * 0.9167)], k21: [g * 0.875, usd(g * 0.875)], k18: [g * 0.75, usd(g * 0.75)],
      calc: [(grams * c.f * spot(c.m)) / OZ, smart((grams * c.f * spot(c.m)) / OZ)] };
    for (const p of P) f["p:" + p.id] = [worth(p), smart(worth(p))];
    if (S.order) { const v = worth(S.order.p) * S.order.q; f.order = [v, smart(v)]; }
    return { f, grams, c };
  }
  function paint() {
    const { f, grams, c } = figures();
    $$("[data-n]").forEach((el) => { const x = f[el.dataset.n]; if (x) num(el, x[1], x[0]); });
    const live = S.state === "live";
    root.dataset.feed = S.state;
    const stamp = S.state === "wait" ? t("stampWait") : live ? t("stampLive", { t: ltr(clock(S.at, true)) }) : t("stampOld", { t: ltr(day(S.at) + ", " + clock(S.at)) });
    $$("[data-stamp]").forEach((e) => (e.textContent = stamp));
    // since the page was opened
    for (const m of ["xau", "xag"]) {
      const el = $(`[data-since="${m}"]`); if (!el) continue;
      const o = S.open && S.open[m], v = S[m], d = o ? v - o : 0, pct = o ? (d / o) * 100 : 0;
      el.className = "since " + (Math.abs(d) < 1e-9 ? "" : d > 0 ? "up" : "down");
      el.innerHTML = `<b dir="ltr">${d > 0 ? "▲" : d < 0 ? "▼" : "•"} ${d >= 0 ? "+" : "−"}${usd(Math.abs(d), m === "xau" ? 2 : 3)} (${Math.abs(pct).toFixed(2)}%)</b> <span>${esc(t("since"))}</span>`;
    }
    $("#calcSum").textContent = grams ? t("calcSum", { w: ltr(+grams.toFixed(3) + " g"), p: ltr(usd((c.f * spot(c.m)) / OZ, c.m === "ag" ? 3 : 2)) }) : "";
    $("#calcWa").href = wa(t("waCalc", { w: `${S.calc.w || 0} ${t(unitWord[S.calc.u])}`, metal: t(c.id + "Long"), v: f.calc[1], t: clock(S.at) }));
    if (S.order) orderLink();
  }

  /* ---------- The market feed ---------- */
  async function ask(url) {
    const c = new AbortController(), timer = setTimeout(() => c.abort(), 7000);
    try { const r = await fetch(url, { cache: "no-store", signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(timer); }
  }
  let ownDown = 0;
  async function pull() {
    let d = null;
    if (ownDown < 2 && location.protocol !== "file:") { try { const j = await ask(MT.feed.own); if (j && j.xau && j.xau.price > 0 && j.xag.price > 0) d = { xau: j.xau.price, xag: j.xag.price }; else ownDown++; } catch (e) { ownDown++; } }
    if (!d) { try { const [a, b] = await Promise.all([ask(MT.feed.direct + "XAU"), ask(MT.feed.direct + "XAG")]); if (a.price > 0 && b.price > 0) d = { xau: a.price, xag: b.price }; } catch (e) { /* stays on the last price */ } }
    if (d) {
      const now = Date.now();
      S.xau = d.xau; S.xag = d.xag; S.at = new Date(now); S.state = "live";
      if (!S.open) S.open = { xau: d.xau, xag: d.xag };
      store.set("mt-open", JSON.stringify(S.open));
    } else if (S.state !== "live") S.state = "old";
    paint();
  }
  let timer = 0;
  const beat = () => { clearInterval(timer); if (document.hidden) return; pull(); timer = setInterval(pull, MT.feed.every); };
  document.addEventListener("visibilitychange", beat);

  /* ---------- Bars and coins, drawn ---------- */
  function art(p) {
    const au = p.m === "au", ink = au ? "#7d5c18" : "#4c5563", lit = au ? "#fff4cf" : "#ffffff", k = Math.min(1, 0.66 + Math.log10(p.g + 1) * 0.17);
    const tx = (y, s, str, sp, wgt = 600) => `<text x="60" y="${y + 0.9}" font-size="${s}" font-weight="${wgt}" letter-spacing="${sp}" fill="${lit}" opacity=".75">${str}</text><text x="60" y="${y}" font-size="${s}" font-weight="${wgt}" letter-spacing="${sp}" fill="${ink}">${str}</text>`;
    let body;
    if (p.kind === "coin") {
      let rays = ""; for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.2832, r0 = i % 2 ? 27 : 24, r1 = 41; rays += `M${(60 + Math.cos(a) * r0).toFixed(1)} ${(95 + Math.sin(a) * r0).toFixed(1)}L${(60 + Math.cos(a) * r1).toFixed(1)} ${(95 + Math.sin(a) * r1).toFixed(1)}`; }
      body = `<circle cx="60" cy="95" r="56" fill="url(#g-au)"/><circle cx="60" cy="95" r="56" fill="none" stroke="url(#g-rim)" stroke-width="5"/><circle cx="60" cy="95" r="46" fill="none" stroke="${ink}" stroke-opacity=".45"/><path d="${rays}" stroke="${ink}" stroke-opacity=".4" stroke-width=".9"/><circle cx="60" cy="95" r="20" fill="url(#g-au)" stroke="${ink}" stroke-opacity=".5"/>${tx(101, 15, "Au", 0)}`;
    } else {
      body = `<rect x="8" y="6" width="104" height="178" rx="11" fill="url(#g-${p.m})"/><rect x="8" y="6" width="104" height="178" rx="11" fill="none" stroke="url(#g-rim)" stroke-width="3.500"/><rect x="15.500" y="13.500" width="89" height="163" rx="6" fill="none" stroke="${ink}" stroke-opacity=".3"/>` +
        tx(38, 13.5, "MERHI", 3.2, 700) + `<circle cx="60" cy="74" r="19" fill="none" stroke="${ink}" stroke-opacity=".5" stroke-width="1.200"/><circle cx="60" cy="74" r="14" fill="none" stroke="${ink}" stroke-opacity=".28"/>` + tx(78.5, 11.5, au ? "Au" : "Ag", 0) +
        tx(123, p.w.length > 5 ? 17 : 20, p.w, 0.3) + `<path d="M40 131H80" stroke="${ink}" stroke-opacity=".45"/>` + tx(146, 7.4, au ? "FINE GOLD" : "FINE SILVER", 1.6, 600) + tx(160, 9.5, fineOf(p.f), 1, 600);
    }
    return `<svg class="piece" viewBox="0 0 120 190" text-anchor="middle" aria-hidden="true"><g transform="translate(60 95) scale(${k.toFixed(3)}) translate(-60 -95)">${body}</g></svg>`;
  }
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="g-au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc96"/><stop offset=".28" stop-color="#d9b25c"/><stop offset=".5" stop-color="#f8e7b4"/><stop offset=".74" stop-color="#c79a43"/><stop offset="1" stop-color="#e9c877"/></linearGradient>
    <linearGradient id="g-ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".28" stop-color="#b9c1cd"/><stop offset=".5" stop-color="#fbfcfe"/><stop offset=".74" stop-color="#a3acba"/><stop offset="1" stop-color="#dfe4eb"/></linearGradient>
    <linearGradient id="g-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs></svg>`);

  /* ---------- Text ---------- */
  function split(el) { el.innerHTML = el.textContent.split(" ").map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(" "); }
  function words() {
    root.lang = S.lang; root.dir = S.lang === "ar" ? "rtl" : "ltr";
    $$("[data-i]").forEach((e) => { e.textContent = t(e.dataset.i); if (e.hasAttribute("data-rise")) split(e); });
    $("#lang").textContent = S.lang === "en" ? "العربية" : "English";
    $("#theme").setAttribute("aria-label", t("themeBtn"));
    $("#waTop").href = $("#waContact").href = $("#fab").href = wa(t("waAsk"));
    $("#year").textContent = new Date().getFullYear();
  }

  /* ---------- Market boards, karats, the tape ---------- */
  function boards() {
    const one = (m, sym, name, d) => `<article class="board ${m}">
      <header><span class="sym">${sym}</span><div><h3>${esc(t(name))}</h3><p dir="ltr">${m.toUpperCase()} / USD</p></div><span class="live"><i class="dot"></i><b>LIVE</b></span></header>
      <p class="big"><b data-n="${m}" dir="ltr">—</b><span>${esc(t("perOz"))}</span></p>
      <p class="since" data-since="${m}"></p>
      <dl><div><dt>${esc(t("perG"))}</dt><dd data-n="${m}G" dir="ltr">—</dd></div><div><dt>${esc(t("perKg"))}</dt><dd data-n="${m}Kg" dir="ltr">—</dd></div></dl>
    </article>`;
    $("#boards").innerHTML = one("xau", "Au", "gold") + one("xag", "Ag", "silver");
    $("#karats").innerHTML = [24, 22, 21, 18].map((k) => `<div><span>${k}K</span><b data-n="k${k}" dir="ltr">—</b></div>`).join("");
    const items = [["XAU / USD", "xau"], [t("gold") + " 24K · " + t("perG"), "k24"], [t("gold") + " 21K · " + t("perG"), "k21"], [t("gold") + " 18K · " + t("perG"), "k18"], [t("gold") + " · " + t("perKg"), "xauKg"], ["XAG / USD", "xag"], [t("silver") + " · " + t("perG"), "xagG"], [t("silver") + " · " + t("perKg"), "xagKg"]];
    const run = items.map(([l, k]) => `<span><em dir="${root.dir}">${esc(l)}</em><b data-n="${k}" dir="ltr">—</b></span>`).join("");
    $("#tapeRun").innerHTML = `<div>${run}</div><div>${run}</div>`;
    $("#tvM").innerHTML = [["xau", "gold"], ["xag", "silver"]].map(([m, k]) => `<button type="button" data-tvm="${m}" aria-pressed="${m === S.tv.m}">${esc(t(k))}</button>`).join("");
    $("#tvI").innerHTML = MT.chart.frames.map(([i, l]) => `<button type="button" data-tvi="${i}" aria-pressed="${i === S.tv.i}" dir="ltr">${l}</button>`).join("");
  }

  const boardsSegs = () => { $$("[data-tvm]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.tvm === S.tv.m)); $$("[data-tvi]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.tvi === S.tv.i)); };

  /* ---------- Candles: TradingView's chart, asked for only when the panel comes into view ---------- */
  function candles() {
    if (!S.tv.on) return;
    const box = $("#tv"), light = root.dataset.theme === "light";
    box.className = "chart-box"; box.innerHTML = `<p class="chart-off">${esc(t("chartOff"))}</p><div class="tradingview-widget-container" style="height:100%;width:100%"><div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div></div>`;
    const sc = document.createElement("script");
    sc.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js"; sc.async = true;
    sc.innerHTML = JSON.stringify({
      autosize: true, symbol: MT.chart[S.tv.m], interval: S.tv.i, timezone: "Europe/Athens", theme: light ? "light" : "dark", style: "1",
      locale: S.lang === "ar" ? "ar_AE" : "en", backgroundColor: light ? "rgba(255, 255, 255, 1)" : "rgba(13, 10, 26, 1)", gridColor: light ? "rgba(25, 19, 48, 0.06)" : "rgba(255, 255, 255, 0.05)",
      hide_top_toolbar: true, hide_side_toolbar: true, hide_legend: false, hide_volume: true, allow_symbol_change: false, save_image: false, calendar: false, withdateranges: false,
      support_host: "https://www.tradingview.com"
    });
    sc.onerror = () => box.classList.add("off");
    box.lastElementChild.appendChild(sc);
  }
  if ("IntersectionObserver" in window) new IntersectionObserver((en, ob) => { if (en.some((e) => e.isIntersecting)) { ob.disconnect(); S.tv.on = true; candles(); } }, { rootMargin: "500px" }).observe($("#chart"));
  else { S.tv.on = true; }

  /* ---------- Calculator ---------- */
  function calc() {
    $("#calcM").innerHTML = MT.calc.map((c) => `<button type="button" data-cm="${c.id}" aria-pressed="${c.id === S.calc.id}">${esc(t(c.id))}</button>`).join("");
    $("#calcU").innerHTML = ["g", "oz", "kg"].map((u) => `<button type="button" data-cu="${u}" aria-pressed="${u === S.calc.u}">${esc(t(unitWord[u]))}</button>`).join("");
    $("#calcQuick").innerHTML = MT.quick.map(([n, u]) => `<button type="button" data-cq="${n} ${u}" dir="ltr">${n} ${S.lang === "ar" ? esc(t(unitWord[u])) : u}</button>`).join("");
    $("#calcV").innerHTML = `<b data-n="calc">—</b>`;
  }

  /* ---------- Products ---------- */
  function tabs() {
    $("#tabs").innerHTML = MT.categories.map((c) => `<button type="button" role="tab" data-cat="${c.id}" aria-selected="${c.id === S.cat}"><b>${esc(t("cat_" + c.id))}</b><span>${esc(t("items", { n: c.count }))}</span></button>`).join("");
  }
  function grid(fresh) {
    const g = $("#grid");
    g.innerHTML = P.filter((p) => p.cat === S.cat).map((p, i) => `<button type="button" class="card ${p.m}" data-p="${p.id}" style="--i:${i}">
      <span class="art">${art(p)}</span>
      <span class="card-name">${esc(nameOf(p))}</span>
      <span class="card-meta">${esc(t("fine", { f: ltr(fineOf(p.f)) }))}</span>
      <span class="card-val"><b data-n="p:${p.id}" dir="ltr">—</b></span>
      <span class="card-go">${esc(t("order"))}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></span>
    </button>`).join("");
    if (fresh && !reduce) { g.classList.remove("swap"); void g.offsetWidth; g.classList.add("swap"); }
  }

  /* ---------- The order sheet ---------- */
  function sheet() {
    const o = S.order, p = o.p;
    $("#shArt").innerHTML = art(p); $("#shArt").className = "sheet-art " + p.m;
    $("#shCat").textContent = t("cat_" + p.cat); $("#shName").textContent = nameOf(p); $("#shMeta").textContent = t("fine", { f: ltr(fineOf(p.f)) });
    $("#shQ").textContent = o.q;
    $("#shGetSeg").innerHTML = ["getPick", "getShip"].map((k) => `<button type="button" data-get="${k}" aria-pressed="${k === o.get}">${esc(t(k))}</button>`).join("");
    $("#shPaySeg").innerHTML = MT.pay.map((k) => `<button type="button" data-pay="${k}" aria-pressed="${k === o.pay}" dir="ltr">${k}</button>`).join("");
    $("#shTotalV").innerHTML = `<b data-n="order">—</b>`;
  }
  function orderLink() {
    const o = S.order;
    $("#shWa").href = wa(t("waOrder", { q: o.q, name: nameOf(o.p), fine: fineOf(o.p.f), get: t(o.get), pay: o.pay, v: smart(worth(o.p) * o.q), xau: usd(S.xau), xag: usd(S.xag, 3), t: clock(S.at) }));
  }

  /* ---------- Questions ---------- */
  function faq() { $("#faqList").innerHTML = [1, 2, 3, 4].map((i) => `<details><summary>${esc(t("q" + i))}<i></i></summary><p>${esc(t("a" + i))}</p></details>`).join(""); }

  function render() { words(); boards(); calc(); tabs(); grid(); faq(); if (S.order) sheet(); caption(); paint(); watch(); candles(); }

  /* ---------- Things arrive as they come into view ---------- */
  const io = "IntersectionObserver" in window && !reduce ? new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }) : null;
  function watch() { $$("[data-reveal], [data-rise], .lead").forEach((e) => { if (e.closest(".hero")) return; if (io && !e.classList.contains("in")) io.observe(e); else e.classList.add("in"); }); }

  /* ---------- The living background: fine gold dust that rises, twinkles, and shifts with the scroll and the pointer ---------- */
  (function dust() {
    const c = $("#dust"), g = c.getContext && c.getContext("2d"); if (!g) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5); let w = 0, h = 0, motes = [], last = 0, sy = window.scrollY, shift = 0, px = 0, spx = 0;
    const size = () => {
      const nw = window.innerWidth, nh = window.innerHeight; if (nw === w && Math.abs(nh - h) < 120) return;
      w = nw; h = nh; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = Array.from({ length: Math.round(Math.min(60, Math.max(24, (w * h) / 28000))) }, () => { const z = 0.25 + Math.random() * 0.75; return { x: Math.random() * w, y: Math.random() * h, z, r: 0.5 + z * 1.3, v: 4 + z * 11, p: Math.random() * 6.28 }; });
    };
    const draw = (tm, dt) => {
      g.clearRect(0, 0, w, h); g.fillStyle = root.dataset.theme === "light" ? "#b58a2c" : "#efdcae"; spx += (px - spx) * 0.04; const moved = shift; shift = 0;
      for (const m of motes) {
        m.y -= m.v * dt + moved * m.z * 0.22; m.x += Math.sin(tm * 0.4 + m.p) * 6 * dt;
        if (m.y < -8) m.y += h + 16; else if (m.y > h + 8) m.y -= h + 16;
        g.globalAlpha = (0.12 + m.z * 0.4) * (0.55 + 0.45 * Math.sin(tm * (0.8 + m.z) + m.p));
        g.beginPath(); g.arc((((m.x - spx * 46 * m.z) % w) + w) % w, m.y, m.r, 0, 6.2832); g.fill();
      }
      g.globalAlpha = 1;
    };
    size(); window.addEventListener("resize", size);
    if (reduce) { draw(0, 0); return; }
    window.addEventListener("scroll", () => { const y = window.scrollY; shift += y - sy; sy = y; }, { passive: true });
    window.addEventListener("pointermove", (e) => { px = e.clientX / Math.max(1, w) - 0.5; }, { passive: true });
    const tick = (now) => { requestAnimationFrame(tick); if (document.hidden || now - last < 32) return; const dt = Math.min(0.06, (now - last) / 1000); last = now; draw(now / 1000, dt); };
    requestAnimationFrame(tick);
  })();

  /* ---------- The blocks: gold and silver, built during the opening, entrance as the screen parts ---------- */
  let bar = null, onStage = 0, showAt = Infinity;
  const BLOCKS = [["blockGold", "xauKg", "gold", "LOZ"], ["blockSilver", "xagKg", "silver", "A1K"]];
  function caption() {
    const [label, key] = BLOCKS[onStage];
    $("#barLine").innerHTML = `${esc(t(label))}<b data-n="${key}" dir="ltr">—</b>`;
    $("#barTabs").innerHTML = BLOCKS.map((b, i) => `<button type="button" data-block="${i}" aria-pressed="${i === onStage}">${esc(t(b[2]))}</button>`).join("");
    $("#barStill").innerHTML = art(P.find((p) => p.id === BLOCKS[onStage][3]));
    $("#stage").dataset.metal = BLOCKS[onStage][2];
  }
  function pick(i) { if (bar) bar.show(i); else { onStage = i; caption(); paint(); } }
  if (!reduce) setInterval(() => {
    if (!bar || bar.busy || document.hidden || Date.now() < showAt) return;
    const r = $("#stage").getBoundingClientRect(); if (r.bottom < r.height * 0.5 || r.top > innerHeight - r.height * 0.5) return;
    showAt = Date.now() + 7000; bar.next();
  }, 500);
  (function hero() {
    const heroIn = () => { if (!root.classList.contains("hero-in")) showAt = Date.now() + 6000; root.classList.add("hero-in"); };
    const webgl = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch (e) { return false; } })();
    if (!webgl) { root.classList.add("no-3d"); heroIn(); return; }
    const code = new Promise((ok) => (MT.createBlocks ? ok() : window.addEventListener("mt-blocks-code", ok, { once: true })));
    const curtain = new Promise((ok) => (window.__mtIntroLeft ? ok() : window.addEventListener("mt-intro-leave", ok, { once: true })));
    const built = code.then(() => MT.createBlocks($("#bar"), $("#stage"), { onShow: (i) => { onStage = i; caption(); paint(); }, onGrab: () => { showAt = Date.now() + 9000; } }));
    let fell = false;
    curtain.then(() => setTimeout(() => { if (!bar) { fell = true; root.classList.add("no-3d"); heroIn(); } }, 4500));
    Promise.all([built, curtain]).then(([b]) => {
      bar = b; root.classList.remove("no-3d"); root.classList.add("bar-on");
      if (fell) { b.settle(); return; }
      b.playEntrance((p) => { if (p > 0.5) heroIn(); }).then(heroIn);
    }).catch(() => { root.classList.add("no-3d"); heroIn(); });
  })();

  /* ---------- Events ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button, a"); if (!b) return; const d = b.dataset;
    if (b.id === "lang") { S.lang = S.lang === "en" ? "ar" : "en"; try { localStorage.setItem("mt-lang", S.lang); } catch (err) { /* private mode */ } $$("[data-n]").forEach((el) => delete el.dataset.v); render(); return; }
    if (b.id === "theme") { const th = root.dataset.theme === "light" ? "dark" : "light"; root.dataset.theme = th; try { localStorage.setItem("mt-theme", th); } catch (err) { /* private mode */ } const mc = $('meta[name="theme-color"]'); if (mc) mc.content = "#0a0716"; candles(); return; }
    if (d.block) { pick(+d.block); showAt = Date.now() + 9000; return; }
    if (d.tvm) { S.tv.m = d.tvm; boardsSegs(); candles(); return; }
    if (d.tvi) { S.tv.i = d.tvi; boardsSegs(); candles(); return; }
    if (b.id === "menuBtn") { const on = root.toggleAttribute("data-menu"); b.setAttribute("aria-expanded", on); return; }
    if (b.closest("#nav")) { root.removeAttribute("data-menu"); $("#menuBtn").setAttribute("aria-expanded", "false"); return; }
    if (d.cat) { S.cat = d.cat; tabs(); grid(true); paint(); return; }
    if (d.cm) { S.calc.id = d.cm; calc(); paint(); return; }
    if (d.cu) { S.calc.u = d.cu; calc(); paint(); return; }
    if (d.cq) { const [n, u] = d.cq.split(" "); S.calc.w = n; S.calc.u = u; $("#calcW").value = n; calc(); paint(); return; }
    if (d.p) { S.order = { p: P.find((p) => p.id === d.p), q: 1, get: "getPick", pay: MT.pay[0] }; sheet(); paint(); $("#sheet").showModal(); return; }
    if (d.q && S.order) { S.order.q = Math.min(99, Math.max(1, S.order.q + +d.q)); $("#shQ").textContent = S.order.q; paint(); return; }
    if (d.get && S.order) { S.order.get = d.get; sheet(); paint(); return; }
    if (d.pay && S.order) { S.order.pay = d.pay; sheet(); paint(); return; }
  });
  $("#calcW").addEventListener("input", (e) => { S.calc.w = e.target.value; paint(); });
  $("#sheet").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  $("#sheet").addEventListener("close", () => { S.order = null; });
  { let raf = 0; const upd = () => { raf = 0; root.toggleAttribute("data-scrolled", window.scrollY > 10); }; window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true }); upd(); }

  render();
  beat();
}
