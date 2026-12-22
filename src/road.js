import {race,player,move,tick,lift} from './race'
export function run(canvas,set,action){
 const c=canvas.getContext('2d'),face=new Image()
 face.src='/person-face.png'
 let w,h,y,lane,mode='ready',best=Number(localStorage.catDashBest)||0
 let state=race(false),socket,room='',seat=0,notice='',waiting=false
 let players=[player()],distance=0,objects=[],countdown=0
 let frame,last=performance.now(),time=0
 const touches=new Map()
 function resize(){
  w=innerWidth/players.length;h=innerHeight;y=h*.43;lane=Math.min(w*.27,h*.29)
  const d=Math.min(devicePixelRatio,2)
  canvas.width=innerWidth*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0)
 }
 function update(){
  set({mode,room,seat,notice,waiting,meters:Math.floor(distance),players:players.map(p=>({...p})),best,count:Math.ceil(countdown)})
 }
 function connect(code){
  mode='connecting';notice='';update()
  const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/race')
  ws.onopen=()=>ws.send(JSON.stringify({code}))
  ws.onmessage=e=>{
   if(ws!==socket)return
   const msg=JSON.parse(e.data)
   if(msg.error){notice=msg.error;update();return}
   if(msg.room){
    room=msg.room;seat=msg.seat;mode='waiting';update();return
   }
   if(msg.waiting){waiting=true;update();return}
   waiting=false
   mode=msg.mode;countdown=msg.count
   const changed=players.length!==msg.players.length
   players=msg.players;distance=msg.distance;objects=msg.objects
   if(changed)resize()
   update()
  }
  ws.onclose=()=>{
   if(socket!==ws)return
   const reason=notice||'Connection lost. Try again.'
   input('lobby');notice=reason;update()
  }
 }
 function input(key,index=0){
  if(key==='menu'||key==='lobby'){
   socket?.close();socket=null;room=notice='';waiting=false
   mode=key==='menu'?'ready':'lobby';players=[player()];distance=countdown=0;objects=[];resize();update();return
  }
  if(mode==='lobby'){
   if(key==='create'||key==='join')connect(key==='create'?'':index)
   return
  }
  if(socket){
   if(socket.readyState===1&&((mode==='play'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(key))||(mode==='over'&&key==='start')))socket.send(JSON.stringify({key}))
   return
  }
  if(key==='pause'){
   if(mode==='play'||mode==='count')mode='paused'
   else if(mode==='paused')mode=countdown?'count':'play'
  }else if(mode==='count')return
  else if(mode!=='play'){
   if(!['start','duel',' '].includes(key))return
   if(mode!=='paused'){
    const duel=key==='duel'||players.length===2
    state=race(duel)
    players=state.players;objects=state.objects
    resize()
    distance=time=0
    countdown=duel?3:0
   }
   mode=countdown?'count':'play'
  }else{
   move(players[index],key)
  }
  update()
 }
 action.current=input
 function keyboard(e){
  if(e.repeat||e.target.tagName==='INPUT')return
  if(e.target.tagName==='BUTTON'&&['Enter',' '].includes(e.key))return
  const k=e.key.length===1?e.key.toLowerCase():e.key
  const arrow=k.startsWith('Arrow')
  if(arrow||k===' ')e.preventDefault()
  input(({Escape:'pause',p:'pause',a:'ArrowLeft',d:'ArrowRight',w:'ArrowUp',s:'ArrowDown',Enter:'start'})[k]||k,arrow?players.length-1:0)
 }
 function down(e){
  if(mode==='play'&&e.target===canvas)touches.set(e.pointerId,[e.clientX,e.clientY])
 }
 function up(e){
  const start=touches.get(e.pointerId)
  touches.delete(e.pointerId)
  if(!start||mode!=='play')return
  const a=e.clientX-start[0],b=e.clientY-start[1]
  if(Math.max(Math.abs(a),Math.abs(b))>18)input(Math.abs(a)>Math.abs(b)?a>0?'ArrowRight':'ArrowLeft':b>0?'ArrowDown':'ArrowUp',start[0]>=w?players.length-1:0)
 }
 function blur(){touches.clear();if(mode==='play'||mode==='count')input('pause')}
 const events={keydown:keyboard,resize,blur,pointerdown:down,pointerup:up,pointercancel:e=>touches.delete(e.pointerId)}
 for(const k in events)window.addEventListener(k,events[k])
 resize();update()
 function advance(dt){
  const over=tick(state,dt)
  distance=state.distance;objects=state.objects
  if(over){
   mode='over'
   if(players.length===1){
    best=Math.max(best,Math.floor(distance));localStorage.catDashBest=best
   }
  }

  update()
 }
 function poly(color,...points){
  c.fillStyle=color;c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath();c.fill()
 }
 function oval(color,a,b,r,s=r){
  c.fillStyle=color;c.beginPath();c.ellipse(a,b,r,s,0,0,7);c.fill()
 }
 function rect(color,...args){c.fillStyle=color;c.fillRect(...args)}
 function gradient(a,b,...colors){
  const g=c.createLinearGradient(0,a,0,b)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 const scale=z=>10/(10+z),ground=p=>y+h*.31*p
 function scene(){
  rect(gradient(0,y,'#090923','#321264','#b22999','#ff9766'),-w/2,0,w,y+1)
  for(let i=1;i<170;i++)oval('#ffefffaa',Math.sin(i*415)*w*.5,(i*179%197)/197*y,i%3*.5)
  const r=h*.128
  c.save();c.beginPath();c.arc(0,y-r*.55,r,0,7);c.clip()
  const sun=gradient(y-r*1.55,y,'#fff897','#ff963e','#ff397a')
  for(let i=0;i<16;i++)rect(sun,-r,y-r*1.55+i*r*.1,2*r,r*(i<5?.103:.089-i*.002))
  c.restore()
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   for(let i=0;i<w/2+120;i+=65){
    const top=y-Math.min(i*.55,h*.15)*(.65+.35*Math.sin(i+side))
    poly('#62208a',i-120,y,i,top,i+100,y)
    poly('#942b95',i-120,y,i,top,i-24,y)
   }
   for(let i=0;i<w/2;i+=16){
    const b=Math.min(i*.35,h*.11)*(.65+.33*Math.cos(i*side+side*2+i*.1))
    rect('#211042',i,y-b,17,b)
    for(let j=6;j<b;j+=9)rect('#fa50cd',i+3,y-j,5,2)
   }
   c.restore()
  }
  rect(gradient(y,h,'#a52c99','#321050','#100c27'),-w/2,y,w,h)
  for(let i=-25;i<=25;i++)poly('#f05eee88',0,y,i*lane*.8-1,h,i*lane*.8+1,h)
  function strip(a,b,color){poly(color,0,y,a*lane*2,ground(2),b*lane*2,ground(2))}
  strip(-1.6,1.6,gradient(y,h,'#79307e','#26194d','#100b26'))
  for(const s of [-1,1]){
   strip(s*1.52,s*1.62,'#ff2196');strip(s*1.54,s*1.57,'#ffc2ed')
   strip(s*.49,s*.51,'#62eaff99')
  }
  for(let j=50;j>=0;j--){
   const p=scale(j*3-distance%3),v=ground(p)
   rect('#ff7be88a',-w/2,v,w/2-1.62*lane*p,2*p)
   rect('#ff7be88a',1.62*lane*p,v,w/2,2*p)
   rect('#ba86ff33',-1.5*lane*p,v,3*lane*p,p)
  }
  for(let j=10;j>=0;j--)for(const s of [-1,1]){
   const p=scale(j*10-distance%10)
   c.save();c.translate(s*lane*2.05*p,ground(p));c.scale(s*p*h/800,p*h/800)
   poly('#120b29',-11,0,15,0,40,-320,29,-320)
   c.translate(35,-315)
   for(let k=0;k<9;k++){
    c.save();c.rotate(-1.6+k*.42)
    c.scale(.8+.2*Math.cos(k*4),1)
    poly('#120b29',0,0,35,-26,80,-29,115,-17,150,25,106,-2,110,8,77,-9,78,2,52,-8,48,3)
    c.restore()
   }
   c.restore()
  }
 }
 function item(o){
  const p=scale(o.z),a=lane*p*.83,b=h*p
  c.save();c.translate(o.l*lane*p,ground(p))
  oval('#10062588',0,0,a*.5,b*.015)
  if(o.type==='coin'){
   c.scale(.78+.22*Math.sin(time*6+o.z*.1),1)
   c.shadowBlur=12;c.shadowColor='orange'
   oval('#ff9700',0,-b*.075,b*.036)
   oval('#fff481',0,-b*.078,b*.033)
   oval('#ffb200',0,-b*.078,b*.025)
   rect('#fff381',-b*.004,-b*.093,b*.008,b*.03)
  }else{
   const wall=o.type==='wall',low=o.type==='jump'
   const top=low?-.068:wall?-.24:-.21
   if(!low&&!wall)for(const side of [-1,1])rect('#ff398b',side*a*.48-a*.035,top*b,a*.07,-top*b)
   c.translate(0,top*b);c.scale(a,(wall?.24:.068)*b)
   rect('#250c37',-.5,0,1,1)
   rect(wall?'#ff304e':low?'#ffaf29':'#25eeff',-.5,0,1,.09)
   rect(wall?'#ff304e':low?'#ffaf29':'#25eeff',-.5,.91,1,.09)
   if(wall)for(const s of [1,-1])poly('#ff305b',s*.34,.18,s*.2,.18,-s*.34,.82,-s*.2,.82)
   else{
    if(!low){c.translate(0,1);c.scale(1,-1)}
    for(const i of [-.3,0,.3])poly(low?'#ffb733':'#22faff',i-.13,.54,i,.2,i+.13,.54,i+.13,.8,i,.46,i-.13,.8)
   }
  }
  c.restore()
 }
 function runner({x,jump,slide},color){
  const walk=Math.sin(time*(mode==='ready'?6:17))
  const size=Math.min(h/800,w/410)
  c.save();c.translate(x*lane,ground(1))
  oval('#0e0725aa',0,0,69*size,13*size)
  c.translate(0,-lift(jump)*h*.22);c.scale(size,size)
  if(slide)c.scale(1,.45)
  const fur=gradient(-100,0,'#fffbee','#d6bdab')
  for(const s of [-1,1]){
   c.save();c.translate(16*s,-46);c.rotate(-s*.38+walk*.34)
   oval(fur,0,19,12,27);oval('#e5d2bc',0,39,13,8);c.restore()
  }
  c.translate(0,-Math.abs(walk)*6)
  oval(fur,0,-66,31,42)
  oval('#fff9ed',0,-62,21,27)
  for(const s of [-1,1]){
   c.save();c.translate(s*21,-84);c.rotate(s*.4+walk*.55)
   oval(fur,s*19,0,26,11);oval('#fff3dd',s*41,0,11,11);c.restore()
  }
  if(color)oval(color,0,-89,28,7)
  if(face.naturalWidth)c.drawImage(face,-49,-171,98,92)
  c.restore()
 }
 function draw(now){
  const dt=Math.min(.05,(now-last)/1000);last=now
  if(mode==='play'||mode==='ready')time+=dt
  if(!socket&&mode==='play')advance(dt)
  if(!socket&&mode==='count'){
   countdown=Math.max(0,countdown-dt)
   if(!countdown)mode='play'
   update()
  }
  players.forEach((p,i)=>{
   c.save()
   c.translate(w*(i+.5),0)
   c.beginPath();c.rect(-w/2,0,w,h);c.clip()
   scene()
   for(const o of objects)if(o.z>=0&&!o.taken?.includes(i))item(o)
   const near=objects.some(o=>o.type!=='coin'&&o.z>=0&&o.z<16&&Math.abs(o.l-p.x)<.65)
   if(near&&mode==='play')c.globalAlpha=.42
   runner(p,players.length===2?(i?'#ff399a':'#29faff'):null)
   c.globalAlpha=1
   for(const o of objects)if(o.z<0&&!o.taken?.includes(i))item(o)
   c.restore()
  })
  frame=requestAnimationFrame(draw)
 }
 frame=requestAnimationFrame(draw)
 return ()=>{socket?.close();socket=null;cancelAnimationFrame(frame);for(const k in events)window.removeEventListener(k,events[k])}
}

