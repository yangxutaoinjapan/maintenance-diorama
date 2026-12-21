// The free-mode timeline: the hairline above the footer becomes a track the
// visitor drags, from groundbreaking (0) through topping out (1) to the
// finished block (2), with the floor or the finished place shown large on the
// right. Until the visitor first touches it, the playhead nudges and a light
// runs along the line so it reads as something to drag.
//
// mountTimeline({ line, read, copy, value, fresh, onChange, onTouch })
//   line      element the track fills (positioned over the footer's top border)
//   read      element for the play button and readout
//   copy      words from the page (window.MAINTENANCE.timeline)
//   onChange  (value, why) whenever the value moves; why is "drag", "key", "play" or "set"
//   onTouch   the visitor touched it for the first time
// returns { set(v), setPlaying(on), value, playing }
const FLOORS = 40, PLAY_SECONDS = 64;
const clamp = (v) => Math.max(0, Math.min(2, v));
const pct = (v) => (v / 2) * 100;
const PLAY = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg>';
const PAUSE = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1h2.2v8H2zM5.8 1H8v8H5.8z"/></svg>';

const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };

// what the readout says at v: { n } floors, or { text } once the tower is topped out
export function describe(v, copy) {
  const amen = copy.amen || [];
  if (v < 0.001) return { n: 0, sm: copy.start };
  if (v < 0.999) { const f = Math.max(1, Math.floor(v * FLOORS)); return { n: f, sm: f <= 13 ? copy.low : f <= 26 ? copy.mid : copy.high }; }
  if (v < 1.001) return { n: FLOORS, sm: copy.topped };
  if (v > 1.999) return { text: copy.done, sm: "", ot: true };
  const i = Math.min(5, Math.floor((v - 1) * 6 - 1e-6));
  return { text: `${i + 1}/6`, sm: amen[i] || "", ot: true };
}

export function mountTimeline({ line, read, copy, value = 0, fresh = true, onChange, onTouch }) {
  // ---- track ----
  const trk = el("div", "tl-trk", line);
  trk.tabIndex = 0;
  trk.setAttribute("role", "slider");
  trk.setAttribute("aria-label", copy.track);
  trk.setAttribute("aria-valuemin", "0");
  trk.setAttribute("aria-valuemax", "2");
  el("i", "tl-rail", trk);
  const fill = el("i", "tl-fill", trk);
  for (const v of [0.25, 0.5, 0.75]) el("i", "tl-tick", trk).style.left = pct(v) + "%";
  const top = el("i", "tl-top", trk); top.style.left = "50%";
  el("span", "", top).textContent = copy.topped;
  const dots = (copy.amen || []).slice(0, 6).map((name, k) => {
    const d = el("i", "tl-dot", trk); d.style.left = pct(1 + (k + 1) / 6) + "%"; d.title = name; d.dataset.v = String(1 + (k + 1) / 6); return d;
  });
  const head = el("i", "tl-head", trk); el("b", "", head);

  // ---- readout ----
  const play = el("button", "tl-play", read); play.type = "button";
  const big = el("span", "tl-big", read);
  const sm = el("span", "tl-sm", read);
  const cue = el("span", "tl-cue", read); cue.textContent = copy.cue;
  if (fresh) trk.classList.add("tl-fresh"); else cue.remove();

  let v = clamp(value), playing = false, dragging = false, last = 0, touched = !fresh;
  function draw() {
    const d = describe(v, copy), x = pct(v), ot = v > 1.001;
    if (d.text) big.textContent = d.text;
    else { big.textContent = String(d.n); el("small", "", big).textContent = "F"; }
    big.classList.toggle("ot", !!d.ot);
    sm.textContent = d.sm || "";
    fill.style.width = x + "%"; fill.classList.toggle("ot", ot);
    fill.style.setProperty("--cut", (50 / Math.max(x, 0.01)) * 100 + "%");
    head.style.left = x + "%"; head.classList.toggle("ot", ot);
    dots.forEach((dot) => dot.classList.toggle("on", v >= Number(dot.dataset.v) - 1e-6));
    trk.setAttribute("aria-valuenow", v.toFixed(3));
    trk.setAttribute("aria-valuetext", `${d.text || d.n + "F"} ${d.sm || ""}`.trim());
    play.innerHTML = playing ? PAUSE : PLAY;
    play.setAttribute("aria-label", playing ? copy.pause : copy.play);
  }
  function set(nv, why = "set") { v = clamp(nv); draw(); onChange && onChange(v, why); }
  function touch() {
    if (touched) return;
    touched = true; trk.classList.remove("tl-fresh"); cue.remove(); onTouch && onTouch();
  }
  function step(now) {
    if (!playing) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    set(v + (2 / PLAY_SECONDS) * dt, "play");
    if (v >= 2) { setPlaying(false); return; }
    requestAnimationFrame(step);
  }
  function setPlaying(on) {
    const was = playing;
    playing = !!on;
    if (playing && v >= 1.999) v = 0; // play again from the start
    last = performance.now(); draw();
    if (playing && !was) requestAnimationFrame(step);
    if (was !== playing) onChange && onChange(v, "set");
  }

  play.addEventListener("click", () => { touch(); setPlaying(!playing); });
  const at = (e) => { const r = trk.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 2; };
  trk.addEventListener("pointerdown", (e) => {
    touch(); dragging = true; trk.setPointerCapture(e.pointerId);
    if (playing) setPlaying(false);
    set(at(e), "drag"); e.preventDefault();
  });
  trk.addEventListener("pointermove", (e) => { if (dragging) set(at(e), "drag"); });
  const end = () => { if (!dragging) return; dragging = false; set(Math.abs(v - 1) < 0.03 ? 1 : v, "drag"); };
  trk.addEventListener("pointerup", end);
  trk.addEventListener("pointercancel", end);
  // arrows: one floor while building, one finished place after topping out
  trk.addEventListener("keydown", (e) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    let nv = null, stepwise = true;
    if (d) nv = v + d * (v < 1 || (v === 1 && d < 0) ? 1 / FLOORS : 1 / 6);
    else if (e.key === "PageUp") nv = v + 10 / FLOORS;
    else if (e.key === "PageDown") nv = v - 10 / FLOORS;
    else if (e.key === "Home") { nv = 0; stepwise = false; }
    else if (e.key === "End") { nv = 2; stepwise = false; }
    if (nv === null) return;
    touch(); if (playing) setPlaying(false);
    // stepping stops at topping out on the way past; Home and End go to the ends
    if (stepwise && v < 1 && nv > 1) nv = 1;
    if (stepwise && v > 1 && nv < 1) nv = 1;
    set(Math.round(nv * 600) / 600, "key"); e.preventDefault();
  });

  draw();
  return { set, setPlaying, get value() { return v; }, get playing() { return playing; } };
}
