# 场景与影像来源 / Visual credits

## 亚洲一号

刘慈欣《三体Ⅲ·死神永生》第四部〈掩体纪元11年，掩体世界〉。本项目是独立制作的非官方演绎。使用中文版本的长 45 千米、直径 8 千米，两种语言版本的数字存在差异。沿轴每约 10 千米一个人造太阳。若地表设为 1 g，旋转周期约 127 秒。采用内壁面积的几何计算时要注意中文章节里给出的面积与这两个尺寸不相符。

地面公交、天空中的街区、云层前的太阳、北端广场与木卫二掠过用于安排镜头。街区设计、轨道、灯光、飞行器、拍摄路线与外部城群的造型是美术选择。内外场景分开渲染，城市间距、轨道与天体大小经过取景调整。转动时按不同参照系观察，云使用三维密度场和视线步进积分。贴图、原创配乐和合成声音见[制作说明](materials.md)。

An independent visualization inspired by the Bunker World chapter in Liu Cixin’s *Death’s End*. The Chinese dimensions are used. The camera cuts between rotating and external frames. Celestial distances and relative sizes are compressed for the shot. No film stills, pre-existing game models, recorded music or original novel text are included.

## 行星制图

- [Hubble Maps Jupiter in 4k Ultra HD](https://svs.gsfc.nasa.gov/12021/) · NASA Goddard Scientific Visualization Studio. [First global map, 2015a](https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a012000/a012021/Hubble_Jupiter_color_global_map_2015a.tif). NASA, ESA, A. Simon (GSFC), M. Wong (UC Berkeley), G. Orton (JPL-Caltech). Hubble WFC3. Resampled and encoded as a 4096 × 2048 JPEG. The simulated night side and rim shading are artistic.
- [Europa Voyager – Galileo SSI Global Mosaic 500m](https://astrogeology.usgs.gov/search/map/Europa/Voyager-Galileo/Europa_Voyager_GalileoSSI_global_mosaic_500m) · USGS Astrogeology, NASA/JPL. [Source TIFF](https://planetarymaps.usgs.gov/mosaic/Europa_Voyager_GalileoSSI_global_mosaic_500m.tif). Grayscale mosaic resampled to 4096 × 2048 JPEG. Ice tint and directional shading are applied at runtime. Source resolution varies and polar coverage is incomplete.

## 代码与实现

- [ThreeRT](https://github.com/meshy-dev/ThreeRT/tree/415c3d149534198051d77bb09ddcd3c4f9325cfe) · MIT, Meshy LLC. The desktop builder substitutes its HybridRenderer for WebGPURenderer. See the [hybrid guide](https://github.com/meshy-dev/ThreeRT/blob/415c3d149534198051d77bb09ddcd3c4f9325cfe/webgpu/HYBRID.md).
- [Three.js r188](https://github.com/mrdoob/three.js/tree/r188) · MIT, three.js authors. TSL postprocessing, standard materials and instanced geometry.
- [Vibe Coding / BIP template](https://github.com/cellinlab/vibecoding-bip-template/tree/391b89ae9b6a18cb7cace852e61afd4304fc534f) · MIT, Cell. Project boilerplate and original creator assets.
- The stills and animated preview in this directory use ThreeRT Hybrid frames rendered by this project. The preview samples four one-second shots from the sixth cut, starting at frames 577, 917, 1753 and 2252 (24 fps, zero-based). The code license does not grant rights over the novel or third-party imagery. No institutional endorsement is implied.
