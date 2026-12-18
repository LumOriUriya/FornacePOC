// The oven: k1 (121 frames in atlases of 8) scrubbed by scroll through a 200vh section.
// Hold at the start = the 4K p5 still; the facts light up in order. Atlases are decoded with createImageBitmap,
// only +-2 around the playhead. Motion off: the still and the three facts, no scrubbing.
(function () {
  const html = document.documentElement, $ = (id) => document.getElementById(id);
  const O = window.OVEN, sec = $("oven"), cv = $("ovenCv"), ctx = cv.getContext("2d"), still = $("ovenStill");
  const facts = [...document.querySelectorAll("#facts li")];
  const N = O.frames, NA = Math.ceil(N / O.per);
  const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const phone = () => matchMedia("(max-width: 860px)").matches;
  let set = phone() ? "m" : "d";
  const bmp = new Map(), pending = new Map(), blobs = new Map();
  let started = false, lastDrawn = -1, want = 0, loaded = 0;

  function url(a) { return `film/${set}/k1_a${String(a).padStart(2, "0")}.webp`; }
  async function fetchBlob(a, tries = 3) {
    const k = set + a; if (blobs.has(k)) return blobs.get(k);
    for (let i = 0; i < tries; i++) {
      try { const r = await fetch(url(a)); if (r.ok) { const b = await r.blob(); blobs.set(k, b); return b; } } catch (e) {}
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
    return null;
  }
  function decode(a) {
    const k = set + a;
    if (bmp.has(k) || pending.has(k) || a < 0 || a >= NA) return;
    const p = fetchBlob(a).then((b) => (b ? createImageBitmap(b) : null)).then((im) => {
      pending.delete(k); if (!im) return;
      bmp.set(k, im); loaded++; progress(); draw(true);
    }).catch(() => pending.delete(k));
    pending.set(k, p);
  }
  function progress() {
    const p = Math.min(1, loaded / Math.min(NA, 5));
    $("ovenLoadBar").style.width = (p * 100).toFixed(0) + "%";
    if (p >= 1) $("ovenLoad").classList.add("done");
  }
  function around(a) {
    for (let d = 0; d <= 2; d++) { decode(a + d); decode(a - d); }
    for (const [k, im] of bmp) { const ai = +k.slice(1); if (k[0] !== set || Math.abs(ai - a) > 3) { im.close && im.close(); bmp.delete(k); } }
  }
  function size() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; lastDrawn = -1; }
  }
  // the nearest decoded frame to f (never a blank canvas)
  function frameFor(f) {
    for (let d = 0; d < N; d++) for (const g of [f - d, f + d]) {
      if (g < 0 || g >= N) continue;
      const im = bmp.get(set + Math.floor(g / O.per)); if (im) return [im, g];
    }
    return null;
  }
  function draw(force) {
    if (html.dataset.motion === "off" || !started) return;
    const got = frameFor(want); if (!got) return;
    const [im, g] = got; if (!force && g === lastDrawn) return;
    const [fw, fh] = O[set], j = g % O.per, sx = (j % O.cols) * fw, sy = Math.floor(j / O.cols) * fh;
    const W = cv.width, H = cv.height, s = Math.max(W / fw, H / fh), dw = fw * s, dh = fh * s;
    // centred cover, the same framing as the still's object-fit: cover, so the hold never jumps
    const dx = (W - dw) / 2, dy = (H - dh) / 2;
    ctx.drawImage(im, sx, sy, fw, fh, dx, dy, dw, dh);
    lastDrawn = g;
  }
  function prog() {
    const r = sec.getBoundingClientRect(), range = sec.offsetHeight - window.innerHeight;
    return range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
  }
  let raf = 0;
  function tick() {
    raf = 0;
    if (html.dataset.motion === "off") { still.classList.add("on"); facts.forEach((f) => f.classList.add("on")); return; }
    const p = prog();
    want = Math.round(ss(0.1, 0.92, p) * (N - 1));
    if (started) around(Math.floor(want / O.per));
    // hold at the start: the 4K still is on screen; it fades to the canvas once the scrub begins
    still.classList.toggle("on", p < 0.1 || !frameFor(want));
    facts.forEach((f, i) => f.classList.toggle("on", p >= [0.02, 0.4, 0.72][i]));
    draw(false);
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", () => { const s2 = phone() ? "m" : "d"; if (s2 !== set) { set = s2; lastDrawn = -1; } size(); req(); });
  document.addEventListener("motionchange", () => { lastDrawn = -1; size(); req(); });
  // frames start after window.load and only when the oven is near (the switcher's LCP goes first)
  function start() {
    if (started) return; started = true; size();
    decode(0); decode(1); req();
  }
  window.addEventListener("load", () => {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "150% 0px" });
    io.observe(sec);
    // the 4K still: decode ahead so the hold is sharp the moment it is reached
    const img = still.querySelector("img"); img.loading = "eager"; img.decode && img.decode().catch(() => {});
  });
  size(); req();
  window.FORNACE_OVEN = { ready: (f) => !!bmp.get(set + Math.floor(f / O.per)), want: () => want, drawn: () => lastDrawn };
})();
