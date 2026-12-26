import { narration } from './voice.js'
import { V, clamp } from './kit.js'
import { chapter, shots, duration } from './director.js'
const $ = (id) => document.getElementById(id)
const clock = (t) => [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':')
const hide = (on) => document.body.classList.toggle('clean', on)

export function controls(camera, params) {
  const audio = narration($('voice'))
  const canvas = document.querySelector('canvas')
  const keys = new Set(),
    fingers = new Map()
  const timeParam = Number(params.get('t'))
  let time = clamp(Number.isFinite(timeParam) ? timeParam : 0, 0, duration)
  let free = false,
    playing = params.has('play'),
    speed = 1,
    current = -1
  let idle = 0,
    forced = params.has('clean'),
    lastDistance = 0,
    moved = 0
  let wasPlaying = false
  const pausedPath = 'M7 4 21 12 7 20Z',
    playingPath = 'M5 4H10V20H5ZM14 4H19V20H14Z'
  function visible() {
    idle = 0
    hide(forced)
  }
  function close() {
    for (const [panel, trigger] of [
      ['guide', 'help'],
      ['list', 'chapters'],
    ]) {
      $(panel).hidden = true
      $(trigger).setAttribute('aria-expanded', 'false')
    }
  }
  function toggle(panel, button) {
    const open = $(panel).hidden
    close()
    $(panel).hidden = !open
    $(button).setAttribute('aria-expanded', String(open))
  }
  function play(on) {
    if (on && time >= duration) time = 0
    playing = on
    audio.sync(time, playing, speed)
    if (on) setFree(false)
    $('play')
      .querySelector('path')
      .setAttribute('d', on ? playingPath : pausedPath)
    $('play').setAttribute('aria-label', on ? '暂停' : '播放')
    visible()
  }
  function setFree(on) {
    free = on
    if (on) {
      play(false)
      close()
    }
    $('free').classList.toggle('on', free)
    $('free').querySelector('span').textContent = free ? '返回镜头' : '自由飞行'
    $('free').title = free ? '返回镜头 (R)' : '自由飞行 (F)'
  }
  function jump(t) {
    time = clamp(t, 0, duration)
    audio.sync(time, playing, speed)
    close()
    setFree(false)
    visible()
  }
  function toggleHud() {
    forced = !document.body.classList.contains('clean')
    close()
    visible()
  }
  $('help').onclick = () => toggle('guide', 'help')
  $('chapters').onclick = () => toggle('list', 'chapters')
  $('play').onclick = () => {
    close()
    play(!playing)
  }
  $('next').onclick = () => jump(shots[(chapter(time) + 1) % shots.length][0])
  $('speed').onclick = () => {
    speed = speed === 2 ? 0.5 : speed === 0.5 ? 1 : speed + 0.5
    audio.sync(time, playing, speed)
    $('speed').textContent = speed + '×'
  }
  $('voice').onclick = () => audio.toggle(time, playing, speed)
  $('hide').onclick = toggleHud
  $('full').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.()
  }
  if (!document.documentElement.requestFullscreen) $('full').hidden = true
  $('free').onclick = () => setFree(!free)
  const scrub = $('scrub')
  scrub.onpointerdown = () => {
    wasPlaying = playing
    play(false)
  }
  scrub.oninput = () => jump(Number(scrub.value))
  scrub.onpointerup = () => {
    if (wasPlaying) play(true)
    wasPlaying = false
  }
  scrub.onpointermove = (e) => {
    const rect = scrub.getBoundingClientRect()
    const f = clamp((e.clientX - rect.left) / rect.width, 0, 1)
    $('tip').hidden = false
    $('tip').style.left = f * 100 + '%'
    $('tip').textContent = clock(duration * f) + '  ' + shots[chapter(f * duration)][1]
  }
  scrub.onpointerleave = () => {
    $('tip').hidden = true
  }
  const items = shots.map(([start, name], i) => {
    const button = document.createElement('button')
    button.innerHTML =
      '<span>0' + (i + 1) + '</span><strong>' + name + '</strong><time>' + clock(start) + '</time>'
    button.onclick = () => jump(start)
    $('list').appendChild(button)
    if (i) {
      const tick = document.createElement('i')
      tick.style.left = (start / duration) * 100 + '%'
      $('line').appendChild(tick)
    }
    return button
  })
  const distance = () => {
    const [a, b] = [...fingers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  canvas.addEventListener('pointerdown', (e) => {
    close()
    visible()
    canvas.setPointerCapture?.(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved = 0
    if (fingers.size === 2) lastDistance = distance()
  })
  window.addEventListener('pointermove', (e) => {
    visible()
    const old = fingers.get(e.pointerId)
    if (!old) return
    const dx = e.clientX - old.x,
      dy = e.clientY - old.y
    old.x = e.clientX
    old.y = e.clientY
    moved += Math.abs(dx) + Math.abs(dy)
    if (moved < 4) return
    if (!free) setFree(true)
    if (fingers.size === 2) {
      const d = distance()
      camera.translateZ((lastDistance - d) * velocity() * 0.006)
      lastDistance = d
    } else {
      camera.rotateY(dx * 0.003)
      camera.rotateX(dy * 0.003)
    }
  })
  window.addEventListener('pointerup', (e) => {
    if (!fingers.delete(e.pointerId)) return
    if (moved < 4 && !fingers.size) toggleHud()
  })
  window.addEventListener('pointercancel', () => fingers.clear())
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (!free) setFree(true)
      camera.translateZ(clamp(e.deltaY, -140, 140) * velocity() * 0.0015)
    },
    { passive: false },
  )
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.code
    if (k === 'Space') e.preventDefault()
    if (e.repeat) return
    if (k === 'Space') play(!playing)
    if (k === 'KeyR') setFree(false)
    if (k === 'KeyF') setFree(!free)
    if (k === 'KeyM') audio.toggle(time, playing, speed)
    if (k === 'KeyH') toggleHud()
    if (k === 'Slash') toggle('guide', 'help')
    if (k === 'Escape') {
      close()
      forced = false
      setFree(false)
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault()
      jump(time + (k === 'ArrowLeft' ? -3 : 3))
    }
    if (/^Digit[1-8]$/.test(k)) jump(shots[Number(k.at(-1)) - 1][0])
    if (/^Key[WASDQE]$/.test(k) && !free) setFree(true)
    keys.add(k)
    visible()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    fingers.clear()
  })
  function velocity() {
    return [43, 5, 102, 4, 0.9, 55, 16, 950][chapter(time)]
  }
  const axis = (a, b) => Number(keys.has('Key' + a)) - Number(keys.has('Key' + b))
  if (playing) audio.toggle(time, false, speed)
  play(playing)
  return {
    get free() {
      return free
    },
    update(dt) {
      if (playing) {
        time = Math.min(audio.clock() ?? time + dt * speed, duration)
        if (time >= duration) play(false)
      }
      if (free) {
        const d = velocity() * dt * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5 : 1)
        const movement = V(axis('D', 'A'), axis('E', 'Q'), axis('S', 'W')).normalize()
        camera.position.addScaledVector(movement.applyQuaternion(camera.quaternion), d)
      }
      idle += dt
      if ((playing || free) && idle > 2.9 && $('list').hidden && $('guide').hidden) hide(true)
      if (chapter(time) !== current) {
        current = chapter(time)
        $('title').textContent = shots[current][1]
        $('en').textContent = shots[current][2]
        items.forEach((item, i) => item.classList.toggle('active', i === current))
      }
      if (+$('scrub').value !== time) scrub.value = String(time)
      const stamp = clock(time)
      if ($('now').textContent !== stamp) $('now').textContent = stamp
      $('progress').style.width = (time / duration) * 100 + '%'
      return time
    },
  }
}
