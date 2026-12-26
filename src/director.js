import { V, floor, clamp } from './kit.js'
import { boulevard } from './city.js'

export const duration = 84
export const shots = [
  [0, '亚洲一号', 'ASIA ONE'],
  [16, '冲入云层', 'ASCENT'],
  [24, '倒悬之城', 'THE INVERTED CITY'],
  [43.8, '世界尽头', 'NORTH TERMINUS'],
  [53.8, '木卫二', 'EUROPA'],
  [66.8, '木星之影', 'IN THE SHADOW OF JUPITER'],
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
  [20, 64, 2.1, 24, 69, 4, 76, -3],
  [21.5, 108, 4.2, 44, 72, 3, 68, -9],
  [22.65, 137, 5.5, 57, 69, 0, 59, -12],
  [23.6, 173, 6.8, 70, 47, -3, 62, -8],
  [25.3, 252, 9.4, 96, 35, -6, 66, -4],
  [28.8, 417, 12.2, 156, 24, 2, 63, 1],
  [32.8, 555, 19, 259, 13, 8, 61, 6],
  [36.6, 589, 27, 383, -4, 3, 60, 11],
  [40.2, 563, 34, 513, -14, -3, 58, 19],
  [43, 489, 35, 910, -2.3, 0, 54, 12],
]
export function coachZ(t) {
  // The bus waits for the door chime, then rises to cruising speed over four seconds.
  const x = clamp(t - 6, 0, 4)
  return 585 + 1.84 * (4 - (x * x) / 8 - Math.max(t - 10, 0))
}
export function director(time) {
  const shot = chapter(time),
    cut = time < 43 ? 0 : time < 53 ? 1 : time < 66 ? 2 : 3
  let eye, aim, fov, roll
  if (cut === 0) {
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
    roll = (bank * Math.PI) / 180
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
  const haze = 0.00119 - 0.00044 * smooth(20, 23.9, time) - 0.00034 * night
  return { time, eye, aim, fov, roll, shot, cut, exterior: cut >= 2, night, exposure, haze }
}
