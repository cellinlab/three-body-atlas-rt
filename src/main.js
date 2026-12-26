import { crossingTraffic } from './crossing.js'
import { streetLife } from './residents.js'
import { districtLights } from './beacons.js'
import { service } from './ferries.js'
import { riverSurface } from './water.js'
import { materials } from './materials.js'
import * as T from 'three/webgpu'
import { optics } from './optics.js'
import { buildCity } from './city.js'
import { atmosphere } from './air.js'
import { transit } from './travel.js'
import { director, duration } from './director.js'
import { clamp } from './kit.js'
import { exterior } from './orbit.js'
import { controls } from './ui.js'

async function init() {
  const renderer = new T.WebGPURenderer({ antialias: false })
  document.body.prepend(renderer.domElement)
  await renderer.init()
  const native = typeof renderer.getHybridStats === 'function'
  const params = new URLSearchParams(location.search)
  const budget = globalThis.ThreeRT?.memory?.budget?.() ?? Infinity
  const level =
    budget < 1.5 * 2 ** 30 || innerWidth < 720 || params.get('detail') === 'low' ? 0 : native ? 2 : 1
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.91
  const camera = new T.PerspectiveCamera(65, 1, 0.12, 6400)
  const scene = new T.Scene(),
    city = new T.Group(),
    space = new T.Group()
  scene.add(city, space)
  scene.background = new T.Color(0x010309)
  const maps = await materials()
  const lamps = districtLights(city, level)
  const count = buildCity(city, level, maps, lamps)
  const beacons = lamps.install()
  const water = riverSurface(city, native, level)
  const sail = service(city, maps)
  const cars = crossingTraffic(city)
  const pedestrians = streetLife(city, level)
  const sky = atmosphere(city)
  const road = transit(city, level, maps)
  const orbit = await exterior(space, city, level, maps)
  const draw = optics(renderer, scene, camera, level)
  function resize() {
    camera.aspect = innerWidth / innerHeight
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio || 1,
        Math.sqrt((level === 0 ? 1080000 : 3500000) / (innerWidth * innerHeight)),
      ),
    )
    renderer.setSize(innerWidth, innerHeight)
  }
  resize()
  window.addEventListener('resize', resize)
  const input = controls(camera, params)
  let last = -1,
    start = performance.now(),
    frame = 0
  function render() {
    const now = performance.now(),
      dt = clamp((now - start) * 0.001, 0, 0.08)
    start = now
    const offset = import.meta.env.VITE_FILM_START
    const time = offset === undefined ? input.update(dt) : Math.min(duration, Number(offset) + frame / 24)
    const d = director(time)
    const segment = Math.max(1, d.cut)
    if (segment !== last) {
      renderer.pass?.resetHistory?.()
      last = segment
    }
    city.visible = !d.exterior
    space.visible = d.exterior
    if (!input.free) {
      camera.position.copy(d.eye)
      camera.up.set(0, d.cut === 2 ? 0 : 1, d.cut === 2 ? 1 : 0)
      camera.lookAt(d.aim)
      camera.rotateZ(d.roll)
      camera.fov = T.MathUtils.radToDeg(
        2 * Math.atan(Math.tan(T.MathUtils.degToRad(d.fov / 2)) * Math.max(1, 0.98 / camera.aspect)),
      )
    }
    camera.near = d.exterior
      ? d.cut === 2
        ? 0.075
        : 6
      : time < 18 || (time > 34 && time < 72)
        ? 0.022
        : 0.32
    camera.far = d.exterior ? 129000 : 6000
    camera.updateProjectionMatrix()
    if (d.exterior) orbit(d.story < 66 ? 46 + ((d.story - 53) * 11) / 13 : 57 + ((d.story - 66) * 15) / 18)
    else {
      beacons(d.night)
      sky(d.story, d.night)
      road(time)
      water(time, camera)
      sail(time)
      pedestrians(time, camera)
      cars(time)
    }
    draw(d)
    if (frame++ === 1 || frame === 12) {
      const rt = renderer.getHybridStats?.()
      document.getElementById('engine').textContent = native
        ? rt?.active
          ? 'ThreeRT · Hybrid RT'
          : 'ThreeRT · Raster'
        : 'Three.js · ' + (renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2')
      console.log(
        'Atlas',
        JSON.stringify({
          level,
          count,
          frame,
          active: rt?.active,
          reason: rt?.rasterReason,
          triangles: rt?.triangles,
          draws: renderer.info.render.drawCalls,
        }),
      )
      document.body.dataset.ready = 'true'
    }
  }
  renderer.setAnimationLoop(render)
}
init().catch((err) => {
  console.error(err)
  document.querySelector('#loading').textContent = String(err)
})
