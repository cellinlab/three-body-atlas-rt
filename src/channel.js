import { R, tau, floor } from './kit.js'

export const antipode = Math.PI * R
export const opposite = (s) => (((s % (2 * antipode)) + 2 * antipode) % (2 * antipode)) - antipode
export const river = (x) =>
  232 + 62 * Math.sin(x * 0.009 - 0.34) + 17 * Math.sin(x * 0.021 + 0.8) + 4 * Math.sin(x * 0.04 - 0.5)
export const halfWidth = (x) => 13 + 3.8 * Math.cos(x * 0.018) + 3.1 * Math.sin(0.047 * x)
export const bank = (x, side) => river(x) + side * halfWidth(x)
export const waterLevel = 0.98
export const channel = (x, offset, h = 0) => floor(antipode + x, waterLevel + h, river(x) + offset)
export const spans = [-695, -521, -383, -217, -81, 65, 202, 357, 498, 655]
export const archHeight = (x, k) => (x === 65 ? 2.86 - 1.27 * k * k : 5.2 - 3.2 * k * k)
