'use strict'
// The player consumes each fetched buffer exactly once, releasing its JS copy immediately.
window.payload=Object.create(null)
const packs={
 moon:['lm','lrv','Moon/boot','Moon/earthrise','Moon/apollo17','Moon/lm','Moon/rover','Moon/pano'],
 mars:['rover','heli','planet','photos/flight','photos/pano','photos/rock','photos/selfie','photos/tracks','photos/tubes','Journey/curiosity','Journey/pathfinder','Journey/viking'],
 voyager:['voyager'],record:['record'],exhibits:['pavilions']
}
const loaded=new Set()
let articles,transfer
const job=document.createElement('dialog')
job.id='transfer';document.body.append(job)
async function loadPart(key,signal){
 const image=key.includes('/'),json=key==='pavilions'
 const path=json?'StreamingAssets/pavilions.json':image?'StreamingAssets/'+key+'.jpg':'Packs/'+key+'.bin'
 const response=await fetch(path,{signal})
 if(!response.ok)throw Error(path)
 if(json)return response.json()
 const stream=image?response.body:response.body.pipeThrough(new DecompressionStream('gzip'))
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
function partsGate(name,next){
 if(loaded.has(name))return true
 if(!document.body.dataset.deck)spacePage('home')
 if(transfer)transfer.abort()
 const control=transfer=new AbortController()
 let done=0
 const list=packs[name]
 job.innerHTML=`<div class="overline">ORBIT　 /　ARCHIVE</div><h2>正在准备${({moon:'月球馆',mars:'火星馆',voyager:'旅行者号',record:'金唱片',exhibits:'展签'})[name]}</h2><progress id="delivered" max="${list.length}" value="0"></progress><button class="sub" id="cancelPackage">取消</button>`
 job.oncancel=()=>{control.abort();transfer=null}
 $('cancelPackage').onclick=()=>{job.close();job.oncancel()}
 if(!job.open)job.showModal()
 Promise.all(list.map(async key=>{
  const buffer=await loadPart(key,control.signal)
  if(!control.signal.aborted)$('delivered').value=++done
  return buffer
 })).then(buffers=>{
  if(control.signal.aborted)return
  if(name==='exhibits')articles=buffers[0]
  else list.forEach((k,i)=>{window.payload[k]=buffers[i]})
  loaded.add(name);job.close();transfer=null
  next()
 },err=>{
  if(control.signal.aborted)return
  control.abort();transfer=null
  job.innerHTML='<p>展品加载失败，请检查网络并使用支持流式解压的新版浏览器。</p><button class="primary" id="reloadPack">重试</button>　<button class="sub" id="stopPack">返回</button>'
  $('reloadPack').onclick=()=>partsGate(name,next);$('stopPack').onclick=()=>job.close()
 })
 return false
}

const bodiesCN=['太阳','水星','金星','地球','月球','火星','木星','土星','天王星','海王星','星际边界']
const bodiesEN=['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune','interstellar']
const vistas=['日冕在舷窗外铺开','斜照之下，陨坑显露','一层金色的云，遮住了地表','沿着晨昏线，寻找城市的灯光','月海的暗纹渐渐清晰','两颗小卫星掠过红色地表','四颗卫星，四种节拍','环影切过冰粒之间的缝隙','一圈细环，几乎直立','海卫一在远处掠过','行星的光已落在身后']
const radio=['太阳光球','极地撞击坑','云下雷达','海面测高','人类登月','火星着陆','伽利略卫星','冰环差速','倾斜的世界','预言的行星','飞出太阳系']
const titleButton=$('roomTitle')
const buttons=['beginStory','explore','fly','halls','letter']
let currentRoom=-1
function switchDeck(next,id=-1){
 if(flying){releaseKeys();window.engineTone?.(0)}
 flying=next==='flight';cockpit.hidden=!flying
 if(!flying)document.body.classList.remove('looking','quiet')
 currentRoom=id;walkID=id===4||id===5?-1:id
 document.body.dataset.deck=next
 const index=({story:0,system:1,planet:1,flight:2,halls:3,letter:4})[next]
 for(let i=0;i<buttons.length;i++){
  const b=$(buttons[i]);b.classList.toggle('current',i===index)
  if(i===index)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 }
 if(id>=0){
  titleButton.innerHTML=`<i class="disc d${id}"></i>${bodiesCN[id]}馆`
  $('timeline').hidden=walkID>=0
  document.body.style.setProperty('--accent',['#ffc16e','#dccab6','#f3bf8a','#a3def8','#b6dcff','#ffb387','#f7c49b','#f8dca7','#97e1db','#92baff'][id])
 }
}
titleButton.onclick=()=>openPicker(false)
function openPicker(forFlight){
 if(flying)releaseKeys()
 const chosen=forFlight?telemetry.target:currentRoom
 const cards=bodiesCN.slice(0,forFlight?11:10).map((n,i)=>`<button data-${forFlight?'target':'hall'}="${i}" class="${i===chosen?'selected':''}"><i class="disc d${i}"></i><span>${n}${forFlight?'':'馆'}<small>${forFlight?bodiesEN[i].toUpperCase():radio[i]}</small></span></button>`).join('')
 dialog(forFlight?'设定航向':'探索馆',`<div class="picker">${cards}</div><small>${forFlight?'选定目标后可自行驾驶，或开启自动领航。':'进入展厅后可以漫游，也可以直接点选展品。'}</small>`)
 for(const b of modal.querySelectorAll('.picker button'))b.onclick=()=>{
  modal.close()
  if(forFlight){send('Navigate',+b.dataset.target);showQuiet(false)}
  else openHall(+b.dataset.hall)
 }
}
function hallMenu(){openPicker(false)}
function openHall(id){
 if(id===4||id===5){changeHall(id===4);return}
 if(!partsGate('exhibits',()=>openHall(id)))return
 window.leaveOrbit();switchDeck('halls',id);lunar=false;document.body.classList.remove('lunar')
 const items=articles[bodiesEN[id]]
 const labels=['漫游',...items.map(x=>x.name)]
 for(let i=1;i<4;i++)$('pin'+i).lastElementChild.textContent=labels[i]
 document.querySelector('#hud nav').innerHTML=labels.map((name,i)=>`<button data-view="${i}">${i?'<em>'+num(i)+'</em>':icon('home')}${name}</button>`).join('')
 send('SetHall',10+id);choose(0);history.replaceState(null,'','#hall-'+id)
}
function showPavilion(){
 const item=articles[bodiesEN[walkID]][view-1]
 frame(bodiesCN[walkID]+'馆　/　'+item.name,item.title,`<p>${item.text}</p>
 <div class="experiment"><button class="sub" id="operate" aria-pressed="true">${item.off}</button><p>${item.detail}</p></div>
 <small>原理与比例示意　${source(item.source,'探测档案')}</small>`,
 `<button class="primary" data-visit="${view%3+1}">${view===3?'回看星球':'下一件展品'} →</button>`)
 let on=true
 $('operate').onclick=()=>{on=!on;send('Operate',Number(on));$('operate').textContent=on?item.off:item.on;$('operate').setAttribute('aria-pressed',on)}
}
function pavilionMap(){
 const items=articles[bodiesEN[walkID]]
 dialog(bodiesCN[walkID]+'馆 · 展馆地图',`<div class="map">${[[50,87],[50,21],[18,52],[82,52]].map(([x,y],i)=>`<button data-view="${i}" style="left:${x}%;top:${y}%"><b>${i?num(i):'↓'}</b>${i?items[i-1].name:'入口'}</button>`).join('')}<div id="loc" style="left:${50+position.x*4}%;top:${45-position.z*4}%"></div></div>`)
}
function pavilionHelp(){
 dialog('参观说明','<p>按 WASD 或方向键行走，拖动环视。点展签或按 1 至 3 查看模型，拖动旋转，滚轮或双指缩放。按 Esc 回到漫游，按 0 回入口。</p><p>每个展台都有可操作的模型和资料链接。讲解使用设备或浏览器中文语音。尺寸、光照与动作仅为原理示意。</p>')
}

const cockpit=document.createElement('div')
cockpit.id='cockpit';cockpit.hidden=true
document.body.append(cockpit)
cockpit.innerHTML=`
<div class="readout" id="logbook"><div class="fCode"><i></i> 远帆号　 /　 07</div><div id="vicinity"></div><div id="vista"></div><button id="dock"></button></div>
<div id="speedo"><span class="fCode">巡航速度</span><div><b id="velocity">0</b> <small>u/s</small></div><div id="meter"><i></i></div><small>距离与速度为示意</small></div>
<div id="sight"><span></span><b></b></div>
<div id="yoke"><div id="cockpitTools"><button id="changeCam">舷窗视角</button><button id="clean">隐藏界面</button><button id="launch">重返地球</button></div>
<div class="navRow"><button id="heading" aria-label="选择航向"><i></i><span></span>⌄</button><span id="range"></span><button id="guide">自动领航</button><button id="exitStar">飞出太阳系　↗</button></div>
<div id="autoBar" hidden><i></i></div>
<div id="shortcut">W / S 推进与倒车　·　A / D 转向　·　↑ ↓ 或拖动调整航向　·　Shift 加速　·　空格刹车</div></div>
<div class="pedals"><div><button data-helm="64">加速</button><button data-helm="128">刹车</button></div><div><button data-helm="1">推进</button><button data-helm="2">后退</button></div></div>
<button id="turnHome" hidden>回望地球　 R</button>
<button id="restore" hidden>显示界面</button>
<div id="farCue" hidden></div>
<div id="epilogue" hidden><div class="sunbeam"></div><div id="earthPin"></div><div id="verse"><div class="fCode">EARTH　 /　 从远方回望</div><h2>暗淡蓝点</h2><p>我们说过的每一句「你好」，都来自这颗星球。</p>
<div><button id="photo1990">看旅行者 1 号原照</button><button id="carryOn">继续飞行</button></div>
</div></div>`
const telemetry={cue:-1,target:-1,near:-2,speed:null,distance:null,mode:-1,far:false,progress:-1,eye:false}
const sight=$('sight'),rangeText=$('range'),flag=$('heading'),speedText=$('velocity'),meter=$('meter').firstElementChild
const flightKeys={w:1,s:2,a:4,d:8,arrowleft:4,arrowright:8,arrowup:16,arrowdown:32,shift:64,' ':128}
let held=0
function releaseKeys(){if(flying&&held)send('Helm',0);held=0}
function showQuiet(on){document.body.classList.toggle('quiet',on);$('restore').hidden=!on}
function takeOff(id){
 window.depart();switchDeck('flight');showQuiet(false)
 history.replaceState(null,'','#flight');send('SetHall',3)
 telemetry.target=-1;telemetry.near=-2;telemetry.mode=-1
 if(id==='launch'){send('Command',2);telemetry.eye=false}
 else if(id!=null){send('Navigate',+id);send('Command',1)}
 $('changeCam').textContent=telemetry.eye?'追尾视角':'舷窗视角'
 canvas.focus({preventScroll:true})
}
function newCourse(v){
 releaseKeys();send('Navigate',v);send('Command',1)
}
function guide(){
 releaseKeys();send('Command',telemetry.mode===1?0:1)
}
function turnHome(){releaseKeys();send('Command',3);showQuiet(false)}
function pilotHelp(){
 releaseKeys()
 dialog('驾驶远帆号',`<p>从地球上空出发。拖动调整航向，按住 W 推进，S 减速或倒飞。A / D 转向，↑ ↓ 抬头或俯冲。按 Shift 加速，空格刹车。触屏可一边拖动一边按推进。</p>
 <h3>飞向一颗星</h3><p>点下方星名选择目标。金色菱形指向它，目标离开画面时边缘箭头会提示方向。按 G 开启或停止领航，手动操作可随时接管。靠近星球后可以进馆，点「自由驾驶」回到原航线。</p>
 <h3>回望地球</h3><p>可以直接向外飞，也可以选「飞出太阳系」。抵达远方后按 R 回望。C 切换镜头，H 隐藏或恢复界面。右上角可开启配乐。</p>
 <small>飞行使用固定星位、压缩航距和艺术化光照，u 为场景单位。边界与回望镜头均为叙事设计，原照另附出处。</small>`)
}
$('heading').onclick=()=>openPicker(true)
$('guide').onclick=guide
$('launch').onclick=()=>takeOff('launch')
$('exitStar').onclick=()=>newCourse(10)
$('turnHome').onclick=turnHome
$('changeCam').onclick=()=>{send('Command',4);telemetry.eye=!telemetry.eye;$('changeCam').textContent=telemetry.eye?'追尾视角':'舷窗视角'}
$('clean').onclick=()=>showQuiet(true);$('restore').onclick=()=>showQuiet(false)
$('dock').onclick=()=>{if(telemetry.near>=0)openHall(telemetry.near)}
$('photo1990').onclick=()=>spacePage('story-8')
$('carryOn').onclick=()=>send('Command',0)
function setKey(bit,down){
 const next=down?held|bit:held&~bit
 if(next===held)return
 held=next;send('Helm',held)
}
for(const b of cockpit.querySelectorAll('[data-helm]')){
 const bit=+b.dataset.helm
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setKey(bit,true)}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>setKey(bit,false)
}
window.addEventListener('keydown',e=>{
 if(!flying||modal.open||job.open||e.metaKey||e.altKey||e.ctrlKey)return
 const k=e.key.toLowerCase()
 if(flightKeys[k]){e.preventDefault();setKey(flightKeys[k],true);return}
 if(e.repeat)return
 if(k==='r'&&telemetry.far)turnHome()
 if(k==='c')$('changeCam').click()
 if(k==='h')showQuiet(!document.body.classList.contains('quiet'))
 if(k==='g')guide()
 if(k==='escape'){send('Command',0);showQuiet(false)}
})
window.addEventListener('keyup',e=>{const b=flightKeys[e.key.toLowerCase()];if(flying&&b)setKey(b,false)})
window.addEventListener('blur',releaseKeys)
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseKeys()})
function markCourse(x,y,z){
 let dx=x-.5,dy=y-.5
 if(z<0){dx=-dx;dy=-dy;if(Math.abs(dx)+Math.abs(dy)<.0001)dx=1}
 let scale=Math.max(Math.abs(dx)/.425,Math.abs(dy)/.26,.0001)
 const edge=scale>1||z<0
 if(edge){dx/=scale;dy/=scale}
 let px=Math.round((.5+dx)*innerWidth),py=Math.round((.5+dy)*innerHeight)
 if(sight.px===px&&sight.py===py&&edge===sight.edge)return
 sight.px=px;sight.py=py;sight.edge=edge
 sight.style.transform='translate3d('+px+'px,'+py+'px,0)'
 sight.classList.toggle('edge',edge)
 if(edge)sight.style.setProperty('--heading',Math.atan2(dy*innerHeight,dx*innerWidth)+'rad')
}
window.flightFrame=(target,near,distance,velocity,x,y,z,mode,far,progress)=>{
 if(!flying)return
 const t=telemetry,looking=mode>=2
 if(target!==t.target){
  t.target=target;flag.firstElementChild.className='disc d'+target
  flag.children[1].textContent=bodiesCN[target];sight.lastElementChild.textContent=bodiesCN[target]
 }
 if(mode!==t.mode||far!==t.far||near!==t.near){
  t.mode=mode;t.far=far;t.near=near
  document.body.classList.toggle('looking',looking)
  $('epilogue').hidden=!looking;$('verse').hidden=mode!==3;$('earthPin').hidden=mode!==3
  $('autoBar').hidden=mode!==1;$('guide').textContent=mode===1?'停止领航':'自动领航'
  $('turnHome').hidden=!far||mode!==0;$('exitStar').hidden=!!far||mode===1
  $('dock').hidden=near<0||mode!==0
  $('vicinity').textContent=far?'星际空间':near<0?'行星际空间':bodiesCN[near]+'近旁'
  $('vista').textContent=far?'太阳的光已渐渐微弱':near<0?'远处的光，正在靠近':vistas[near]
  if(near>=0)$('dock').textContent='进入'+bodiesCN[near]+'馆　↗'
 }
 const cue=target===10&&mode===1&&progress>.19&&progress<.92?(progress<.51?1:2):0
 if(cue!==t.cue){
  t.cue=cue
  const line=$('farCue');line.hidden=!cue
  if(cue){
   line.textContent=cue===1?'离开地球时，海岸线还清晰可见。':'现在，试着从群星里找出家。'
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)line.animate([{opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.8},{opacity:0}],{duration:3100,fill:'forwards'})
  }
 }
 if(looking)return
 if(mode===1){
  let p=Math.round(100*progress)
  if(t.progress!==p){t.progress=p;$('autoBar').firstElementChild.style.width=p+'%'}
 }
 let v=Math.round(velocity),d=Math.max(0,Math.round(distance))
 if(t.speed!==v){t.speed=v;window.engineTone?.(v);speedText.textContent=v;meter.style.width=Math.min(100,Math.abs(v)/4.2)+'%'}
 if(t.distance!==d){t.distance=d;rangeText.textContent=d+' u'}
 const hidden=target===10&&!!far||mode===1||target===near
 if(sight.hidden!==hidden)sight.hidden=hidden
 if(!sight.hidden)markCourse(x,y,z)
}
