<!-- bip:project:start -->
# Three Body Atlas RT

[English](README.en.md) · [镜头与来源](docs/sources.md)

跟着一辆公交车穿过亚洲一号，抬头看见八公里外的街区倒悬在云后。你可以随时按下暂停，转身看刚经过的高架，或者直接飞向中轴。

![亚洲一号傍晚，原生混合光追实帧](docs/city.jpg)

| 跟车 | 木卫二近掠 | 木星背面 |
| --- | --- | --- |
| ![路面倒影](docs/coach.jpg) | ![停机坪](docs/ice.jpg) | ![木星城群](docs/shadow.jpg) |

84 秒漫游。一位虚构居民讲起她在公交车上抬头的那一天。以上画面均为 ThreeRT 实帧。体积云、贴图、合成广播和原创配乐见[制作说明](docs/materials.md)。这个独立的非官方作品取材于刘慈欣《三体Ⅲ·死神永生》中的掩体世界。

## 试试这几个机位

按空格播放或暂停，按 M 切换声音。数字键 1 到 6 分别前往亚洲一号、冲入云层、倒悬之城、世界尽头、木卫二、木星之影。按左右方向键前后移动三秒，按 H 隐藏或恢复界面。

- 00:12 跟车时，从湿路上的尾灯倒影看到车窗里的吊环。
- 00:16 从车窗旁升起，冲进积云。00:23.4 随乐队起音穿出云顶，慢下来看整座倒悬的城市。
- 00:34 沿[河湾](src/waterfront.js)找斜拉桥、林荫步道、别墅小院和园区里的玻璃穹顶。
- 00:37 看三颗人造太阳依次熄灭。前 53 秒沿连续轨迹穿过城市。
- 00:54 在北端太空港，找到从木卫二前方飞过的小艇。
- 拖动或按 F 接管镜头。WASD 移动，Q / E 升降，Shift 加速，滚轮或双指缩放。R 回到刚才的时间点。自由飞行允许穿过建筑，城内与外景用分镜切换。

![倒悬河湾与园区，ThreeRT 实帧](docs/river.jpg)

## 浏览器

安装 Node.js 24 后在项目目录运行以下命令。

```sh
npm ci
npm run dev
```

打开终端给出的地址。追加 `?t=16&play` 从穿云段静音自动播放，按 M 听中文旁白。`?detail=low` 降低几何密度。浏览器使用 Three.js，建议 Chrome 和 WebGPU。原生混合光追需要下方的 ThreeRT 主机。

## 在 Mac 运行 ThreeRT

准备 Xcode 命令行工具、Rustup 和 Node.js 24。下方命令从项目根目录开始，在旁边单独检出渲染器。已安装同版本的开发者可以直接指定 THREERT_ROOT。

```sh
git clone https://github.com/meshy-dev/ThreeRT.git ../ThreeRT
export THREERT_ROOT="$(cd ../ThreeRT && pwd)"
git -C "$THREERT_ROOT" checkout 415c3d149534198051d77bb09ddcd3c4f9325cfe
(cd "$THREERT_ROOT" && npm ci && cargo --version)
npm run native:build
npm run native
```

首次启动会编译着色器。按问号打开指南查看渲染状态。双击「打开亚洲一号.command」可重开现有版本，修改后需要再次构建。`npm run mac` 在 out 下生成本地自签的应用，未做对外分发公证。此项目未部署，未设置 ThreeRT 在线下载地址。

## 导出与验证

安装带 libx264 的 FFmpeg 后，用 `npm run film -- 16 42` 导出穿云和城市揭示段，或用 `npm run film` 输出全片。固定 2560 × 1072、24 fps，含中文旁白、广播、配乐与音效，输出在 out 下。临时逐帧 PNG 目录会在命令行显示，整片需要数 GB 空间，已有同名文件不会覆盖。

`npm test` 检查几何、镜头边界与取景。`npm run build && npm run test:browser` 用本机 Chrome 检查两个视口和播放交互。在 Apple M5 Max 上验证了原生 Metal 混合光追、分段导出和 Mac 应用。实时速度取决于设备，导出帧率与实时帧率分开计算。

欢迎从[镜头](src/director.js)、[城区](src/city.js)或[天体](src/orbit.js)开始修改。反馈画面问题时请附镜头时间、渲染器和截图。代码采用 [MIT](LICENSE)，原著和天体图像的来源及使用边界见[影像说明](docs/sources.md)。

## 给 GitHub 读者的礼物

欢迎到[造物矩阵](https://zaowujuzhen.com/about)分享你的创作过程。兑换码 **GITHUB** 对应[一个月的会员礼物](https://zaowujuzhen.com/prime?plan=monthly&discount=GITHUB)，每个账号一次，具体以领取页为准。
<!-- bip:project:end -->

<!-- bip:creator:start -->
## 关于作者

你好，我是 **Cell 细胞**。我写代码，也写文章，把好奇心做成作品，探索更自主的工作与生活。

- [个人站 · cellinlab.com](https://cellinlab.com/)：作品、文章与联系入口。
- [造物矩阵](https://zaowujuzhen.com/about)：连接正在创造的人、作品与实践；公开创作记录、会员内容与交流是其中的一部分。
- [X · @cellinlab](https://x.com/cellinlab)：公开探索和开发进展。

扫码加我微信，备注 **GitHub** 就行。点击图片可查看原图。

<table>
  <tr>
    <td align="center" width="33%"><a href="public/wetouch/wechat.webp"><img src="public/wetouch/wechat.webp" alt="Cell 细胞个人微信二维码" width="180"></a><br>个人微信</td>
    <td align="center" width="33%"><a href="public/wetouch/wechat-channels.webp"><img src="public/wetouch/wechat-channels.webp" alt="Cell 细胞视频号二维码" width="180"></a><br>视频号</td>
    <td align="center" width="33%"><a href="public/wetouch/wechat-official.webp"><img src="public/wetouch/wechat-official.webp" alt="Cell 细胞呀微信公众号二维码" width="180"></a><br>公众号 · Cell 细胞呀</td>
  </tr>
</table>

## 赞助

如果这些项目对你有帮助，也欢迎支持我的持续探索。

<table>
  <tr>
    <td align="center" width="50%"><img src="public/sponsor/zfb.webp" alt="支付宝赞助二维码" width="180"><br>支付宝</td>
    <td align="center" width="50%"><img src="public/sponsor/wx.webp" alt="微信赞赏二维码" width="180"><br>微信赞赏</td>
  </tr>
</table>
<!-- bip:creator:end -->

## License

[MIT](LICENSE)。使用模板请保留原许可证中的版权和许可声明。作者介绍、联系与赞助区是可配置内容，不是额外的授权条件。
