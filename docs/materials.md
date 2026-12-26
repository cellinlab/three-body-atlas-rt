# 亚洲一号 · 材料记录

以下十一张原创纹理由 OpenAI 内置 ImageGen 生成，随后编码为 JPEG 或带透明通道的 WebP。实际渲染帧在 README 中。楼层、公交、道路、舱体与港口使用三维几何。玻璃后的细节来自贴图。树冠以交叉面片与树干组合，近看仍能看见面片。第六版实际使用十张，第二版的云层图片保留作材料记录。

## 积云与出云机位

[积云形态](../src/cumulus.js)将对流柱和两级小云瓣合成三维距离场。原生版网格为 256 × 104 × 241，另存两条向光路径的光学厚度。[体积渲染器](../src/airlight.js)用不同速度的气流扭曲轮廓，按场景深度和累计透光率提前停止。导出时近、远两片云场最多采样 126 和 52 步，实时模式为 64 和 26 步，低配模式为 35 和 15 步。照明采用预估遮蔽，未求解流体或多重散射。侧面近看可能看到采样噪点。

[镜头](../src/director.js)在约第 22–23 秒进入云核，城市和灯光被云体遮住，曝光仍为正常值。23.4 秒前后出云，随后扩大视角、降低速度。约第 28–36 秒，镜头绕视线旋转半圈，下降时让河道保持在画面中央。桥下会稍稍抬头，出桥后从水面转向右岸，掠过码头，再沿滨河街道低飞。约第 69 秒越过楼群，回到轴线。

## 河岸和建筑

[河岸街区](../src/waterfront.js)以弧长划定河岸和两侧的建造范围。沿岸布置公园步道、斜拉桥、别墅庭院、温室和科研楼。塔楼轮廓有空中连廊双塔、花园圆塔、退台楼、螺旋塔和观景尖塔。[近岸](../src/quays.js)增加分层裙楼、店面、树木和护栏。桥下增加横梁、斜撑和检修灯。街区规划是视觉演绎。

[河道](../src/channel.js)沿筒壁弯曲。低空航线附近的[水面](../src/water.js)用两组行波逐帧改变网格高度与法线。46 组不同波长的波纹随水流移动。ThreeRT Hybrid 在曲面上计算反射。浏览器用机位下方的切平面做一次镜像渲染，远处的倒影会有偏差。离开近岸后切换为简化材质。

[八艘渡船](../src/ferries.js)按各自的航速和航道偏移行驶。泡沫几何沿着船经过的河道展开，尾浪宽度随距离增加。水波和船只按影片时间计算，拖回同一时间点可重现。没有求解水流与船体的双向作用。

## 有人的河岸与夜景

[河畔晚市](../src/market.js)沿岸铺设路面、灯具、遮阳篷和临水店面。两艘系泊船沿用渡船的船体。咖啡馆使用内景图左半部分作为橱窗后景，前方另建桌椅、灯、杯子和坐席。室内没有完整的三维空间。

[行人](../src/residents.js)采用分部件实例绘制，按步幅和速度计算落脚点、膝关节和手臂摆动。206 名居民分布在公交沿线、河岸、码头和咖啡馆，随距离裁剪。[车流](../src/crossing.js)按桥面坡度和河岸曲线行进。角色、衣着和行为由程序生成，近看仍可辨认出简化的人物模型。人车采用预定路线，没有交通信号和动态避障。

[城市灯点](../src/beacons.js)沿建筑屋顶、两岸和横向主路布置。上一版的窗格在远景缩小后容易混在一起，俯拍时还会被屋顶遮住。新版按距离调整发光点的尺寸，用场景深度处理遮挡。高画质场景中有 71,518 个发光点，单批绘制。灯点的亮度随日落提升，不会逐个照亮周围建筑。露台和码头另设局部光源。

## 声音

[剧本与时间码](narration.zh.srt)记录 11 句虚构居民的回忆和 3 条车港广播。女声采用豆包 Seed TTS 3.0 预置 narrator，语速 0.93，48 kHz。公交、气闸与放行提示使用 MiniMax speech-2.8-hd 的预置男声，32 kHz。未使用克隆音色。OpenAI Sound 生成独立的原创无歌词配乐、公交街道、穿云、河水、渡船引擎和太空港环境音。

[混音脚本](../scripts/mix.mjs)接受本地独立声部文件，输出[完整混音](../public/audio/asia-one-zh.m4a)与一条仅含音乐和音效的音轨。播放和导出可直接使用完整混音。独立声部未随源码分发。保留第三版的声音分轨，风声在云核内迅速降低。配乐裁去开头 235 毫秒，配合第 23.4 秒的出云画面。两句居民旁白相应推至 25.97 秒和 30.58 秒。第五版在两段原配乐之间补入 24 秒原创器乐。第 36 至 56 秒留给音乐、水声与引擎，两次近距离会船分别偏左和偏右，右侧引擎叠加短回声。新增的 `v5glide.wav`、`v5river.wav`、`v5launch.wav` 可以放在第一组分轨旁，或通过第二个目录参数指定位置。

第六版在原河上飞行和关灯之间增加十六秒。OpenAI Sound 生成了街区的钢琴与弦乐、室外露台声和脚步。用混音脚本的第三个目录参数指定 `v6blue.wav`、`v6street.wav` 和 `v6foot.wav` 所在文件夹。后八条对白和字幕相应顺延。

旁白使用这条语气指令。

> 用讲述亲身回忆的口吻，平静、低沉、亲切。靠近话筒，语气克制，像在和身边一个人轻声交谈。句尾放轻，留出停顿。

## ImageGen prompts

### [咖啡馆内景](../public/maps/cafe.jpg)

Photoreal VFX environment texture. A very wide 3:1 rectangular orthographic front elevation of the luminous interior of a modern East Asian riverside coffee house at dusk seen from just outside through the clear glass. Edge to edge interior panorama with NO borders or signage, only what's behind the glass, fill every pixel. Flat direct frontal lens. Warm pools of apricot light, soft cream pendant globes hanging at different levels, a long dark walnut coffee counter and potted plants at the far left, beautiful brushed chrome espresso machine, coffee grinders and stacks of white cups, shelves of coffee bags, pastry case at center, small round tables and wooden chairs to the right. Dark teal tiled walls, a few caramel leather banquettes, many fine details. Lived-in, intimate, contemporary and understated. Architectural photography with realistic atmospheric falloff, cinematic but very sharp. Perfectly level. No exterior street or pavement, no text, no words, no graphics, no legible menus, no people, no window frames. Wide panoramic horizontal.

### [楼宇幕墙](../public/maps/tower.jpg)

Generate one photorealistic texture map for a 3D skyscraper, square 1:1 edge to edge. A perfectly orthographic telephoto scan of EXACTLY the entire flat rectangular front facade of a massive high-rise tower at blue hour in a dense Asian metropolis in 2090. All edges cut into ongoing building grid, no corners, NO sky, NO ground, NO margins. Seamlessly repeatable horizontal and vertical. Approximately 20 stories high and 25 narrow windows wide. Very realistic lived-in details, mostly near-black smoked bluish steel windows with varied reflections and metal framing, scattered warm tungsten offices inside visible in about 22 percent of the windows, blinds and silhouettes of desks, vertical bronze mullions, weathering, aluminum exterior columns, rows of recessed dark louvers between banks of windows, crisp fine detail, irregular patterns of mixed indoor light. Uniform exposure on all sides, overcast evening. NO signs, no lettering, no logos, no visible people. This is a tile of the facade, no shaped objects outside it. VFX texture photography, NOT a concept painting.

### [街树与灌木](../public/maps/foliage.webp)

A single isolated REAL photographic cutout of a mature irregular, spreading lush green deciduous street tree seen from the side, straight-on field photography, botanically convincing East Asian camphor tree, broad lateral branches, individually resolved small leaves. An intricate natural uneven billowing canopy, many distinct negative spaces between branches, slender gray-brown trunk forks at about the lower third, deep olive dark and lighter sage green leaves, diffused light, soft highlights from above. The tall trunk should be visible down to a straight clean base. No grass, no roots, no soil, no shadows, no surroundings. No border, no text. Isolate the whole tree as a cutout on truly transparent background. Square, sharp high resolution cutout asset, 4% margin around its entire silhouette, no cropped branches.

### [云层密度](../public/maps/cloud.jpg)

VFX element. Generate a single long 2:1 panoramic very high resolution photo of one complex, horizontally sprawling bank of fractus and rolling cumulus clouds, viewed by an aerial camera at their height, on pure SOLID BLACK background, edge to edge black margin around all cloud edges with outer wisps fading to perfectly black on all sides. The cloud occupies 90% width and 62% height of the frame, uneven winding elongated horizontal profile, rising irregular white sunlit billows on the left, smoky charcoal gray self-shadow on the underside, receding smaller clouds dissolving into strands of mist on right. Extremely fine turbulent detail at multiple scales, realistic light scattering, tenuous detached wisps and open gaps, as if photographed from a plane on a stormy afternoon. Black and white, grayscale cloud opacity texture, no ground, no horizon, NO sky color, no sun in frame, no stars, NO landscape, no text. NOT an explosion.

### [湿沥青](../public/maps/street.jpg)

Generate one square seamless repeatable texture photograph of fine-grained dark asphalt on a city street after rain, directly overhead orthographic near 5 metres of road pavement. Closely packed tiny stones embedded in the dark gray bitumen, damp matte patches and very thin interrupted shiny areas and two subtle straight tire wear paths running vertically, occasional hairline sealed cracks, uneven fine-grain grit, traces of dried mud, not visibly repeating. Ambient overcast neutral lighting for VFX PBR materials, evenly dark across the image, no specular glare, no stylization. Pure asphalt edge to edge without lane markings, no curbs, no sidewalk, no vegetation, no shadows, no cars, no text or logo.

### [合金舱板](../public/maps/panels.jpg)

A square seamless repeating PBR base color material texture, top down orthographic industrial photography. A very detailed field of fitted off-white titanium alloy exterior cladding on the dorsal side of a huge aerospace facility. Real, austere, large modular plates of similar warm and cool light gray panels, pale ceramic enamel, lines of inset flush bolts and recessed access hatches, dark narrow panel joints, two thin dark intake vents, occasional small restrained ochre safety chevrons, micro stencils too small to read, fine seams, black weathering and fine dust settled in crevices, streaks and barely tarnished aluminum. Shipyard hardware realism at human scale, about 15m wide. A flat plane to the edges of image, even ambient light. No depth of field, no angle, no perspective, no background, no light gradients, no branding, no lettering, no people, no illustration, no checkerboard.

### [站厅灯光](../public/maps/lobby.jpg)

Generate one wide panoramic 3:1 texture photo for an architectural film, perfectly orthographic, elevation of a contemporary Asian ground-floor public transit station lobby at night seen straight through its edge-to-edge frameless glass facade from outside. Image goes from the top of the floor to the bottom of the ceiling, from column to column. NO street, no sky or pillars in front. Perfectly level parallel lines, no distortion. Lit warmly but understated from inside with linear narrow recessed lights, visible details of ticket machines, brushed aluminum gate barriers, stairs going up, planter trees and empty seats behind mullions, long turnstiles, soft blue reflections in some panes. Dark at the corners. Deep space behind the windows, believable ordinary wear and tear, hyperrealistic, fine film detail. No people, no signage, no words, no readable letters, no logos. No illustration.

### [车窗内饰](../public/maps/bus.jpg)

Generate a single highly realistic 3:1 panoramic texture plate for the UPPER SIDE WINDOWS of an electric city bus. Precisely side-on, cropped edge to edge as a flat rectangular strip of eight large wide windows separated by slim vertical black rubber frames. This photograph is just the glass windows themselves with nothing else around them, no visible bus body, no wheels, no exterior, no graphics, no margins. Through the windows we see the tops of empty transit seats, slender yellow handrails, loops of hanging handles and details of the ceiling of a contemporary Asian transit bus illuminated softly from warm fluorescent linear overhead lamps. Dark smoky blue tinted windows with subtle water streaks, cool blue city reflections mixed in, mild grunge. Very realistic, photographic neutral exposure, fine detail. Night outside. Long lens straight-on, all lines parallel. No lettering or numbers or logos. No people. No illustration.

### [住宅阳台](../public/maps/balcony.jpg)

A single square 1:1 seamless architectural texture, a high resolution flat front elevation photograph of a luxurious futuristic East Asian riverside apartment building facade at blue hour; the image IS ONLY a section of wall filling the frame completely. 7 floors high, 6 generous apartments per floor. Repeating offset deep planted recessed loggias with thin metal and glass railings, fine bronze mullions on floor to ceiling glazing, thin light ivory striated architectural concrete slab edges running horizontally, dark timber-lined recesses, sage green trailing plants in many sections, some reflections of dark steel-blue sky. Scattered softly glowing warm inhabited interiors, visible pendant lamps, a few curtains and blinds at different heights, subtle material wear. Real luxurious architecture with restrained color. Perfectly flat texture map for a 3D photoreal building, plan-parallel orthographic, all horizontal lines exactly horizontal, all verticals parallel, homogeneous soft lighting throughout. Entirely edge-to-edge repeatable in both directions, no roofline, sky, labels, people, logos, ground, corners, or side.

### [斜撑幕墙](../public/maps/diagrid.jpg)

Generate a square seamless architectural texture map for a photorealistic film VFX scene. One single full frame perfectly orthographic FRONT ELEVATION photograph of the midsection of an ultramodern blue green and smoked silver glass office curtain wall at twilight. The facade covers the entire image, perfectly square to frame. 12 identical storeys tall, 24 panes across. Expressive bright brushed titanium diagonal ribbon braces in a subtle repeating isometric diamond lattice across multiple floors in front of glacial steel-teal reflective glazing, thin dark vertical frames, visible finely detailed acoustic ceilings, narrow white strip lights, scattered warm honey occupied desks and monitor lights, blinds unevenly closed, many dark windows, dark blue and soft warm sky reflected in some panes. Lots of real-world material variation, sharp photographic details, clean restrained futuristic architecture. Perfectly parallel verticals and horizontals. NO sky, rooftop, street, ground floor, horizon, people, signs, logos, words, bevels at edges, other objects, perspective or tilt. Full bleed, uniform exposure, seamless on all edges, no graphic overlay.

### [河滨林冠](../public/maps/meadow.jpg)

Square seamless 1:1 aerial terrain texture for the ground of a hyper-realistic 3D film scene, orthorectified true vertical nadir high resolution drone photograph of a mature lush dark green Japanese urban riverside park. Fills the image edge to edge. Very small, finely resolved mature crowns of many leafy trees and shrubs clustered into irregular clumps and copses, with a few rusty ochre trees and patches of mixed deep green rough and grassy woodland lawns meandering in between. Roughly 60 percent of the surface is canopy and 40 percent grassy clearings; crown scale: 28 to 35 individual tree crowns across the entire width. Dark muted cool moss, sage, deep malachite, soft dark blue shadows, ambient overcast light on an early autumn evening, soft dry grass variations, restrained color grading, photographic detail. Rich natural granular texture at every scale. Seamless edges, no landmarks, no buildings, no water, no big paths, no cars, no people, no symbols, no labels, no words or numbers or UI. Absolutely flat orthographic aerial photo covering the entire square.
