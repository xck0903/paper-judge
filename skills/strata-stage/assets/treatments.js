// Each renderer uses the same measurement coordinates throughout its scene.
const dark = "#0a101a",
  white = "#f1f4f8",
  ink = "#192d43",
  cool = "#a9bfdf",
  accent = "#5088ed";
const clamp = (v) => Math.max(0, Math.min(1, v));
function text(d, str, x, y, size, color, weight = 500, align = "left") {
  d.text(String(str).replaceAll("\n", " "), x, y, {
    s: size,
    c: color,
    w: weight,
    a: align,
  });
}
function fill(g, color, x, y, w, h) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function line(g, x1, y1, x2, y2, color, width = 2) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}
function dot(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 2 * Math.PI);
  g.fill();
}
function headline(d, item, bg, fg) {
  fill(d.g, bg, 0, 0, 1920, 1080);
  text(d, item.kind || item.title, 85, 79, 30, fg);
  text(d, item.title, 80, 183, 68, fg, 650);
}
function fitBounds(img, x, y, w, h) {
  const k = Math.min(w / img.naturalWidth, h / img.naturalHeight),
    iw = img.naturalWidth * k,
    ih = img.naturalHeight * k;
  return [x + (w - iw) / 2, y + (h - ih) / 2, iw, ih];
}
function sourceFooter(d, item, index, count, light = false) {
  const c = light ? "#465669" : "#b2bdce";
  line(d.g, 84, 971, 1835, 971, light ? "#bcc4cf" : "#384251");
  text(d, item.source, 84, 1014, 26, c);
  text(d, index + 1 + " / " + count, 1834, 1014, 27, c, 550, "right");
}
function benchmark(d, item, p) {
  const g = d.g,
    rows = item.values;
  headline(d, item, "#eff2f5", ink);
  text(d, item.condition, 86, 268, 38, "#3b536e");
  const numbers = rows.map((r) => r.value),
    lo = Math.min(0, ...numbers),
    hi = Math.max(0, ...numbers, lo + 1);
  const X = (v) => 480 + ((v - lo) / (hi - lo)) * 1100,
    stepY = Math.min(150, 560 / rows.length);
  const active = Math.min(rows.length - 1, Math.floor(p * rows.length));
  for (let i = 0; i < rows.length; i++) {
    const y = 393 + i * stepY,
      r = rows[i],
      v = X(r.value),
      hot = i === active,
      color = hot ? "#235eb9" : "#758494";
    text(d, r.label, 86, y, 40, ink, hot ? 650 : 450);
    line(g, 480, y, 1680, y, "#c5cdd7", 3);
    line(g, X(0), y, v, y, color, hot ? 12 : 6);
    dot(g, v, y, hot ? 14 : 8, color);
    if (r.bound) {
      const dir = r.bound === ">" ? 1 : -1;
      line(g, v, y, v + dir * 49, y, color, 4);
      line(g, v + dir * 49, y, v + dir * 35, y - 9, color, 4);
      line(g, v + dir * 49, y, v + dir * 35, y + 9, color, 4);
    }
    text(
      d,
      (r.bound || "") + r.value + " " + item.unit,
      1815,
      y,
      38,
      ink,
      hot ? 700 : 500,
      "right",
    );
  }
  text(d, item.line, 86, 894, 38, ink);
}
function curve(d, item, p) {
  const g = d.g;
  headline(d, item, "#102334", white);
  let minX = Infinity,
    maxX = -Infinity,
    minY = 0,
    maxY = 0;
  for (const s of item.series)
    for (const [x, y] of s.points) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  const left = 220,
    right = 1540,
    top = 315,
    bottom = 835;
  const X = (v) => left + ((v - minX) / (maxX - minX || 1)) * (right - left),
    Y = (v) => bottom - ((v - minY) / (maxY - minY || 1)) * (bottom - top);
  text(d, item.yLabel, left, 268, 34, cool);
  text(d, item.xLabel, right, 905, 35, cool, 500, "right");
  for (let i = 0; i <= 4; i++) {
    const v = minY + ((maxY - minY) * i) / 4;
    line(g, left, Y(v), right, Y(v), "#35495c");
    text(d, Number(v.toFixed(2)), left - 28, Y(v), 28, cool, 450, "right");
  }
  for (let i = 0; i <= 4; i++) {
    const v = minX + ((maxX - minX) * i) / 4;
    text(d, Number(v.toFixed(2)), X(v), bottom + 41, 28, cool, 450, "center");
  }
  const colors = ["#8dd8e6", "#efae82", "#acb3f4", "#eed693"];
  const guide = minX + (maxX - minX) * (0.12 + 0.78 * p);
  line(g, X(guide), top, X(guide), bottom, "#9faab5", 2);
  item.series.forEach((s, i) => {
    const col = colors[i % colors.length];
    g.strokeStyle = col;
    g.lineWidth = 6;
    g.beginPath();
    s.points.forEach(([x, y], j) => {
      if (j === 0) g.moveTo(X(x), Y(y));
      else g.lineTo(X(x), Y(y));
    });
    g.stroke();
    const near = s.points.reduce((a, b) =>
      Math.abs(b[0] - guide) < Math.abs(a[0] - guide) ? b : a,
    );
    dot(g, X(near[0]), Y(near[1]), 11, col);
    const y = 398 + i * 128;
    text(d, s.label, 1600, y, 32, col, 600);
    text(d, Number(near[1].toFixed(2)), 1600, y + 46, 40, white, 650);
  });
  text(
    d,
    "游标 " + Number(guide.toFixed(2)) + " · 读最近采样点",
    95,
    913,
    29,
    cool,
  );
}
function focus(d, item, images, p, step) {
  const g = d.g,
    img = images[0],
    light = item.theme === "studio",
    bg = light ? "#e4e8ec" : dark,
    fg = light ? ink : white;
  headline(d, item, bg, fg);
  if (!img.naturalWidth) return;
  const place = fitBounds(img, 80, 270, 870, 560);
  g.drawImage(img, ...place);
  const region = item.regions[Math.min(step, item.regions.length - 1)];
  const [x, y, w, h] = region.box;
  const [px, py, pw, ph] = place;
  g.strokeStyle = light ? "#0056bb" : "#71aeff";
  g.lineWidth = 5;
  g.strokeRect(px + pw * x, py + ph * y, pw * w, ph * h);
  const rawW = img.naturalWidth * w,
    rawH = img.naturalHeight * h;
  const scale = Math.min(781 / rawW, 535 / rawH);
  const slotX = 1025 + (781 - rawW * scale) / 2,
    slotY = 270 + (535 - rawH * scale) / 2;
  g.drawImage(
    img,
    img.naturalWidth * x,
    img.naturalHeight * y,
    rawW,
    rawH,
    slotX,
    slotY,
    rawW * scale,
    rawH * scale,
  );
  text(d, "全貌 · 框选区域", 95, 875, 31, light ? "#415c79" : cool);
  text(d, region.label, 1030, 875, 39, fg, 600);
  if (region.note)
    text(d, region.note, 1030, 929, 26, light ? "#415c79" : cool);
}
export function drawEvidence(d, item, images, p, step, index, count) {
  if (!["benchmark", "curve", "focus", "compare"].includes(item.type))
    return false;
  if (item.type === "benchmark") benchmark(d, item, p);
  if (item.type === "curve") curve(d, item, p);
  if (item.type === "compare") {
    headline(d, item, "#12171f", white);
    const [a, b] = images;
    if (a.naturalWidth && b.naturalWidth) {
      const [x, y, w, h] = fitBounds(a, 270, 250, 1350, 630);
      if (
        a.naturalWidth * b.naturalHeight !==
        b.naturalWidth * a.naturalHeight
      ) {
        text(d, "两图宽高比不匹配，请校验配准", 460, 550, 47, white);
      } else {
        const cut = w * (0.05 + 0.9 * p);
        d.g.drawImage(b, x, y, w, h);
        d.g.save();
        d.g.beginPath();
        d.g.rect(x, y, cut, h);
        d.g.clip();
        d.g.drawImage(a, x, y, w, h);
        d.g.restore();
        line(d.g, x + cut, y, x + cut, y + h, "#fff", 4);
      }
      text(d, item.labels[0], x, 920, 30, cool);
      text(d, item.labels[1], x + w, 920, 30, "#ffbe89", 550, "right");
    }
  }
  if (item.type === "focus") focus(d, item, images, p, step);
  sourceFooter(
    d,
    item,
    index,
    count,
    item.type === "benchmark" || item.theme === "studio",
  );
  return true;
}
export function sliceStrip(d, frames, current) {
  const g = d.g;
  const first = 790,
    total = 1000,
    w = Math.min(93, total / frames.length);
  frames.forEach((im, i) => {
    if (!im.naturalWidth) return;
    const x = first + (i * total) / frames.length;
    const [a, b, c, h] = fitBounds(im, x, 808, w, 82);
    g.drawImage(im, a, b, c, h);
    if (i === current) {
      g.strokeStyle = "#abceff";
      g.lineWidth = 4;
      g.strokeRect(a - 3, b - 3, c + 6, h + 6);
    }
  });
}

export function navigation(deck, scenes) {
  if (deck.MODE === "screen") return;
  const select = document.getElementById("sceneSelect"),
    range = document.getElementById("sceneRange"),
    label = document.getElementById("knobLabel");
  const names = {
    benchmark: "比较条件",
    curve: "电压 / 横轴",
    focus: "观察位置",
    stack: "扫描深度",
    compare: "对照分界",
    video: "片段时间",
    image: "讲解进度",
  };
  scenes.forEach((scene, i) => {
    const o = document.createElement("option");
    o.value = i;
    o.textContent = i + 1 + "　" + deck.T(scene.title).replaceAll("\n", "");
    select.append(o);
  });
  select.onchange = () =>
    deck.scrollToPos(deck.firstOf[Number(select.value)], 0.01, false);
  range.oninput = () => {
    const i = Number(select.value),
      pos =
        Math.min(0.99999, Number(range.value) / 1000) * scenes[i].steps.length;
    deck.scrollToPos(deck.firstOf[i] + Math.floor(pos), pos % 1, false);
  };
  function sync() {
    const pos = deck.posFromScroll(),
      entry = deck.STEPS[pos.k],
      i = entry.scene;
    select.value = String(i);
    range.value = Math.round(((entry.j + pos.f) / entry.n) * 1000);
    label.textContent = names[scenes[i].mode] || "讲解进度";
    if (scenes[i].mode === "curve") label.textContent = "横轴游标";
    range.setAttribute("aria-label", label.textContent);
  }
  let pending = false;
  function update() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(() => {
        sync();
        pending = false;
      });
    }
  }
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  sync();
}
