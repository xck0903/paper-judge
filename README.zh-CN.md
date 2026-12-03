# 论文精读镜与层映

**论文精读镜是 Paper Judge 的新版入口。** 两个技能可分别安装，日常精读用 `$paper-loupe`，组会或答辩用 `$strata-stage`。

| 技能 | 可以拿它做什么 | 离线成品 |
|---|---|---|
| 论文精读镜 | 沿论证主线读论文，逐子图追 SI，理解关键测量，判断主张能否引用。 | [下载镍铁论文精读](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Paper-Loupe.html) |
| 层映 | 在组会或答辩上用同一套讲稿控制显微图特写、数据游标、断层和视频。 | [下载十一幕合集](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Strata-Stage.html) · [下载纸白版析氧比较](https://raw.githubusercontent.com/xck0903/paper-judge/main/demos/Strata-Stage-Editorial.html) |

## 安装和升级

把 `skills/` 下对应技能的整棵目录复制到自己的技能目录。Codex 通常使用 `~/.codex/skills/`。从旧版升级时，将旧的 `paper-judge` 或 `visual-story-reader` 技能目录移出发现路径，之后用 `$paper-loupe` 调用。已经保存的判读笔记可以放在原处。

- **精读**。打开示例，点图 4C 再打开 S25，就能并排看晶格图和铁元素图。试试「精要 / 深挖」、键盘左右键、原图缩放，以及可点像素的 EELS 教学示意。六维评分、最弱证据、竞争解释和自测题集中在「证据裁决」。也可以在对话里请 Agent 逐图带读。[精读镜技能](skills/paper-loupe/SKILL.md)
- **放映**。打开示例后点「观众窗」，可把纯放映画面拖到投影屏。底部控制条负责跳幕、调整本幕进度、试切四套主题和原速播放视频。可按明暗场、报告主题和证据类型来编排。[层映技能](skills/strata-stage/SKILL.md) · [主题选择](skills/strata-stage/references/art-direction.md) · [镜头与分镜](skills/strata-stage/references/scene-library.md)

若浏览器直接显示 HTML 源码，将文件另存为 `.html`，再用现代浏览器打开。三份成品都可独立离线打开。重建命令和手机遥控的联网配置见[项目首页](README.md#rebuild-a-demo)。
