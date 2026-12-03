# Paper Loupe · Strata Stage

Two independent agent skills for academic work. **Paper Loupe is the successor to Paper Judge** and provides the current paper-reading workflow in this repository. **Strata Stage** adapts the MIT-licensed Scroll Remote runtime for scientific presentations. [中文使用说明](README.zh-CN.md)

| Skill | Use it for | Standalone demo |
|---|---|---|
| [Paper Loupe](skills/paper-loupe/SKILL.md) | Follow a paper's argument, inspect figure panels beside their supporting evidence, learn the measurement, and decide which claims hold up. | [Download the illustrated reader](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Paper-Loupe.html) |
| [Strata Stage](skills/strata-stage/SKILL.md) | Present scientific figures, quantitative comparisons, tomography slices, devices, and video in a lab meeting or defense. | [Download the eleven-scene gallery](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Strata-Stage.html) · [Download the light editorial example](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Strata-Stage-Editorial.html) |

Save a demo as an HTML file and open it in a modern browser. Each file works offline and can be carried on a USB drive. The examples distinguish open-access paper figures from synthetic teaching materials.

## Install or upgrade

Copy the desired directory under `skills/` to your agent's skill directory, keeping the folder name and contents. In Codex, invoke `$paper-loupe` or `$strata-stage`. When upgrading from Paper Judge or Visual Story Reader, install `paper-loupe/` and move the old skill directory out of discovery. Any reading notes you saved can stay in their existing folders.

Try Figure 4C in the reader. Open S25 to compare the lattice image and the iron map side by side. Use **精要 / 深挖** to switch reading depth and **证据裁决** to reach the evidence assessment.

In Strata Stage, use **观众窗** to open the projector window on the same computer. The scene button and scrubber control the view, while **主题** previews four designs. The gallery includes animated focus, a live chart cursor, a 3D stack with a 2D fallback, a process diagram, and video.

## Rebuild a demo

From the repository root with Python 3.9 or later:

```sh
python skills/paper-loupe/scripts/build.py skills/paper-loupe/examples/reader.json demos/Paper-Loupe.html
python skills/strata-stage/scripts/build.py skills/strata-stage/examples/show.json demos/Strata-Stage.html
python skills/strata-stage/scripts/build.py skills/strata-stage/examples/oer.json demos/Strata-Stage-Editorial.html
```

The builders use the Python standard library. To prepare a self-hostable version for phone control, pass an empty destination directory and `--web` to the stage builder. The [stage author's guide](skills/strata-stage/references/scene-library.md) describes the manifest fields. The [relay guide](skills/strata-stage/upstream/docs/GUIDE.md) explains the hosted setup.

## Credits

Project code is MIT licensed. Paper figures are covered by their [CC BY 4.0 attribution](skills/paper-loupe/examples/FIGURES.md). The presentation package includes the [Scroll Remote and three.js licenses](skills/strata-stage/NOTICE.md). Earlier Paper Judge criteria are documented in the [reader's references](skills/paper-loupe/references/paper-judge-v1.md).
