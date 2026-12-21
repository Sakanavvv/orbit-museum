'use strict'
const lunaNames=['漫游','登月舱','月球车','着陆点','月面档案']
const moonPhotos={
  earthrise:['地出','1968 年 12 月 24 日，阿波罗 8 号绕月。安德斯从舷窗里看见了这颗彩色的星球。那时，还没有人在月面站立过。','NASA / Bill Anders','resource/apollo-8s-iconic-earthrise/'],
  pano:['静海基地','阿姆斯特朗在月面拍下的八张照片拼成了这幅宽景。左侧是登月舱，右侧是降落时注意到的撞击坑。画面只覆盖部分视野。','NASA / JSC · Neil Armstrong · Harnett','https://images.nasa.gov/details/jsc2008e040725'],
  boot:['一枚靴印','这是奥尔德林为研究月壤留下的靴印。先看看鞋底花纹在月尘里印得多清楚。人类踏上月球的第一步，可以在电视转播中看到。','NASA / Buzz Aldrin','resource/apollo-11-bootprint/'],
  lm:['鹰号归来','1969 年 7 月 21 日，柯林斯从指令舱拍下了这张照片。阿姆斯特朗和奥尔德林就在接近的上升级里。透过他们身后的黑暗，还可以看到地球。','NASA / Michael Collins','resource/eagles-return/'],
  rover:['月球车初登场','1971 年 7 月 31 日，欧文站在阿波罗 15 号的月球车旁。两名航天员能带上更多工具，到着陆点更远的地方取样。','NASA / David R. Scott','resource/apollo-15-on-the-moon/'],
  apollo17:['山谷里的巨石','1972 年 12 月 13 日，地质学家施密特站在开裂的巨石旁。试着找找照片里的车，再想想把这些样本带回去需要走多远。','NASA / Eugene Cernan','resource/apollo-17-extravehicular-activity/'],
  film:['月面第一步','片长约 56 秒，保留英文原声。留意梯子底部和落脚处的反差。画面会对照展示原始电视转播与 2009 年修复效果。按世界时，阿姆斯特朗踏上月面时已是 1969 年 7 月 21 日。','NASA / GSFC · Lowry Digital · Stuart A. Snodgrass','svs/nasa-releases-preview-partially-restored-apollo-11-video/']
}
const lunaParts={
  1:{11:['舷梯','穿着厚重的航天服，航天员要沿着这条梯子爬下去，再从圆形脚垫迈到月土上。梯子连接着留在月面的下降级。'],12:['乘员舱','两名登月者站在里面驾驶。返程时，舱底的发动机点火，把他们送回绕月轨道，与等在那里的第三名航天员会合。']},
  2:{11:['电视摄像机','摄像机装在车头。通过通信系统，地面团队可以遥控它转动，跟随航天员作业，也可以拍下登月舱离开的画面。'],12:['网状天线','停车后，航天员把这面高增益天线对准地球。它负责传回清晰的电视信号。展台上的转动帮助观察天线的结构。']}
}
const descentSteps=[
 ['进入','约 2 万千米 / 时','包住火星车的外壳以极高的速度撞进大气。钝圆的隔热罩朝前，挡住高温。最初这一段，大气阻力已经带走了大部分速度。'],
 ['开伞','超音速开伞','红白伞撑开，火星车继续减速。隔热罩随后脱落，露出雷达和相机。火星空气太稀薄，单靠降落伞还无法让它安全落地。'],
 ['制动','离地约 2.1 千米','背壳和降落伞脱离。下降级的八台火箭发动机接手减速，并带着火星车避开正在下落的伞和背壳。'],
 ['悬吊','离地约 20 米','火箭继续向下喷气，三根缆绳把火星车放低约 6.4 米。这样，车轮能直接接触地面，发动机也可以离沙土远一些。'],
 ['触地','车轮着地，切断缆绳','车轮一承重，火星车就切断连接，下降级飞向远处。整个着陆过程只有约七分钟，地球收到信号时，结果早已确定。']
]
let landingRows=[],siteID='a11',separated=false,rolling=false,step=3,showTimer=null
const currentSite=()=>landingRows.find(a=>a.id===siteID)
const coordinates=r=>r.landing.lon+','+r.landing.lat
function prepareGlobe(){
 if(!ready||!landingRows.length)return
 send('Sites',landingRows.map(coordinates).join('|'))
 landingRows.forEach((a,i)=>{
    let p=$('pin'+(31+i));p.classList.add('otherSite')
    p.setAttribute('aria-label',a.title+' · '+a.landing.site)
    p.lastElementChild.textContent=a.title
 })
 if(lunar&&view===3)display()
}
fetch('StreamingAssets/history.json').then(r=>r.json()).then(({moon})=>{
 const rows=moon.filter(a=>a.landing)
 if(rows.length!==6||rows.some(r=>!Number.isFinite(r.landing.lat)||!Number.isFinite(r.landing.lon)))throw Error('sites')
 landingRows=rows;prepareGlobe()
}).catch(()=>notify('登月点数据未能载入，仍可浏览展厅。'))
function changeHall(isMoon){
 window.leaveOrbit?.();inSpace=false;
 lunar=isMoon;document.body.classList.toggle('lunar',lunar)
 const labels=lunar?lunaNames:names
 for(let i=1;i<labels.length;i++)$('pin'+i).lastElementChild.textContent=labels[i]
 for(const id of ['moonHall','marsHall'])$(id).setAttribute('aria-pressed',(id==='moonHall')===lunar)
 document.querySelector('#hud nav').innerHTML=labels.map((n,i)=>`<button data-view="${i}">${i?'<em>'+num(i)+'</em>':icon('home')}${n}</button>`).join('')
 send('SetHall',lunar?1:0)
 choose(0);if(lunar)prepareGlobe()
 history.replaceState(null,'',lunar?'#moon':'#mars')
}
$('moonHall').onclick=()=>changeHall(true)
$('marsHall').onclick=()=>changeHall(false)
window.addEventListener('hashchange',()=>{if(ready)window.orbitRoute()})
function timeTravel(id){
 pause();closeVoice();stopSequence()
 window.openChronicle(lunar,id)
}
$('timeline').onclick=()=>timeTravel()
window.openLanding=id=>{if(!lunar)changeHall(true);siteID=id;choose(3)}
function pinSite(i){
 if(i===30)timeTravel(siteID)
 else if(landingRows[i-31])pick(landingRows[i-31].id)
}
function pick(id){
 siteID=id;closeVoice();display()
}
function stopSequence(){
 clearInterval(showTimer);showTimer=null
 if($('sequence'))$('sequence').textContent='自动演示'
}
function stopModes(){
 stopSequence();rolling=false;separated=false;step=3
}
function customSpeech(){
 if(!lunar&&view!==5)return ''
 return Array.from(details.querySelectorAll('h1,p,.subheading')).map(a=>a.textContent).join('。')
}
function lunarMedia(key){
 const [n,info,credit,path]=moonPhotos[key]
 const media=key==='film'?' <video src="StreamingAssets/Moon/film.mp4" aria-label="阿波罗 11 号登月原声" controls autoplay playsinline preload="auto"></video>':`<img alt="${n}" src="StreamingAssets/Moon/${key}.jpg">`
 dialog(n,media+`<p>${info}</p><small>${credit}　${source(path.startsWith('https')?path:'https://science.nasa.gov/'+path)}</small>`,true)
 let v=modal.querySelector('video')
 if(v)v.onerror=()=>{v.outerHTML='<p>当前浏览器无法播放此片，请通过下方链接查看原片。</p>'}
}
const moonPic=k=>`<button class="pic" data-moon="${k}"><img alt="${moonPhotos[k][0]}" src="StreamingAssets/Moon/${k}.jpg"><span>${icon('plus')}${moonPhotos[k][0]}</span></button>`
function frame(label,title,body,action){
  details.innerHTML=`<div class="row"><span class="code">${num(view)}　 /　${label}</span><button aria-label="回到漫游" class="close" id="back">${icon('x')}</button></div><h1>${title}</h1>${body}<div class="btns"><button class="sub" id="read">${icon('sound')}听讲解</button>${action}</div>`
  $('read').onclick=say;$('back').onclick=()=>choose(-1);details.scrollTop=0
}
function display(){
 if(!lunar){
    if(view===5){renderDescent();return}
    if(view===1){$('pin11').lastElementChild.textContent='Mastcam-Z';$('pin12').lastElementChild.textContent='WATSON'}
    marsDisplay();return
 }
 if(view===1||view===2){
   const lm=view===1,labels=lunaParts[view]
   for(const k in labels)$('pin'+k).lastElementChild.textContent=labels[k][0]
   const options=`<div class="choices">${[11,12].map(i=>`<button class="${part===i?'on':''}" data-part="${i}">${labels[i][0]}</button>`).join('')}<button id="${lm?'separate':'drive'}" class="act"></button></div>`
   const note=part?labels[part][1]:lm?'按下「两级分离」，看看航天员从月面带走了哪一半。':'四个车轮各有一台电动机。阿波罗 15、16、17 号的月球车分别跑了约 28、27 和 36 千米。'
   const subtitle=lm?'落到月球的航天器，怎样重新起飞？带有四条支腿的下降级在落地后就完成了运输任务，又成了上升级的发射台。':'穿着航天服，步行能走多远？从阿波罗 15 号开始，航天员把折叠在登月舱侧面的车展开，坐上两张并排的座椅去勘察月面。'
   frame(lm?'LUNAR MODULE':'LUNAR ROVING VEHICLE',lm?'阿波罗登月舱':'驶向更远的月面',`<p>${subtitle}</p>${options}<p class="quote" id="explain">${note}</p>${moonPic(lm?'lm':'rover')}<small>${lm?'NASA / Michael D. Carbajal　分级动作示意':'依据 NASA 资料建模　车轮及天线为展台演示'}</small>`,`<button class="primary" data-view="${view+1}">${lm?'月球车':'六处着陆点'} →</button>`)
   updateAction()
 }else if(view===3)renderLanding()
 else if(view===4)frame('APOLLO ARCHIVES','迈出第一步',`<p>1969 年 7 月 20 日，鹰号在静海着陆。几小时后，阿姆斯特朗沿舷梯爬下。播放原声转播，找找他的靴子在哪一刻离开了脚垫。</p><div class="photos">${['earthrise','pano','boot','apollo17'].map(moonPic).join('')}</div><small>NASA / GSFC　英文原声 · 56 秒 · 修复前后对照</small>`,`<button class="primary" data-moon="film">${icon('play')}播放原声</button>`)
}
function updateAction(){
 if(view===1){
   $('separate').textContent=separated?'复位合舱':'两级分离'
   $('separate').setAttribute('aria-pressed',separated)
   if(separated&&!part)$('explain').textContent='舷梯和支腿留在了月面。两名航天员乘着上面的小舱升空，回到绕月轨道。打开下方照片，看看柯林斯当时看见了什么。'
 }else{
   $('drive').textContent=rolling?'停止演示':'启动轮组'
   $('drive').setAttribute('aria-pressed',rolling)
 }
}

function renderLanding(){
 const r=currentSite()
 if(!r){
    frame('LANDING SITES','六次载人登月','<p>阿波罗的六次载人着陆都发生在月球正面。拖动球体观察背面，比较两侧月海的面积。</p>','<button class="primary" data-view="4">月面档案 →</button>');return
 }
 const a=r.landing
 const coord=(n,pos,neg)=>Math.abs(n).toFixed(3)+'°'+(n<0?neg:pos)
 const longitude=coord(a.lon,'E','W'),latitude=coord(a.lat,'N','S')
 const buttons=landingRows.map(t=>`<button data-landing="${t.id}" aria-label="${t.title}" class="${r.id===t.id?'on':''}">${t.id.slice(1)}</button>`).join('')
 frame('LANDING SITES　/　1969 – 1972',r.title,`<div class="choices sites">${buttons}</div><div class="subheading">${a.site}　·　${r.date}</div><p>${a.crew}</p><p class="quote">${r.intro}</p>
 <div class="specs"><div><strong>月面停留</strong><b>${a.hours} <small>小时</small></b></div><div><strong>带回样本</strong><b>${a.kg} <small>千克</small></b></div></div>
 <small class="coords">${latitude}　${longitude}　<button class="jump" data-chron="${r.id}">任务档案 ↗</button></small>`,'<button class="primary" data-view="4">月面档案 →</button>')
 $('pin30').lastElementChild.textContent='Apollo '+r.id.slice(1)+' · '+a.site
 send('Land',coordinates(r))
}
function renderDescent(){
 const [name,metric,text]=descentSteps[step]
 const buttons=descentSteps.map(([caption],i)=>`<button data-step="${i}" class="${step===i?'on':''}">${caption}</button>`).join('')
 const link='https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/how-we-land-on-mars/'
 frame('PERSEVERANCE　/　EDL','着陆的七分钟',`<p>怎样把一辆接近一吨的火星车轻轻放下？跟着毅力号，分五步看它如何减速。</p><div class="choices stages">${buttons}</div><div class="subheading">${num(step+1)}　${metric}</div><p class="quote">${text}</p>
 <div class="row extra"><button class="jump" id="sequence">${showTimer?'暂停演示':'自动演示'}</button><button class="jump" data-chron="perseverance">任务档案 ↗</button></div>
 <small>示意模型，时间和距离经压缩。${source(link,'NASA 着陆流程')}</small>`,`<button class="primary" id="nextStep">${step===4?'从头开始':'下一步 →'}</button>`)
 send('Stage',step)
 $('nextStep').onclick=()=>{stopSequence();setStep((step+1)%5)}
 $('sequence').onclick=()=>{
   if(showTimer){stopSequence();return}
   showTimer=setInterval(()=>{
     if(step===3)stopSequence()
     setStep((step+1)%5)
   },5600)
   setStep(0)
 }
}
function setStep(id){step=id;closeVoice();renderDescent()}
$('map').onclick=()=>{
 const labels=lunar?lunaNames:names,span=lunar?36:22
 const points=lunar?[[50,88],[39,47],[69,53],[67,20],[17,32]]:[[50,91],[40,44],[72,56],[16,29],[50,10],[22,73]]
 dialog('展馆地图',`<p>亮色圆点为当前机位。点选展区，直接抵达。</p><div class="map">${points.map(([x,y],i)=>`<button data-view="${i}" style="left:${x}%;top:${y}%"><b>${i?num(i):'↓'}</b>${i?labels[i]:'入口'}</button>`).join('')}<div id="loc" style="left:${50+position.x/span*100}%;top:${50-position.z/span*100}%"></div></div>`)
}
$('help').onclick=()=>{
 if(!lunar){marsHelp();return}
 dialog('参观说明',`<h3>为什么只有六个着陆点？</h3><p>先从右上角「探测史」认识绕月的阿波罗 8 号，再看看 11 号如何着陆、13 号为什么没能登月。点「查看着陆点」就能在月球上找到相应位置。</p>
 <h3>在展厅中行走</h3><p>拖动环视，按 WASD 或方向键行走，触屏可以使用左下方的按键。点击展签或底部按钮快速抵达。按 1 至 4 选择展区，0 回到入口，Esc 离开展台。模型可以拖动旋转、滚轮缩放。中文讲解使用设备或浏览器语音。</p>
 <h3>看懂展台</h3><p>月球上的金色圆点代表当前任务，浅色点是其余五次登月。可点选阿波罗编号或标记，查看登月者、月面停留时长及采样量。登月舱和月球车的动作只用于说明结构。</p>
 <p>${source('https://science.nasa.gov/3d-resources/apollo-lunar-module/','登月舱')}　NASA / Michael D. Carbajal<br>${source('https://svs.gsfc.nasa.gov/4720/','月球表面')}　NASA / GSFC / Arizona State University<br>${source('https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html','月球车')}　根据 NASA 资料在 Blender 中制作</p>
 <small>制作　Sakanavvv　/　Unity Web<br>原创虚拟展馆。独立科普作品，相关机构未参与制作或背书。</small>`)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.moon)lunarMedia(d.moon)
 if(d.landing)pick(d.landing)
 if(d.chron)timeTravel(d.chron)
 if(d.step!==undefined){stopSequence();setStep(+d.step)}
 if(b.id==='separate'){
    separated=!separated;send('Separate',Number(separated))
    part=0;closeVoice();display()
 }
 if(b.id==='drive'){
    rolling=!rolling;send('Drive',Number(rolling));updateAction()
 }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSequence()})
