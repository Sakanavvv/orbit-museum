// Run from the project root after serving the Unity Web build over HTTP.
// MUSEUM_URL, CHROME and SHOT_DIR match tour.cjs. Flags: --desktop, --mobile.
'use strict'
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')

const base = new URL(process.env.MUSEUM_URL || 'http://127.0.0.1:8811/')
const output = process.env.SHOT_DIR || 'Previews'
const browserPath = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

async function visit(browser, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 840 }
  const prefix = mobile ? 'phone-' : 'desk-'
  const p = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: mobile })
  const url = new URL(base)
  url.hash = mobile ? 'mars' : 'moon'
  const errors = []
  const start = Date.now()
  const log = (...args) => console.log(prefix, Date.now() - start, 'ms', ...args)
  const error = value => { errors.push(value); console.error(value) }
  p.setDefaultTimeout(12000)
  p.on('pageerror', e => error(e.message))
  p.on('console', m => {
    if (m.type() === 'error' || /Exception|shader error|Can't add|invalid operation|SendMessage:.*not found/i.test(m.text()))
      error(m.text().slice(0, 350))
  })
  p.on('response', r => {
    if (r.status() >= 400 && r.url().startsWith(url.origin + '/')) error(r.status() + ' ' + r.url())
  })

  const click = s => mobile ? p.locator(s).tap() : p.locator(s).click()
  const visible = s => p.locator(s).waitFor({ state: 'visible' })
  const gone = s => p.locator(s).waitFor({ state: 'hidden' })
  const shotFile = name => path.join(output, prefix + name + '.jpg')
  async function shot(name) {
    if (!mobile) await p.mouse.move(4, 4)
    await p.waitForTimeout(350)
    await p.screenshot({ path: shotFile(name), quality: 93, timeout: 20000 })
    log(shotFile(name))
  }
  const focus = i => p.waitForFunction(id => position.focus === id, i)
  async function tab(i) {
    const button = '#hud nav [data-view="' + i + '"]'
    await click(button)
    await visible(button + '.on')
    await focus(i)
  }
  async function openHall(name) {
    await click('#uTop #halls')
    await click('[data-hall="' + (name === 'moon' ? 4 : 5) + '"]')
    await checkHall(name)
  }
  async function checkHall(name) {
    // A hall switch can leave the previous HUD visible until its replacement loads.
    await p.waitForSelector('#hud.ready', { timeout: 90000 })
    await p.waitForFunction(label => document.querySelector('#hud nav [data-view="1"]')
      ?.textContent.includes(label), name === 'moon' ? '登月舱' : '毅力号', { timeout: 90000 })
    await focus(0)
    assert.equal(new URL(p.url()).hash, '#' + name)
    assert.equal(await p.locator('#hud nav [data-view]').count(), name === 'moon' ? 5 : 6)
    // Wait for a Unity pose from the new hall, not just the new navigation labels.
    await p.waitForFunction(moon => moon ? position.z < -12 : position.z > -10, name === 'moon')
    await visible('#timeline')
    await visible('#map')
    await click('#uTop #uHelp')
    await visible('#modal[open] h2')
    await closeModal()
    log(name, await p.evaluate(() => position))
  }
  async function walk() {
    const before = await p.evaluate(() => position)
    await p.keyboard.down('w')
    try {
      await p.waitForFunction(z => position.z > z + .35, before.z)
    } finally { await p.keyboard.up('w') }
    await p.mouse.move(760, 515)
    await p.mouse.down()
    await p.mouse.move(630, 530, { steps: 6 })
    await p.mouse.up()
    await p.waitForFunction(y => Math.abs(position.yaw - y) > 1, before.yaw)
    await tab(0)
    await p.waitForFunction(z => Math.abs(position.z - z) < .08, before.z)
  }
  async function closeModal() {
    await click('#modal #close')
    await gone('#modal[open]')
    await p.waitForFunction(() => !document.querySelector('#modal video, #modal img'))
  }
  async function image(sel, suffix) {
    await p.waitForFunction(([selector, end]) => {
      const img = document.querySelector(selector)
      return img && img.complete && img.naturalWidth > 0 && new URL(img.src).pathname.endsWith('/' + end)
    }, [sel, suffix])
  }
  async function photo(key, moon) {
    await click('#detail [data-' + (moon ? 'moon' : 'show') + '="' + key + '"]')
    await visible('#modal[open]')
    await image('#modal img', (moon ? 'Moon/' : 'photos/') + key + '.jpg')
    if (!moon && key === 'pano') {
      const slider = p.locator('#azimuth')
      const initial = await slider.inputValue()
      await slider.focus()
      await p.keyboard.press('ArrowRight')
      assert.notEqual(await slider.inputValue(), initial)
    }
    await closeModal()
  }
  async function film(moon) {
    await click(moon ? '#detail [data-moon="film"]' : '#detail [data-visit="movie"]')
    await visible('#modal[open] video')
    await p.waitForFunction(() => {
      const v = document.querySelector('#modal video')
      return v && !v.error && v.currentTime > .3 && v.videoWidth > 0
    }, null, { timeout: 24000 })
    const info = await p.locator('#modal video').evaluate(v => ({
      src: new URL(v.currentSrc).pathname, duration: v.duration, muted: v.muted,
      volume: v.volume, audioBytes: v.webkitAudioDecodedByteCount, width: v.videoWidth
    }))
    log('media', info)
    assert.ok(info.src.endsWith(moon ? '/Moon/film.mp4' : '/flight.mp4'))
    assert.ok(Math.abs(info.duration - (moon ? 56.1 : 9.822)) < .25)
    assert.equal(info.width, 1280)
    if (moon) {
      assert.ok(!info.muted && info.volume > 0)
      if (typeof info.audioBytes === 'number') assert.ok(info.audioBytes > 0, 'No lunar audio decoded')
    }
    await closeModal()
  }
  async function closeTimeline() {
    await p.keyboard.press('Escape')
    await gone('#chronicle[open]')
  }
  async function timeline() {
    await click('#timeline')
    await visible('#chronicle[open] [data-mission="a11"]')
    await click('#chronicle [data-mission="a11"]')
    await image('.chr-art img', 'Moon/lm.jpg')
    await shot('timeline')
    await click('.chr-expand')
    await visible('.chr-zoom img')
    await image('.chr-zoom img', 'Moon/lm.jpg')
    await p.keyboard.press('Escape')
    await gone('.chr-zoom')
    await visible('#chronicle[open]')
    await click('.chr-next')
    assert.match(await p.locator('#chr-title').innerText(), /12/)
    await click('.chr-prev')
    assert.match(await p.locator('#chr-title').innerText(), /11/)
    await click('#chronicle button[data-planet="mars"]')
    for (const id of ['viking', 'pathfinder', 'curiosity']) {
      await click('#chronicle [data-mission="' + id + '"]')
      await image('.chr-art img', 'Journey/' + id + '.jpg')
    }
    await closeTimeline()
  }

  async function moonTour() {
    await checkHall('moon')
    await visible('#pin1')
    await p.waitForTimeout(400)
    await shot('moon-entrance')
    await walk()
    await tab(1)
    await visible('#pin12')
    await click('#detail [data-part="12"]')
    assert.ok((await p.locator('#explain').innerText()).length > 12)
    const initialTop = await p.locator('#pin12').evaluate(b => parseFloat(b.style.top))
    await click('#separate')
    await visible('#separate[aria-pressed="true"]')
    // Upper-stage pin position originates in the Unity camera projection.
    await p.waitForFunction(y => parseFloat(document.querySelector('#pin12').style.top) < y - 5, initialTop)
    await p.waitForTimeout(850)
    await shot('moon-module')
    await click('#separate')
    await visible('#separate[aria-pressed="false"]')
    await photo('lm', true)
    await tab(2)
    await click('#drive')
    await visible('#drive[aria-pressed="true"]')
    await click('#detail [data-part="12"]')
    await shot('moon-rover')
    await click('#drive')
    await visible('#drive[aria-pressed="false"]')
    await photo('rover', true)
    await tab(3)
    await visible('[data-landing="a11"]')
    assert.equal(await p.locator('#detail [data-landing]').count(), 6)
    for (const id of ['a11', 'a17']) {
      await click('#detail [data-landing="' + id + '"]')
      await visible('#detail [data-landing="' + id + '"].on')
      assert.ok((await p.locator('#pin30').innerText()).includes(id.slice(1)))
      await visible('#pin30')
    }
    await p.waitForTimeout(900)
    await shot('moon-sites')
    await click('#pin30')
    await visible('#chronicle[open] [data-mission="a17"][aria-current]')
    await closeTimeline()
    await focus(3)
    await tab(4)
    for (const id of ['earthrise', 'pano', 'boot', 'apollo17']) await photo(id, true)
    await film(true)
    await timeline()
    await focus(4)
    await p.keyboard.press('Escape')
    await focus(0)
  }
  async function marsTour() {
    await openHall('mars')
    await walk()
    await tab(1)
    await click('#detail [data-part="11"]')
    assert.match(await p.locator('#detail .quote').innerText(), /变焦/)
    await click('#detail [data-part="12"]')
    await photo('selfie', false)
    await tab(2)
    await visible('#flight')
    for (const [id, rise] of [[1, .15], [61, 1.2], [69, .8], [72, .6]]) {
      await click('#detail [data-flight="' + id + '"]')
      await p.waitForFunction(h => Math.abs(position.rise - h) < .012, rise)
      assert.equal(await p.locator('#flight').inputValue(), String(id))
    }
    await tab(3)
    await film(false)
    await tab(4)
    for (const id of ['pano', 'rock', 'tracks', 'tubes']) await photo(id, false)
    await tab(5)
    assert.equal(await p.locator('#detail [data-step]').count(), 5)
    const notes = new Set()
    for (let i = 0; i < 5; i++) {
      const stage = '#detail [data-step="' + i + '"]'
      await click(stage)
      await visible(stage + '.on')
      notes.add(await p.locator('#detail .quote').innerText())
      // The Unity model eases between stages even after the labels change.
      await p.waitForTimeout(i === 3 ? 1300 : 540)
      if (i === 3) await shot('mars-descent')
    }
    assert.equal(notes.size, 5)
    await click('#nextStep')
    await visible('[data-step="0"].on')
    await click('#detail [data-chron="perseverance"]')
    await visible('#chronicle[open] [data-mission="perseverance"][aria-current]')
    await closeTimeline()
    await focus(5)
    await openHall('moon')
  }
  async function phoneTour() {
    await checkHall('mars')
    await visible('#touch [data-key="w"]')
    await tab(5)
    await click('#detail [data-step="1"]')
    await visible('#detail [data-step="1"].on')
    await openHall('moon')
    await shot('moon-entrance')
    await tab(1)
    await click('#separate')
    await visible('#separate[aria-pressed="true"]')
    await click('#timeline')
    await visible('#chronicle[open] [data-mission="a11"]')
    await click('#chronicle [data-mission="a11"]')
    await image('.chr-art img', 'Moon/lm.jpg')
    await shot('timeline')
    await click('.chr-landing')
    await focus(3)
    await visible('#detail [data-landing="a11"].on')
    await tab(4)
    await film(true)
    await tab(0)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), viewport.width)
  }

  try {
    await p.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60000 })
    if (mobile) await phoneTour()
    else {
      await moonTour()
      await marsTour()
    }
    assert.deepEqual(errors, [])
    log('PASS', url.href)
  } catch (e) {
    await p.screenshot({ path: shotFile('failure'), timeout: 4000 }).catch(() => {})
    throw e
  } finally {
    await p.close()
  }
}

async function main() {
  const browser = await chromium.launch({
    headless: true, executablePath: browserPath, args: ['--enable-unsafe-swiftshader']
  })
  try {
    if (!process.argv.includes('--mobile')) await visit(browser, false)
    if (!process.argv.includes('--desktop')) await visit(browser, true)
  } finally { await browser.close() }
}
main().catch(err => { console.error(err); process.exitCode = 1 })
