<!-- bip:project:start -->
# Three Body Atlas RT

[简体中文](README.md) · [Sources and credits](docs/sources.md)

Follow a city bus through Asia One. Eight kilometres overhead, another neighbourhood hangs upside down behind the clouds. Pause, turn around to see the elevated tracks you just passed, or fly towards the axis.

<p align="center">
  <a href="docs/city.jpg"><img src="docs/asia-one.gif" width="100%" alt="An inverted city, a ferry on the river, a climb to the axis and Europa over the spaceport"></a>
  <br>
  <sub>Four shots from the 120-second ThreeRT render · Click the preview for a full-resolution still</sub>
</p>

| Street level | Europa pass | Jupiter’s shadow |
| --- | --- | --- |
| ![Reflections](docs/coach.jpg) | ![Spaceport](docs/ice.jpg) | ![Habitats](docs/shadow.jpg) |

An unofficial interpretation of the Bunker World in Liu Cixin’s *Death’s End*. The 120-second tour follows a fictional resident’s memory of the bus home. [Production notes](docs/materials.md) document volumetric clouds, textures, Mandarin narration, transit announcements and original score. All stills were captured in ThreeRT.

## Explore

Space plays or pauses. Keys 1–8 jump to the boulevard, ascent, inverted city, river run, quayside, north terminus, Europa and Jupiter. Left and right seek three seconds. H hides the controls. M toggles sound. Try the wet road at 00:12, the orchestral entrance as the camera clears the cumulus at 00:23.4, and the half roll starting at 00:28. Follow a ferry past the traffic on the cable-stayed bridge and go under the deck at 00:45.5. At 00:52 the camera banks towards the ferry landing. Listen for footsteps and cups on the café terrace at 01:00. Rise back towards the axis at 01:09 and watch the rooftop lights emerge as the three suns switch off. The first cut comes at 01:29. Look for the shuttle crossing Europa after 01:30.

Drag or press F to take over. Use WASD, Q/E, Shift and the wheel or pinch gesture. R returns to the tour. Free flight has no collision detection. A cut separates interior and exterior views.

| Bridge traffic | Under the deck | Ferry landing |
| --- | --- | --- |
| ![Bridge traffic](docs/river.jpg) | ![Reflections](docs/bridge.jpg) | ![Landing](docs/landing.jpg) |

![The evening café terrace in ThreeRT](docs/quay.jpg)

![Rooftop beacons along the cylinder at night](docs/night.jpg)

[Compare the two night renders](docs/night.html) by opening the file locally. Both frames use the same camera pose.

## Browser

Use Node.js 24 and a recent Chrome with WebGPU.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Add `?t=16&play` to autoplay muted on the ascent, or `?detail=low` to reduce scene density. Use `?t=51` to approach the landing or `?t=77` for the lights at night. The browser approximates water reflections with a local tangent plane. Native hybrid ray tracing uses the desktop host below.

## ThreeRT on Mac

Install the Xcode command line tools, Rustup and Node.js 24. From the project root, check out the tested runtime next to this project or set THREERT_ROOT to an existing checkout.

```sh
git clone https://github.com/meshy-dev/ThreeRT.git ../ThreeRT
export THREERT_ROOT="$(cd ../ThreeRT && pwd)"
git -C "$THREERT_ROOT" checkout 415c3d149534198051d77bb09ddcd3c4f9325cfe
(cd "$THREERT_ROOT" && npm ci && cargo --version)
npm run native:build
npm run native
```

Allow time for shader compilation. Press ? to see the renderer status. Rebuild after changes. `npm run mac` creates a locally ad-hoc signed bundle under out, without notarization. No hosted package or deployment is configured.

## Export and test

With FFmpeg and libx264, run `npm run film -- 36.25 78.833333` for the bridge, quayside and night sequence, or `npm run film` for the entire tour. Output is a 2560 × 1072 movie at 24 fps with Mandarin narration, an original score and stereo effects under out. The temporary PNG sequence needs several GB for the full tour. Existing video files are protected from overwrites.

Run `npm test` and `npm run build && npm run test:browser` with Chrome installed. The native Metal renderer, shot export and app launch were tested on an Apple M5 Max. The offline frame rate says nothing about live performance.

To contribute, start with the [camera path](src/director.js), [city](src/city.js) or [orbital scene](src/orbit.js). Include the timestamp, renderer and screenshot with visual bug reports. Code is [MIT](LICENSE). See [credits](docs/sources.md) for imagery and literary rights.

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
