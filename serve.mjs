import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
createServer(async(req,res)=>{
 if(!['/','/index.html'].includes(req.url))return res.writeHead(404).end()
 try {
   const page=await readFile('index.html')
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(page)
 } catch {res.writeHead(500).end('Build with npm run build')}
}).listen(4722,'127.0.0.1',()=>console.log('http://127.0.0.1:4722'))
