// Browser controls for Unity's Orrery, including the guided journey and local message composer.
(()=>{
'use strict'
const branch=document.createElement('div')
branch.id='universe';document.body.append(branch)
const home='https://science.nasa.gov/', voyager=home+'mission/voyager/'
const link=(url,text='资料出处')=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`
const mark=`<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="15"/><ellipse cx="24" cy="24" rx="25" ry="7.7" transform="rotate(-38 24 24)"/><path d="M5 7h8M9 3v8M36 40h7m-3.5-3.5v7"/><circle cx="24" cy="24" r="3" fill="currentColor"/></svg>`
const subjects=['太阳','水星','金星','地球','月球','火星','木星','土星','天王星','海王星']
const refs={
 galileo:home+'earth/earth-observatory/planetary-motion/',
 satellite:'https://www.nasa.gov/history/sputnik/sputorig.html',
 apollo:'https://www.nasa.gov/mission/apollo-11/',
 viking:'https://www.nasa.gov/history/45-years-ago-viking-1-touches-down-on-mars/',
 voyage:voyager+'voyager-2/',
 gold:voyager+'voyager-golden-record-overview/',
 dot:voyager+'voyager-1s-pale-blue-dot/',
 voices:voyager+'golden-record-contents/greetings/'
}
const story=[
 [6,'1610　·　意大利','仰望','四粒移动的光','一月的夜里，伽利略一次次把望远镜对准木星。他记下星旁几粒光点的位置。第二夜，光点挪了地方。又过了几夜，他认出四颗围着木星转的卫星。','如果有些天体绕着别处运行，地球又在绕着谁转？',refs.galileo],
 [3,'1957　·　近地轨道','离地','屋顶上空的滴答声','10 月 4 日，苏联将斯普特尼克一号送入轨道。世界各地的无线电爱好者转动旋钮，听见从头顶传来的一串短音。','第一次，绕地球飞行的星星里，有一颗是我们亲手造的。',refs.satellite],
 [4,'1969　·　静海基地','登月','在月亮上说话','阿波罗 11 号的两名航天员踏上月面。第三名航天员柯林斯独自留在轨道上。飞到月背，月球挡住了他与地球之间的无线电。','要把声音送回家，既要跨过距离，也要等地球重新升起。',refs.apollo],
 [5,'1976　·　火星','落地','把眼睛送到远方','海盗 1 号落在火星的克律塞平原。相机从地面一点点扫过眼前的石块，图像被拆成信号，发往地球。第二天，人们看见了一片有颜色的荒原。','那时，来自火星的第一批风景里，还没有一道车辙。',refs.viking],
 [7,'1981　·　土星','借力','向下一颗星借路','旅行者 2 号掠过土星，借助引力改变航向。在它前面，还有人类从未近看过的天王星和海王星。','每一次飞掠都只有短短的观测窗口。两次相遇之间，是以年计算的航行。',refs.voyage],
 [10,'1989　·　海王星之外','远行','最后一站之后','从发射算起，第十二年，旅行者 2 号终于飞过海王星。行星之旅到此结束。它和走另一条路的旅行者 1 号继续向外飞。','如果有一天天线沉默了，探测器还能替地球说些什么？',refs.voyage],
 [11,'1977　·　出发前的行李','留声','来自地球的问候','两艘旅行者号各带着一张镀金铜唱片。人们把海浪、雷声、音乐和 55 种语言的问候装了进去，还在护盖上刻下播放的方法。','',refs.gold],
 [12,'1990.02.14　·　旅行者 1 号','回望','暗淡蓝点','离太阳约 60 亿千米时，旅行者 1 号把相机转向身后。在一束散射的阳光里，地球只占了小小一点。','那些录下问候的人，还有此刻听见它们的你，都住在这里。',refs.dot]
]
branch.innerHTML=`
<div id="uTop" hidden>
<button id="origin" aria-label="星迹序厅">${mark}<span>星 迹<small>ORBIT</small></span></button>
<div class="uLinks"><button id="beginStory">文明之旅</button><button id="explore">太阳系</button><button id="fly">自由驾驶</button><button id="halls">探索馆</button><button id="letter">星际寄信</button></div>
<div class="uTools"><button id="music" aria-label="配乐开关" aria-pressed="false"><i><b></b><b></b><b></b><b></b></i><span>配乐</span></button><button id="uHelp" aria-label="展览说明">${icon('info')}</button><button id="uFull" aria-label="全屏">${icon('full')}</button></div>
</div>
<div id="station"></div>
<div id="curtain"></div>
<div class="uFoot"><span id="legend"></span><span id="rightHint"></span></div>
<audio id="earthVoice" preload="none"></audio>`
document.body.append($('uTop'))
let mode='',section=0,selected=0,turnOver=false,speed=0,playing=null,schedule=null,transit=null
const station=$('station'),audio=$('earthVoice'), assets='StreamingAssets/Stars/'
const readJSON=async path=>{const v=await fetch(path);if(!v.ok)throw Error(path);return v.json()}
let worlds=[],sounds={}
const data=readJSON('StreamingAssets/system.json').then(x=>{worlds=x}).catch(()=>{})
readJSON(assets+'sounds.json').then(x=>{sounds=x}).catch(()=>{})
// A quiet generative score. No external audio or microphone is used for the score.
let ctx=null,bus=null,bar=0,musicTimer=null,engine,level
// One continuous synthesizer follows thrust while the visitor has opted into music.
window.engineTone=v=>{
 if(!engine)return
 const drive=Math.min(Math.abs(v)/260,1)
 engine.frequency.setTargetAtTime(49+drive*47,ctx.currentTime,.22)
 level.gain.setTargetAtTime(drive*.091,ctx.currentTime,.34)
}
function tone(hz,t,len,amp,type='sine'){
 const osc=ctx.createOscillator(),env=ctx.createGain()
 osc.type=type;osc.frequency.value=hz;osc.connect(env);env.connect(bus)
 env.gain.setValueAtTime(.00001,t);env.gain.exponentialRampToValueAtTime(amp,t+Math.min(len*.23,1.35))
 env.gain.exponentialRampToValueAtTime(.00001,t+len);osc.start(t);osc.stop(t+len+.02)
}
function score(){
 const chord=[[38,45,52,57,64],[34,41,50,57,62],[29,41,48,55,60],[36,43,50,55,64],[31,38,46,53,65],[33,40,52,59,64]][bar++%6]
 chord.forEach((note,j)=>{let f=440*2**((note-69)/12);tone(f,ctx.currentTime+j*.185,9.5-j*.4,.063-j*.006)
 if(j>2)tone(f*2.001,ctx.currentTime+(j-3)*2.2+.8,4,.023)})
}
function loudness(){if(ctx&&bus)bus.gain.setTargetAtTime(!musicTimer||document.hidden?0:(audio.paused&&!modal.open&&!voice ? .64 : .09),ctx.currentTime,.25)}
function toggleMusic(){
 if(!window.AudioContext)return notifySpace('此浏览器无法生成配乐')
 try{
 if(!ctx){ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
 engine=ctx.createOscillator();engine.type='triangle';level=ctx.createGain();level.gain.value=0
 engine.connect(level);level.connect(bus);engine.start()
 if(flying)window.engineTone(telemetry.speed)
 }
 ctx.resume()
 if(musicTimer){clearInterval(musicTimer);musicTimer=null}
 else{score();musicTimer=setInterval(score,5800)}
 $('music').setAttribute('aria-pressed',!!musicTimer);loudness()
 }catch{notifySpace('配乐暂时不可用')}
}
function notifySpace(msg){$('rightHint').textContent=msg}
function mute(){audio.pause();audio.removeAttribute('src');audio.load();playing=null}
function audioButton(id,label,extra=''){return `<button class="soundCue" data-sound="${id}" ${extra}>${icon('play')}<span>${label}</span></button>`}
function playSound(file,btn){
 if(playing===btn&&!audio.paused){audio.pause();return}
 if(playing!==btn){audio.src=assets+file;playing=btn}
 audio.play().catch(err=>{if(err.name!=='AbortError')notifySpace('暂时无法播放，请查看档案原始资料')})
}
function setAudioUI(){
 for(const b of station.querySelectorAll('[data-sound]')){
   const on=b===playing&&!audio.paused;b.classList.toggle('now',on)
   b.querySelector('svg').outerHTML=icon(on?'stop':'play')
 }
 loudness()
}
audio.onplaying=audio.onpause=audio.onended=setAudioUI
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause();loudness()})
$('music').onclick=toggleMusic
function halt(){clearTimeout(schedule);clearTimeout(transit);mute();if(modal.open)modal.close();pause();closeVoice();stopModes()}
window.leaveOrbit=()=>{
 halt();inSpace=false;branch.classList.remove('active');hud.hidden=false;station.replaceChildren();mode='';loudness()
}
function enter(next,code,hash){
 halt();switchDeck(next);view=0
 if(!inSpace){send('SetHall',2);inSpace=true}
 hud.hidden=true;branch.classList.add('active');loudness()
 document.body.classList.remove('lunar')
 const shade=$('curtain')
 if(mode!==next||next==='story'||next==='planet'){
    shade.getAnimations().forEach(a=>a.cancel())
    shade.animate([{opacity:.94},{opacity:0}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:570,easing:'ease-out'})
 }
 mode=next;branch.dataset.mode=next;station.replaceChildren()
 for(const [id,name] of [['beginStory','story'],['letter','letter'],['explore','system']])$(id).classList.toggle('current',next===name||id==='explore'&&next==='planet')
 history.replaceState(null,'','#'+hash)
 $('legend').textContent='';$('rightHint').textContent=''
 send('Scene',code)
}
function cover(){
 enter('cover',-2,'home')
 station.innerHTML=`<section id="cover" class="uPanel"><div class="overline"><i></i> A CALL FROM EARTH</div>
 <h1>文明的呼唤</h1>
 <p>如果有一天，远方听见了地球，<br>你希望他们先听见什么？</p>
 <div class="uActions"><button class="gold" data-do="story">开启旅程 <span>→</span></button><button class="glass" data-fly="launch">驾驶飞船　↗</button></div></section>
 <div id="homeBadge"><b>01</b><i></i>08　 /　从仰望到回望</div>`
 $('legend').textContent='地球　/　第三颗行星'
 $('rightHint').textContent='拖动星球 · 旋转视角'
}
const pins=[]
window.placeWorld=(id,x,y,r)=>{
 if(mode!=='system'||!pins[id])return
 const b=pins[id],radius=r/Math.min(1.35,devicePixelRatio)
 const hide=x<.018||x>.982||y<.11||y>.86
 if(b.hidden!==hide)b.hidden=hide
 if(b.hidden)return
 let px=Math.round(x*innerWidth),py=Math.round(y*innerHeight)
 if(b.px===px&&b.py===py&&b.radius===Math.round(radius))return
 b.px=px;b.py=py;b.radius=Math.round(radius);b.style.left=px+'px';b.style.top=py+'px'
 b.style.setProperty('--r',radius+'px')
 b.style.setProperty('--d',Math.max(28,Math.min(180,2.2*radius))+'px')
 b.classList.toggle('high',id===3||id===1||y>.69&&id!==4)
}
function setRate(value){
 speed=value;send('Rate',value)
 for(const b of station.querySelectorAll('[data-rate]'))b.classList.toggle('selected',Number(b.dataset.rate)===value)
}
function system(){
 enter('system',-1,'system')
 station.innerHTML=`<div id="orbits">
 <div class="uViewTitle"><div class="overline">SOLAR SYSTEM</div><h1>太阳系</h1></div>
 <div id="clockControl"><span id="elapsed">+0 天</span><div>${[[0,'暂停'],[1,'1 天'],[30,'30 天'],[365,'1 年']].map(([r,x])=>`<button data-rate="${r}" id="rate${r}">${x}</button>`).join('')}<button data-do="reset" title="重置时间和视角">↺</button></div><small>每秒推进的模拟时间</small></div>
 <div id="starsPick">${subjects.map((s,j)=>`<button class="bodyHit" aria-label="查看${s}" data-pick="${j}" hidden><span>${s}</span></button>`).join('')}</div>
 <div class="planetRail">${subjects.map((s,i)=>`<button data-body="${i}"><i class="disc d${i}"></i>${s}</button>`).join('')}</div></div>`
 position.days=NaN;pins.length=0;pins.push(...station.querySelectorAll('[data-pick]'));setRate(speed)
 $('legend').textContent='轨道间距已压缩，星体已放大 · 位置示意'
 $('rightHint').textContent='拖动环绕　/　滚轮缩放　/　点击星体'
}
function planet(n){
 selected=n
 enter('planet',n,'planet-'+n)
 const a=worlds[n]
 if(!a){
   station.innerHTML=`<div class="uPanel"><button id="backMap" class="glass" data-do="system">返回太阳系</button><h1 id="bodyName">${subjects[n]}</h1><p>星体档案暂时无法读取。</p></div>`
   return
 }
 const facts=[['平均直径',a.diameter.toLocaleString('zh-CN'),'km'],[n===4?'地月系统距日':'平均距日',a.au,'AU'],[n===4?'绕地球一周':'绕太阳一周',a.period===null?'—':a.period.toLocaleString('zh-CN'),a.period?'天':'']]
 const clip=sounds[a.id]
 station.innerHTML=`<section id="planetCard" class="uPanel">
 <button class="uBack" id="backMap" data-do="system">←　太阳系全景</button>
 <div class="overline">${num(n+1)}　/　${a.en.toUpperCase()}</div><h1 id="bodyName">${a.cn}</h1>
 <div class="metrics">${facts.map(([k,v,u])=>`<div><small>${k}</small><b>${v} <em>${u}</em></b></div>`).join('')}</div>
 <h2>${a.tagline}</h2><p>${a.story}</p><div class="uLog"><h3>${a.eventYear}　 ·　 ${a.eventName}</h3><p>${a.eventText}</p></div>
 <div class="uSources">${link(a.source,'天体资料')}　${link(a.missionSource,'探测记录')}${clip?'　'+link(clip.url,'声音档案'):''}</div>
 <div class="uActions"><button class="gold" data-room="${n}">进入${a.cn}馆</button><button class="glass" data-fly="${n}">飞往${a.cn} ↗</button>${clip?audioButton(clip.src,clip.label):''}</div></section>`
 $('legend').textContent='◂　方向键切换天体　▸'
 $('rightHint').textContent=clip?'声音 · '+clip.credit:'拖动旋转　/　滚轮缩放'
}

let auto=false
function chapter(n){
 if((n===5||n===6)&&!partsGate(n===5?'voyager':'record',()=>chapter(n)))return
 section=n
 const [shot,date,slug,title,text,tail,ref]=story[n]
 enter('story',shot,'story-'+(n+1))
 const audioList=[['Mandarin','普通话'],['Cantonese','粤语'],['Amoy','闽南语'],['English','英语'],['Japanese','日语'],['Arabic','阿拉伯语']]
 let extra=''
 if(n===1)extra='<button class="plain" data-do="beacon">▷　模拟卫星信标声</button>'
 if(n===2)extra='<button class="plain" data-film="true">听登月第一步　▷</button>　　　<button class="plain" data-room="4">走进月球馆 ↗</button>'
 if(n===3)extra='<button class="plain" data-photo="viking">看第一张彩照　↗</button>　　　<button class="plain" data-room="5">走进火星馆 ↗</button>'
 if(n===6)extra=`<div class="voices">${audioList.map(([id,name])=>audioButton(id+'.mp3',name,'data-voice="'+id+'"')).join('')}</div><div class="uSources">${link(refs.voices,'NASA 录音选段')}　<button id="flip" class="plain">查看唱片护盖 ↻</button></div>`
 if(n===7)extra='<button class="plain" id="findDot">定位地球　⌖</button>'
 station.innerHTML=`${n===7?'<div id="pale"><img alt="1990 年旅行者一号回望地球，2020 年重新处理版本" src="StreamingAssets/Stars/pale.jpg"><i><span>地球　EARTH</span></i></div>':''}
 <section id="storyCard" class="uPanel"><div class="overline">${num(n+1)}　/　08 <i></i> ${date}</div>
 <h1>${title}</h1><p>${text}</p>${tail?`<p class="after">${tail}</p>`:''}
 ${extra}
 <div class="uActions"><button class="gold" data-do="next">${n===7?'写下你的问候':'下一章'}　→</button><button class="glass" id="autoPlay">${auto?'暂停自动播放':'自动播放'}</button></div></section>
 <div class="chapterRail">${story.map((r,i)=>`<button class="${i===n?'selected':''}" data-chapter="${i}"><b>${num(i+1)}</b>${r[2]}</button>`).join('')}</div>`
 const notes=['木星与四颗卫星 · 位置与大小示意','斯普特尼克一号 · 声音为合成演示','阿波罗 11 号','海盗 1 号','旅行者 2 号','旅行者号模型 · NASA / Michael D. Carbajal','金唱片与护盖合并展示 · NASA / JPL-Caltech','NASA / JPL-Caltech · 2020 重制版']
 $('rightHint').textContent=notes[n]
 $('legend').innerHTML=link(ref,'历史档案')
 if(n===7)$('findDot').onclick=()=>{const visible=$('pale').classList.toggle('locate');$('findDot').textContent=visible?'隐藏标记　⌖':'定位地球　⌖'}
 if(n===6)$('flip').onclick=()=>{turnOver=!turnOver;send('Flip',Number(turnOver));$('flip').textContent=turnOver?'查看唱片正面 ↻':'查看唱片护盖 ↻'}
 turnOver=false
 $('autoPlay').onclick=()=>{auto=!auto;$('autoPlay').textContent=auto?'暂停自动播放':'自动播放';nextTimer()}
 nextTimer()
}
function nextTimer(){clearTimeout(schedule);if(auto)schedule=setTimeout(()=>{if(section<7)chapter(section+1);else{auto=false;letter()}},section===6?22000:15500)}
function beacon(){
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)return
 const s=new Context(),t=s.currentTime;s.resume()
 for(let n=0;n<6;n++){
   const o=s.createOscillator(),a=s.createGain(),at=t+n*.54
   o.frequency.value=960;o.connect(a);a.connect(s.destination)
   a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(.046,at+.02);a.gain.setValueAtTime(.046,at+.22);a.gain.linearRampToValueAtTime(0,at+.24)
   o.start(at);o.stop(at+.25);if(n===5)o.onended=()=>s.close()
 }
}
const destinations=[
 ['月球','约 1.28 秒','以 38.44 万千米的平均距离计算。眨几次眼，光就已经到达月面。'],
 ['太阳','约 8 分 19 秒','以一个天文单位计算。你眼中的阳光，也在路上走了这么久。'],
 ['比邻星','约 4.24 年','假如对方能立刻回答，等你收到回音时，地球已经绕太阳走了八圈多。']
]
let dest=2,draft='',letterCanvas=null
function letter(){
 enter('letter',13,'letter');auto=false
 station.innerHTML=`<section id="writer" class="uPanel"><div class="overline">EARTH　/　TRANSMISSION</div>
 <h1>写给远方</h1><p>如果只能寄出一句话，你想怎样介绍我们？</p>
 <div class="addresses">${destinations.map(([s,t],i)=>`<button data-dest="${i}">${s}<small>${t}</small></button>`).join('')}</div>
 <p id="why"></p><textarea maxlength="42" id="message" rows="3" aria-label="写下你的问候" placeholder="你好。我们住在一颗有海洋的蓝色星球上。"></textarea>
 <div class="row"><small>仅在本机模拟，不上传或实际发射</small><small id="remaining"></small></div>
 <div class="uActions"><button class="gold" id="transmit">模拟发出　↗</button><button class="glass" data-do="system">返回太阳系</button></div></section><div class="pulseField"></div>`
 $('message').value=draft
 $('message').oninput=()=>{draft=$('message').value;$('remaining').textContent=draft.length+' / 42'}
 $('message').oninput();selectDestination(dest);$('transmit').onclick=transmit
 $('legend').innerHTML=link(voyager+'voyager-1/what-is-a-light-day/','单程光时参考')
 $('rightHint').textContent='光速传播模拟 · 距离取平均值或近似值'
}
function selectDestination(d){
 dest=d;for(let b of station.querySelectorAll('[data-dest]'))b.classList.toggle('selected',Number(b.dataset.dest)===dest)
 $('why').textContent=destinations[dest][2]
}
function transmit(){
 const message=draft.trim()||$('message').placeholder
 const [destination,delay]=destinations[dest]
 const now=new Date(),stamp=[now.getFullYear(),num(now.getMonth()+1),num(now.getDate())].join('.')
 letterCanvas=window.makePostcard({message,destination,delay,stamp})
 $('writer').innerHTML=`<div class="overline">SIGNAL　/　${destination}</div><h1>从地球出发</h1><p class="fromYou"></p><p>以光速到达${destination}，单程需要${delay}。</p><div class="travelBar"></div><small>时间压缩演示 · 本机模拟</small>`
 $('writer').querySelector('.fromYou').textContent='「'+message+'」'
 station.querySelector('.pulseField').innerHTML='<i></i><i></i><i></i><i></i>'
 if(musicTimer)[293.66,440,659.26,880].forEach((f,i)=>tone(f,ctx.currentTime+i*.38,2.4,.058))
 transit=setTimeout(()=>{
   station.innerHTML=`<section id="souvenir"><div class="overline">来自地球　 /　 ${stamp}</div><div id="print"></div>
   <div class="uActions"><button class="gold" id="saveCard">下载星际明信片　↓</button><button class="glass" data-do="letter">再写一封</button><button class="glass" data-do="home">回到序厅</button></div></section>`
   $('print').append(letterCanvas)
   $('saveCard').onclick=()=>letterCanvas.toBlob(blob=>{
     if(!blob)return notifySpace('请长按明信片保存')
     const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='来自地球-'+destination+'-'+stamp+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   },'image/png')
 },3400)
}
function help(){
 stopAuto();audio.pause()
 dialog('文明的呼唤',`<h3>一段八章的旅行</h3><p>从木星的四颗卫星出发，跟随旅行者号走向远方。点击章节、用方向键翻页，或开启自动播放。第七章可翻看唱片护盖，听六种语言的问候。右上角可开关原创环境配乐。</p><h3>太阳系怎么逛</h3><p>拖动旋转，滚轮或双指缩放。点天体或底部名称进入近景。每颗星都可以进入探索馆，或选择飞船前往。在全景中切换每秒推进的时间，重置键恢复初始视角与时间。轨道为压缩的圆形示意，星体大小已放大，初始角度为展陈布局。公转采用各自周期，自转、光照与卫星运动仅作展示。</p><h3>从地球发声</h3><p>最后一站可以模拟写信，看看单程光时，并下载一张明信片。问候只在此页面处理，刷新后消失。</p>
 <h3>资料与署名</h3><p>${link(refs.gold,'旅行者金唱片')} · ${link(refs.dot,'暗淡蓝点')} · NASA / JPL-Caltech<br>旅行者号模型　NASA / Michael D. Carbajal<br>月球贴图　NASA / GSFC / Arizona State University<br>太阳系贴图　${link('https://www.solarsystemscope.com/textures/','Solar System Scope')}　${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}，银河图已缩小与重编码。<br>${link('https://github.com/Sakanavvv/orbit-museum','完整资料与项目源码')}</p>
 <small>独立科普展览　Sakanavvv　/　Unity Web</small>`)
}
function stopAuto(){clearTimeout(schedule);auto=false;if($('autoPlay'))$('autoPlay').textContent='自动播放'}
function run(x){
 stopAuto()
 if(x==='home')cover()
 if(x==='story')chapter(0)
 if(x==='next')section<7?chapter(section+1):letter()
 if(x==='letter')letter()
 if(x==='beacon')beacon()
 if(x==='system')system()
 if(x==='reset'){speed=0;send('Rate',-1);system()}
}
branch.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return
 const d=el.dataset
 if(d.do)run(d.do)
 if(d.chapter!=null){stopAuto();chapter(+d.chapter)}
 if(d.pick!=null||d.body!=null)planet(+(d.pick??d.body))
 if(d.room!=null)openHall(+d.room)
 if(d.fly!=null)takeOff(d.fly)
 if(d.dest!=null)selectDestination(+d.dest)
 if(d.rate!=null)setRate(+d.rate)
 if(d.photo){stopAuto();dialog('海盗 1 号 · 1976 年 7 月 21 日','<img src="StreamingAssets/Journey/viking.jpg" alt="海盗一号拍摄的第一张火星彩照"><small>NASA / JPL　'+link(home+'resource/first-color-image-from-viking-lander-1/')+'</small>',true)}
 if(d.film){stopAuto();lunarMedia('film');loudness();modal.addEventListener('close',loudness,{once:true})}
 if(d.sound){stopAuto();playSound(d.sound,el)}
})
$('origin').onclick=()=>run('home')
$('beginStory').onclick=()=>run('story')
$('explore').onclick=()=>run('system')
$('letter').onclick=()=>run('letter')
$('fly').onclick=()=>takeOff()
$('halls').onclick=()=>hallMenu()
$('uFull').onclick=fullScreen
$('uHelp').onclick=()=>flying?pilotHelp():inSpace?help():walkID>=0?pavilionHelp():hallHelp()
window.spacePage=hash=>route(hash)
window.depart=()=>{
 halt();stopAuto();view=0;station.replaceChildren();mode='flight'
 branch.classList.remove('active');hud.hidden=true;inSpace=true;loudness()
}
function route(hash){
 if(/^flight(-([0-9]|10))?$/.test(hash)){takeOff(hash.split('-')[1]);return}
 if(/^hall-[0-9]$/.test(hash)){openHall(+hash.slice(-1));return}
 if(hash==='halls'){if(!mode&&inSpace)system();hallMenu();return}
 if(hash==='moon'||hash==='mars'){changeHall(hash==='moon');return}
 if(/^story-[1-8]$/.test(hash)){stopAuto();chapter(+hash.slice(-1)-1)}
 else if(/^planet-[0-9]$/.test(hash))planet(+hash.slice(-1))
 else run(['letter','system'].includes(hash)?hash:'home')
}
window.orbitRoute=()=>{const hash=location.hash.slice(1)
 if(hash.startsWith('planet')&&!worlds.length)data.then(()=>route(hash))
 else route(hash)
}
window.addEventListener('keydown',e=>{
 if(!ready||!inSpace||flying||modal.open||job.open||e.target.tagName==='TEXTAREA'||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.key==='Escape'){run(mode==='planet'?'system':'home');return}
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 const delta=e.key==='ArrowLeft'?-1:1
 if(mode==='planet')planet((selected+delta+10)%10)
 else if(mode==='story'){stopAuto();const n=delta+section;if(n>=0&&n<=7)chapter(n);else if(n===8)letter()}
})
let pinch=null
const span=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)
canvas.addEventListener('touchstart',e=>{if(e.touches.length===2){pointer=null;pinch=span(e)}},{passive:true})
canvas.addEventListener('touchmove',e=>{if(e.touches.length===2&&pinch){let d=span(e);send('Zoom',(pinch-d)*3);pinch=d}},{passive:true})
canvas.addEventListener('touchend',()=>{pinch=null})
})()
