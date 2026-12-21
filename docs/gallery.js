'use strict';
const $=id=>document.getElementById(id),canvas=$('unity-canvas'),hud=$('hud')
const icon=(name)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${({
 logo:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 15c6 0 12-3 18-9M4 18c6-1 11-3 18-10M7 21c6-1 10-4 15-8',
 map:'M3 5l6-3 7 3 5-2v16l-5 3-7-3-6 3ZM9 2v17M16 5v17',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.2',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',x:'M6 6l12 12M6 18 18 6',
 home:'M3 11l9-8 9 8v10h-7v-7h-4v7H3Z',
 play:'M8 5l12 7-12 7Z',sound:'M3 9h5l5-4v14l-5-4H3ZM16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12',stop:'M6 6h12v12H6Z',
 plus:'M12 4v16M4 12h16',drag:'M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4M12 2v20m-3-3 3 3 3-3M9 5l3-3 3 3',
 key:'M2 5h20v14H2ZM6 9h.1m4 0h.1m4 0h.1m4 0h.1M7 15h10',mouse:'M6 8a6 6 0 0 1 12 0v8a6 6 0 0 1-12 0ZM12 2v7',
})[name]}"/></svg>`
let inSpace=true,lunar=true,flying=false,walkID=-1
const names=['漫游','毅力号','机智号','首飞放映','杰泽罗','着陆实验'],en=['','PERSEVERANCE','INGENUITY','FIRST FLIGHT','JEZERO CRATER','LANDING LAB']
const titles=['','毅力号火星车','机智号直升机','消失的半分钟','杰泽罗陨石坑']
const intro=['','看看六个车轮上方的桅杆。正是这里的双镜头相机，在火星上记录了机智号第一次飞行。','机智号靠太阳能充电，两组旋翼向相反方向转动。选择一次飞行，比较它飞得多高、多远。','飞了 39.1 秒，水平距离却是 0 米。留意地面上的影子，机智号在原地完成了垂直起降和悬停。','这里曾有河流把泥沙带入湖泊，留下三角洲。顺着车轮的痕迹，看看毅力号怎样寻找和保存岩石样本。']
const parts={11:['桅杆上的 Mastcam-Z','这对可变焦相机像一双眼睛，可以拍摄立体影像。从这里望出去，你就站在记录机智号首飞的机位上。'],12:['机械臂上的 WATSON','火星车也能自拍。2021 年 4 月 6 日，机械臂末端的相机拍下 62 幅影像，地球团队把它们拼成一张合影。']}
const archives={
 selfie:['双机合影','2021 年 4 月 6 日。毅力号的机械臂伸向车外拍下自拍，约 3.9 米外的机智号也被收入画面。此图为发布的局部近景。','NASA/JPL-Caltech/MSSS','resource/perseverances-selfie-with-ingenuity/'],
 pano:['着陆区全景','2021 年 2 月 21 日，毅力号用 142 张照片拼成了这幅水平 360° 全景。展厅背景墙截取局部，完整图中还能看到车身。','NASA/JPL-Caltech/MSSS/ASU','photojournal/mastcam-zs-first-360-degree-panorama/'],
 tubes:['样本管','毅力号在“三岔口”建立了样本存放区。图片由 10 支样本管的照片拼成，排列位置仅用于展示。','NASA/JPL-Caltech/MSSS','image-detail/pia25738/'],
 rock:['斑点岩石','2024 年 7 月 18 日。仔细看明亮的硫酸钙矿脉和红带上的小斑点。仅凭这些斑点还无法证明火星上曾有生命。','NASA/JPL-Caltech/MSSS','photojournal/perseverance-finds-a-rock-with-leopard-spots/'],
 tracks:['攀坡轮迹','2024 年 10 月 11 日。导航相机回望陨石坑边缘。轮迹时深时浅，有些还发生了侧向偏移。','NASA/JPL-Caltech','photojournal/tracks-tell-tale-of-perseverances-crater-rim-climb/'],
 flight:['机智号首飞实拍','2021 年 4 月 19 日，Mastcam-Z 拍摄。无声片段约 10 秒，仅保留起飞和着陆，省略约 30 秒悬停。','NASA/JPL-Caltech/ASU/MSSS','resource/mastcam-z-video-of-ingenuity-taking-off-and-landing/']
}
let view=0,chosen=1,flightRows=[],part=0,voice=null,keys=new Set(),pointer=null,position={},noticeTimer,ready=false,currentRise=0
const send=(method,value)=>window.player?.SendMessage('Exhibition',method,value)
const num=i=>String(i).padStart(2,'0')
const source=(url,msg='原始资料')=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${msg} ↗</a>`
function startTour(){ready=true;if(position.x!=null)reveal()}
function reveal(){if(!ready||hud.classList.contains('ready'))return
 hud.classList.add('ready');$('uTop').hidden=false;$('loading').hidden=true;window.orbitRoute();canvas.focus({preventScroll:true})}
hud.innerHTML=`<header><div class="tools"><button id="roomTitle"></button><button id="timeline" aria-label="探测史"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4-1v5l4 2"/></svg>探测史</button><button id="map" aria-label="展馆地图">${icon('map')}<span>展馆地图</span></button></div></header>
<div id="pins">${[1,2,3,4,5,11,12,30,31,32,33,34,35,36].map(i=>`<button id="pin${i}" class="marker ${i>9?'part':''}" hidden><i>${i>9?'':num(i)}</i><b>${names[i]||(i===11?'Mastcam-Z':'WATSON')}</b></button>`).join('')}</div>
<div id="gauge" hidden><i></i><b></b></div>
<div id="hint" class="hint"></div>
<div class="touch" id="touch">${['↑','←','↓','→'].map((x,i)=>`<button data-key="${'wasd'[i]}" aria-label="${['向前','向左','向后','向右'][i]}">${x}</button>`).join('')}</div>
<nav>${names.map((x,i)=>`<button data-view="${i}">${i?'<em>'+num(i)+'</em>':icon('home')}${x}</button>`).join('')}</nav>
<aside id="detail" hidden></aside><div id="notice" role="status" hidden></div>`
document.body.insertAdjacentHTML('beforeend','<dialog id="modal"></dialog>')
const modal=$('modal'),details=$('detail')
function notify(s){$('notice').textContent=s;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,4200)}
function closeVoice(){if(voice){voice=null;window.speechSynthesis?.cancel()}
 if($('read')){$('read').innerHTML=icon('sound')+'听讲解';$('read').classList.remove('active')}}
function say(){
 if(voice){closeVoice();return}
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){notify('当前浏览器不支持语音，请阅读展签');return}
 let r=flightRows[chosen-1],msg=customSpeech()||(part?parts[part].join('。'):titles[view]+'。'+intro[view])
 if(walkID<0&&!lunar&&view===2&&r)msg+='当前第'+r.id+'次飞行，最高'+r.altitude+'米，水平航程'+r.distance+'米，持续'+r.duration+'秒。'
 if(walkID<0&&!lunar&&view===3)msg+=archives.flight[1]
 let u=voice=new SpeechSynthesisUtterance(msg);u.lang='zh-CN';u.rate=.96
 const v=speechSynthesis.getVoices().find(v=>/zh[-_]CN/i.test(v.lang)&&v.localService)
 if(v)u.voice=v
 u.onend=()=>{if(u===voice)closeVoice()};u.onerror=()=>{if(u===voice){closeVoice();notify('未找到可播放的中文语音，展签仍可阅读')}}
 $('read').innerHTML=icon('stop')+'停止讲解';$('read').classList.add('active');speechSynthesis.speak(u)
}
const photo=(id)=>`<button class="pic" data-show="${id}"><img src="StreamingAssets/photos/${id}.jpg" alt="${archives[id][0]}"><span>${icon(id==='flight'?'play':'plus')}${archives[id][0]}</span></button>`
function marsDisplay(){
 let topic=''
 if(view===1)topic=`<div class="choices">${[11,12].map(i=>`<button data-part="${i}" class="${part===i?'on':''}">${i===11?'桅杆相机':'机械臂相机'}</button>`).join('')}</div>${part?'<p class="quote">'+parts[part][1]+'</p>':''}${photo('selfie')}<small>NASA / JPL-Caltech / MSSS　局部近景</small>`
 if(view===2)topic=flightRows.length?`<div class="range"><div class="row"><b id="flightid"></b><small id="date"></small></div>
 <input type="range" aria-label="选择历史飞行记录" id="flight" min="1" max="72" value="${chosen}"><div class="choices">${[[1,'首飞'],[61,'最高'],[69,'最远'],[72,'末飞']].map(([i,t])=>`<button data-flight="${i}">${i} ${t}</button>`).join('')}</div>
 <div id="data" class="specs"></div><small>高度按 1∶20 缩尺，模型升降仅用于比较最高点。日期为太平洋时间。${source('https://science.nasa.gov/wp-content/uploads/2024/06/ingenuity-helicopter-flight-log.pdf','飞行日志')}</small></div>`:'<p>暂无可用日志，展示静态模型。</p>'
 if(view===3)topic=photo('flight')+'<p>'+archives.flight[1]+'</p><small>NASA / JPL-Caltech / ASU / MSSS</small>'
 if(view===4)topic=`<div class="photos">${['pano','rock','tubes','tracks'].map(photo).join('')}</div><p>长墙截取自 142 张影像拼合的水平 360° 全景。点开照片查看完整记录。</p>`
 details.innerHTML=`<div class="row"><span class="code">${num(view)}　 /　${en[view]}</span><button aria-label="回到漫游" class="close" id="back">${icon('x')}</button></div><h1>${titles[view]}</h1><p>${intro[view]}</p>${topic}<div class="btns"><button class="sub" id="read">${icon('sound')}听讲解</button><button class="primary" data-visit="${view===3?'movie':(view+1)%6}">${['','机智号 →','去放映厅 →','播放影像','着陆实验 →'][view]}</button></div>`
 details.scrollTop=0;$('read').onclick=say;$('back').onclick=()=>choose(-1)
 if(view===2&&$('flight')){$('flight').oninput=e=>select(+e.target.value);select(chosen)}
}
function select(id){
 let r=flightRows[id-1];if(!r)return
 closeVoice();chosen=id;$('flight').value=id
 $('flightid').textContent='第 '+num(id)+' / 72 次';$('date').textContent=r.date+'　Sol '+r.sol
 for(let b of document.querySelectorAll('[data-flight]'))b.classList.toggle('on',+b.dataset.flight===id)
 $('data').innerHTML=[['最高高度',r.altitude,'m'],['水平距离',r.distance,'m'],['飞行时长',r.duration,'s'],['最大地速',r.speed,'m/s']].map(([s,v,u])=>`<div><strong>${s}</strong><b>${v} <small>${u}</small></b></div>`).join('')
 send('Altitude',r.altitude)
}
function choose(id){
 if(!ready||walkID>=0&&id>3)return
 if(modal.open)modal.close()
 stopModes();pause();closeVoice();part=0;view=Math.max(0,id)
 send('Focus',id);details.hidden=view===0
 $('touch').hidden=view!==0
 for(let el of document.querySelectorAll('.marker,#gauge'))el.hidden=true
 for(let el of document.querySelectorAll('#hud nav button'))el.classList.toggle('on',+el.dataset.view===view)
 $('hint').innerHTML=(view===0?`<span>${icon('key')}WASD 移动</span><span>${icon('drag')}拖动环视</span><span>${icon('mouse')}点击展签</span>`:`<span>${icon('drag')}${walkID>=0||view<3||view===5||(lunar&&view===3)?'拖动环绕 · 滚轮缩放':'拖动查看'}</span><span>Esc 回到漫游</span>`)
 if(view)display()
}
window.pin=(id,x,y,z)=>{
 if(id>=50){window.placeWorld?.(id-50,x,y,z);return}
 if(id===21||id===22){
  if(lunar||view!==2||!flightRows.length)return
  let g=$('gauge')
  if(id===21){g.hidden=x<.05||x>.62||y<.12||z<=0;g.style.left=x*100+'%';g.style.top=y*100+'%';g.firstElementChild.textContent=flightRows[chosen-1].altitude+' m'}
  else g.style.height=Math.max(1,y*innerHeight-parseFloat(g.style.top)*innerHeight/100)+'px'
  return
 }
 let b=$('pin'+id)
 if(!b)return
 const ok=id>=30?lunar&&view===3:id<10?view===0&&(id!==5||!lunar):view===1||(lunar&&view===2)
 const hide=!ok||z<.1||x<.04||x>(view&&innerWidth>innerHeight*1.1?.69:.96)||y<(id>=30?.12:.145)||y>.84
 if(b.hidden!==hide)b.hidden=hide
 if(!b.hidden){
  let left=Math.round(x*innerWidth),top=Math.round(y*innerHeight)
  if(left!==b.px){b.px=left;b.style.left=left+'px'}
  if(top!==b.py){b.py=top;b.style.top=top+'px'}
  if(b.on!==(id===part)){b.on=id===part;b.classList.toggle('active',b.on)}
 }
}
window.museumPose=(x,z,rise,yaw,focus)=>{position.x=x;position.z=z;position.rise=rise;position.yaw=yaw;position.focus=focus;if(ready&&!$('loading').hidden)reveal();if(inSpace&&focus===99&&$('elapsed')&&position.days!==Math.round(x)){position.days=Math.round(x);$('elapsed').textContent='+'+Math.round(x).toLocaleString('zh-CN')+' 天'}}
fetch('StreamingAssets/flights.json').then(r=>r.json()).then(({flights:f})=>{
 if(f.length!==72||f.some((r,i)=>r.id!==i+1||!r.date||(i&&f[i-1].date>=r.date)||!['id','sol','altitude','distance','duration','speed'].every(k=>Number.isFinite(r[k])&&r[k]>=0)||r.altitude>24))throw Error('bad records')
 flightRows=f;if(walkID<0&&!lunar&&view===2)display()
}).catch(()=>notify('历史数据未能载入，可继续参观静态展品。'))


function dialog(name,body,wide=false){
 pause();closeVoice()
 modal.classList.toggle('wide',wide)
 modal.innerHTML=`<div class="row"><h2>${name}</h2><button class="close" aria-label="关闭" id="close">${icon('x')}</button></div>${body}`
 $('close').onclick=()=>modal.close();modal.showModal()
}
function showMedia(item){
 let [n,s,c,url]=archives[item],thumb='StreamingAssets/photos/'+item+'.jpg'
 let media=item==='flight'?`<video src="StreamingAssets/flight.mp4" poster="${thumb}" controls muted autoplay playsinline preload="auto" aria-label="机智号首飞片段"></video>`:`<img src="${thumb}" alt="${n}">`
 if(item==='pano')media='<div id="panoview" tabindex="0"><div id="strip"></div><span>拖动环视　360°</span></div><input type="range" value="0" min="0" max="360" id="azimuth" aria-label="转动全景"><details><summary>查看原图</summary>'+media+'</details>'
 dialog(n,media+'<p>'+s+'</p><small>'+c+'　'+source('https://science.nasa.gov/'+url)+'</small>',true)
 if(item==='pano'){
  let area=$('panoview'),slider=$('azimuth'),pointerX=0,angle=0
  function draw(n){angle=(n+360)%360;slider.value=angle;$('strip').style.backgroundPosition=(-angle/360*area.clientHeight*4096/1085)+'px center'}
  area.onpointerdown=e=>{pointerX=e.clientX;area.setPointerCapture(e.pointerId)}
  area.onpointermove=e=>{if(!area.hasPointerCapture(e.pointerId))return;draw(angle-(e.clientX-pointerX)*360*1085/(4096*area.clientHeight));pointerX=e.clientX}
  area.onkeydown=e=>{if(e.key.startsWith('Arrow'))draw(angle+(e.key==='ArrowRight'?12:-12))}
  slider.oninput=()=>draw(+slider.value);draw(299)
 }
 const v=modal.querySelector('video');if(v)v.onerror=()=>{v.outerHTML='<img src="'+thumb+'" alt="视频暂不可用，显示首飞静帧"><p>视频暂不可用，可从下方查看原始资料。</p>'}
}
modal.onclose=()=>{modal.querySelector('video')?.pause();modal.innerHTML='';canvas.focus({preventScroll:true})}
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX&&document.elementFromPoint(e.clientX,e.clientY)===modal){let b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}})

function marsHelp(){dialog('参观说明',`<h3>从一张合影出发</h3><p>初次了解火星，可以点馆名旁的「探测史」，从水手 4 号的近照开始。或去 05 着陆实验，观察火星车是怎样降落的。再找到毅力号上的两台相机。接着，在机智号展台比较第 1、61、69 次飞行，最后去放映厅看看首飞为什么没有向前飞。</p>
<h3>移动与查看</h3><p>按住鼠标或用手指拖动环视。WASD、方向键或触屏方向按钮移动。选中前两件展品后拖动环绕，滚轮拉近。按 0 回入口、1 至 5 切展区、Esc 退出详情。语音由设备或浏览器朗读。</p>
<h3>关于展品数据</h3><p>原创虚拟展馆，探测器模型按实物尺寸校准。机智号 72 次历史飞行摘要用于比较最高点，没有实时遥测或逐秒轨迹。火星球体为艺术陈列，旋转速度仅供展示。</p>
<p>${source('https://science.nasa.gov/3d-resources/mars-2020-perseverance-rover/','毅力号')}　NASA / Jet Propulsion Laboratory<br>${source('https://science.nasa.gov/3d-resources/ingenuity-mars-helicopter/','机智号')}　NASA / Brian E. Kumanchik<br>${source('https://science.nasa.gov/resource/planet-mars-3d-model/','火星')}　NASA / JPL-Caltech<br>${source('https://science.nasa.gov/wp-content/uploads/2024/06/ingenuity-helicopter-flight-log.pdf','飞行日志')}　NASA</p>
<small>制作　Sakanavvv　/　Unity Web<br>本展为独立科普作品。相关机构未参与制作或为本展背书。影像署名见各展签。</small>`)}
const fullScreen=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{notify('当前浏览器未开放网页全屏，可使用浏览器的全屏功能')}}
function detailPart(i){part=part===i?0:i;closeVoice();display()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset
 if(b.id.startsWith('pin')){let id=+b.id.slice(3);id>=30?pinSite(id):id<10?choose(id):detailPart(id)}
 if(d.part)detailPart(+d.part)
 if(d.show)showMedia(d.show)
 if(d.visit)d.visit==='movie'?showMedia('flight'):choose(+d.visit)
 if(d.flight)select(+d.flight)
 if(d.view!==undefined)choose(+d.view)
})
function drive(){if(!ready||inSpace)return
 const down=k=>keys.has(k)?1:0
 send('Walk',(down('d')-down('a')+1)*3+down('w')-down('s')+1)}
function pause(){pointer=null;keys.clear();drive()}
function keyName(e){return ({arrowup:'w',arrowleft:'a',arrowdown:'s',arrowright:'d'})[e.key.toLowerCase()]||e.key.toLowerCase()}
window.addEventListener('keydown',e=>{
 if(inSpace||!ready||modal.open||job.open||document.body.classList.contains('chronicle-open')||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
 if(e.key==='Escape'){if(view)choose(-1);return}
 if(e.target.tagName==='INPUT'&&e.key.startsWith('Arrow'))return
 if(/^[0-5]$/.test(e.key)&&!(lunar&&e.key==='5')){choose(+e.key);return}
 let k=keyName(e);if(k.length===1&&'wasd'.includes(k)&&!view){e.preventDefault();keys.add(k);drive()}
})
window.addEventListener('keyup',e=>{keys.delete(keyName(e));drive()})
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();closeVoice();modal.querySelector('video')?.pause()}})
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);drive()}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{keys.delete(b.dataset.key);drive()}
})
canvas.onpointerdown=e=>{if(!ready)return;canvas.setPointerCapture(e.pointerId);pointer={x:e.clientX,y:e.clientY,id:e.pointerId}}
canvas.onpointermove=e=>{if(!pointer||pointer.id!==e.pointerId)return
 let x=e.clientX-pointer.x,y=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;let a=Math.max(0,Math.min(4095,2048+Math.round(4*x))),b=Math.max(0,Math.min(4095,2048+Math.round(4*y)));send('Nudge',4096*a+b)}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{pointer=null}
canvas.onwheel=e=>{e.preventDefault();if(inSpace||walkID>=0||view===1||view===2||view===5||(lunar&&view===3))send('Zoom',e.deltaY)}
