// The oven: one ordinary looping video (film/oven-d|m.mp4: the living start hold, k1 baking the pizza, the living end hold,
// crossfaded back to the start). The 4K still sits under it as the poster. The video starts loading a screen ahead, plays
// while the section is on screen and pauses when it leaves. The three facts light up with the film's own clock
// (1 from the start, 2 as the pizza bakes, 3 at the end hold). Motion off: the still and the three facts, no video.
(function () {
  const html = document.documentElement, $ = (id) => document.getElementById(id);
  const sec = $("oven"), v = $("ovenVid");
  const facts = [...document.querySelectorAll("#facts li")];
  const AT = [0, 6.2, 9.3];   // seconds into the film where facts 1..3 light
  const phone = matchMedia("(max-width: 860px)");
  const motionOn = () => html.dataset.motion !== "off";
  let inView = false, near = false;
  v.muted = true; v.defaultMuted = true;

  function src() {
    const s = v.getAttribute(phone.matches ? "data-m" : "data-d");
    if (v.getAttribute("data-on") === s) return false;
    v.setAttribute("data-on", s); v.src = s; return true;
  }
  function factsAt(t) { facts.forEach((f, i) => f.classList.toggle("on", !motionOn() || t >= AT[i])); }
  // play() before the first frames are buffered fires "waiting" (a visible stall): start once the browser can play through
  function start() {
    if (!motionOn() || !inView) return;
    if (v.readyState < 3) { if (!v._wait) { v._wait = 1; v.addEventListener("canplay", () => { v._wait = 0; start(); }, { once: true }); } return; }
    const pr = v.play(); pr && pr.catch(() => {});
  }
  function sync() {
    if (!motionOn()) { v.pause(); v.classList.remove("on"); factsAt(0); return; }
    if (near) { v.preload = "auto"; if (src()) v.load(); }
    if (inView) start(); else v.pause();
  }
  v.addEventListener("playing", () => v.classList.add("on"));
  v.addEventListener("timeupdate", () => factsAt(v.currentTime));
  new IntersectionObserver((es) => { near = es[es.length - 1].isIntersecting; sync(); }, { rootMargin: "100% 0px" }).observe(sec);
  new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.1 }).observe(sec);
  phone.addEventListener("change", sync);
  document.addEventListener("motionchange", sync);
  factsAt(0);
  window.FORNACE_OVEN = { video: v, sync: sync };
})();
