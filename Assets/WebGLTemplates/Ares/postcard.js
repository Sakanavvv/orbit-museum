// A synchronous, local-only card. All artwork is drawn here, without network assets.
;(() => {
  'use strict'
  const W = 1600, H = 1000, TAU = Math.PI * 2
  const serif = 'Baskerville, "Songti SC", "STSong", "Noto Serif CJK SC", SimSun, Georgia, serif'
  const sans = '"Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif'
  const ink = '#fff6df', gold = '#f1ce85'
  const split = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('zh', { granularity: 'grapheme' }) : null
  function chars(s) { return split ? Array.from(split.segment(s), p => p.segment) : Array.from(s) }
  function clean(value) { return String(value ?? '').replace(/\s+/gu, ' ').trim() }
  function surface() {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    return c
  }
  function stops(gradient, pairs) {
    for (const [k, value] of pairs) gradient.addColorStop(k, value)
    return gradient
  }
  function dot(g, x, y, r, fill) {
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.fillStyle = fill
    g.fill()
  }
  function ring(g, x, y, r, color, weight = 1, a = 0, b = TAU) {
    g.beginPath()
    g.arc(x, y, r, a, b)
    g.strokeStyle = color
    g.lineWidth = weight
    g.stroke()
  }
  function line(g, x, y, X, Y, color, width = 1) {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(X, Y)
    g.lineWidth = width
    g.strokeStyle = color
    g.stroke()
  }
  function glow(g, x, y, rx, ry, color, rotation = 0) {
    g.save()
    g.translate(x, y)
    g.rotate(rotation)
    g.scale(rx, ry)
    g.fillStyle = stops(g.createRadialGradient(0, 0, 0, 0, 0, 1), [
      [0, color], [1, color.slice(0, 7) + '00']
    ])
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  function spark(g, x, y, r, color) {
    glow(g, x, y, 10*r, 10*r, color+'35')
    glow(g, x, y, 11*r, .42*r, color+'bf')
    glow(g, x, y, .42*r, 8*r, color+'bf')
    dot(g, x, y, r, '#fffefa')
  }
  function tracked(g, text, x, y, spacing) {
    for (const char of text) {
      g.fillText(char, x, y)
      x += g.measureText(char).width + spacing
    }
  }
  function sky(g, rand) {
    g.fillStyle = stops(g.createLinearGradient(0, H, W, 100), [
      [0, '#020a17'], [.48, '#06152c'], [.78, '#102748'], [1, '#061127']
    ])
    g.fillRect(0, 0, W, H)
    glow(g, 1180, 495, 980, 380, '#36559f70', -.59)
    glow(g, 420, 430, 780, 450, '#010619b0')
    glow(g, 430, 0, 920, 230, '#20517442', -.35)
    // A diagonal band of dust and old stars.
    for (let i = 0; i < 110; i++) {
      const x = 320 + rand() * 1360, y = 1100 - x * .61 + (rand() - .5) * 340
      glow(g, x, y, 90+rand()*200, 38+rand()*86, ['#569ad812','#11102d40','#8475a523'][i%3], -.65)
    }
    for (let i = 0; i < 3500; i++) {
      const x = rand()*W, y = i < 2200 ? rand()*H : 1100 - .61*x + (rand()+rand()-1)*360
      const t = rand() ** 5
      g.globalAlpha = (.18 + .8*t) * (x < 900 && y > 250 && y < 650 ? .43 : 1)
      dot(g, x, y, .45 + .85*t, ['#d9efff','#ffeac5','#fffdee','#a1d0ff'][i%4])
    }
    g.globalAlpha = 1
    for (const [x, y, r] of [[57,635,1.3],[507,172,1.45],[849,269,2.1],[936,631,1.8],[1453,710,1.6],[1530,245,1.8],[721,617,1.15]]) {
      spark(g, x, y, r, '#b4ddff')
    }
  }
  function record(g, rand) {
    g.save()
    g.translate(1236, 423)
    // A fine, discontinuous orbit around the disc.
    ring(g, 0, 0, 312, '#efcf9150', 1, -.62, 3.95)
    ring(g, 0, 0, 312, '#efcf9190', 1, 4.27, 5.3)
    for (let i=0; i<108; ++i) {
      g.rotate(TAU/108)
      line(g, 0, 307, 0, i%9 ? 310 : 316, i%9 ? '#d8eefc52' : '#fae4bfaa')
    }
    dot(g, -260, -173, 4, gold)
    dot(g, 180, 255, 4, gold)
    glow(g, 0, 0, 368, 368, '#020612f0')
    glow(g, -100, -134, 340, 320, '#efa94c27')
    dot(g, 1, 6, 280, '#482d18')
    ring(g, 0, 2, 280, '#ffe6a9', 1.4)
    const brushed = g.createConicGradient ? g.createConicGradient(-.98, 0, 0)
      : g.createLinearGradient(-275,-110,270,50)
    const metal = stops(brushed, [
      [0,'#9d632b'], [.065,'#dd9d4b'], [.115,'#ffe6a1'], [.145,'#fff6c7'],
      [.17,'#ffd578'], [.25,'#b67b33'], [.28,'#a36124'], [.355,'#e8ac59'],
      [.407,'#ffe69a'], [.455,'#ca8e41'], [.5,'#8f5525'], [.56,'#ca8c38'],
      [.61,'#ffe595'], [.646,'#ffefb7'], [.7,'#ecaf55'], [.77,'#b0762c'],
      [.808,'#c79246'], [.892,'#ffedab'], [.91,'#fffbd4'], [.955,'#dd9f4b'], [1,'#9d632b']
    ])
    dot(g, 0, 0, 280, metal)
    for (let r=12; r<279; r+=.94) {
      ring(g, 0, 0, r, rand()>.53 ? '#fff7bc38' : '#5f310b35', .24+rand()*.48)
    }
    for (const [r, w] of [[278,1.6],[272,1],[267,1.8],[244,1.3],[238,1],[48,2],[42,1],[26,1]]) {
      ring(g, 0, 0, r, '#76460dbe', w)
      ring(g, 0, 0, r+1.3, '#fff5bfac', w*.82)
    }
    for (let i=0;i<360;i++) {
      g.rotate(TAU/360)
      line(g, 0, 250, 0, i%10 ? 253.5 : 262, i%10 ? '#4b2c0980' : '#492d0fae', 1.1)
    }
    // Original signal diagrams, cut into the record with a hairline bevel.
    function engraving(col) {
      const wire = (x,y,X,Y,w=1.65) => line(g,x,y,X,Y,col,w)
      const round = (x,y,r,w=1.7) => ring(g,x,y,r,col,w)
      g.save()
      g.translate(-84, -111)
      for (let r=39;r<=66;r+=4.5) round(0,0,r,1.45)
      round(0,0,21); round(0,0,5)
      wire(4,81,53,81); wire(53,81,23,50,3); wire(23,50,18,58)
      wire(-35,81,-8,81); wire(-14,76,-8,81); wire(-14,86,-8,81)
      g.restore()
      // Framed picture scan and synchronization pulse.
      for (const [x,y,w] of [[81,-116,80],[87,-110,68]]) {
        g.strokeStyle=col; g.lineWidth=1.6; g.strokeRect(x,y,w,w)
      }
      round(121,-76,25)
      for (let i=0; i<27; i++) {
        const x=42+i*4
        const h=[9,8,14,23,12,9,4,3,6,20,12][i%11]
        wire(x,-139-h/2,x,-139+h/2)
      }
      for (let i=0;i<3;i++) {
        wire(42+i*9,-106,42+i*9,-45)
        wire(39+i*9,-52,42+i*9,-45); wire(45+i*9,-52,42+i*9,-45)
      }
      // A small locator with coded spokes.
      g.save()
      g.translate(-86,89)
      for (const [a,l] of [[0,133],[.21,71],[.54,102],[.91,107],[1.28,64],[1.61,120],[2.1,75],[2.73,59],[3.48,100],[3.95,74],[4.46,91],[5.07,64],[5.51,77],[5.95,83]]) {
        g.save(); g.rotate(a)
        wire(0,0,l,0)
        for (let j=0; j<9; j++) {
          const x=l-j*3
          wire(x,-1,x,(j*13 + Math.round(a*8))%5 > 2 ? -8 : -4, 1.2)
        }
        g.restore()
      }
      dot(g,0,0,4,col)
      g.restore()
      round(89,77,24); round(153,77,24)
      wire(89,42,89,111); wire(153,42,153,111); wire(113,77,129,77)
      wire(84,48,89,42); wire(94,48,89,42); wire(148,105,153,111); wire(158,105,153,111)
      for (let i=0;i<19;++i) wire(68+4*i,134,68+4*i, i%5===1 ? 145 : 140)
      dot(g,89,77,3,col); dot(g,153,77,3,col)
    }
    g.save(); g.translate(0,1.15); engraving('#fff6bdc0'); g.restore()
    engraving('#3b240edb')
    dot(g,0,0,14,'#091327')
    ring(g,0,0,15,'#72430f',2)
    ring(g,0,0,17,'#fff5b5',1.5)
    spark(g, -196, -200, 4, '#ffdf92')
    glow(g,-196,-200,104,6,'#fff5caa0',-.775)
    g.restore()
  }
  function horizon(g, rand) {
    const cx=1425, cy=2545, r=1805
    const edge = x => cy - Math.sqrt(r*r - (x-cx)**2)
    const sx=844, sy=edge(sx)
    g.fillStyle=stops(g.createRadialGradient(cx,cy,r-265,cx,cy,r+110), [
      [0,'#020713'], [.48,'#040e20'], [.62,'#05172c'], [.665,'#09254a'],
      [.69,'#114978'], [.701,'#3386c2'], [.705,'#d8fcff'], [.71,'#53bdffbf'],
      [.727,'#298beb73'], [.765,'#146fcd47'], [.85,'#08459920'], [1,'#0c479800']
    ])
    g.fillRect(0,590,W,410)
    g.save()
    g.beginPath()
    g.arc(cx,cy,r,0,TAU)
    g.clip()
    // Night side, foreshortened toward the limb.
    for(let i=0;i<1550;i++) {
      const x=639+rand()*1000, h=rand()**2*250+8
      glow(g,x,edge(x)+h,10+rand()*75,2+rand()*10,(rand()>.5?'#8db3cb12':'#08132e24'),(x-cx)/r+.17*rand())
    }
    for(let i=0;i<107;i++) {
      const x=770+rand()*900
      const h=18+rand()**1.65*247
      const y=edge(x)+h
      const slope=(x-cx)/r + (rand()-.5)*.55
      glow(g,x,y,36,8,'#faac3a16',slope)
      for (let j=0; j<65; ++j) {
        const dx=(rand()+rand()+rand()-1.5)*33, dy=(rand()-.5)*9
        g.globalAlpha=(rand()**3*.9+.1)*(.4+h/360)
        dot(g,x+dx,y+slope*dx+dy,.28+rand()**4*1.13,j%3 ? '#feb865' : '#fff0ad')
      }
    }
    g.globalAlpha=1
    g.restore()
    ring(g,cx,cy,r,'#ecfbffb0',1.2)
    glow(g,sx,sy,360,140,'#fd975455',-.33)
    glow(g,sx,sy,260,38,'#fa88277c',-.33)
    glow(g,sx,sy,145,21,'#ffb451cc',-.33)
    glow(g,sx,sy,70,10,'#fff5b5ff',-.33)
    glow(g,sx,sy,50,50,'#fff5b5a0')
    spark(g,sx,sy,5,'#fff7bd')
    // A signal from the sender to the record.
    g.beginPath()
    g.moveTo(sx,sy)
    g.bezierCurveTo(988,722,1339,798,1462,605)
    g.lineWidth=1.5
    g.strokeStyle='#ffde989e'
    g.stroke()
    dot(g,1095,759,4,ink)
    glow(g,1095,759,18,18,'#ffde9877')
    for (let i=0;i<3;i++) ring(g,1095,759,14+9*i,'#ffe7b499',1.4,-.91,.68)
  }
  function artwork() {
    let seed=19770905
    const rand=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
    const art=surface(), g=art.getContext('2d')
    sky(g, rand)
    record(g, rand)
    horizon(g, rand)
    // Grain is baked into the static art only, keeping the type crisp.
    const tile=document.createElement('canvas')
    tile.width=tile.height=193
    const t=tile.getContext('2d'), noise=t.createImageData(193,193)
    for (let i=0;i<noise.data.length;i+=4) {
      noise.data[i]=noise.data[i+1]=noise.data[i+2]=rand()*255
      noise.data[i+3]=9
    }
    t.putImageData(noise,0,0)
    g.fillStyle=g.createPattern(tile,'repeat')
    g.fillRect(0,0,W,H)
    return art
  }

  // Balance lines and prefer pauses. Keep closing punctuation with the previous glyph.
  function wrap(g, glyphs, maxWidth) {
    const n=glyphs.length, cost=Array(n+1).fill(Infinity), next=[]
    const breaks=new Set()
    if(typeof Intl!=='undefined'&&Intl.Segmenter){
      let offset=0
      for(const word of new Intl.Segmenter('zh',{granularity:'word'}).segment(glyphs.join(''))){
        offset+=chars(word.segment).length;breaks.add(offset)
      }
    }
    const widths=[0]
    for (const c of glyphs) widths.push(widths[widths.length-1]+g.measureText(c).width)
    const target=widths[n]/Math.max(1,Math.ceil(widths[n]/maxWidth))
    cost[n]=0
    for (let i=n-1;i>=0;--i) {
      for (let j=i+1;j<=n;++j) {
        const w=widths[j]-widths[i], last=glyphs[j-1], first=glyphs[j] || ''
        if (w>maxWidth) break
        const penalty = /^[，。、！？：；）】》”’…,.!?:;)]/u.test(first) || /[“‘（《【(]$/u.test(last) ? 1e6
          : /[A-Za-z0-9]$/.test(last) && /^[A-Za-z0-9]/.test(first) ? 160000
          : /[。！？；，,!?…\s]$/u.test(last) ? 0 : breaks.size&&!breaks.has(j)?148000:41000
        const v=cost[j]+(w-target)**2+maxWidth*maxWidth+(j<n ? penalty : 0)
        if (v<cost[i]) { cost[i]=v; next[i]=j }
      }
    }
    const lines=[]
    for(let i=0;i<n;) {
      const j=next[i] || i+1
      const part=glyphs.slice(i,j).join('').trim()
      if(part) lines.push(part)
      i=j
    }
    return lines
  }
  function greeting(g,text) {
    const glyphs=chars(text).slice(0,42)
    let lines, size
    for(size=84;size>=40;size-=2) {
      g.font='500 '+size+'px '+serif
      lines=wrap(g,glyphs,805)
      if (lines.length * size*1.48 <= 396) break
    }
    g.textBaseline='middle'
    const dy=1.48*size
    g.fillStyle=ink
    for (let i=0;i<lines.length;i++) {
      g.fillText(lines[i],101,431+(i-(lines.length-1)*.5)*dy,805)
    }
    g.textBaseline='alphabetic'
  }
  function labels(g,destination,delay,stamp) {
    // Orbit monogram
    g.save()
    g.translate(130,104)
    g.rotate(-.58)
    ring(g,0,0,26,gold,2)
    g.beginPath()
    g.ellipse(0,0,41,10,0,0,TAU)
    g.strokeStyle=gold
    g.lineWidth=1.8
    g.stroke()
    dot(g,32,-6,4.5,gold)
    dot(g,0,0,3.4,ink)
    g.restore()
    g.fillStyle=gold
    g.font='500 30px '+sans
    g.fillText('星迹　/　文明的呼唤',190,98)
    g.font='500 16px '+sans
    tracked(g,'A CALL FROM EARTH',191,133,5.2)
    g.font='400 21px '+sans
    g.textAlign='right'
    g.fillStyle=ink
    g.fillText(stamp,1500,102,240)
    const divider=1477-Math.min(g.measureText(stamp).width,240)
    line(g,divider,84,divider,103,'#e7d6b35c')
    g.fillStyle=gold
    g.fillText('模拟信号',divider-22,102)
    dot(g,divider-121,94,4.4,gold)
    g.textAlign='left'
    const splitX=477
    // A small pulse on the line above the address.
    line(g,104,761,719,761,'#edd29b5e')
    dot(g,106,761,4,gold)
    for(let i=0;i<48;i++) {
      const k=(i-23)/23, x=132+i*4
      const h=1+Math.exp(-k*k*4)*(3+Math.sin(i*4.3)**4*20+Math.cos(i*.57)**4*10)
      line(g,x,761-h/2,x,761+h/2,gold,1.6)
    }
    g.fillStyle=gold
    g.font='400 19px '+sans
    g.fillText('目的地',103,824)
    g.fillText('单程光时',splitX,824)
    g.font='500 14px '+sans
    tracked(g,'DESTINATION',179,824,2.7)
    tracked(g,'LIGHT TIME',splitX+96,824,2.7)
    g.fillStyle=ink
    g.font='500 39px '+sans
    g.fillText(destination,101,889,344)
    g.fillText(delay,splitX-2,889,316)
  }
  let background
  window.makePostcard = function makePostcard({message,destination,delay,stamp}={}) {
    if (!background) background=artwork()
    const c=surface(), g=c.getContext('2d')
    g.drawImage(background,0,0)
    labels(g,clean(destination),clean(delay),clean(stamp))
    greeting(g,clean(message) || '你好，来自地球的问候。')
    return c
  }
})()
