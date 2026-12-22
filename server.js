import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {attach} from './rooms.js'

const types={html:'text/html',png:'image/png',css:'text/css',js:'text/javascript'}
const server=createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 const file=path==='/'?'/index.html':path
 if(file==='/index.html'||file==='/face.png'||/^\/assets\/[\w-]+\.(css|js)$/.test(file)){
  try{
   const data=await readFile(new URL('./dist'+file,import.meta.url))
   res.setHeader('Content-Type',types[file.split('.').pop()])
   return res.end(data)
  }catch{}
 }
 res.writeHead(404).end()
})
attach(server)
server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Cat Dash running on port',server.address().port))
