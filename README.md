# Paper Loupe

Paper Loupe succeeds Paper Judge in this repository. It guides readers through a paper's argument, original figures, and supporting information, then helps them evaluate which claims they can cite. [中文使用说明](README.zh-CN.md)

[Download the illustrated nickel–iron electrocatalysis reader](demos/Paper-Loupe.html). Save the HTML and open it in a modern browser. The file works offline.

## Start reading

- Follow the opening argument map from the research question to the weakest link.
- Select a letter to highlight a panel on the full figure. Try Figure 4C and open S25 to compare the lattice image with the iron map. The figure supports zoom and keyboard navigation.
- Use **精要 / 深挖** to switch reading depth. Try the EELS teaching diagram and visit **证据裁决** for the six evidence scores, competing explanations, and a comprehension check.

## Install or upgrade

Copy the entire [skills/paper-loupe](skills/paper-loupe) directory into your agent's skill directory. In Codex, invoke `$paper-loupe`. If an earlier `paper-judge` or `visual-story-reader` is still installed, move the old skill directory out of discovery. Existing notes can stay in their current folders. The original [Paper Judge evaluation method](skills/paper-loupe/references/paper-judge-v1.md) is included for reference.

## Rebuild the demo

Use Python 3 from the repository root. The builder uses the standard library.

```sh
python skills/paper-loupe/scripts/build.py skills/paper-loupe/examples/reader.json demos/Paper-Loupe.html
```

The software is MIT licensed. The [figure credits](skills/paper-loupe/examples/FIGURES.md) identify the CC BY 4.0 source material and teaching diagrams.

Looking for the presentation skill? [Strata Stage has its own project.](https://github.com/xck0903/strata-stage)
