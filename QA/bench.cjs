const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
 try{
 for(const path of (process.argv.length>2?process.argv.slice(2):['classic/','./'])){
 const p=await b.newPage({viewport:{width:1440,height:840}})
 if(process.env.MBPS){
   const cdp=await p.context().newCDPSession(p)
   await cdp.send('Network.enable')
   await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:50,downloadThroughput:+process.env.MBPS*125000,uploadThroughput:625000})
 }
 // Observe the WebAssembly module's exported memory in this test only.
 await p.addInitScript(()=>{
   for(const name of ['instantiate','instantiateStreaming']){
     const load=WebAssembly[name]
     WebAssembly[name]=async function(...args){
       const value=await load.apply(WebAssembly,args)
       const memory=Object.values((value.instance||value).exports).find(e=>e instanceof WebAssembly.Memory)
       if(memory)window.measureWasm=()=>memory.buffer.byteLength
       return value
     }
   }
 })
 p.on('pageerror',e=>console.error(e.message))
 await p.goto(new URL(path,process.env.MUSEUM_URL||'http://127.0.0.1:8811/').href)
 await p.waitForSelector('#cover',{timeout:90000})
 console.log(path,process.env.MBPS||"loopback",await p.evaluate(()=>({cover:Math.round(performance.now()),initial:performance.getEntriesByType('resource').reduce((s,r)=>s+r.encodedBodySize,0),build:performance.getEntriesByType('resource').filter(r=>r.name.includes('/Build/')).reduce((s,r)=>s+r.encodedBodySize,0),wasm:window.measureWasm?.()||window.wasmSize,js:performance.memory.usedJSHeapSize})))
 await p.close()
 }
 }finally{await b.close()}
})()
