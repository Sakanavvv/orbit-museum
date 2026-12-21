// Run from the project root after serving the Unity Web build.
// MUSEUM_URL, CHROME and SHOT_DIR match cosmos.cjs. Optional --desktop / --mobile.
'use strict'
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { mkdir } = require('node:fs/promises')
const path = require('node:path')
const catalogue = require('../Assets/StreamingAssets/pavilions.json')
const system = require('../Assets/StreamingAssets/system.json')
const halls = [7, 0, 1, 2, 3, 6, 8, 9]
const base = new URL(process.env.MUSEUM_URL || 'http://127.0.0.1:8811/')
base.hash = ''
const output = process.env.SHOT_DIR || 'Previews'
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

async function visit(browser, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 840 }
  const p = await browser.newPage({ viewport, hasTouch: mobile, deviceScaleFactor: 1 })
  const prefix = (mobile ? 'phone' : 'desk') + '-pavilion-'
  const start = Date.now()
  const log = (...args) => console.log(prefix, Date.now() - start, 'ms', ...args)
  const errors = []
  const record = s => { errors.push(s); console.error(prefix, s) }
  p.setDefaultTimeout(16000)
  p.on('pageerror', e => record(e.message))
  p.on('console', m => {
    if (m.type() === 'error' || /Exception|shader error|Can't add|invalid operation|SendMessage:.*not found/i.test(m.text()))
      record(m.text().slice(0, 350))
  })
  p.on('response', r => {
    if (r.status() >= 400 && r.url().startsWith(base.origin + '/')) record(r.status() + ' ' + r.url())
  })
  const click = s => mobile ? p.locator(s).tap() : p.locator(s).click()
  const visible = (s, timeout = 16000) => p.locator(s).waitFor({ state: 'visible', timeout })
  const hidden = s => p.locator(s).waitFor({ state: 'hidden' })
  const file = name => path.join(output, prefix + name + '.jpg')
  const screens = new Set(mobile
    ? ['saturn-3', 'earth-1', 'neptune-3']
    : ['saturn-1', 'saturn-3', 'sun-2', 'earth-3', 'jupiter-2', 'uranus-3', 'neptune-3'])
  async function shot(name) {
    if (!mobile) await p.mouse.move(4, 4)
    await p.waitForTimeout(1200)
    await p.screenshot({ path: file(name), quality: 93, timeout: 20000 })
    log(file(name))
  }
  async function expectText(selector, expected, exact = false) {
    assert.ok(expected, 'Missing text for ' + selector)
    await visible(selector)
    const value = (await p.locator(selector).textContent()).replace(/\s+/g, '')
    const wanted = expected.replace(/\s+/g, '')
    assert.ok(exact ? value === wanted : value.includes(wanted), selector + ' expected ' + expected + ', got ' + value)
  }
  const pins = () => Promise.all([1, 2, 3].map(n => visible('#pin' + n)))
  async function checkMap(entries) {
    await click('#map')
    await expectText('#modal[open]', '土星馆 · 展馆地图')
    for (let i = 0; i <= 3; ++i) {
      await expectText('#modal .map [data-view="' + i + '"]', i ? entries[i - 1].name : '入口')
    }
    await shot('saturn-map')
    await p.keyboard.press('Escape')
    await hidden('dialog[open]')
    await pins()
  }
  async function checkExhibit(key, n, entry) {
    const tab = '#hud nav [data-view="' + n + '"]'
    log(key, n, entry.name)
    await click(tab)
    await visible(tab + '.on')
    await expectText('#detail h1', entry.title, true)
    await expectText('#operate', entry.off)
    assert.equal(await p.locator('#operate').getAttribute('aria-pressed'), 'true')
    const label = key + '-' + n
    if (screens.has(label)) await shot(label)
    await click('#operate')
    await expectText('#operate', entry.on)
    assert.equal(await p.locator('#operate').getAttribute('aria-pressed'), 'false')
    if (key === 'saturn' && n === 3) await shot('saturn-3-folded')
    await click('#operate')
    await expectText('#operate', entry.off)
    assert.equal(await p.locator('#operate').getAttribute('aria-pressed'), 'true')
    await click('#back')
    await hidden('#detail')
    // Pins are cleared by the UI on every focus change and projected anew by Unity.
    await pins()
  }
  try {
    await p.goto(base.href, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await visible('#cover', 120000)
    let count = 0
    for (const id of halls) {
      const { id: key, cn } = system[id]
      const entries = catalogue[key]
      assert.equal(entries?.length, 3, 'Missing exhibit descriptions for ' + key)
      await click(id === halls[0] ? '#halls' : '#roomTitle')
      await click('[data-hall="' + id + '"]')
      await p.waitForURL(url => url.hash === '#hall-' + id)
      await expectText('#roomTitle', cn + '馆')
      await pins()
      if (id === halls[0]) {
        await shot('saturn-walk')
        await checkMap(entries)
      }
      for (let n = 1; n <= 3; n++) {
        await checkExhibit(key, n, entries[n - 1])
        count++
      }
      assert.equal(new URL(p.url()).hash, '#hall-' + id)
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), viewport.width)
    }
    assert.equal(count, 24)
    assert.deepEqual(errors, [])
    log('PASS', count, 'exhibits', base.href)
  } catch (error) {
    await p.screenshot({ path: file('failure'), timeout: 5000 }).catch(() => {})
    throw error
  } finally {
    await p.close()
  }
}

async function main() {
  const desktop = process.argv.includes('--desktop')
  const mobile = process.argv.includes('--mobile')
  await mkdir(output, { recursive: true })
  const browser = await chromium.launch({
    headless: true, executablePath: chrome, args: ['--enable-unsafe-swiftshader']
  })
  try {
    if (desktop || !mobile) await visit(browser, false)
    if (mobile || !desktop) await visit(browser, true)
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
