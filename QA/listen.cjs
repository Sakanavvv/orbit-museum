'use strict'
const {chromium}=require('playwright'), assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 page.on('pageerror',err=>console.error(err))
 const go=async s=>page.locator(s).click({timeout:9500})
 await page.goto((process.env.MUSEUM_URL||'http://127.0.0.1:8811/')+'#story-3',{timeout:90000})
 await page.waitForSelector('#universe.active',{timeout:100000})
 await go('#music');await go('[data-film]')
 await page.waitForFunction(()=>document.querySelector('video')?.currentTime>.15)
 await go('#close')
 await go('[data-chapter="3"]');await go('[data-photo]')
 await page.waitForFunction(()=>document.querySelector('#modal img')?.naturalWidth>1200);await go('#close')
 await go('[data-chapter="6"]')
 async function listen(button,filename){
  await go(button)
  await page.waitForFunction(f=>{const a=document.getElementById('earthVoice');return a.src.endsWith('/'+f+'.mp3')&&a.currentTime>.12&&!a.paused&&!a.error},filename)
  const duration=await page.locator('#earthVoice').evaluate(a=>a.duration)
  assert.ok(duration>1);console.log(filename,duration)
 }
 for(const name of ['English','Japanese','Arabic','Mandarin','Amoy','Cantonese'])await listen('[data-voice="'+name+'"]',name)
 await go('[data-chapter="7"]');await go('#findDot')
 await page.waitForSelector('#pale.locate')
 for(const [i,name] of [[0,'sun'],[5,'mars'],[6,'jupiter'],[7,'saturn']]){
  await go('#explore');await go('[data-body="'+i+'"]')
  await listen('[data-sound]',name)
 }
 await go('#origin');await go('#music')
 assert.equal(await page.locator('#music').getAttribute('aria-pressed'),'false')
 console.log('PASS museum audio and narrative')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
