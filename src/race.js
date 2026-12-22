export const player=()=>({x:0,target:0,jump:0,slide:0,coins:0,crashed:false})
export function race(duel){
 const players=duel?[player(),player()]:[player()]
 const objects=[]
 for(let z=6;z<24;z+=4)objects.push({z,l:0,type:'coin'})
 return {players,objects,distance:0,next:32}
}
export function move(p,key){
   if(key==='ArrowLeft')p.target=Math.max(-1,p.target-1)
   if(key==='ArrowRight')p.target=Math.min(1,p.target+1)
   if((key==='ArrowUp'||key===' ')&&!p.jump){p.jump=.8;p.slide=0}
   if(key==='ArrowDown'){p.slide=.72;p.jump=0}
  }
export const lift=jump=>Math.sin(Math.PI*jump/.8)
export function tick(state,dt){
  let {players,objects,distance,next}=state
  const speed=Math.min(25,12+distance/120)
  distance+=speed*dt
  for(const p of players){
   p.x+=Math.sign(p.target-p.x)*Math.min(dt*8,Math.abs(p.target-p.x))
   p.jump=Math.max(0,p.jump-dt);p.slide=Math.max(0,p.slide-dt)
  }
  for(const o of objects)o.z-=speed*dt
  while(next-distance<95){
   const z=next-distance,l=next===32?0:Math.floor(Math.random()*3)-1
   const type=next===32?'jump':['jump','slide','wall'][Math.floor(Math.random()*3)]
   objects.push({z,l,type})
   if(distance>80)objects.push({z,l:l===1?0:l+1,type:'wall'})
   for(let i=1;i<=3;i++)objects.push({z:z+i*4,l:l===-1?1:-1,type:'coin'})
   next+=Math.max(21,speed*1.4)
  }
  for(const o of objects){
   if(o.z>0||o.checked)continue
   o.checked=true
   players.forEach((p,i)=>{
    if(Math.abs(o.l-p.x)>.54)return
    if(o.type==='coin'){
     p.coins++
     o.taken??=[]
     o.taken.push(i)
    }else if(!(o.type==='jump'&&lift(p.jump)>.35||o.type==='slide'&&p.slide)){
     p.crashed=true
    }
   })
  }

  state.distance=distance
  state.next=next
  state.objects=objects.filter(o=>o.z> -5)
  return players.some(p=>p.crashed)
}
