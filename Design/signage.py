"""Render our bilingual wayfinding and wall labels. Run from repository root with Pillow."""
from PIL import Image, ImageDraw,ImageFont
from pathlib import Path
out=Path("Assets/Resources/Text");out.mkdir(exist_ok=True)
def board(w,h,bg="#191c1f"):
 global canvas,ink
 canvas=Image.new('RGB',(w,h),bg);ink=ImageDraw.Draw(canvas)
def put(x,y,msg,height,kind=0,color="#fffbec",anchor="lt"):
 path=["/System/Library/Fonts/Supplemental/Arial Bold.ttf","/System/Library/Fonts/Hiragino Sans GB.ttc","/System/Library/Fonts/Menlo.ttc"][kind]
 ink.text((x,y),msg,font=ImageFont.truetype(path,height,index=1 if kind==1 else 0),anchor=anchor,fill=color)
def done(tag):canvas.save(out/(tag+'.bytes'),format='PNG')
d='#081626'
a='#ffce86'
sky='#95d5f7'
for n,cn,title,tag in [('L1','登月舱','LUNAR MODULE','01'),('L2','月球车','LUNAR ROVER','02'),('L3','着陆点','LANDING SITES','03'),('L4','月面档案','APOLLO ARCHIVES','04'),('EDL','着陆实验','SKY CRANE','05')]:
 board(1000,276,d if n!='EDL' else '#1b1d20')
 put(31,49,tag,122,0,a if n!='EDL' else '#ff8958');put(240,39,cn,92,1);put(242,163,title,58,2,sky if n!='EDL' else '#ff8958')
 done(n)
board(960,1560,d)
put(50,53,'LUNAR  /  ARCHIVE',64,2,sky)
ink.line((54,168,890,168),sky,4)
put(34,310,'月   迹',245,1)
put(43,664,'LUNA',282,0)
put(46,1110,'人 类 登 月 探 索 馆',82,1,a)
ink.line((54,1282,890,1282),sky,3)
put(46,1360,'1969   —   1972',77,2)
done('Luna')
board(2048,224,d)
put(47,40,'APOLLO',148,0,a);put(820,79,'11    12    14    15    16    17',59,2,sky);done('Apollo')
board(1800,192,d);put(48,52,'T H E   F I R S T   S T E P',80);put(1750,52,'20 JUL 1969',68,2,a,'rt');done('First')
board(1600,244,'#152c3c');put(48,58,'EARTHRISE',116);put(1540,78,'1968   /   地 出',65,1,sky,'rt');done('Earth')
for f,title in [('viking','1976    VIKING  1'),('pathfinder','1997    PATHFINDER'),('curiosity','2012    CURIOSITY')]:
 board(900,118);put(35,35,title,49,2,'#ffa676');done('J'+f)
for p in Path('Assets/StreamingAssets').glob('*/*.jpg'):
 if p.parent.name not in ('Journey','Moon'):continue
 (Path('Assets/Resources/Luna')/(p.stem+'.bytes')).write_bytes(p.read_bytes())
