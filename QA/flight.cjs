// Chrome WebGL verification. Set MUSEUM_URL, SHOT_DIR, CHROME as in cosmos.cjs.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base=process.env.MUSEUM_URL||'http://127.0.0.1:8811/'
const output=process.env.SHOT_DIR||'Previews/'
const mobile=process.argv.includes('--mobile'),all=process.argv.includes('--all')
const head=mobile?'phone-':'desk-'
fs.mkdirSync(output,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:840},hasTouch:mobile,deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'||/Exception|shader error|invalid operation|SendMessage:.*not found/i.test(m.text())){console.error(m.text().slice(0,180));errors.push(m.text().slice(0,80))}})
 p.setDefaultTimeout(45000)
 const press=q=>mobile?p.tap(q):p.click(q)
 async function capture(name,wait=450){
  await p.waitForTimeout(wait)
  await p.screenshot({path:output+head+'flight-'+name+'.jpg',quality:94,timeout:18000})
  console.log(name,JSON.stringify(await p.evaluate(()=>({...telemetry,wasm:window.wasmSize,gc:window.orbitGC,mono:window.orbitUsed}))))
 }
 const stats=()=>p.evaluate(()=>({gc:window.orbitGC,used:window.orbitUsed,capacity:window.orbitHeap,wasm:window.wasmSize,js:performance.memory.usedJSHeapSize}))
 try{
  await p.goto(base+'#flight',{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>typeof telemetry!=='undefined'&&telemetry.near===3,null,{timeout:110000})
  await capture('departure',1100)
  assert.equal(await p.locator('#dock').isVisible(),true)
  if(!mobile){
   await p.keyboard.down('w');await p.waitForFunction(()=>telemetry.speed>12)
   await p.keyboard.up('w');await p.keyboard.down('d');await p.waitForTimeout(500);await p.keyboard.up('d')
   await p.keyboard.down('Space');await p.waitForFunction(()=>telemetry.speed===0);await p.keyboard.up('Space')
  }else{
   await p.tap('#changeCam');await capture('window');await p.tap('#changeCam')
  }
  await press('#launch')
  for(const id of (all?[4,1,0,2,3,5,6,7,8,9]:[7])){
   await press('#heading');await press('[data-target="'+id+'"]')
   await p.waitForFunction(i=>telemetry.target===i,id)
   await press('#guide');await p.waitForFunction(()=>telemetry.mode===1)
   if(id===7)await capture('on-course',3000)
   await p.waitForFunction(i=>telemetry.near===i&&telemetry.mode===0,id)
   await capture('arrival-'+id,700)
  }
  await press('#dock');await p.waitForSelector('#pin1');await press('#fly')
  await p.waitForFunction(i=>telemetry.near===i,all?9:7)
  const before=await stats()
  await press('#exitStar');await p.waitForFunction(()=>telemetry.mode===1)
  await p.waitForFunction(()=>telemetry.far&&telemetry.mode===0)
  console.log('Outbound memory',before,await stats())
  await capture('outbound');await press('#turnHome')
  await p.waitForSelector('#verse')
  await capture('home',2600)
  await press('#photo1990');await p.waitForSelector('#findDot')
  await press('#findDot');await p.waitForSelector('#pale.locate')
  await press('#fly');await p.waitForSelector('#carryOn');await press('#carryOn')
  await p.waitForSelector('#launch');await press('#launch');await p.waitForFunction(()=>telemetry.near===3&&telemetry.target===4)
  await press('#explore');await p.waitForSelector('#orbits')
  assert.deepEqual(errors,[])
  console.log(head,'PASS')
 }catch(e){await p.screenshot({path:output+head+'failure.jpg',timeout:6000}).catch(()=>{});throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
