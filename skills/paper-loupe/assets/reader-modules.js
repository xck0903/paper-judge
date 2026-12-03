/* Standalone teaching and evidence components. No browser dependencies. */
window.PaperModules = (() => {
  const ns = "http://www.w3.org/2000/svg";
  const ink = "#181C22",
    muted = "#556070",
    teal = "#0F6B62",
    amber = "#B45309",
    blue = "#1D4ED8";
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function svg(tag, attrs, text) {
    const node = document.createElementNS(ns, tag);
    set(node, attrs);
    if (text != null) node.textContent = text;
    return node;
  }
  function set(node, attrs) {
    for (const [name, value] of Object.entries(attrs))
      node.setAttribute(name, String(value));
  }
  function button(text, fn) {
    const b = el("button", "pm-action", text);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function board(viewBox, label) {
    return svg("svg", { viewBox, role: "img", "aria-label": label });
  }
  function label(x, y, txt, attrs = {}) {
    return svg("text", { x, y, fill: ink, ...attrs }, txt);
  }
  function switcher(titles, onChange) {
    const controls = el("div", "pm-switch");
    titles.forEach((title, index) => {
      const b = button(title, () => {
        for (const item of controls.children)
          item.setAttribute("aria-pressed", String(item === b));
        onChange(index);
      });
      b.setAttribute("aria-pressed", String(index === 0));
      controls.append(b);
    });
    return controls;
  }
  function header(spec) {
    const box = el("section", "pm-widget");
    box.dataset.widget = spec.type;
    box.append(
      el("span", "pm-kicker", "原创教学示意"),
      el("h3", "pm-title", spec.title),
    );
    return box;
  }
  const foot = (text) => el("p", "pm-source", text);

  function phaseWidget(spec) {
    const box = header(spec),
      diagrams = el("div", "pm-phases"),
      caption = el("p", "pm-caption");
    const source = foot(spec.source);
    const cols = [];
    function draw(state) {
      cols.forEach(({ canvas, readout }, index) => {
        const after = state === 1,
          edge = index === 1;
        const phases = spec.phases;
        const layerGap = 13,
          wideGap = (layerGap * phases[1].spacing) / phases[0].spacing;
        const gaps = Array.from({ length: 5 }, (_, i) =>
          after && (!edge || i === 0 || i === 4) ? wideGap : layerGap,
        );
        const y = [78 - gaps.reduce((a, b) => a + b, 0) / 2];
        gaps.forEach((g) => y.push(y.at(-1) + g));
        canvas.replaceChildren();
        const isOpen = (row) => after && (!edge || row === 0 || row === 5);
        y.forEach((cy, k) => {
          const shift = after && !edge ? k * 0.8 : 0;
          const color = isOpen(k) ? blue : teal;
          // A connected row denotes one sheet; its repeated markers are schematic.
          canvas.append(
            svg("path", {
              d: "M " + (21 + shift) + " " + cy + " h 118",
              stroke: color,
              "stroke-width": 3,
              "stroke-linecap": "round",
              opacity: 0.6,
            }),
          );
          for (let i = 0; i < 8; i++)
            canvas.append(
              svg("circle", {
                cx: 24 + i * 15.8 + shift,
                cy,
                r: 2.5,
                fill: color,
              }),
            );
        });
        function ruler(row, name, color, x) {
          const y1 = y[row],
            y2 = y[row + 1];
          canvas.append(
            svg("path", {
              d: "M " + x + " " + y1 + " h 6 m -3 0 V " + y2 + " m -3 0 h 6",
              stroke: color,
              fill: "none",
              "stroke-width": 1.3,
            }),
          );
          canvas.append(
            label(x + 10, (y1 + y2) / 2 + 3, name, {
              "font-size": 10.5,
              fill: color,
              "font-family": "Consolas, monospace",
            }),
          );
        }
        ruler(
          0,
          (after ? phases[1] : phases[0]).spacing.toFixed(2) + " Å",
          after ? blue : teal,
          153,
        );
        if (edge && after)
          ruler(2, phases[0].spacing.toFixed(2) + " Å", teal, 153);
        if (edge) {
          const cy = (y[2] + y[3]) / 2;
          canvas.append(
            svg("path", {
              d: "M 137 " + (cy - 14) + " q 8 -4 12 5 l 1 15 q -4 10 -13 7 z",
              fill: "#E5B780",
              stroke: amber,
              "stroke-width": 1.2,
            }),
          );
          canvas.append(
            svg("path", {
              d: "M 148 " + (cy + 9) + " L 165 122 h 22",
              stroke: amber,
              "stroke-width": 1,
              fill: "none",
            }),
          );
          canvas.append(
            label(191, 125, spec.edgeLabel, {
              "font-size": 10.5,
              "text-anchor": "end",
              fill: amber,
              dy: 12,
            }),
          );
        }
        readout.textContent =
          edge && after
            ? "外层 " + phases[1].formula + " · 片芯 " + phases[0].formula
            : phases[Number(after)].formula;
        canvas.setAttribute(
          "aria-label",
          spec.materials[index] +
            "，" +
            spec.states[state] +
            "，" +
            readout.textContent,
        );
      });
      caption.textContent = spec.captions[state];
      box.dataset.state = String(state);
    }
    for (const material of spec.materials) {
      const pane = el("div", "pm-phase");
      const canvas = board("0 0 210 145", material);
      const readout = el("p", "pm-phase-readout");
      pane.append(el("h4", "pm-sub", material), canvas, readout);
      cols.push({ canvas, readout });
      diagrams.append(pane);
    }
    box.append(switcher(spec.states, draw), diagrams, caption, source);
    draw(0);
    return box;
  }

  // A schematic spectrum with two Fe L peaks on a slowly decaying background.
  // Energy is relative to onset. Every map cell is computed from its own spectrum.
  const losses = Array.from({ length: 113 }, (_, i) => -12 + i * 0.5);
  const preEdge = (e) => 0.3 * Math.pow((710 + e) / 705, -3.2);
  const lineShape = (e) =>
    Math.exp(-0.5 * ((e - 3) / 1.75) ** 2) +
    0.48 * Math.exp(-0.5 * ((e - 16) / 2.4) ** 2);
  function amplitude(x, y) {
    const edgePatch =
      (x <= 1 && y >= 1 && y <= 5) || (x >= 6 && y >= 3 && y <= 6);
    return edgePatch
      ? 0.65 + 0.25 * (1 - Math.abs(3.5 - y) / 3.5)
      : 0.04 + 0.028 * ((x + 2 * y) % 4);
  }
  const eventWindow = (e) => e >= 0 && e <= 24;
  const energyToX = (e) => 28 + ((e + 12) * 214) / 56;
  const countToY = (n) => 109 - 77 * n;
  const points = (amp) =>
    losses.map((e) => [
      energyToX(e),
      countToY(preEdge(e) + amp * lineShape(e)),
    ]);
  const pathOf = (pts) =>
    pts
      .map(([x, y], i) => (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2))
      .join(" ");
  function integral(amp) {
    return losses.reduce(
      (sum, e) => sum + (eventWindow(e) ? amp * lineShape(e) * 0.5 : 0),
      0,
    );
  }
  function eelsWidget(spec) {
    const box = header(spec),
      plots = el("div", "pm-eels"),
      caption = el("p", "pm-caption");
    const matrix = board("0 0 112 112", "模拟扫描网格，点击像素或按方向键移动");
    matrix.setAttribute("role", "group");
    matrix.classList.add("pm-scan");
    const output = board("0 0 112 112", "Fe 扣背景积分二维图");
    output.classList.add("pm-map");
    const signal = board("0 0 255 140", "所选像素的模拟电子能量损失谱");
    const n = 8,
      h = 13,
      scan = [],
      colors = [],
      maxArea = integral(
        Math.max(
          ...Array.from({ length: 64 }, (_, i) =>
            amplitude(i % 8, Math.floor(i / 8)),
          ),
        ),
      );
    let x = 0,
      y = 3,
      integrating = false,
      animated = amplitude(x, y),
      frame = 0;
    function cell(x, y) {
      return {
        x: 4 + x * h,
        y: 4 + y * h,
        width: h - 1.0,
        height: h - 1.0,
        rx: 1.8,
      };
    }
    const cursors = [matrix, output].map(() =>
      svg("rect", {
        width: h + 1,
        height: h + 1,
        fill: "none",
        stroke: ink,
        "stroke-width": 2.1,
        rx: 2,
        "pointer-events": "none",
      }),
    );
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = amplitude(i, j),
          area = integral(a) / maxArea,
          attrs = cell(i, j);
        const pixel = svg("rect", {
          ...attrs,
          fill: a > 0.5 ? "#B3CDC5" : "#DFE6E4",
          tabindex: "-1",
          role: "button",
          "aria-label": "第 " + (j + 1) + " 行，第 " + (i + 1) + " 列",
          "data-cell": i + "," + j,
        });
        const mapPixel = svg("rect", { ...attrs, fill: "#EAEBE5" });
        mapPixel.dataset.area = area.toFixed(3);
        pixel.addEventListener("click", () => choose(i, j));
        pixel.addEventListener("keydown", (e) => {
          const delta = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, -1],
            ArrowDown: [0, 1],
          }[e.key];
          if (!delta && !["Enter", " "].includes(e.key)) return;
          e.preventDefault();
          e.stopPropagation();
          choose(
            Math.max(0, Math.min(7, i + (delta?.[0] || 0))),
            Math.max(0, Math.min(7, j + (delta?.[1] || 0))),
          );
          scan[y * 8 + x].focus();
        });
        matrix.append(pixel);
        output.append(mapPixel);
        scan.push(pixel);
        colors.push(mapPixel);
      }
    matrix.append(cursors[0]);
    output.append(cursors[1]);
    const win = svg("rect", {
      x: energyToX(0),
      y: 14,
      width: energyToX(24) - energyToX(0),
      height: 95,
      fill: "#E6F2F0",
    });
    const area = svg("path", { fill: "#79B2A7", "fill-opacity": 0.55 });
    const line = svg("path", {
      fill: "none",
      stroke: teal,
      "stroke-width": 2.3,
      "stroke-linejoin": "round",
      class: "pm-signal",
    });
    const base = svg("path", {
      d: pathOf(points(0)),
      fill: "none",
      stroke: muted,
      "stroke-width": 1.15,
      "stroke-dasharray": "3 3",
    });
    signal.append(
      win,
      area,
      svg("path", {
        d: "M 25 10 V 110 H 247",
        fill: "none",
        stroke: "#97A6A4",
        "stroke-width": 1,
      }),
    );
    for (const val of [0, 16, 32]) {
      const sx = energyToX(val);
      signal.append(
        svg("path", { d: "M " + sx + " 110 v 4", stroke: muted }),
        label(sx, 124, String(val), {
          "text-anchor": "middle",
          "font-size": 10,
          fill: muted,
        }),
      );
    }
    signal.append(
      label(26, 9, "相对强度", { "font-size": 9, fill: muted }),
      label(247, 137, "相对 Fe 起始边的能量损失 / eV", {
        "text-anchor": "end",
        "font-size": 9.5,
        fill: muted,
      }),
      line,
      base,
    );
    const pnote = el("output", "pm-readout"),
      mnote = el("span", "pm-mapnote"),
      sn = el("span", "pm-readout");
    const integralButton = button("扣背景积分", () => {
      integrating = !integrating;
      paint();
    });
    const panes = [
      ["扫描位置", matrix, sn],
      ["该点的能量损失谱", signal, pnote],
      ["Fe 强度图", output, mnote],
    ];
    for (const [title, image, note] of panes) {
      const pane = el("div", "pm-instrument");
      pane.append(el("h4", "pm-sub", title), image, note);
      plots.append(pane);
    }
    function renderTrace(a) {
      line.setAttribute("d", pathOf(points(a)));
      const energies = losses.filter(eventWindow);
      const top = energies.map((e) => [
        energyToX(e),
        countToY(preEdge(e) + a * lineShape(e)),
      ]);
      const bottom = [...energies]
        .reverse()
        .map((e) => [energyToX(e), countToY(preEdge(e))]);
      area.setAttribute("d", pathOf([...top, ...bottom]) + " Z");
    }
    function choose(i, j) {
      scan[y * 8 + x].setAttribute("tabindex", "-1");
      scan[y * 8 + x].setAttribute("aria-pressed", "false");
      x = i;
      y = j;
      scan[y * 8 + x].setAttribute("tabindex", "0");
      scan[y * 8 + x].setAttribute("aria-pressed", "true");
      cursors.forEach((c) => set(c, { x: 3 + x * h, y: 3 + y * h }));
      sn.textContent = "第 " + (j + 1) + " 行 · 第 " + (i + 1) + " 列";
      const desired = amplitude(i, j),
        initial = animated,
        start = performance.now();
      cancelAnimationFrame(frame);
      if (reduced()) {
        animated = desired;
        renderTrace(desired);
      } else {
        function tick(now) {
          const t = Math.max(0, Math.min(1, (now - start) / 210));
          animated = initial + (desired - initial) * (1 - (1 - t) ** 3);
          renderTrace(animated);
          if (t < 1) frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
      }
      paint();
    }
    function paint() {
      win.style.display = area.style.display = integrating ? "" : "none";
      base.style.display = integrating ? "" : "none";
      cursors[1].style.display = integrating ? "" : "none";
      integralButton.setAttribute("aria-pressed", String(integrating));
      integralButton.textContent = integrating ? "返回原始谱" : "扣背景积分";
      pnote.textContent = integrating
        ? "积分 / 全图最大值　" +
          (integral(amplitude(x, y)) / maxArea).toFixed(2)
        : "每个像素都记录一整条谱";
      mnote.textContent = integrating
        ? "浅 → 深　相对强度 0–1"
        : "等待扣背景积分";
      for (const pixel of colors) {
        const t = Number(pixel.dataset.area);
        pixel.setAttribute(
          "fill",
          integrating
            ? "rgb(" +
                [230 - 215 * t, 242 - 135 * t, 240 - 142 * t]
                  .map(Math.round)
                  .join(",") +
                ")"
            : "#EAEBE5",
        );
      }
      caption.textContent = integrating
        ? "浅绿带是教学积分窗口。对每个位置减去虚线背景，将剩余面积填回同一格，就得到右侧元素图。"
        : "点击侧边和片芯的格子，对比 Fe 特征边的强弱。左图是取样位置，右图将在积分后显示 Fe 分布。";
      box.dataset.integrated = String(integrating);
    }
    box.append(plots, integralButton, caption, foot(spec.source));
    renderTrace(animated);
    choose(x, y);
    return box;
  }

  // Custom diagrams use native SVG primitives, with a labeled group for each state.
  const vectorTags = new Set([
    "g",
    "path",
    "circle",
    "rect",
    "ellipse",
    "polyline",
    "polygon",
    "line",
    "text",
  ]);
  const vectorAttrs = new Set([
    "x",
    "y",
    "width",
    "height",
    "rx",
    "ry",
    "cx",
    "cy",
    "r",
    "x1",
    "x2",
    "y1",
    "y2",
    "d",
    "points",
    "fill",
    "stroke",
    "stroke-width",
    "stroke-dasharray",
    "stroke-linecap",
    "opacity",
    "text-anchor",
    "font-size",
    "font-weight",
    "transform",
  ]);
  function vectorNode(spec) {
    if (!spec || !vectorTags.has(spec.tag)) return null;
    const attrs = {};
    for (const [name, value] of Object.entries(spec.attrs || {})) {
      if (vectorAttrs.has(name) && !String(value).includes("url("))
        attrs[name] = value;
    }
    const node = svg(spec.tag, attrs, spec.tag === "text" ? spec.text : null);
    for (const child of spec.children || []) {
      const part = vectorNode(child);
      if (part) node.append(part);
    }
    return node;
  }
  function custom(spec) {
    const box = header(spec),
      canvas = board(spec.viewBox || "0 0 540 280", spec.title),
      caption = el("p", "pm-caption");
    const states = spec.states?.length
      ? spec.states
      : [{ label: spec.title, graphic: spec.graphic, caption: spec.caption }];
    function render(index) {
      const state = states[index];
      canvas.replaceChildren();
      for (const node of [...(spec.shared || []), ...(state.graphic || [])]) {
        const part = vectorNode(node);
        if (part) canvas.append(part);
      }
      caption.textContent = state.caption || "";
      box.dataset.state = String(index);
    }
    if (states.length > 1)
      box.append(
        switcher(
          states.map((s) => s.label),
          render,
        ),
      );
    canvas.classList.add("pm-custom-figure");
    box.append(canvas, caption, foot(spec.source));
    render(0);
    return box;
  }
  function widget(spec) {
    if (spec.type === "phase") return phaseWidget(spec);
    if (spec.type === "eels") return eelsWidget(spec);
    return custom(spec);
  }

  function more(title, text, source) {
    const entry = el("details", "pm-check");
    entry.append(el("summary", "", title), el("p", "", text));
    if (source) entry.append(foot(source));
    return entry;
  }
  function verdict(data) {
    const panel = el("section", "pm-verdict"),
      j =
        data.judgment ||
        (typeof data.verdict === "object" ? data.verdict : null);
    const head = el("header", "pm-verdict-head");
    head.append(
      el("span", "pm-kicker", "Paper Judge"),
      el("h2", "", "证据裁决"),
    );
    panel.append(head);
    if (!j) {
      if (typeof data.verdict === "string")
        panel.append(el("p", "pm-citation", data.verdict));
      for (const item of data.audit || [])
        panel.append(more(item.title, item.text, item.source));
      return panel;
    }
    const banner = el("div", "pm-ruling");
    const grade = el("div", "pm-grade");
    grade.append(
      el("span", "pm-kicker", "导读暂评"),
      el("strong", "", j.grade),
      el("span", "", j.qualifier),
    );
    const words = el("div", "pm-words");
    words.append(el("span", "pm-kicker", "可引用的表述"));
    const claim = el("p", "pm-citation", j.quote);
    words.append(claim);
    const copy = button("复制这句话", async () => {
      let success = false;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(j.quote);
          success = true;
        }
      } catch {
        /* Some offline viewers deny the clipboard API. */
      }
      if (!success) {
        const selection = window.getSelection(),
          range = document.createRange();
        range.selectNodeContents(claim);
        selection.removeAllRanges();
        selection.addRange(range);
        try {
          success = document.execCommand("copy");
        } catch {
          /* Leave text selected. */
        }
        if (success) selection.removeAllRanges();
      }
      copy.textContent = success ? "已复制" : "已选中，请手动复制";
    });
    words.append(copy);
    banner.append(grade, words);
    panel.append(banner, foot(j.source));
    if (j.scores?.length || j.ladder?.length) {
      const columns = el("div", "pm-assessment");
      const scores = el("div", "pm-scores"),
        ladder = el("div", "pm-ladder");
      scores.append(el("h3", "", "六维评分"));
      j.scores?.forEach((score) => {
        const row = el("div", "pm-score"),
          scale = el("div", "pm-scale");
        for (let i = 0; i < 5; i++)
          scale.append(el("i", i < score.value ? "filled" : ""));
        scale.setAttribute("aria-hidden", "true");
        row.append(
          el("strong", "", score.name),
          scale,
          el("b", "pm-numeric", score.value + " / 5"),
          el("p", "", score.note),
        );
        scores.append(row);
      });
      ladder.append(el("h3", "", "证据阶梯"));
      j.ladder?.forEach((item, i) => {
        const rung = el("div", "pm-rung");
        rung.dataset.level = String(i);
        rung.append(
          el("strong", "", item.level),
          el("p", "", item.body),
          foot(item.source),
        );
        ladder.append(rung);
      });
      if (j.scores?.length) columns.append(scores);
      if (j.ladder?.length) columns.append(ladder);
      panel.append(columns);
    }
    if (j.alternatives?.length) {
      panel.append(el("h3", "pm-block-title", "哪种解释仍然说得通？"));
      const alternatives = el("div", "pm-options");
      j.alternatives.forEach((a, i) => {
        const card = el("article", "pm-alternative");
        card.append(
          el("span", "pm-kicker", "解释 " + String.fromCharCode(65 + i)),
          el("h4", "", a.title),
          el("p", "", a.body),
        );
        alternatives.append(card);
      });
      panel.append(alternatives);
    }
    for (const [style, title, body] of [
      ["test", "关键对照实验", j.test],
      ["weak", "最弱推理环节", j.weakest],
    ]) {
      if (!body) continue;
      const line = el("div", "pm-limit " + style);
      line.append(el("strong", "", title), el("p", "", body));
      panel.append(line);
    }
    if (data.audit?.length) {
      const source = el("details", "pm-audit");
      source.append(el("summary", "", "审读记录与复现条件"));
      data.audit.forEach((a) => source.append(more(a.title, a.text, a.source)));
      panel.append(source);
    }
    if (j.quiz?.length) {
      const quiz = el("div", "pm-quiz");
      quiz.append(el("h3", "", "合上论文，你能讲出来吗？"));
      j.quiz.forEach((q, i) => {
        const row = el("div", "pm-question");
        row.append(
          el("strong", "", String(i + 1) + ". " + q.question),
          more("看核对要点", q.answer),
        );
        quiz.append(row);
      });
      panel.append(quiz);
    }
    return panel;
  }
  return { widget, verdict };
})();
