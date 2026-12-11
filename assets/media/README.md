# assets/media —— 视频素材目录

把你的视频文件放在这里即可，**不需要改任何代码**。
<video controls src="city.mp4" title="Title"></video>
<video controls src="重庆火锅.mp4" title="Title"></video>
<video controls src="【4K 混剪】5分半夺走你的硬币-CRT重庆轨道交通·随拍.mp4" title="Title"></video>
## 视频分镜

右侧四个按钮分别加载独立视频，不再跳转到主片的时间点。当前配置为：

- 视频 01：`city.mp4`
- 视频 02：`【佑里】重庆｜勒是雾都｜这是我的重庆印象.mp4`
- 视频 03：`重庆火锅.mp4`
- 视频 04：`【4K 混剪】5分半夺走你的硬币-CRT重庆轨道交通·随拍.mp4`

视频 01、02 已有对应文件；请将视频 03、04 放入本目录，或在 `index.html` 对应按钮的 `data-src` 属性中修改路径。主播放器初始播放 `city.mp4`。

分镜按钮的 `data-title` 属性用于更新播放器标题。按钮缩略图仍使用 `assets/img/clip-1.jpg` 至 `clip-3.jpg`。

主播放器的 WebM 备选源仍可选：

```html
<video controls preload="none" poster="assets/img/video-poster.jpg" playsinline>
  <source src="assets/media/city.mp4"  type="video/mp4">
  <source src="assets/media/city.webm" type="video/webm">
</video>
```

## 推荐参数

- **分辨率**：1920×1080（16:9），竖版内容建议单独做一个模块
- **码率**：H.264 建议 4–8 Mbps，兼顾画质与体积
- **时长**：90 秒左右最抓人
- **大小**：单文件控制在 50MB 以内，加载更快
- **封面**：另存为 `../img/video-poster.jpg`（1600×900），未播放时显示

## 转码参考

```bash
# 生成 MP4（H.264 + AAC）
ffmpeg -i input.mov -c:v libx264 -crf 23 -preset medium -c:a aac -b:a 128k city.mp4

# 生成 WebM（VP9 + Opus）
ffmpeg -i input.mov -c:v libx9 -crf 34 -b:v 0 -c:a libopus city.webm

# 生成封面帧
ffmpeg -i input.mov -ss 00:00:05 -vframes 1 -vf scale=1600:900 ../img/video-poster.jpg
```

> 提示：如果暂时没有视频文件，页面会显示一个「视频位待填充」的占位层，
> 不影响其他功能，也不会报错。
