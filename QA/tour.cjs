// Install Playwright and set CHROME or use Google Chrome in Applications.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.env.MUSEUM_URL||"http://127.0.0.1:8811/"
;(async()=>{
let b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
try{
for(let mobile of process.argv.includes('--desktop')?[false]:[false,true]){
let p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:840},hasTouch:mobile})
let errors=[]
p.setDefaultTimeout(7800)
p.on("console",v=>{if(v.type()==='error'||/Exception|shader error|Can't add|not found|invalid operation/i.test(v.text())){errors.push(v.text().slice(0,280));console.log(v.type(),v.text().slice(0,220))}}).on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
const start=Date.now(), click=async s=>{if(mobile)await p.locator(s).tap();else await p.locator(s).click()},pose=()=>p.evaluate(()=>position)
const shot=async name=>{await p.waitForTimeout(340);await p.screenshot({path:(process.env.SHOT_DIR||'Previews/')+(mobile?'phone-':'desk-')+name+'.jpg',quality:91})}
const tab=i=>click('nav [data-view="'+i+'"]')
await p.goto(base.split("#")[0]+"#mars",{timeout:60000});await p.waitForSelector('#hud.ready',{timeout:90000});await p.waitForSelector('#pin1:not([hidden])',{timeout:90000})
console.log('Ready',mobile?'touch':'desktop',Date.now()-start,'ms')
await shot('entrance')
let a=await pose();console.log(a)
if(!mobile){
 await p.keyboard.down('w');await p.waitForTimeout(605);await p.keyboard.up('w')
 assert.ok((await pose()).z>a.z+.35)
 await p.mouse.move(750,512);await p.mouse.down();await p.mouse.move(625,518,{steps:12});await p.mouse.up()
 await p.waitForTimeout(220);assert.ok(Math.abs((await pose()).yaw)>1);await tab(0);await p.waitForTimeout(265)
 await click('#pin1')
}else{await tab(1)}
await shot('rover')
if(!mobile){
 console.log("zh voices",await p.evaluate(()=>window.speechSynthesis?.getVoices().filter(v=>v.lang.startsWith('zh')).length))
 await click('#read');await p.waitForTimeout(350)
 console.log('voice state',await p.evaluate(()=>[speechSynthesis.speaking,document.getElementById('read').textContent,document.getElementById('notice').textContent]))
}
await click('button[data-part="11"]');assert.ok((await p.locator('.quote').textContent()).includes('变焦'))
await click('[data-part="12"]');await click('[data-show="selfie"]');await click('#close')
await tab(2)
await p.waitForSelector('#flight')
for(let [id,h] of [[1,.15],[61,1.2],[69,.8],[72,.60]]){
 await click('button[data-flight="'+id+'"]');await p.waitForFunction(v=>Math.abs(position.rise-v)<.012,h)
 assert.equal(await p.locator('#flight').inputValue(),''+id)
 console.log('flight',id,(await pose()).rise)
 if(id===61)await shot('flight61')
 if(id===1)await shot('flight01')
}
await p.locator('#flight').evaluate(a=>{for(let i=1;i<73;i++){a.value=i;a.dispatchEvent(new Event('input',{bubbles:true}));if(!document.getElementById('flightid').textContent.includes(String(i).padStart(2,'0')))throw Error(i)}})
await tab(3);await click('[data-visit="movie"]')
await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.2)
console.log("Playing H.264",await p.locator('video').evaluate(v=>[v.duration,v.currentTime,v.videoWidth]))
await shot('projection')
await click('#close')
await tab(4);await shot('crater')
for(let id of ['pano','rock','tracks','tubes']){
 await click('[data-show="'+id+'"]');await p.waitForFunction(()=>document.querySelector('dialog img')?.naturalWidth>1200)
 if(id==='pano'){
   await p.locator('#azimuth').focus();await p.keyboard.press('ArrowRight')
   assert.notEqual(await p.locator('#azimuth').inputValue(),'299')
   await shot('panorama')
 }
 await click('#close')
}
await click('#map');await click('dialog [data-view="1"]')
await click('#back');await click('#uHelp');await click('#close')
await p.waitForFunction(()=>position.focus===0)
assert.deepEqual(errors,[])
console.log('PASS',mobile?'touch':'desktop')
await p.close()
}
}finally{await b.close()}
})()
