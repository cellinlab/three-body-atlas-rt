# 亚洲一号 · 材料记录

以下七张原创纹理由 OpenAI 内置 ImageGen 生成，随后编码为 JPEG 或带透明通道的 WebP。实际渲染帧在 README 中。楼层、公交、道路、舱体与港口使用三维几何。玻璃后的细节来自贴图。树冠以交叉面片与树干组合，云团使用分层透明纹理，按相机视线和场景深度另做十二点薄雾采样。直接从极近距离或侧方自由飞行时，可以看见面片的局限。

音轨使用豆包 Seed TTS 3.0 的预置 narrator 合成八句[原创旁白](narration.zh.srt)。女声讲述者是虚构居民，未使用真人克隆。语速 0.93，48 kHz。[混音脚本](../scripts/mix.mjs)用分频噪声合成风、路面和机械声，无配乐。脚本输入为按时间顺序命名的本地 vo0.wav 至 vo7.wav，输出为[双声道混音](../public/audio/asia-one-zh.m4a)。旁白的语气指令如下。

> 用讲述亲身回忆的口吻，平静、低沉、亲切。靠近话筒，语气克制，像在和身边一个人轻声交谈。句尾放轻，留出停顿。

## ImageGen prompts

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
