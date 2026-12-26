import { airlight } from './airlight.js'
import * as T from 'three/webgpu'
import { pass, uniform, uv, vec2, vec3, vec4, mix } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { V } from './kit.js'

// Air scatters the artificial sun closest to each sight line. Depth attenuates
// its aureole at roof edges and keeps haze off the foreground and out of orbit.
export function optics(renderer, scene, camera, level) {
  const view = pass(scene, camera),
    beauty = view.getTextureNode()
  const glow = bloom(beauty, 0.245, 0.46, 0.96)
  const vig = uv().sub(0.5).length().pow(2).mul(1.12).oneMinus()
  const tint = uniform(new T.Color(0x244563)),
    density = uniform(0.00145)
  const aspect = uniform(1),
    power = uniform(1)
  const sources = [-1000, 0, 1000].map(() => uniform(V()))
  const distance = view.getViewZNode().negate()
  const volume = airlight(distance, level, import.meta.env.VITE_FILM_START !== undefined)
  const fog = distance.mul(density).negate().exp().oneMinus()
  let mist = vec3(0)
  for (const pos of sources) {
    const delta = uv().sub(pos.xy).mul(vec2(aspect, 1))
    const r = delta.length()
    const core = r
      .mul(-22)
      .exp()
      .mul(vec3(1.37, 0.68, 0.24))
    const halo = r
      .mul(-6.2)
      .exp()
      .mul(vec3(0.46, 0.169, 0.048))
    const flare = delta
      .abs()
      .mul(vec2(6, 430))
      .length()
      .negate()
      .exp()
      .mul(vec3(0.22, 0.13, 0.074))
    mist = mist.add(core.add(halo).add(flare).mul(pos.z))
  }
  const veil = tint.add(mist.mul(power))
  const transition = uniform(1)
  const color = mix(beauty.rgb, veil, fog)
    .add(glow.rgb.mul(fog.mul(0.55).oneMinus()))
    .mul(volume.layer.w)
    .add(volume.layer.rgb)
  const grade = color
    .mul(transition)
    .mul(vig)
    .pow(0.965)
    .add(vec3(0.0006, 0.0016, 0.0028))
  const pipeline = new T.RenderPipeline(renderer, vec4(grade, 1))
  const dusk = new T.Color(0x365671),
    night = new T.Color(0x112a46)
  return (d) => {
    camera.updateMatrixWorld()
    volume.update(camera, d)
    transition.value = d.exposure
    aspect.value = camera.aspect
    power.value = d.exterior ? 0 : 1 - 0.94 * d.night
    sources.forEach((node, i) => {
      const p = V(0, 0, (i - 1) * 1000).project(camera)
      node.value.set(
        p.x * 0.5 + 0.5,
        0.5 - p.y * 0.5,
        p.z > 1 || p.z < 0
          ? 0
          : (1 - T.MathUtils.smoothstep(d.story, 37.4 + i * 1.4, 38.75 + i * 1.4)) *
              Math.min(1, 1130 / camera.position.distanceTo(V(0, 0, (i - 1) * 1000))),
      )
    })
    tint.value.copy(dusk).lerp(night, d.night)
    density.value = d.exterior ? 0 : d.haze
    pipeline.render()
  }
}
