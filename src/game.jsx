import {createRoot} from 'react-dom/client'
import {useEffect,useRef,useState} from 'react'
import {run} from './road'
import './game.css'

function result([a,b]){
 const lead=Number(b.crashed)-Number(a.crashed)||a.hens-b.hens
 return lead===0?'DRAW':<>P{lead>0?1:2} <span>WINS</span></>
}

function Lobby({mode,room,notice,send}){
 const [code,setCode]=useState('')
 return <div className="lobby">
  <small>ONLINE RACE</small>
  {mode==='waiting'?<>
   <h2>Share your room code</h2>
   <code>{room}</code>
   <section>Waiting for your friend to join...</section>
  </>:mode==='connecting'?<h2>Connecting...</h2>:<>
   <h2>Race a friend</h2>
   <button onClick={()=>send('create')}>CREATE ROOM</button>
   <section>or enter a room code</section>
   <form onSubmit={e=>{e.preventDefault();if(code.length===6)send('join',code)}}>
    <input aria-label="Room code" inputMode="numeric" placeholder="000000" value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,'').slice(0,6))}/>
    <button disabled={code.length!==6} className="second">JOIN</button>
   </form>
   {notice&&<section role="alert">{notice}</section>}
  </>}
  <button className="back" onClick={()=>send('menu')}>Back to menu</button>
 </div>
}

function Game(){
 const canvas=useRef(), action=useRef()
 const [hud,set]=useState({mode:'ready',meters:0,players:[{hens:0}],best:0})
 useEffect(()=>run(canvas.current,set,action),[])
 const {mode,meters,players,best,count,seat,room,waiting}=hud
 const lobby=["connecting","lobby","waiting"].includes(mode)
 const duel=players.length===2, ready=mode==='ready', active=mode==='play'||mode==='count'
 return <main className={duel?'duel':''}>
  <canvas ref={canvas} aria-label="Three-lane sunset race course"/>
  {lobby?<Lobby {...hud} send={action.current}/>:<>
  <header>
   {duel?players.map((p,i)=><div key={i} className="score">
    <small>P{i+1}ã€€{room?(i===seat?'YOU':'FRIEND'):<strong>{i?'â†‘ â† â†“ â†’':'W A S D'}</strong>}</small>
    <i/> HENS {p.hens}
   </div>):<>
    <div><small>DISTANCE</small>{meters} <em>m</em></div>
    <div className="hen-score"><small>HENS</small><b>&#x1F414;</b> {players[0].hens}</div>
    <div><small>BEST</small>{best} <em>m</em></div>
   </>}
   {active&&!room&&<button aria-label="Pause" onClick={()=>action.current('pause')}>â…¡</button>}
  </header>
  {duel&&<output>{meters} m</output>}
  {!active&&<h1>{ready?<>NEON <span>HEN RUN</span></>:mode==='over'?duel?result(players):<>RUN <span>OVER</span></>:'PAUSED'}</h1>}
  {mode==='count'&&<h1>{count}</h1>}
  {(!active||mode==='count')&&<footer>
    {mode!=='count'&&<nav>
     <button disabled={waiting} onClick={()=>action.current('start')}>{waiting?'WAITING...':ready?'â–¶ SOLO':mode==='paused'?'RESUME':duel?'REMATCH':'RUN AGAIN'}</button>
     <button className="second" onClick={()=>action.current(ready?'duel':'menu')}>{ready?'LOCAL 2P':'MENU'}</button>
     {ready&&<button className="online" onClick={()=>action.current('lobby')}>ONLINE</button>}
    </nav>}
    {room?<section>You are P{seat+1} | Use arrows, WASD or swipe</section>:duel?<><aside>P1ã€€<b>W A S D</b>ã€€ã€€ P2ã€€<b>â†‘ â† â†“ â†’</b></aside>
     <p>Swipe on your half of the screen</p>
     <section>First crash loses Â· Hens break ties</section></>:<>
     <aside><b>â†</b><b>â†’</b> Moveã€€ <b>â†‘</b> Jumpã€€ <b>â†“</b> Slide</aside>
     <p>Swipe to move, jump or slide</p></>}
  </footer>}
 </>}
 </main>
}
createRoot(document.getElementById('root')).render(<Game/>)

