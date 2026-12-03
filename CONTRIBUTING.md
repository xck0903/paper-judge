# Contributing

When proposing a reading criterion, show a claim the current framework misjudges. Include the figure or SI anchor, the supporting evidence, and how the revised criterion changes the judgment. Start with the [evidence ladder](skills/paper-loupe/references/evidence-ladder.md).

Test a fresh reader build with the network disabled. Check panel navigation, figure zoom, side-by-side supplements, keyboard focus, and a narrow screen. Label original data, paper figures, and teaching diagrams. Keep private notes and unpublished research in the workspace where they belong.

Run the browser test with Playwright installed and Chromium available.

```sh
node tests/interactive.cjs
```

Set `CHROME_PATH` to use an installed Chrome binary.
