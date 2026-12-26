import { V, floor, spin, clamp } from './kit.js'
import { boulevard } from './city.js'

export const duration = 72
export const shots = [
  [0, '亚洲一号', 'ASIA ONE'],
  [12, '云隙之间', 'THE OTHER SIDE'],
  [24, '三日凌空', 'THE AXIS'],
  [36, '世界尽头', 'NORTH TERMINUS'],
  [46, '木卫二', 'EUROPA'],
  [57, '木星之影', 'IN THE SHADOW OF JUPITER'],
]
export const chapter = (t) => shots.findLastIndex(([start]) => t >= start)
const ease = (p) => p * p * (3 - 2 * p)
const smooth = (a, b, t) => ease(clamp((t - a) / (b - a), 0, 1))
export function director(time) {
  const shot = chapter(time)
  const p = (time - shots[shot][0]) / ((shots[shot + 1]?.[0] ?? duration) - shots[shot][0])
  const u = ease(p)
  let eye,
    aim,
    fov,
    roll = 0
  switch (shot) {
    case 0:
      eye = floor(-22 + 41 * u, 92 + 70 * u, 872 - 225 * p)
      aim = V(3 + 81 * u, -264 + 69 * u, 578 - 244 * p)
      roll = -0.145 + 0.27 * u
      fov = 65 + 9 * u
      break
    case 1: {
      const z = 585 - (time - 12) * 1.84,
        t = smooth(0.22, 1, p)
      const x = boulevard(z)
      eye = floor(x + 2.02 - 4 * u, 1.53 + 42 * t, z + 2.82 + 2 * u)
      aim = floor(boulevard(z - 3) + 2.44 + 6 * u, 1.27 + 2.3 * p + 39 * t, z - 3)
      aim.y += 22 * t * t
      roll = 0.4 * t
      fov = 62 + 22 * u
      break
    }
    case 2:
      eye = V(-116 + 200 * u, -208 + 172 * u, 1590 - 454 * p)
      aim = V(62 - 85 * u, -28, 595 - 351 * p)
      fov = 75 + 9 * u
      roll = 0.56 - time * 0.004 - p * 12 * spin
      break
    case 3:
      eye = V(-55 + 132 * u, -342 + 311 * u, 1840 + 338 * p)
      aim = V(16, -105 + 106 * u, 2250)
      fov = 78
      roll = -0.18 * u
      break
    case 4:
      eye = V(-4.1 + 8 * u, -174 + 10 * u, 2253.7 + 1.8 * p + 23 * u * u)
      aim = eye.clone().add(V(6 - 12 * p, 23, 3.9 + 11 * u))
      fov = 68 + 16 * u
      roll = -0.16 * u
      break
    case 5:
      eye = V(1450 + 6300 * u, 664 + 2260 * u, 3470 + 6440 * u)
      aim = V(-260 - 2450 * u, 0, 1050 - 8410 * u)
      fov = 49 + 9 * u
      roll = -0.19 + 0.27 * u
      break
  }
  return { eye, aim, fov, roll, shot, exterior: shot >= 4, night: smooth(27, 35, time) }
}
