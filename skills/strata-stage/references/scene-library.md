# 从问题选舞台

先写观众要完成的观察动作，再选数据表示和字体层级。读者要判断位置时保留原像，比较数值时交给同单位的轴。若一幕同时包含曲线和显微图，先问这一步要回答性能还是位置；可以拆为前后两幕。文件扩展名不足以决定交互。

| 要回答的问题 | 可独立构建的范例 | 观众操作与画面变化 |
|---|---|---|
| 器件里哪层走线？ | [器件解剖](../examples/device.json) | 银灰展台同时留全貌与局部。每一步移动定位框，并更新细部特写。|
| 达到同一电流谁更省电压？ | [电催化比较](../examples/oer.json) | 在浅底横向量尺上依次突出对照、掺铁、边缘样品。下限用箭头。|
| 这个结论来自哪个局部？ | [电镜取证](../examples/microscopy.json) | 暗场全图锁定原位，独立放大区从核心移到上表层、再到侧边。|
| 工作区间内哪个器件输出更高？ | [器件性能](../examples/performance.json) | 双曲线共用坐标轴，横向游标联动每组最近样点的数值。|
| 孔的位置随深度怎样变？ | [断层](../examples/tomography.json) | 一步看体堆叠，一步连续扫切片。缩略带保留当前深度。|
| 分割边界与原始信号吻合吗？ | [配准对照](../examples/segmentation.json) | 拖分界，在同一像素位置对比原始切面与分割叠加；必须先校验配准。|
| 变化出现在哪一帧？ | [动态视频](../examples/video.json) | 滚动控制时间；本地讲稿台可切原速播放。保留时间读数和海报帧。|

每个 JSON 都可替换 show.json 作为生成器输入。type 可显式给出或用 auto。values 需要 unit、condition 和 label、value，可带 bound；series 要有 xLabel、yLabel 和一组或多组有序 points；regions 使用归一化 [左,上,宽,高]；pair 提供两张图和 labels，要求 registered 为真。单纯显示一幅图也合理。新题材如果更需要流程、配平或误差传播图，应单独设计视图，先让观众用它回答真实问题。

## 借鉴的具体动作

- Apple 的产品展示从整体过渡到结构与功能，适合器件拆解与局部特写。用一行标题和一个主对象留出视线空间。[AirPods Pro](https://www.apple.com/airpods-pro/)
- NASA 把同一目标的不同观测结果并列，可作为保留方向和共同参照的设计参考。做成滑动对比前，还要验证像素是否对齐。[Hubble 与 Webb 的创生之柱](https://science.nasa.gov/asset/webb/pillars-of-creation-hubble-and-webb-images-side-by-side/)
- 数据图先固定单位和定义，再允许读者比较。现场放大数字，让对应的数据点与读数同时变化。[Our World in Data 太阳能组件价格图](https://ourworldindata.org/grapher/solar-pv-prices)
- 示范动作与性能证据分幕，以及同一对象从平面到立体的往返，可继续参阅 [Claude、Apple 和三宅一生的案例](art-direction.md)。这里只借鉴组织方式；示例使用本项目素材和有署名的研究图。
