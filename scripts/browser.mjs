import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ preview: { port: 0, host: '127.0.0.1' } })
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu'] })
try {
  for (const [width, height] of [
    [1440, 850],
    [390, 844],
  ]) {
    const errors = []
    const p = await b.newPage({ viewport: { width, height }, hasTouch: width < 600 })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.goto(server.resolvedUrls.local[0])
    await p.waitForSelector('body[data-ready]', { state: 'attached', timeout: 40000 })
    await p.locator('#play').click()
    await p.waitForFunction(() => +document.getElementById('scrub').value > 0.25)
    await p.waitForSelector('#voice[data-active=true]')
    await p.keyboard.press('m')
    assert.equal(await p.locator('#voice').getAttribute('aria-pressed'), 'false')
    await p.keyboard.press('m')
    await p.waitForSelector('#voice[data-active=true]')
    await p.keyboard.press('Space')
    assert.equal(await p.locator('#voice').getAttribute('data-active'), 'false')
    assert.equal(await p.locator('#play').getAttribute('aria-label'), '播放')
    await p.locator('#chapters').click()
    await p.locator('#list button').nth(6).click()
    await p.waitForFunction(() => document.querySelector('h1').textContent === '木卫二')
    for (const key of ['8', '7', '5', '4', '3', '2', '1']) {
      await p.keyboard.press(key)
      await p.waitForFunction(
        (n) => document.querySelectorAll('#list button')[n - 1].classList.contains('active'),
        Number(key),
      )
    }
    await p.keyboard.press('4')
    await p.waitForFunction(() => document.querySelector('h1').textContent === '河上飞行')
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight')
    await p.waitForFunction(() => +document.getElementById('scrub').value === 45)
    await p.keyboard.press('Space')
    await p.waitForFunction(() => +document.getElementById('scrub').value >= 46.3)
    await p.keyboard.press('Space')
    await p.keyboard.press('5')
    await p.waitForFunction(() => document.querySelector('h1').textContent === '河畔晚市')
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight')
    await p.waitForFunction(() => +document.querySelector('#scrub').value === 60)
    await p.keyboard.press('Space')
    await p.waitForFunction(() => +document.querySelector('#scrub').value >= 61)
    await p.keyboard.press('Space')
    await p.mouse.move(width * 0.47, height * 0.39)
    await p.mouse.down()
    await p.mouse.move(width * 0.64, height * 0.48, { steps: 4 })
    await p.mouse.up()
    assert.equal(await p.locator('#free span').textContent(), '返回镜头')
    await p.keyboard.press('r')
    await p.locator('#help').click()
    assert.ok(await p.locator('#guide').isVisible())
    console.log(width, height, await p.locator('#engine').textContent())
    await p.keyboard.press('Escape')
    await p.locator('#hide').click()
    assert.ok(await p.locator('body').evaluate((el) => el.classList.contains('clean')))
    await p.keyboard.press('h')
    await p.locator('#track').click({ position: { x: 30, y: 14 } })
    await p.waitForFunction(() => +document.getElementById('scrub').value > 0)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await b.close()
  await server.close()
}
