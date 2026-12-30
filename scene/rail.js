// What the platform runs on (`services` in the config), along the foot of the square:
// one logo after another lights up in its own colour, breathes once and hands on.
// Where all of them fit they stand still and the light moves; on a phone the row itself
// moves on, with the lit one in the middle.
const STEP = 1700, NS = "http://www.w3.org/2000/svg", $ = (id) => document.getElementById(id);

// colours too dark for a dark ground are lifted, black ones turn white
export function lift(hex) {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), l = c[0] * 0.21 + c[1] * 0.72 + c[2] * 0.07;
  if (l < 0.12 && Math.max(...c) - Math.min(...c) < 0.3) return "#f2f2f0";
  const k = l < 0.3 ? (0.3 - l) * 1.5 : 0;
  return `rgb(${c.map((v) => Math.round((v + (1 - v) * k) * 255)).join(" ")})`;
}

export function startRail(services, calmer) {
  const box = $("rail"), win = box.querySelector(".win"), ul = $("tech"), n = services.length;
  if (!n) return;
  box.hidden = false;
  let k = 0, width = 0, loop = false, list = [];
  const entry = ({ name, hex, path }, i) => {
    const li = document.createElement("li"), svg = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    li.style.setProperty("--b", lift(hex)); li.title = name;
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", name);
    p.setAttribute("d", path); svg.append(p); li.append(svg);
    if (loop && Math.floor(i / n) !== 1) li.setAttribute("aria-hidden", "true"); // the row stands there three times, to go round without an end
    return li;
  };
  const middle = (li) => { ul.style.transform = `translateX(${width / 2 - li.offsetLeft - li.offsetWidth / 2}px)`; };
  function lay() {
    const w = win.clientWidth;
    if (!w || w === width) return;
    width = w; loop = !calmer && w < n * 27;
    box.classList.toggle("loop", loop); ul.classList.toggle("full", !loop && w < n * 36);
    if (!loop) { k %= n; ul.style.transform = ""; }
    ul.replaceChildren(...(loop ? [...services, ...services, ...services] : services).map(entry));
    list = [...ul.children];
    glow(false);
  }
  function glow(move = true) {
    const i = loop ? k + n : k, li = list[i];
    if (!li || calmer) return;
    list.forEach((e, j) => e.classList.toggle("on", j === i));
    if (loop) { ul.style.transition = move ? "" : "none"; middle(li); if (!move) void ul.offsetWidth; }
    $("lit").textContent = services[k % n].name;
  }
  function onward() {
    if (document.hidden || !list.length) return;
    if (loop && k >= n) { // back by one round, where the same logos stand, without anybody seeing it
      k -= n;
      const li = list[k + n];
      ul.style.transition = "none"; middle(li); li.classList.add("held", "on"); void ul.offsetWidth; li.classList.remove("held");
    }
    k = loop ? k + 1 : (k + 1) % n;
    glow();
  }
  new ResizeObserver(lay).observe(box);
  lay();
  if (!calmer) setInterval(onward, STEP);
}
