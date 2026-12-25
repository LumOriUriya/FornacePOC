// FORNACE page behaviour: wording, header, motion switch, the pizza switcher, details dialog, order drawer, menu, pickup form.
(function () {
  const I = window.I18N, t = I.t, html = document.documentElement, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const txt = (o) => { const r = I.pick(o); return r.l === I.lang ? esc(r.v) : `<span lang="${r.l}" dir="ltr">${esc(r.v)}</span>`; };
  const plain = (o) => I.pick(o).v;
  const motionOn = () => html.dataset.motion !== "off";
  I.apply(); I.selects();
  document.title = t("title");
  document.querySelector('meta[name="description"]').content = t("desc");

  // ---------- header + phone menu ----------
  const hdr = $("hdr"), burger = $("burger"), nav = $("nav");
  const hdrState = () => hdr.classList.toggle("solid", window.scrollY > 40);
  window.addEventListener("scroll", hdrState, { passive: true }); hdrState();
  function menu(open) { burger.setAttribute("aria-expanded", String(open)); nav.classList.toggle("open", open); burger.setAttribute("aria-label", t(open ? "close" : "menu")); }
  burger.onclick = () => menu(burger.getAttribute("aria-expanded") !== "true");
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) menu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { menu(false); burger.focus(); } });

  // ---------- motion switch ----------
  const mb = $("motionBtn");
  const mLabel = () => (mb.textContent = t(motionOn() ? "motionOff" : "motionOn"));
  mb.onclick = () => {
    html.dataset.motion = motionOn() ? "off" : "on";
    try { localStorage.setItem("siteMotion", html.dataset.motion); } catch (e) {}
    mLabel(); document.dispatchEvent(new Event("motionchange"));
  };
  mLabel();

  // ---------- data ----------
  const money = new Intl.NumberFormat(I.locale, { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
  const DB = window.DB, H = { apikey: DB.key, Authorization: "Bearer " + DB.key, "Accept-Profile": DB.schema };
  let menuRows = window.MENU.slice();
  const pizzas = () => menuRows.filter((m) => m.category === "pizza" && m.available !== false).sort((a, b) => a.sort - b.sort);
  const bySlug = (s) => menuRows.find((m) => m.slug === s);
  const src = (p, w) => `img/pz${p.img || 1}-${w}.webp`;
  const SIZES = "(max-width: 860px) 96vw, min(86vh, 50vw)";

  // ---------- the switcher ----------
  let list = pizzas(), cur = 0, busy = null;
  const spinA = $("spinA"), spinB = $("spinB");
  let top = spinA, under = spinB;            // top = the pizza on show
  function setImg(img, p) { img.srcset = `${src(p, 900)} 900w, ${src(p, 1780)} 1780w`; img.sizes = SIZES; img.src = src(p, 900); img.alt = ""; }
  // living pizza: each disc layer carries a looping video of its pizza (film/pzN-d|m.mp4), shown only once it plays, never with motion off
  const phone = matchMedia("(max-width: 860px)");
  const vsrc = (p) => `film/pz${p.img || 1}-${phone.matches ? "m" : "d"}.mp4`;
  function setVid(layer, p) {
    const v = layer.querySelector("video"); if (!v) return;
    v.classList.remove("on");
    if (!motionOn()) { v.pause(); v.removeAttribute("src"); v.load(); return; }
    const s = vsrc(p);
    if (v.getAttribute("src") !== s) { v.src = s; v.preload = "auto"; }
    else if (v.currentTime > 0) v.currentTime = 0;
    v.muted = true; v._want = true; playReady(v);
  }
  // play() before the first frames are buffered fires "waiting" (a visible stall): start once the browser can play through
  function playReady(v) {
    if (!motionOn() || !v._want) return;
    if (v.readyState < 3) { if (!v._wait) { v._wait = 1; v.addEventListener("canplay", () => { v._wait = 0; playReady(v); }, { once: true }); } return; }
    const pl = v.play(); if (pl) pl.catch(() => {});
  }
  document.querySelectorAll(".pzv").forEach((v) => v.addEventListener("playing", () => v.classList.add("on")));
  function renderText(p, animate) {
    const nm = $("pzName"), r = I.pick(p.name);
    nm.innerHTML = `<span${r.l !== I.lang ? ` lang="${r.l}" dir="ltr"` : ""}>${esc(r.v)}</span>`;
    $("pzIng").innerHTML = txt(p.note);
    $("pzPrice").textContent = money.format(p.price);
    html.style.setProperty("--accent", p.accent || "#E8644A");
    if (animate) for (const el of [nm, $("pzIng"), $("pzPrice").parentNode]) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }
    fitName();
    document.querySelectorAll(".dot").forEach((d, i) => d.setAttribute("aria-current", String(i === cur)));
  }
  // long words (Russian at 360 px) never overflow the column: shrink only as far as needed
  function fitName() {
    const nm = $("pzName"), sp = nm.firstElementChild; nm.style.fontSize = "";
    let fs = parseFloat(getComputedStyle(nm).fontSize), guard = 0;
    while (sp && sp.scrollWidth > nm.clientWidth + 1 && fs > 44 && guard++ < 30) { fs -= 2; nm.style.fontSize = fs + "px"; }
  }
  window.addEventListener("resize", fitName);
  if (document.fonts) document.fonts.ready.then(fitName);
  function renderDots() {
    $("dots").innerHTML = list.map((p, i) => `<li><button class="dot" type="button" data-i="${i}" aria-label="${esc(t("pickN", { name: plain(p.name) }))}" aria-current="${i === cur}"><img src="${src(p, "t")}" alt="" width="160" height="160" loading="lazy" decoding="async" /></button></li>`).join("");
  }
  function announce() {
    const p = list[cur];
    $("liveName").textContent = t("nowShowing", { name: plain(p.name), price: money.format(p.price), n: cur + 1, total: list.length });
  }
  function go(i, dir) {
    if (!list.length) return;
    i = (i + list.length) % list.length;
    if (i === cur) return;
    if (busy) busy.forEach((a) => a.finish());
    dir = dir || (i > cur ? 1 : -1);
    cur = i; const p = list[cur];
    const inImg = under.querySelector("img");
    setImg(inImg, p); setVid(under, p);
    const run = () => {
      const D = 620, ease = "cubic-bezier(0.23, 1, 0.32, 1)";
      const rot = (I.rtl ? -1 : 1) * dir;
      under.style.opacity = "1";
      let a1, a2;
      if (motionOn()) {
        a1 = top.animate([{ transform: "rotate(0deg)", opacity: 1 }, { transform: `rotate(${-70 * rot}deg)`, opacity: 0 }], { duration: D, easing: ease, fill: "forwards" });
        a2 = under.animate([{ transform: `rotate(${70 * rot}deg)` }, { transform: "rotate(0deg)" }], { duration: D, easing: ease, fill: "forwards" });
      } else {
        a1 = top.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "linear", fill: "forwards" });
        a2 = under.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 380, fill: "forwards" });
      }
      busy = [a1, a2];
      a1.onfinish = () => {
        // swap roles: the new pizza is now on top
        a1.cancel(); a2.cancel();
        top.classList.add("under"); under.classList.remove("under");
        top.style.opacity = "0"; under.style.opacity = "1";
        [top, under] = [under, top];
        const ov = under.querySelector("video"); if (ov) { ov._want = false; ov.pause(); ov.classList.remove("on"); }
        busy = null;
      };
    };
    // wait for the incoming image to decode so the board never shows an empty frame
    (inImg.decode ? inImg.decode().catch(() => {}) : Promise.resolve()).then(run);
    renderText(p, true); announce();
  }
  const next = () => go(cur + 1, 1), prev = () => go(cur - 1, -1);
  $("nextBtn").onclick = next; $("prevBtn").onclick = prev;
  $("dots").addEventListener("click", (e) => { const b = e.target.closest(".dot"); if (b) go(+b.dataset.i); });
  // keyboard: arrows on the stage or the controls (mirrored in RTL)
  function keys(e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const fwd = (e.key === "ArrowRight") !== I.rtl;
    e.preventDefault(); fwd ? next() : prev();
  }
  $("stage").addEventListener("keydown", keys);
  document.querySelector(".ctrls").addEventListener("keydown", keys);
  // swipe
  let sx = null, sy = 0;
  $("stage").addEventListener("pointerdown", (e) => { if (e.target.closest(".chip")) return; sx = e.clientX; sy = e.clientY; });
  $("stage").addEventListener("pointerup", (e) => {
    if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { const fwd = (dx < 0) !== I.rtl; fwd ? next() : prev(); }
  });
  $("stage").addEventListener("pointercancel", () => (sx = null));
  function initSwitcher() {
    list = pizzas(); if (cur >= list.length) cur = 0;
    renderDots(); setImg(top.querySelector("img"), list[cur]); renderText(list[cur], false);
    setVid(top, list[cur]);
    $("liveName").textContent = "";
  }
  initSwitcher();
  document.addEventListener("motionchange", () => setVid(top, list[cur]));
  // play only while the hero is on screen
  new IntersectionObserver((es) => es.forEach((e) => { const v = top.querySelector("video"); if (!v || !motionOn()) return; v._want = e.isIntersecting; e.isIntersecting ? playReady(v) : v.pause(); })).observe($("stage"));
  // warm the other pizzas once the page has loaded (decoded, so a switch never flashes)
  window.addEventListener("load", () => setTimeout(() => list.forEach((p) => { const im = new Image(); im.sizes = SIZES; im.srcset = `${src(p, 900)} 900w, ${src(p, 1780)} 1780w`; im.src = src(p, 900); im.decode && im.decode().catch(() => {}); }), 300));

  // ---------- details dialog ----------
  const pd = $("pdlg");
  function openDetails() {
    const p = list[cur];
    $("pdImg").srcset = `${src(p, 900)} 900w, ${src(p, 1780)} 1780w`; $("pdImg").sizes = "(max-width: 860px) 300px, 480px"; $("pdImg").src = src(p, 900);
    $("pdImg").alt = t("pizzaAlt", { name: plain(p.name) });
    $("pdTitle").innerHTML = txt(p.name); $("pdDesc").innerHTML = txt(p.desc || p.note); $("pdIng").innerHTML = txt(p.note);
    $("pdPrice").textContent = money.format(p.price); pd.dataset.slug = p.slug;
    pd.showModal();
  }
  $("detailsBtn").onclick = openDetails;
  $("pdClose").onclick = () => pd.close();
  pd.addEventListener("click", (e) => { if (e.target === pd) pd.close(); });
  $("pdAdd").onclick = () => { add(pd.dataset.slug); pd.close(); };

  // ---------- the order (kept in this browser) ----------
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem("fornaceCart") || "{}") || {}; } catch (e) { cart = {}; }
  const save = () => { try { localStorage.setItem("fornaceCart", JSON.stringify(cart)); } catch (e) {} };
  const lines = () => Object.entries(cart).map(([s, q]) => ({ m: bySlug(s), q })).filter((l) => l.m && l.q > 0);
  const count = () => lines().reduce((n, l) => n + l.q, 0);
  const total = () => lines().reduce((n, l) => n + l.q * Number(l.m.price), 0);
  const drawer = $("drawer");
  function renderCart() {
    const ls = lines(), n = count();
    $("lines").innerHTML = ls.map(({ m, q }) => {
      const nm = plain(m.name);
      const thumb = m.category === "pizza" ? `<img src="${src(m, "t")}" alt="" width="64" height="64" />` : `<span class="noimg" aria-hidden="true">${esc(nm.charAt(0))}</span>`;
      return `<li class="line">${thumb}<span class="l-name">${txt(m.name)}</span><span class="l-price"><bdi>${esc(money.format(m.price * q))}</bdi></span>
        <span class="step" role="group" aria-label="${esc(t("qtyOf", { name: nm }))}"><button type="button" data-q="-1" data-s="${esc(m.slug)}" aria-label="${esc(t("minus", { name: nm }))}">−</button><output aria-live="off">${q}</output><button type="button" data-q="1" data-s="${esc(m.slug)}" aria-label="${esc(t("plus", { name: nm }))}">+</button></span></li>`;
    }).join("");
    $("empty").hidden = ls.length > 0;
    $("dTotal").textContent = money.format(total());
    $("checkout").disabled = !ls.length;
    $("cartTopN").textContent = n;
    $("cartTop").setAttribute("aria-label", t("openOrder", { n }));
    $("miniN").textContent = n;
    $("mini").setAttribute("aria-label", t("openOrder", { n }));
    $("mini").hidden = !n || drawer.open;
    // the pickup summary mirrors the drawer
    $("sumList").innerHTML = ls.length ? ls.map(({ m, q }) => `<li><span><bdi>${q}</bdi> × ${txt(m.name)}</span><bdi>${esc(money.format(m.price * q))}</bdi></li>`).join("") : `<li class="empty-s">${esc(t("empty"))}</li>`;
    $("sumTotal").textContent = money.format(total());
  }
  function add(slug) {
    cart[slug] = (cart[slug] || 0) + 1; save(); renderCart();
    $("liveCart").textContent = t("added", { name: plain(bySlug(slug).name), n: count() });
    const b = $("cartTop"); if (motionOn()) b.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 320, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    $("mini").hidden = drawer.open;
  }
  $("addBtn").onclick = () => add(list[cur].slug);
  $("lines").addEventListener("click", (e) => {
    const b = e.target.closest("[data-q]"); if (!b) return;
    const s = b.dataset.s; cart[s] = Math.max(0, Math.min(20, (cart[s] || 0) + +b.dataset.q)); if (!cart[s]) delete cart[s];
    save(); renderCart();
    const again = $("lines").querySelector(`[data-s="${CSS.escape(s)}"][data-q="${b.dataset.q}"]`);
    (again || $("drawerClose")).focus();
  });
  function openDrawer() { menu(false); drawer.showModal(); $("mini").hidden = true; }
  function closeDrawer() { drawer.close(); }
  drawer.addEventListener("close", () => { $("mini").hidden = !count(); });
  drawer.addEventListener("click", (e) => { if (e.target === drawer) closeDrawer(); });
  $("cartTop").onclick = openDrawer; $("mini").onclick = openDrawer; $("drawerClose").onclick = closeDrawer;
  $("editOrder").onclick = openDrawer;
  $("checkout").onclick = () => {
    closeDrawer();
    $("order").scrollIntoView({ behavior: motionOn() ? "smooth" : "auto", block: "start" });
    $("fName").focus({ preventScroll: true });
  };

  // ---------- the rest of the menu ----------
  function renderRest() {
    const li = (m) => { const nm = plain(m.name); return `<li><span class="d-name">${txt(m.name)}</span><span class="d-price"><bdi>${esc(money.format(m.price))}</bdi></span>
      <button class="d-add" type="button" data-add="${esc(m.slug)}" aria-label="${esc(t("add"))}: ${esc(nm)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8"/></svg></button>
      <span class="d-note">${txt(m.note)}</span></li>`; };
    const ok = menuRows.filter((m) => m.available !== false).sort((a, b) => a.sort - b.sort);
    $("mAnti").innerHTML = ok.filter((m) => m.category === "antipasti").map(li).join("");
    $("mDolci").innerHTML = ok.filter((m) => m.category === "dolci").map(li).join("");
  }
  document.querySelector(".rest").addEventListener("click", (e) => { const b = e.target.closest("[data-add]"); if (b) add(b.dataset.add); });
  renderRest(); renderCart();

  // live menu from fornace.menu (falls back to data.js)
  fetch(`${DB.url}/rest/v1/menu?select=*&available=eq.true&order=sort`, { headers: H }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((rows) => {
    if (!Array.isArray(rows) || !rows.some((r) => r.category === "pizza")) return;
    const fb = Object.fromEntries(window.MENU.map((m) => [m.slug, m]));
    menuRows = rows.map((r) => Object.assign({}, fb[r.slug] || {}, r, { img: r.img || fb[r.slug]?.img || 1, accent: r.accent || fb[r.slug]?.accent }));
    const slug = list[cur]?.slug; list = pizzas(); cur = Math.max(0, list.findIndex((p) => p.slug === slug));
    initSwitcher(); renderRest(); renderCart();
  });

  // ---------- pickup form → fornace.orders (anon insert only) ----------
  const times = []; for (let m = 18 * 60; m <= 23 * 60; m += 15) times.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  $("fTime").innerHTML = times.map((x) => `<option value="${x}">${x}</option>`).join("");
  $("consentLabel").innerHTML = esc(t("fConsent")).replace("{privacy}", `<a href="privacy.html">${esc(t("privacyLink"))}</a>`);
  const form = $("form"), st = $("fStatus");
  function fieldErr(input, errId, msg) { input.setAttribute("aria-invalid", msg ? "true" : "false"); $(errId).textContent = msg || ""; return !msg; }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    st.textContent = ""; st.className = "status";
    const nameV = $("fName").value.trim(), email = $("fEmail").value.trim();
    const ok = [
      fieldErr($("fName"), "eName", nameV ? "" : t("fReq")),
      fieldErr($("fEmail"), "eEmail", !email ? t("fReq") : /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? "" : t("fBadEmail")),
      fieldErr($("fConsent"), "eConsent", $("fConsent").checked ? "" : t("fNeedConsent")),
    ];
    if (ok.includes(false)) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    if (!count()) { st.textContent = t("fEmpty"); st.classList.add("bad"); return; }
    const btn = $("fSend"), time = $("fTime").value;
    btn.disabled = true; btn.textContent = t("fSending");
    try {
      const items = lines().map(({ m, q }) => ({ slug: m.slug, qty: q, price: Number(m.price) }));
      const r = await fetch(`${DB.url}/rest/v1/orders`, {
        method: "POST",
        headers: { apikey: DB.key, Authorization: "Bearer " + DB.key, "Content-Profile": DB.schema, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ name: nameV, email, pickup_time: time, note: $("fNote").value.trim() || null, items, total: total(), consent: true, lang: I.lang }),
      });
      if (!r.ok) throw new Error(r.status);
      form.reset(); cart = {}; save(); renderCart();
      st.textContent = t("fOk", { time }); st.classList.add("ok");
    } catch (err) {
      st.textContent = t("fErr"); st.classList.add("bad");
    } finally { btn.disabled = false; btn.textContent = t("fSend"); }
  });

  window.FORNACE = { go, next, prev, add, total, count, cart: () => cart, cur: () => cur };
})();
