import { V, floor, clamp, R } from './kit.js'
import { antipode, river, halfWidth } from './channel.js'
import { boulevard } from './city.js'

export const duration = 120
export const shots = [
  [0, '亚洲一号', 'ASIA ONE'],
  [16, '冲入云层', 'ASCENT'],
  [24, '倒悬之城', 'THE INVERTED CITY'],
  [36, '河上飞行', 'RIVER RUN'],
  [51, '河畔晚市', 'THE QUAYSIDE'],
  [79.8, '世界尽头', 'NORTH TERMINUS'],
  [89.8, '木卫二', 'EUROPA'],
  [102.8, '木星之影', 'IN THE SHADOW OF JUPITER'],
]
export const chapter = (t) => shots.findLastIndex(([start]) => t >= start)
const ease = (p) => p * p * (3 - 2 * p)
const smooth = (a, b, t) => ease(clamp((t - a) / (b - a), 0, 1))

// Shape-preserving cubic interpolation. Stopping points get zero velocity.
function track(keys, t, zIn = 0, zOut = 0) {
  const i = clamp(
    keys.findLastIndex(([x]) => t >= x),
    0,
    keys.length - 2,
  )
  const a = keys[i],
    b = keys[i + 1],
    dt = b[0] - a[0],
    u = clamp((t - a[0]) / dt, 0, 1)
  const slope = (j, k) => (keys[j + 1][k] - keys[j][k]) / (keys[j + 1][0] - keys[j][0])
  function tangent(j, k) {
    if (j === 0) return k === 3 ? zIn : 0
    if (j === keys.length - 1) return k === 3 ? zOut : 0
    const p = slope(j - 1, k),
      q = slope(j, k)
    return p * q > 0 ? (2 * p * q) / (p + q) : 0
  }
  return a
    .map(
      (val, k) =>
        val + (b[k] - val) * ease(u) + dt * u * (1 - u) * ((1 - u) * tangent(i, k) - u * tangent(i + 1, k)),
    )
    .slice(1)
}
// Seconds, eye height from the street shell, arc offset, forward travel,
// elevation and yaw in degrees, vertical angle of view, bank angle.
const flight = [
  [0, 1.292, 2.08, -1.11, 0, 19, 41, -1.2],
  [5.7, 1.168, 2.154, -1.62, 1.6, 12, 49, 0],
  [11.7, 1.108, 2.165, -1.32, 3.5, 9, 49, -2.6],
  [15.45, 1.241, 1.99, -0.21, 2.8, 22, 61, 1],
  [16.8, 1.6, 1.87, 0.32, 9, 18, 64, 2],
  [17.75, 4.2, 1.77, 2.5, 31, 11, 68, 4],
  [18.8, 19, 1.62, 10, 56, 6, 74, 4],
  [20, 59, 2.1, 19, 67, 4, 74, -2],
  [21.5, 99, 4.2, 41, 72, 3, 65, -7],
  [22.45, 136, 5.5, 53, 66, 0, 55, -9],
  [23.22, 183, 6.5, 68, 53, -2, 56, -5],
  [23.74, 213, 7.1, 76, 47, -2, 68, -2.5],
  [24.35, 226, 7.6, 81, 45, -1.6, 72, -1.7],
  [27.7, 251, 12.2, 99, 43, 0, 73, 0],
  [29.9, 308, 23, 122, 42, 3, 67, 2.3],
]
// Seconds, opposite-deck arc coordinate, altitude, axial offset from channel,
// pitch and yaw (degrees), vertical field, roll. During low flight pitch is
// relative to the local horizon and heading follows the bend ahead.
const passage = [
  [27, 11, 554, 230, 43, 0, 73, 0],
  [27.7, 12.2, 549, 221, 43, 0, 73, 0],
  [29.5, 47, 493, 155, 46, -9, 69, 21],
  [31.6, 137, 302, 101, 52, -21, 65, 82],
  [33.4, 166, 124, 41, 49, 12, 64, 142],
  [34.9, 151, 42, 9, 38, 59, 62, 171],
  [36.25, 136, 12, 1.3, 17, 83, 60, 180],
  [37.8, 123, 4.1, 0, 8, 88, 57, 180],
  [39.6, 111, 1.98, -0.22, 4, 90, 56, 180],
  [41.5, 97, 1.66, -0.37, 2, 90, 54, 180],
  [43.2, 83, 1.53, -0.06, 1.5, 90, 55, 180],
  [44.68, 69.1, 1.38, 0.12, -2.6, 90, 60, 180],
  [45.5, 65, 1.34, 0.18, -4.1, 90, 63, 180],
  [46.32, 60.9, 1.39, 0.24, -2.6, 90, 61, 180],
  [47.6, 48, 1.53, 0.48, 0.4, 90, 59, 180],
  [49.6, 32.5, 1.62, 0.12, 1.5, 90, 56, 180],
  [50.7, 25.8, 1.89, -3.7, 4.2, 90, 55, 177],
  [52.2, 20, 2.05, -11.8, 6.4, 90, 52, 175],
  [53.4, 16.6, 1.94, -halfWidth(16.6) + 1.9, 8.4, 90, 51, 179],
  [54.6, 14.95, 1.61, -halfWidth(14.95) - 1.04, 6, 90, 52, 183],
  [56.2, 12.5, 1.38, -halfWidth(12.5) - 2.54, 3, 90, 54, 181],
  [58.4, 9.4, 1.326, -halfWidth(9.4) - 2.84, 0, 90, 50, 180],
  [60.35, 6.9, 1.304, -halfWidth(6.9) - 2.87, 2.6, 90, 47, 180],
  [62.8, 3.4, 1.34, -halfWidth(3.4) - 2.73, 0.6, 90, 48, 180],
  [65, -2, 1.425, -halfWidth(-2) - 2.59, -2.5, 90, 56, 180],
  [67.3, -11.5, 1.86, -halfWidth(-11.5) - 2.52, -4, 90, 60, 180],
  [68.8, -20, 4.2, -halfWidth(-20) - 1.4, -5, 90, 63, 179],
  [70.2, -27, 21, -11, -4, 65, 65, 174],
  [71.9, -32, 84, -2, 7, 41, 65, 171],
  [73.5, -30, 165, 0, 14, 25, 65, 176],
  [75.5, -20, 239, -85, 12, 4, 62, 185],
  [77.1, 12, 263, -276, 5, -3, 56, 180],
  [79, 35, 311, -382.04 - river(35), -2.3, 0, 54, 180],
]
// Looking a little earlier than the turn keeps the wharf in view during
// the approach and lets the eye linger on the terrace as the street passes.
const pan = [
  [47, 35],
  [48.4, 38],
  [50.35, 56],
  [52.25, 63],
  [53.9, 57],
  [55.9, 39],
  [57.1, 43],
  [59.7, 69],
  [61.5, 67],
  [63.5, 38],
  [65.6, 33],
  [68.5, 32],
  [71.5, 21],
]
// The up vector turns with the cylinder. Keep the same side of the roll
// branch at pi, even through bends where the heading changes sign.
export function riverCamera(t) {
  const [x, h, offset, pitch, yaw, fov, bank] = track(passage, t, 0, -133.84)
  const eye = floor(antipode + x, h, river(x) + offset)
  const a = x / R,
    rad = Math.PI / 180
  const low = smooth(34.6, 37.8, t) * (1 - smooth(68.5, 72.5, t))
  const up = V(Math.sin(a), -Math.cos(a), 0)
  const heading = Math.atan((river(x + 1) - river(x - 9)) / 10)
  const turn = heading + (track(pan, t)[0] * rad - heading) * smooth(47.1, 48.9, t)
  const tangent = V(Math.cos(a) * Math.cos(turn), Math.sin(a) * Math.cos(turn), -Math.sin(turn))
  const along = tangent.multiplyScalar(Math.cos(pitch * rad)).addScaledVector(up, -Math.sin(pitch * rad))
  const dir = V(
    Math.sin(yaw * rad) * Math.cos(pitch * rad),
    Math.sin(pitch * rad),
    -Math.cos(yaw * rad) * Math.cos(pitch * rad),
  )
    .lerp(along, low)
    .normalize()
  const right = dir
    .clone()
    .cross(V(0, 1, 0))
    .normalize()
  const vertical = right.clone().cross(dir)
  const local = Math.PI + Math.atan2(right.dot(up), -vertical.dot(up))
  const roll = bank * rad + (local - bank * rad) * low
  return { eye, aim: eye.clone().addScaledVector(dir, 100), fov, roll }
}
export function coachZ(t) {
  // The bus waits for the door chime, then rises to cruising speed over four seconds.
  const x = clamp(t - 6, 0, 4)
  return 585 + 1.84 * (4 - (x * x) / 8 - Math.max(t - 10, 0))
}
export function director(seconds) {
  // The inserted river passage ends before the three lamps switch off.
  const time = seconds >= 72 ? seconds - 36 : Math.min(seconds, 36)
  const shot = chapter(seconds),
    cut = time < 43 ? 0 : time < 53 ? 1 : time < 66 ? 2 : 3
  let eye, aim, fov, roll
  if (seconds >= 29.6 && seconds < 79) {
    ;({ eye, aim, fov, roll } = riverCamera(seconds))
  } else if (cut === 0) {
    const [h, x, path, tilt, yaw, angle, bank] = track(flight, time, 0, 132)
    const z = coachZ(time) - path
    const r = Math.PI / 180
    const ar = 1 - smooth(17, 21, time)
    const lane = ar * boulevard(z)
    eye = floor(lane + x, h, z)
    const heading = yaw * r - ar * Math.atan((boulevard(z + 1) - boulevard(z - 1)) / 2)
    aim = eye
      .clone()
      .add(
        V(
          Math.sin(heading) * Math.cos(tilt * r),
          Math.sin(tilt * r),
          -Math.cos(heading) * Math.cos(tilt * r),
        ).multiplyScalar(100),
      )
    roll = bank * r
    fov = angle
    if (seconds > 27.7) {
      const blend = smooth(27.7, 29.6, seconds)
      const d = riverCamera(seconds)
      eye.lerp(d.eye, blend)
      aim.lerp(d.aim, blend)
      roll += (d.roll - roll) * blend
      fov += (d.fov - fov) * blend
    }
  } else if (cut === 1) {
    const p = (time - 43) / 10
    // Continue along the same axis. The far wall at the end of the preceding
    // shot becomes the approach to the lock without reversing screen direction.
    const [x, y, z, angle, bank] = track(
      [
        [43, -7.77757, 88.65951, -382.04, 54, 12],
        [45, -26, 88, -737, 54, 8],
        [47, -64, 71, -1256, 56, -4],
        [49.5, -43, 38, -1807, 61, -13],
        [51.6, -10, 11, -2119, 67, -5],
        [53, 0, 0, -2217, 68, 0],
      ],
      time,
      -133.84,
    )
    eye = V(x, y, z)
    aim = V(-7.77757 * (1 - p), 13.631 * (1 - p), -2250)
    roll = Math.PI + ((bank - 12) * Math.PI) / 180
    fov = angle
  } else if (cut === 2) {
    const p = (time - 53) / 13,
      u = ease(p)
    eye = V(-4.1 + 8 * u, -174 + 10 * u, 2253.7 + 1.8 * p + 23 * u * u)
    aim = eye.clone().add(V(6 - 12 * p, 23, 3.9 + 11 * u))
    fov = 65 + 13 * u
    roll = -0.12 * u
  } else {
    const p = (time - 66) / 18,
      u = ease(p)
    eye = V(565 + 7185 * u, 177 + 2747 * u, 2420 + 7490 * u)
    aim = V(-155 - 2555 * u, 0, 1480 - 8840 * u)
    fov = 49 + 9 * u
    roll = -0.26 + 0.36 * u
  }
  const night = smooth(36, 41.9, time)
  const exposure =
    smooth(0, 0.77, Math.min(...[53, 66].map((t) => Math.abs(time - t)))) * (1 - smooth(82.3, 84, time))
  const haze = 0.00119 - 0.00066 * smooth(20, 23.9, time) - 0.00019 * night
  return {
    time: seconds,
    story: time,
    eye,
    aim,
    fov,
    roll,
    shot,
    cut,
    exterior: cut >= 2,
    night,
    exposure,
    haze,
  }
}
