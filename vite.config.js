import {attach} from './rooms.js'
export default {plugins:[{
 name:'cat-dash-rooms',
 configureServer(server){attach(server.httpServer)},
 configurePreviewServer(server){attach(server.httpServer)}
}]}
