import { texture as sample, uniform, uv, vec2, vec3, float } from 'three/tsl'
import { rng, V, texture } from './kit.js'

// Integrate broken mist inside the inhabited shell. World-space sampling keeps
// structure fixed while the lens rolls, and view depth excludes occluded air.
export function airlight(distance) {
  const origin = uniform(V()),
    right = uniform(V()),
    up = uniform(V()),
    forward = uniform(V())
  const rand = rng(815)
  const field = texture(
    256,
    256,
    () => {
      const n = rand() * 255
      return [n, n, n]
    },
    false,
  )
  const dir = forward.add(right.mul(uv().x.sub(0.5))).sub(up.mul(uv().y.sub(0.5)))
  let optical = float(0)
  // Increasing step size leaves most samples between the roofline and axis.
  for (const t of [44, 74, 108, 145, 190, 242, 302, 371, 450, 543, 652, 778]) {
    const p = origin.add(dir.mul(t))
    const band = p.xy
      .length()
      .sub(247)
      .abs()
      .mul(1 / 118)
      .oneMinus()
      .saturate()
    const st = vec2(p.x.add(p.z.mul(0.41)), p.y.sub(p.z.mul(0.83))).mul(1 / 24576)
    const detail = sample(field, st.mul(5.2)).r.mul(0.16)
    const n = sample(field, st)
      .r.mul(0.64)
      .add(sample(field, st.mul(2.41)).r.mul(0.31))
      .add(detail)
    const visible = distance.sub(t).mul(0.02).saturate()
    optical = optical.add(n.sub(0.52).max(0).mul(band).mul(visible))
  }
  return {
    scatter: vec3(0.117, 0.153, 0.199).mul(optical.min(1.45)),
    update(camera) {
      const f = 2 * Math.tan((camera.fov * Math.PI) / 360),
        m = camera.matrixWorld
      origin.value.copy(camera.position)
      forward.value.setFromMatrixColumn(m, 2).negate()
      right.value.setFromMatrixColumn(m, 0).multiplyScalar(f * camera.aspect)
      up.value.setFromMatrixColumn(m, 1).multiplyScalar(f)
    },
  }
}
