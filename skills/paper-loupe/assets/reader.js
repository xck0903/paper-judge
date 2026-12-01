const data = JSON.parse(document.querySelector("#data").textContent);
const book = document.querySelector("#book"),
  nav = document.querySelector("#contents"),
  dialog = document.querySelector("dialog");
function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function btn(text, fn, cls) {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
function anchor(text, url) {
  const a = el("a", text);
  a.href = url;
  return a;
}
function index(label, id) {
  nav.append(anchor(label, "#" + id));
}
function photo(file, alt) {
  const i = el("img");
  i.src = data.media[file];
  i.alt = alt;
  return i;
}
function detail(item) {
  const d = el("details");
  d.append(el("summary", item.title), el("p", item.text));
  const foot = el("small");
  if (/^https?:\/\//.test(item.url || ""))
    foot.append(anchor(item.source, item.url));
  else foot.textContent = item.source || "";
  d.append(foot);
  return d;
}
function inspect(file, title, text, source) {
  dialog.querySelector("h2").textContent = title;
  const img = dialog.querySelector("img");
  img.src = data.media[file];
  img.alt = title;
  dialog.querySelector("p").textContent = text;
  dialog.querySelector("small").textContent = source;
  dialog.showModal();
}
function companion(id, reason) {
  const s = data.supports[id];
  return btn(s.label + " · " + reason, () =>
    inspect(s.file, s.label + "　" + s.title, s.hint + "\n" + s.role, s.source),
  );
}
document.querySelector("#topic").textContent = data.topic;
book.append(el("h1", data.question), el("p", data.thread, "lead"));
if (data.intro) {
  index("研究背景与团队", "opening");
  const intro = el("section", null, "context");
  intro.id = "opening";
  intro.append(el("h2", data.intro.title), el("p", data.intro.body, "lead"));
  if (data.intro.team) intro.append(el("p", data.intro.team, "role"));
  data.intro.items.forEach((i) => intro.append(detail(i)));
  book.append(intro);
}
if (data.model) {
  const m = data.model,
    layout = el("section", null, "model"),
    copy = el("div"),
    art = el("div", null, "layers");
  for (let i = 0; i < 4; i++) {
    const im = photo(m.file, "");
    im.style.setProperty("--i", i);
    art.append(im);
  }
  art.setAttribute("role", "img");
  art.setAttribute("aria-label", m.caption);
  copy.append(el("h3", m.title), el("p", m.caption));
  const b = btn(
    "展开层片",
    () => {
      const open = art.classList.toggle("spread");
      b.textContent = open ? "合拢层片" : "展开层片";
      b.setAttribute("aria-pressed", String(open));
    },
    "minor mode",
  );
  copy.append(b);
  layout.append(copy, art);
  book.append(layout);
}
data.chapters.forEach((c, i) => {
  const ch = el("article", null, "chapter");
  ch.id = "c" + (i + 1);
  index(c.short || c.title, ch.id);
  ch.append(
    el("div", c.source || "", "sub"),
    el("h2", c.title),
    el("p", c.answer, "lead"),
  );
  const images = c.images,
    panels = c.panels || [],
    views = el("div", null, "pick"),
    space = el("div", null, "workspace"),
    fig = el("figure"),
    pic = el("div", null, "picture"),
    caption = el("figcaption"),
    cap = el("div", null, "caption"),
    notes = el("section", null, "notes");
  let selected = 0;
  const im = photo(images[0].file, images[0].caption);
  pic.append(im);
  cap.append(
    caption,
    btn(
      "放大原图",
      () =>
        inspect(
          images[selected].file,
          images[selected].label,
          images[selected].caption,
          c.source || "",
        ),
      "minor",
    ),
  );
  fig.append(pic, cap);
  space.append(fig, notes);
  ch.append(views, space);
  const panelButtons = el("div", null, "pick"),
    info = el("div");
  info.setAttribute("aria-live", "polite");
  notes.append(panelButtons, info);
  function selectPanel(n) {
    const panel = panels[n];
    [...panelButtons.children].forEach((b, j) =>
      b.setAttribute("aria-pressed", String(n === j)),
    );
    pic
      .querySelectorAll(".region")
      .forEach((b) =>
        b.classList.toggle("active", Number(b.dataset.index) === n),
      );
    const links = el("div", null, "links");
    panel.links.forEach(([key, relation]) =>
      links.append(companion(key, relation)),
    );
    info.replaceChildren(
      el("h3", panel.letter + "　" + panel.title),
      el("p", panel.text),
      el("p", panel.role, "role"),
      links,
    );
  }
  panels.forEach((p, j) => {
    panelButtons.append(btn(p.letter, () => selectPanel(j)));
    p.boxes.forEach((box) => {
      const b = btn("", () => selectPanel(j), "region");
      b.dataset.index = j;
      b.setAttribute("aria-label", "定位 " + p.letter + " " + p.title);
      ["left", "top", "width", "height"].forEach(
        (k, n) => (b.style[k] = box[n] + "%"),
      );
      pic.append(b);
    });
  });
  function changeView(n) {
    selected = n;
    const view = images[n];
    im.src = data.media[view.file];
    im.alt = caption.textContent = view.caption;
    [...views.children].forEach((b, j) =>
      b.setAttribute("aria-pressed", String(n === j)),
    );
    pic.querySelectorAll(".region").forEach((b) => (b.hidden = n !== 0));
    panelButtons.hidden = n !== 0 || !panels.length;
    if (n === 0 && panels.length) {
      selectPanel(
        Number(
          panelButtons.querySelector("[aria-pressed=true]")?.dataset.idx || 0,
        ),
      );
    } else
      info.replaceChildren(
        el("h3", view.label),
        el("p", view.explain || view.caption),
      );
  }
  [...panelButtons.children].forEach((b, j) => (b.dataset.idx = j));
  images.forEach((v, j) => views.append(btn(v.label, () => changeView(j))));
  if (images.length < 2) views.hidden = true;
  changeView(0);
  if (c.role) ch.append(el("p", c.role, "role"));
  c.details.forEach((item) => ch.append(detail(item)));
  if (c.next)
    ch.append(
      anchor(
        c.next,
        i + 1 < data.chapters.length ? "#c" + (i + 2) : "#verdict",
      ),
    );
  book.append(ch);
});
if (data.supports) {
  const list = el("section", null, "appendix");
  list.id = "support";
  list.append(el("h2", "补图索引"));
  const links = el("div", null, "links");
  Object.entries(data.supports).forEach(([k, v]) =>
    links.append(companion(k, v.title)),
  );
  list.append(links);
  book.append(list);
  index("补图索引", list.id);
}
const end = el("footer");
end.id = "verdict";
end.append(el("h2", "哪些结论站得住？"), el("p", data.verdict));
(data.audit || []).forEach((item) => end.append(detail(item)));
book.append(end);
index("判断与替代解释", end.id);
