import {WebSocketServer} from 'ws'
import {randomInt} from 'node:crypto'
import {race,tick,move} from './src/race.js'

function send(ws,value){
 if(ws.readyState===1)ws.send(JSON.stringify(value))
}
function start(room){
 const game=race(true)
 room.votes.clear()
 room.over=false
 const begin=performance.now()+3000
 let last=begin,previous=0
 room.game=game
 room.timer=setInterval(()=>{
  const now=performance.now()
  const count=Math.max(0,(begin-now)/1000)
  if(count&&Math.ceil(count)===previous)return
  previous=Math.ceil(count)
  while(now-last>=1000/60){
   last+=1000/60
   if(tick(game,1/60)){
    room.over=true
    clearInterval(room.timer)
    break
   }
  }
  room.running=!count&&!room.over
  for(const ws of room.clients){
   if(ws.bufferedAmount<65536||room.over)send(ws,{...game,count,mode:room.over?'over':count?'count':'play'})
  }
 },1000/30)
}
export function attach(server){
 const rooms=new Map()
 const sockets=new WebSocketServer({noServer:true,maxPayload:512})
 function upgrade(req,socket,head){
  if(req.url!=='/race')return
  if(![ 'http://'+req.headers.host,'https://'+req.headers.host ].includes(req.headers.origin))return socket.destroy()
  sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws))
 }
 server.on('upgrade',upgrade)
 const heartbeat=setInterval(()=>{
  for(const ws of sockets.clients){
   if(ws.stale)ws.terminate()
   else{ws.stale=true;ws.ping()}
  }
 },20000)
 server.once('close',()=>{
  clearInterval(heartbeat)
  for(const ws of sockets.clients)ws.terminate()
  sockets.close()
 })
 sockets.on('connection',ws=>{
  let room,seat
  ws.on('error',()=>ws.terminate())
  ws.on('pong',()=>ws.stale=false)
  const timeout=setTimeout(()=>ws.close(),10000)
  ws.on('message',raw=>{
   let msg
   try{msg=JSON.parse(raw)}catch{return ws.close()}
   if(!room){
    if(typeof msg?.code!=='string')return ws.close()
    clearTimeout(timeout)
    let code=msg.code
    if(!code){
     do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
     rooms.set(code,{code,clients:[],votes:new Set()})
    }
    const found=rooms.get(code)
    if(!found||found.clients.length===2){
     send(ws,{error:found?'Room is full.':'Room not found. Check the code.'})
     return ws.close()
    }
    room=found
    seat=room.clients.push(ws)-1
    send(ws,{room:code,seat})
    if(seat===1)start(room)
   }else if(room.running)move(room.game.players[seat],msg?.key)
   else if(room.over&&msg?.key==='start'){
    room.votes.add(seat)
    if(room.votes.size===2)start(room)
    else send(ws,{waiting:true})
   }
  })
  ws.on('close',()=>{
   clearTimeout(timeout)
   if(!room||rooms.get(room.code)!==room)return
   rooms.delete(room.code)
   clearInterval(room.timer)
   for(const other of room.clients)if(other!==ws){
    send(other,{error:'Your friend left the room.'})
    other.close()
   }
  })
 })
}
