import { drawEvidence, sliceStrip } from "treatments";
// Draw in the upstream engine's 1920 × 1080 logical space.
const show = JSON.parse(document.getElementById("manifest").textContent);
const files = show.media;
export const videoState = { playing: false, element: null };
const font = 'system-ui,"PingFang SC","Microsoft YaHei",sans-serif';

function picture(name) {
  const image = new Image();
  image.src = files[name];
  return image;
}
function fit(context, image, x, y, width, height) {
  const iw = image.videoWidth || image.naturalWidth,
    ih = image.videoHeight || image.naturalHeight;
  if (!iw || !ih) return;
  const scale = Math.min(width / iw, height / ih);
  const w = iw * scale,
    h = ih * scale;
  context.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
}
function wrap(draw, value, x, y, width, size, weight, color) {
  const g = draw.g;
  g.save();
  g.fillStyle = color;
  g.font = weight + " " + size + "px " + font;
  g.textBaseline = "top";
  let line = "";
  for (const char of value) {
    if (char === "\n" || (line && g.measureText(line + char).width > width)) {
      g.fillText(line, x, y);
      y += size * 1.26;
      line = "";
      if (char === "\n") continue;
    }
    line += char;
  }
  if (line) {
    g.fillText(line, x, y);
    y += size * 1.26;
  }
  g.restore();
  return y;
}
function scene(item, index) {
  const frames = (item.pair || item.frames || [item.poster || item.image])
    .filter(Boolean)
    .map(picture);
  let video = null;
  if (item.type === "video") {
    video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = files[item.video];
  }
  const scene = {
    title: item.title,
    steps: item.notes,
    mode: item.type,
    draw(d, p, { step }) {
      const g = d.g;
      if (videoState.element !== video) {
        videoState.element?.pause();
        videoState.playing = false;
        videoState.element = video;
      }
      if (drawEvidence(d, item, frames, p, step, index, show.scenes.length))
        return;
      let indexZ = Math.min(frames.length - 1, Math.floor(p * frames.length));
      if (item.type === "stack" && item.notes.length === frames.length + 1)
        indexZ = Math.max(0, step - 1);
      if (item.layout === "sweep" && step > 0)
        indexZ = Math.min(
          frames.length - 1,
          Math.floor(
            Math.max(0, (p * item.notes.length - 1) / (item.notes.length - 1)) *
              frames.length,
          ),
        );
      const art = frames[indexZ];
      let display = art;
      if (video && Number.isFinite(video.duration)) {
        if (!videoState.playing && !video.seeking) {
          const target = Math.min(
            Math.max(0, video.duration - 0.06),
            p * video.duration,
          );
          if (Math.abs(target - video.currentTime) > 0.1)
            video.currentTime = target;
        }
        if (video.readyState >= 2) display = video;
      }
      g.save();
      const wash = g.createLinearGradient(0, 0, 1120, 0);
      wash.addColorStop(0, "#090b10");
      wash.addColorStop(0.66, "#090b10");
      wash.addColorStop(1, "rgba(9,11,16,0)");
      g.fillStyle = wash;
      g.fillRect(0, 0, 1120, 1080);
      d.text(item.kind || show.title, 82, 103, { s: 32, w: 500, c: "#afbed2" });
      const after = wrap(d, item.title, 78, 294, 635, 83, 650, "#f2f4fa");
      wrap(d, item.line, 82, after + 48, 580, 39, 450, "#b4becb");
      if (!scene.group || step > 0) {
        if (scene.group) {
          g.fillStyle = "#090b10";
          g.fillRect(744, 75, 1100, 850);
        }
        fit(g, display, 742, 80, 1095, item.type === "stack" ? 690 : 830);
      }
      if (item.type === "stack") {
        sliceStrip(d, frames, indexZ);
        const label =
          step === 0 && scene.group
            ? "可旋转切片堆叠"
            : "切面 " + (indexZ + 1) + " / " + frames.length;
        d.text(label, 1295, 920, { s: 29, w: 500, c: "#bad1fe", a: "center" });
      } else if (item.type === "video" && video?.readyState >= 2) {
        d.text(video.currentTime.toFixed(1) + " s", 1285, 922, {
          s: 30,
          c: "#bad1fe",
          a: "center",
        });
      }
      g.strokeStyle = "#343b48";
      g.beginPath();
      g.moveTo(82, 966);
      g.lineTo(1835, 966);
      g.stroke();
      wrap(d, item.source, 82, 988, 1590, 27, 450, "#b9bfca");
      d.text(
        String(index + 1).padStart(2, "0") +
          " / " +
          String(show.scenes.length).padStart(2, "0"),
        1832,
        1007,
        { a: "right", s: 26, c: "#b9bfca" },
      );
      g.restore();
    },
  };
  if (item.type === "stack") {
    scene.setup = (group, { THREE }) => {
      const loader = new THREE.TextureLoader();
      const spacing = item.zScale ?? 0.11;
      item.frames.forEach((name, i) => {
        const tex = loader.load(files[name]);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          opacity: 0.62,
        });
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(2.3, 2.3 * item.aspect),
          mat,
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = (i - (item.frames.length - 1) / 2) * spacing;
        group.add(mesh);
      });
    };
    scene.cam = () => ({ az: 0.4, el: 0.57, d: 4.6, shift: 0.18 });
  }
  return scene;
}
export const scenes = show.scenes.map(scene);
export const i18n = {
  title: show.title,
  h1: show.title,
  sub: show.subtitle || "",
  howto: "滚动讲稿 · 上下键逐步推进 · 拖动三维视图旋转",
  end: "报告结束",
};
