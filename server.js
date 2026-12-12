const http = require('node:http')
const { DatabaseSync } = require('node:sqlite')
const { randomBytes, createHash } = require('node:crypto')
const { readFileSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')
const { calculate } = require('./planner.js')

function createServer(directory) {
  mkdirSync(directory, { recursive: true })
  const db = new DatabaseSync(join(directory, 'plans.sqlite'))
  db.exec('CREATE TABLE IF NOT EXISTS plans (owner TEXT PRIMARY KEY, plan TEXT NOT NULL, expires INTEGER NOT NULL)')
  const read = db.prepare('SELECT plan FROM plans WHERE owner=? AND expires>?')
  const write = db.prepare('INSERT OR REPLACE INTO plans VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM plans WHERE owner=?')
  const purge = db.prepare('DELETE FROM plans WHERE expires<=?')
  purge.run(Date.now())
  const cleanup = setInterval(() => purge.run(Date.now()), 3600000).unref()
  const files = new Map([
    ['/', ['text/html', readFileSync(join(__dirname,'index.html'))]],
    ['/planner.js', ['text/javascript', readFileSync(join(__dirname,'planner.js'))]]
  ])
  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Frame-Options','DENY')
    function send(status, payload) {
      res.writeHead(status, {'Content-Type':'application/json'})
      res.end(JSON.stringify(payload))
    }
    try {
      const route = req.url.split('?')[0]
      const method = req.method
      const companion = req.headers.origin === 'https://futureyou-gowtham.embarko.app'
      if (companion && route.startsWith('/api/')) {
        res.setHeader('Vary','Origin')
        res.setHeader('Access-Control-Allow-Origin',req.headers.origin)
        res.setHeader('Access-Control-Allow-Credentials','true')
        if (method === 'OPTIONS') {
          res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE')
          res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Planner')
          res.writeHead(204)
          return res.end()
        }
      }
      const file = files.get(route === '/index.html' ? '/' : route)
      if (file && ['GET','HEAD'].includes(method)) {
        res.writeHead(200, {'Content-Type':file[0]+'; charset=utf-8'})
        return res.end(file[1])
      }
      if (route === '/api/health' && method === 'GET') return send(200,{ok:true})
      if (!['/api/plan','/api/preview'].includes(route)) return send(404,{error:'Not found'})
      if (req.headers['x-planner'] !== '1') return send(403,{error:'Missing planner header'})
      const token = (req.headers.cookie || '').match(/(?:^|; *)fyplan=([a-f0-9]{64})(?:;|$)/)?.[1]
      const key = value => createHash('sha256').update(value).digest('hex')
      const cookie = (value, ttl) => res.setHeader('Set-Cookie',
        'fyplan='+value+'; Path=/api; HttpOnly; Max-Age='+ttl+
        (companion?'; SameSite=None; Secure; Partitioned':'; SameSite=Strict')+
        (!companion && (process.env.NODE_ENV==='production'||req.socket.encrypted||req.headers['x-forwarded-proto']==='https')?'; Secure':''))
      if (route === '/api/plan' && method === 'GET') {
        const row = token && read.get(key(token), Date.now())
        return send(200,{plan:row ? JSON.parse(row.plan) : null})
      }
      if (route === '/api/plan' && method === 'DELETE') {
        if (token) remove.run(key(token))
        cookie('',0)
        return send(200,{plan:null})
      }
      if (method !== (route === '/api/plan' ? 'PUT' : 'POST')) return send(405,{error:'Invalid method'})
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415,{error:'JSON required'})
      let bytes = 0
      const chunks = []
      for await (const chunk of req) {
        bytes += chunk.length
        if (bytes > 4096) return send(413,{error:'Body too large'})
        chunks.push(chunk)
      }
      let result
      try { result = calculate(JSON.parse(Buffer.concat(chunks).toString())) }
      catch { return send(400,{error:'Invalid plan'}) }
      if (method === 'PUT') {
        const id = token && read.get(key(token),Date.now()) ? token : randomBytes(32).toString('hex')
        const ttl = 30*86400
        write.run(key(id),JSON.stringify(result.plan),Date.now()+ttl*1000)
        cookie(id,ttl)
      }
      return send(200,result)
    } catch {
      if (!res.headersSent) send(500,{error:'Planner unavailable'})
    }
  })
  server.on('close',()=>{ clearInterval(cleanup); db.close() })
  return server
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000)
  createServer(process.env.DATA_DIR || join(__dirname,'data')).listen(port,'0.0.0.0',
    ()=>console.log('FutureYou listening on port '+port))
}
module.exports = {createServer}

