// The oven: k1 (121 frames in atlases of 8) scrubbed by scroll through a 200vh section.
// Never frozen: the start hold plays a living AI video loop of the p5 shot (film/l0-*), the end hold a AI video loop of
// k1's last frame (film/l1-*; both first = last frame: flames, rising sparks, steam); the 4K still is the poster under the loop. Between the holds the playhead
// glides toward the scroll target (time-based easing), so a wheel notch never jumps. All atlas blobs are fetched
// ahead; createImageBitmap decodes -2..+3 around the playhead in the scroll direction. Motion off: the still and
// the three facts, no scrubbing, no loops.
(function () {
  const html = document.documentElement, $ = (id) => document.getElementById(id);
  const O = window.OVEN, sec = $("oven"), cv = $("ovenCv"), ctx = cv.getContext("2d"), still = $("ovenStill");
  const facts = [...document.querySelectorAll("#facts li")];
  const loops = [$("ovenL0"), $("ovenL1")];
  const N = O.frames, NA = Math.ceil(N / O.per);
  const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const phone = () => matchMedia("(max-width: 860px)").matches;
  let set = phone() ? "m" : "d";
  const bmp = new Map(), pending = new Map(), blobs = new Map();
  let started = false, lastDrawn = -1, want = 0, loaded = 0, target = 0, cur = 0, dir = 1, lastT = 0;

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
    decode(a);
    for (let d = 1; d <= 3; d++) { decode(a + d * dir); if (d <= 2) decode(a - d * dir); }
    for (const [k, im] of bmp) { const ai = +k.slice(1); if (k[0] !== set || Math.abs(ai - a) > 4) { im.close && im.close(); bmp.delete(k); } }
  }
  // the living loops: src per screen set, play only while shown, crossfade in once a frame is ready
  function loopSrc(v, i) {
    const u = `film/l${i}-${set}.mp4`;
    if (v.dataset.src !== u) { v.dataset.src = u; v.src = u; v.load(); }
  }
  function showLoop(i, on) {
    const v = loops[i];
    if (on) {
      if (!started) return;
      loopSrc(v, i);
      if (!v._in) { v._in = true; if (i === 1 && v.readyState >= 1) v.currentTime = 0; }  // the end loop starts on k1's last frame
      if (v.paused) { const pr = v.play(); pr && pr.catch(() => {}); }
      v.classList.toggle("on", v.readyState >= 2);
    } else if (v._in || !v.paused) {
      v._in = false;
      v.classList.remove("on");
      setTimeout(() => { if (!v.classList.contains("on")) v.pause(); }, 400);
    }
  }
  loops.forEach((v, i) => v.addEventListener("playing", () => { if (v.dataset.want === "1") v.classList.add("on"); }));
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
  function tick(t) {
    raf = 0;
    if (html.dataset.motion === "off") {
      still.classList.add("on"); facts.forEach((f) => f.classList.add("on"));
      loops.forEach((v) => { v.dataset.want = "0"; v.classList.remove("on"); v.pause(); });
      return;
    }
    const p = prog();
    target = ss(0.1, 0.92, p) * (N - 1);
    // glide: ease the playhead toward the scroll target over ~140 ms, whatever the frame rate
    const dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
    const d = target - cur;
    if (Math.abs(d) < 0.35) cur = target; else { cur += d * (1 - Math.exp(-dt / 140)); dir = d > 0 ? 1 : -1; }
    // the hand stopped mid-film: the playhead breathes +-2.5 frames around the scroll target, so the scene never freezes
    const mid = started && cur === target && target > 3 && target < N - 4;
    want = Math.round(mid ? target + 2.5 * Math.sin(t / 700) : cur);
    if (started) around(Math.floor(want / O.per));
    const atStart = want === 0 && p < 0.1, atEnd = want === N - 1 && p >= 0.92;
    loops[0].dataset.want = atStart ? "1" : "0"; loops[1].dataset.want = atEnd ? "1" : "0";
    showLoop(0, atStart); showLoop(1, atEnd);
    // the 4K still is the poster under the start loop; it fades to the canvas once the scrub begins
    still.classList.toggle("on", atStart || !frameFor(want));
    facts.forEach((f, i) => f.classList.toggle("on", p >= [0.02, 0.4, 0.72][i]));
    draw(false);
    // keep gliding (and keep the loop state fresh) while the playhead is still moving
    if (cur !== target || mid || (started && !loops.every((v) => (v.dataset.want === "1") === v.classList.contains("on")))) req();
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", () => { const s2 = phone() ? "m" : "d"; if (s2 !== set) { set = s2; lastDrawn = -1; } size(); req(); });
  document.addEventListener("motionchange", () => { lastDrawn = -1; size(); req(); });
  // frames start after window.load and only when the oven is near (the switcher's LCP goes first)
  function start() {
    if (started) return; started = true; size();
    decode(0); decode(1); req();
    // fetch every atlas blob ahead (cheap); bitmaps are decoded only near the playhead
    (async () => { for (let a = 0; a < NA; a++) await fetchBlob(a); })();
    loops.forEach((v, i) => { v.addEventListener("canplay", req); loopSrc(v, i); v.preload = "auto"; });
  }
  window.addEventListener("load", () => {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "150% 0px" });
    io.observe(sec);
    // the 4K still: decode ahead so the hold is sharp the moment it is reached
    const img = still.querySelector("img"); img.loading = "eager"; img.decode && img.decode().catch(() => {});
  });
  size(); req();
  window.FORNACE_OVEN = { ready: (f) => !!bmp.get(set + Math.floor(f / O.per)), want: () => want, drawn: () => lastDrawn,
    loop: () => loops.findIndex((v) => v.classList.contains("on") && !v.paused) };
})();
