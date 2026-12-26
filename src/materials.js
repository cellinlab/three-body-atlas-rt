import * as T from 'three/webgpu'
import { alloy } from './kit.js'

export async function materials() {
  const loader = new T.TextureLoader()
  const names = ['tower', 'street', 'foliage', 'bus', 'panels', 'lobby', 'balcony', 'diagrid', 'meadow', 'cafe']
  const entries = await Promise.all(
    names.map(async (name) => {
      const map = await loader.loadAsync('./maps/' + name + (name === 'foliage' ? '.webp' : '.jpg'))
      map.anisotropy = 8
      map.colorSpace = T.SRGBColorSpace
      if (name !== 'foliage') map.wrapS = map.wrapT = T.RepeatWrapping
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
  return (h, w, round, kind = 'tower') => {
    const residential = kind === 'balcony'
    const office = kind === 'diagrid'

    const u = Math.max(1, Math.round(w * (round ? 0.625 : 0.21)))
    const v = Math.max(1, Math.round(h / (residential ? 2.6 : 4.6)))
    const key = kind + '-' + u + '-' + v
    if (!cache.has(key)) {
      const map = tile(
        maps[kind],
        u,
        v,
        office ? 0 : (v % 4) * 0.25,
        office || residential ? 0 : (u % 5) / 12,
      )
      cache.set(
        key,
        alloy(office ? 0xb0d3df : 0xb8c1cf, residential ? 0.13 : 0.28, office ? 0.19 : 0.34, {
          map,
          emissiveMap: map,
          emissive: office ? 0xb3e2ff : 0xffcca1,
          emissiveIntensity: residential ? 0.49 : office ? 0.41 : 0.62,
          ...(office || residential ? { bumpMap: map, bumpScale: office ? 0.008 : 0.014 } : {}),
        }),
      )
    }
    return cache.get(key)
  }
}
