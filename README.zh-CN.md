# 论文精读镜 与 层映

自己读一篇论文，和站在台上讲它，是两件事。两个技能可以单独安装、单独更新。

**论文精读镜** `$paper-loupe`。先回答“作者想弄清什么”，再给你原图、自绘图和可以点开的基础理论、关键参数、补图及反例。完整判断沿用 Paper Judge 的四部分、证据阶梯、四档可靠性和六维评分。说“在这里读”时直接在对话里看。想发给别人时才生成离线 HTML。[技能](skills/paper-loupe/SKILL.md) · [下载镍铁论文示例](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Paper-Loupe.html)

**层映** `$strata-stage`。把组会或答辩编成由讲稿控制的视觉演示。可以拖动切片堆叠、逐层对照横截面、查看器件爆炸图和播放本地视频。给会场带一个 HTML 就够了。在同一台电脑上，讲者和投影可以分窗。联网手机遥控使用包里的 Scroll Remote 中继版本。[技能](skills/strata-stage/SKILL.md) · [下载七种科研场景示例](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Strata-Stage.html)

## 怎么用

将所需技能目录从 `skills/` 复制到自己的技能目录，保留整棵目录。Codex 的默认路径是 `~/.codex/skills/`。以前安装过的 `paper-judge` 或 `visual-story-reader` 可以移出技能目录，以免重复触发。用下面任意一句开始。

- “用 $paper-loupe 带我读这篇论文和 SI，把我理解晶相归属所需要的基础也讲一下。”
- “用 $strata-stage 把这组断层和视频做成十分钟答辩。我要拿 U 盘去现场。”

离线文件用浏览器打开。如果 GitHub 打开后显示 HTML 源码，把文件保存为 .html 后双击。构建命令见[项目首页](README.md)，视觉依据见[舞台笔记](skills/strata-stage/references/art-direction.md)。

[七种演示材料如何选交互](skills/strata-stage/references/scene-library.md)。精读示例可点 20 个面板核对 14 张补充及扩展图。
