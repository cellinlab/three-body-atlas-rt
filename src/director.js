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
      // Scrape by the first curtain wall, then let the overhead city open up.
      eye = floor(-15 + 42 * u, 75 + 81 * u, 859 - 258 * p)
      aim = floor(-51 + 171 * u, 54 + 214 * u, 726 - 439 * p)
      roll = -0.31 + 0.53 * u
      fov = 52 + 14 * u
      break
    case 1: {
      const z = 585 - (time - 12) * 1.84
      const rise = smooth(0.3, 1, p),
        pass = smooth(0, 0.49, p),
        tilt = smooth(0.4, 0.97, p)
      const back = 1.32 - 1.55 * pass + 10 * rise
      eye = floor(
        boulevard(z + back) + 2.165 - 0.18 * pass - 3 * rise,
        1.101 + 0.2 * pass + 87 * rise * rise,
        z + back,
      )
      aim = floor(
        boulevard(z - 2) + 2.83 + 0.73 * pass + 8 * rise,
        1.326 + 0.08 * pass + 87 * rise * rise,
        z - 2,
      )
      aim.y += (2 + back) * tilt * 2.66
      roll = -0.045 + 0.082 * pass + 0.71 * tilt
      fov = 49 + 16 * pass + 9 * rise
      break
    }
    case 2:
      eye = V(-174 + 204 * u, -193 + 215 * u, 1510 - 458 * p)
      aim = V(89 - 104 * u, 80 - 93 * u, 712 - 525 * p)
      fov = 69 + 6 * u
      roll = 0.89 - 1.77 * u - p * 12 * spin
      break
    case 3:
      eye = V(-112 + 166 * u, -299 + 278 * u, 1890 + 309 * p)
      aim = V(16, -105 + 106 * u, 2250)
      fov = 78
      roll = -0.46 + 0.92 * u
      break
    case 4:
      eye = V(-4.1 + 8 * u, -174 + 10 * u, 2253.7 + 1.8 * p + 23 * u * u)
      aim = eye.clone().add(V(6 - 12 * p, 23, 3.9 + 11 * u))
      fov = 68 + 16 * u
      roll = -0.16 * u
      break
    case 5:
      eye = V(565 + 7185 * u, 177 + 2747 * u, 2420 + 7490 * u)
      aim = V(-155 - 2555 * u, 0, 1480 - 8840 * u)
      fov = 49 + 9 * u
      roll = -0.42 + 0.5 * u
      break
  }
  return { time, eye, aim, fov, roll, shot, exterior: shot >= 4, night: smooth(29, 34.5, time) }
}
