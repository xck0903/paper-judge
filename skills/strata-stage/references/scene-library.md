# 叙事镜头与可运行分镜

问观众现在要判断什么，再选择场景。每份 JSON 都可作为 scripts/build.py 的第一个参数。完整编排见[七类科研材料的十一幕合集](../examples/show.json)。第一段来自镍铁预印本，后半的器件、数字体模与扫描是教学材料。

| 镜头 | 内容入口 | 证据怎样动 |
|---|---|---|
| hero | [开场](../examples/hero.json) | 留一个主图像和一个问题。让视线从全图进入主题。 |
| metric | [过电位](../examples/metric.json) | 按讲稿节点把 340 mV 与 320 mV 放到同一个条件下比较。给 unit、condition 和 values；数值旁保留样品名。 |
| benchmark | [析氧比较](../examples/oer.json) | 三个样品用同一零点、同一单位。values 的 bound 保留下限；控制误差棒必须来自输入数据。 |
| focus | [电镜全貌与侧边](../examples/microscopy.json) · [器件镜头推拉](../examples/device.json) | regions[].box 是整图归一化的左、上、宽、高。split-zoom 保留原图和局部；cinematic-pan 在同一张图上平移放大。 |
| curve | [器件曲线](../examples/performance.json) | 移动同一电压游标，标记两条曲线与数值差。series[].points 按 x 排序，交会读数需注明插值，共同量程外不要假造缺失的对照值。 |
| compare | [同位匹配](../examples/segmentation.json) | 拖分割线，沿同一像素核对灰度和掩膜；pair、labels 和 registered 一起提供。 |
| stack | [断层剖面](../examples/tomography.json) | 转动层叠总览，一步扫多个切面。frames 有序；aspect 为切面高宽比，zScale 是展示空间的层距。物理层距另附单位和来源。 |
| flow | [反应到成像](../examples/flow.json) | nodes 声明 id、label；edges 声明 from、to；steps[].active 与 notes 对应。步骤连线表示实验顺序或有证据的因果，标题写清是哪一种。 |
| video | [时间标注](../examples/video.json) | 按进度定位或原速播放，annotations 给 start、end（秒）和 label。在关键帧附近核对标注。 |
| image、closing | 合集最后一幕示范 closing | 一张原图或一句复述就足够时，让画面停稳。结束时把闭合的证据与尚未解决的问题讲明白。 |

自动选型只处理字段明确的输入。两类证据都可能成立时，显式声明 type 并回到科学问题做判断。例如，同一张 PNG 若用于找铁层，就定位；若用于检验分割，就配准；若要比较比例，就需要粒子统计或其他适用的定量标准。

做另一种主题的演示时先看[Stage 0 策展指南和真实参照](art-direction.md)。输出一个离线文件时，保留分镜、图号与媒体，讲稿在讲者台，观众看到的是当步证据。
