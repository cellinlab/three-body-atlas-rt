import { duration } from './director.js'
// Run the tour on the audio hardware clock when available. Every seek or rate
// change creates a fresh source, with a single shared decoded buffer.
export function narration(button) {
  let context,
    pending,
    source,
    start,
    offset,
    rate,
    muted = false
  let waiting = null
  let ticket = 0
  const available = typeof AudioContext === 'function'
  button.hidden = !available
  function stop() {
    ticket++
    waiting = null
    if (!source) return
    source.stop()
    source.disconnect()
    source = null
    button.dataset.active = 'false'
  }
  async function sync(time, playing, speed) {
    stop()
    if (!available || muted || !playing || time >= duration) return
    const id = ticket
    waiting = time
    try {
      context ??= new AudioContext()
      if (context.state === 'suspended') await context.resume()
      if (id !== ticket) return
      pending ??= fetch('./audio/asia-one-zh.m4a')
        .then((r) => r.arrayBuffer())
        .then((bytes) => context.decodeAudioData(bytes))
      const buffer = await pending
      if (id !== ticket) return
      const node = context.createBufferSource()
      node.buffer = buffer
      node.playbackRate.value = speed
      node.connect(context.destination)
      rate = speed
      offset = time
      start = context.currentTime
      node.start(start, time)
      source = node
      waiting = null
      button.dataset.active = 'true'
    } catch (err) {
      if (id !== ticket) return
      console.warn('Narration unavailable:', String(err))
      pending = null
      waiting = null
      setMuted(true)
    }
  }
  function setMuted(on) {
    muted = on
    button.setAttribute('aria-pressed', String(!on))
    button.title = on ? '开启声音 (M)' : '静音 (M)'
    button
      .querySelector('path')
      .setAttribute('d', on ? 'M16 9l6 6m0-6-6 6' : 'M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14')
  }
  return {
    sync,
    toggle(t, playing, speed) {
      setMuted(!muted)
      sync(t, playing, speed)
    },
    clock() {
      if (waiting !== null) return waiting
      return source && context.state === 'running'
        ? offset + Math.max(0, context.currentTime - start) * rate
        : null
    },
  }
}
