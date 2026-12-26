import * as T from 'three/webgpu'
import { pass, uniform, uv, vec2, vec3, vec4, mix } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { V } from './kit.js'

// Air scatters the artificial sun closest to each sight line. Depth attenuates
// its aureole at roof edges and keeps haze off the foreground and out of orbit.
export function optics(renderer, scene, camera) {
  const view = pass(scene, camera),
    beauty = view.getTextureNode()
  const glow = bloom(beauty, 0.32, 0.51, 0.79)
  const vig = uv().sub(0.5).length().pow(2).mul(1.12).oneMinus()
  const tint = uniform(new T.Color(0x244563)),
    density = uniform(0.00145)
  const aspect = uniform(1),
    power = uniform(1)
  const sources = [-1000, 0, 1000].map(() => uniform(V()))
  const distance = view.getViewZNode().negate()
  const fog = distance.mul(density).negate().exp().oneMinus()
  let mist = vec3(0)
  for (const pos of sources) {
    const delta = uv().sub(pos.xy).mul(vec2(aspect, 1))
    const r = delta.length()
    const core = r
      .mul(-22)
      .exp()
      .mul(vec3(1.6, 0.66, 0.18))
    const halo = r
      .mul(-6.2)
      .exp()
      .mul(vec3(0.708, 0.199, 0.031))
    const flare = delta
      .abs()
      .mul(vec2(6, 430))
      .length()
      .negate()
      .exp()
      .mul(vec3(0.43, 0.211, 0.082))
    mist = mist.add(core.add(halo).add(flare).mul(pos.z))
  }
  const veil = tint.add(mist.mul(power))
  const color = mix(beauty.rgb, veil, fog).add(glow.rgb.mul(fog.mul(0.55).oneMinus()))
  const grade = color.mul(vig).sub(0.005).max(0)
  const pipeline = new T.RenderPipeline(renderer, vec4(grade, 1))
  const dusk = new T.Color(0x265178),
    night = new T.Color(0x112a46)
  return (d) => {
    camera.updateMatrixWorld()
    aspect.value = camera.aspect
    power.value = d.exterior ? 0 : 1 - 0.94 * d.night
    sources.forEach((node, i) => {
      const p = V(0, 0, (i - 1) * 1000).project(camera)
      node.value.set(
        p.x * 0.5 + 0.5,
        0.5 - p.y * 0.5,
        p.z > 1 || p.z < 0 ? 0 : Math.min(1, 1130 / camera.position.distanceTo(V(0, 0, (i - 1) * 1000))),
      )
    })
    tint.value.copy(dusk).lerp(night, d.night)
    density.value = d.exterior ? 0 : 0.00148 - 0.00113 * d.night
    pipeline.render()
  }
}
