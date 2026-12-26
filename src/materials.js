import * as T from 'three/webgpu'
import { alloy } from './kit.js'

export async function materials() {
  const loader = new T.TextureLoader()
  const names = ['tower', 'street', 'foliage', 'cloud', 'bus', 'panels', 'lobby']
  const entries = await Promise.all(
    names.map(async (name) => {
      const map = await loader.loadAsync('./maps/' + name + (name === 'foliage' ? '.webp' : '.jpg'))
      map.anisotropy = 8
      if (name !== 'cloud') map.colorSpace = T.SRGBColorSpace
      if (name !== 'foliage' && name !== 'cloud') map.wrapS = map.wrapT = T.RepeatWrapping
      return [name, map]
    }),
  )
  return Object.fromEntries(entries)
}
export function tile(map, u, v, x = 0, y = 0) {
  const t = map.clone()
  t.repeat.set(u, v)
  t.offset.set(x, y)
  t.needsUpdate = true
  return t
}
// Quantize physical storey counts, not the number of windows per tower.
export function frontage(maps) {
  const cache = new Map()
  return (h, w, round) => {
    const u = Math.max(1, Math.round(w * (round ? 0.625 : 0.21)))
    const v = Math.max(1, Math.round(h / 4.6))
    const key = u + '-' + v
    if (!cache.has(key)) {
      const map = tile(maps.tower, u, v, (v % 4) * 0.25, (u % 5) / 12)
      cache.set(
        key,
        alloy(0xb8c1cf, 0.27, 0.34, { map, emissiveMap: map, emissive: 0xffcca1, emissiveIntensity: 0.67 }),
      )
    }
    return cache.get(key)
  }
}
