# Paper Loupe · Strata Stage

Two independent agent skills for academic work. Paper Loupe succeeds Paper Judge. Strata Stage adapts the MIT-licensed Scroll Remote runtime for scientific presentations. [中文使用说明](README.zh-CN.md)

| Skill | Use it for | Try the standalone example |
|---|---|---|
| [Paper Loupe](skills/paper-loupe/SKILL.md) | Understand a paper, follow figures and SI, learn the measurement, judge the inference. | [Download the illustrated reader](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Paper-Loupe.html) |
| [Strata Stage](skills/strata-stage/SKILL.md) | Present devices, ordered tomography slices and local video at a lab meeting or defense. | [Download the seven-scene gallery](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Strata-Stage.html) |

Save the HTML locally and open it in a modern browser. You can carry either file on a USB drive. The examples contain a sourced open-access paper and clearly labeled synthetic teaching material.

## Install

Copy either directory under `skills/` into your agent's skills directory, keeping its folder name and contents. In Codex the two invocation names are `$paper-loupe` and `$strata-stage`. If you installed an earlier `paper-judge` or `visual-story-reader`, move that old installation out of discovery after installing the replacement. Existing notes remain yours.

## Rebuild a demo

From the repository root with Python 3.9 or later:

```sh
python skills/paper-loupe/scripts/build.py skills/paper-loupe/examples/reader.json demos/Paper-Loupe.html
python skills/strata-stage/scripts/build.py skills/strata-stage/examples/show.json demos/Strata-Stage.html
```

The builders use the Python standard library. Change the manifest or replace the local media, then rebuild. To generate a self-hostable web directory for phone control, pass an empty destination directory plus `--web` to the stage builder. See its skill guide before configuring the upstream Worker. Offline demos require no account, server or network.

## Credits

Project code is MIT licensed. Paper figures are covered by their [own CC BY 4.0 attribution](skills/paper-loupe/examples/FIGURES.md). The presentation package preserves the [Scroll Remote and three.js licenses](skills/strata-stage/NOTICE.md). Earlier Paper Judge methods and history are preserved in the reader's references and Git history.

[Seven runnable examples and authoring guide](skills/strata-stage/references/scene-library.md).
