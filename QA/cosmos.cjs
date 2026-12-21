// Serve the Web build first, then run node QA/cosmos.cjs from the project root.
// MUSEUM_URL, CHROME and SHOT_DIR match dual.cjs. Optional --desktop / --mobile.
'use strict'
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')

const base = new URL(process.env.MUSEUM_URL || 'http://127.0.0.1:8811/')
base.hash = ''
const output = process.env.SHOT_DIR || 'Previews'
const browserPath = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const names = ['太阳', '水星', '金星', '地球', '月球', '火星', '木星', '土星', '天王星', '海王星']

async function visit(browser, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 840 }
  const prefix = mobile ? 'phone-cosmos-' : 'desk-cosmos-'
  const p = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: mobile, acceptDownloads: true })
  const start = Date.now()
  const log = (...args) => console.log(prefix, Date.now() - start, 'ms', ...args)
  const errors = []
  const report = message => { errors.push(message); console.error(prefix, message) }
  p.setDefaultTimeout(16000)
  p.on('pageerror', e => report(e.message))
  p.on('console', m => {
    if (m.type() === 'error' || /Exception|shader error|Can't add|invalid operation|SendMessage:.*not found/i.test(m.text()))
      report(m.text().slice(0, 350))
  })
  p.on('response', r => {
    if (r.status() >= 400 && r.url().startsWith(base.origin + '/')) report(r.status() + ' ' + r.url())
  })

  const click = s => mobile ? p.locator(s).tap() : p.locator(s).click()
  const visible = (s, timeout = 16000) => p.locator(s).waitFor({ state: 'visible', timeout })
  const gone = s => p.locator(s).waitFor({ state: 'hidden' })
  const file = (name, ext = 'jpg') => path.join(output, prefix + name + '.' + ext)
  const settle = () => p.waitForTimeout(1600)
  async function shot(name) {
    if (!mobile) await p.mouse.move(4, 4)
    await settle()
    await p.screenshot({ path: file(name), quality: 93, timeout: 20000 })
    log(file(name))
  }
  async function checkIndices(selector, attribute, size) {
    await visible(selector + '[' + attribute + '="0"]')
    const indices = await p.locator(selector).evaluateAll((buttons, key) =>
      buttons.map(b => b.getAttribute(key)).sort(), attribute)
    assert.deepEqual(indices, Array.from({ length: size }, (_, i) => String(i)), attribute)
  }

  async function solarSystem() {
    await click('#uTop #explore')
    await visible('#orbits')
    await checkIndices('button[data-body]', 'data-body', names.length)
    if (!mobile) await shot('system')
    for (const i of mobile ? [3, 7] : names.keys()) {
      await click('button[data-body="' + i + '"]')
      await visible('#bodyName')
      await p.waitForFunction(name => document.querySelector('#bodyName')?.textContent
        .replace(/\s/g, '').includes(name), names[i])
      await visible('#backMap')
      await visible('#planetCard [data-room="' + i + '"]')
      if (i === 7) await shot('saturn')
      await click('#backMap')
      await visible('#orbits')
      await gone('#backMap')
    }
    await click('#rate30')
    await visible('#elapsed')
    const before = await p.locator('#elapsed').innerText()
    await p.waitForFunction(value => {
      const text = document.querySelector('#elapsed')?.innerText
      return text && text !== value
    }, before)
    log('orbit clock', before, '→', await p.locator('#elapsed').innerText())
    await click('#uTop #origin')
    await visible('#cover')
  }

  async function voyage() {
    await click('#uTop #beginStory')
    await checkIndices('[data-chapter]', 'data-chapter', 8)
    for (const i of mobile ? [5, 6, 7] : [1, 2, 3, 4, 5, 6, 7]) {
      const chapter = '[data-chapter="' + i + '"]'
      await click(chapter)
      // The Voyager and Golden Record models load on first use.
      await visible(chapter + '.selected', 90000)
      if (i === 5) {
        if (!mobile) await shot('voyager')
      } else if (i === 6) {
        await visible('#flip')
        await shot('record')
        await click('#flip')
        await click('[data-voice="Mandarin"]')
        await p.waitForFunction(() => {
          const voice = document.querySelector('#earthVoice')
          return voice && !voice.error && voice.currentTime > 0 && voice.readyState >= 2
        }, null, { timeout: 24000 })
        const voice = await p.locator('#earthVoice').evaluate(a => ({
          url: a.currentSrc.slice(0, 180), muted: a.muted, volume: a.volume, seconds: a.currentTime
        }))
        assert.ok(!voice.muted && voice.volume > 0, 'Mandarin track is silent')
        log('Mandarin', voice)
      } else if (i === 7) {
        await visible('#pale img')
        if (!mobile) await shot('pale-blue-dot')
      } else {
        await settle()
      }
    }
  }

  async function postcard() {
    await click('#uTop #letter')
    const greeting = '你好，远方的朋友。我们来自一颗蓝色的星球。'
    await p.locator('#message').fill(greeting)
    assert.equal(await p.locator('#message').inputValue(), greeting)
    await click('#transmit')
    await visible('#souvenir', 30000)
    await visible('#saveCard')
    await shot('souvenir')
    const [download] = await Promise.all([
      p.waitForEvent('download', { timeout: 24000 }),
      click('#saveCard')
    ])
    const card = file('postcard', 'png')
    await download.saveAs(card)
    assert.equal(await download.failure(), null)
    const png = await readFile(card)
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Not a PNG')
    assert.equal(png.toString('ascii', 12, 16), 'IHDR')
    assert.equal(png.readUInt32BE(16), 1600, 'Postcard width')
    assert.equal(png.readUInt32BE(20), 1000, 'Postcard height')
    assert.equal(png.toString('ascii', png.length - 8, png.length - 4), 'IEND', 'Incomplete PNG')
    log(card, png.length, 'bytes')
    await click('#uTop #origin')
    await visible('#cover')
  }

  async function hall(id, landmark) {
    await click('#uTop #halls')
    await click('[data-hall="' + id + '"]')
    await visible('#hud.ready', 90000)
    await gone('#universe.active')
    await p.waitForFunction(name => document.querySelector('#hud nav [data-view="1"]')
      ?.textContent.includes(name), landmark, { timeout: 90000 })
    await settle()
    await click('#uTop #explore')
    await visible('#universe.active')
    await visible('#orbits')
    assert.equal(new URL(p.url()).hash, '#system')
    log('round trip', id)
  }

  try {
    await p.goto(base.href, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await visible('#universe.active', 120000)
    await visible('#cover')
    for (const id of ['origin', 'beginStory', 'explore', 'fly', 'halls', 'letter', 'music', 'uHelp', 'uFull'])
      assert.equal(await p.locator('#uTop #' + id).count(), 1, id)
    await shot('cover')
    await solarSystem()
    await voyage()
    await postcard()
    await hall(4, '登月舱')
    await hall(5, '毅力号')
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), viewport.width)
    assert.deepEqual(errors, [])
    log('PASS', base.href)
  } catch (e) {
    await p.screenshot({ path: file('failure'), timeout: 5000 }).catch(() => {})
    throw e
  } finally {
    await p.close()
  }
}

async function main() {
  const desktop = process.argv.includes('--desktop')
  const mobile = process.argv.includes('--mobile')
  const browser = await chromium.launch({
    headless: true, executablePath: browserPath, args: ['--enable-unsafe-swiftshader']
  })
  try {
    if (desktop || !mobile) await visit(browser, false)
    if (mobile || !desktop) await visit(browser, true)
  } finally {
    await browser.close()
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
