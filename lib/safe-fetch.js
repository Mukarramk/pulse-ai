const dns = require('node:dns').promises
const http = require('node:http')
const https = require('node:https')
const net = require('node:net')

const REDIRECTS = new Set([301, 302, 303, 307, 308])

function ipv4Number(address) {
  return address.split('.').reduce((n, part) => ((n << 8) | Number(part)) >>> 0, 0) >>> 0
}
function inV4Range(ip, base, mask) {
  const bits = mask === 0 ? 0 : (0xffffffff << (32 - mask)) >>> 0
  return (ipv4Number(ip) & bits) === (ipv4Number(base) & bits)
}
function isPublicAddress(address) {
  const family = net.isIP(address)
  if (family === 4) {
    const blocked = [
      ['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],
      ['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],
      ['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],
      ['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]
    ]
    return !blocked.some(([base,mask]) => inV4Range(address,base,mask))
  }
  if (family !== 6) return false
  const ip=address.toLowerCase().split('%')[0]
  const mapped=ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  if (mapped) return isPublicAddress(mapped[1])
  const hexMapped=ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/)
  if (hexMapped) {
    const a=parseInt(hexMapped[1],16),b=parseInt(hexMapped[2],16)
    return isPublicAddress([a>>8,a&255,b>>8,b&255].join('.'))
  }
  const halves=ip.split('::')
  const left=halves[0] ? halves[0].split(':').filter(Boolean) : []
  const right=halves.length>1 && halves[1] ? halves[1].split(':').filter(Boolean) : []
  const words=halves.length===2 ? left.concat(Array(Math.max(0,8-left.length-right.length)).fill('0'),right) : ip.split(':')
  const first=parseInt(words[0]||'0',16)
  const second=parseInt(words[1]||'0',16)
  if (first<0x2000 || first>0x3fff) return false
  if (first===0x2002 || first===0x3fff) return false
  if (first===0x2001 && (second<=0x07ff || second===0x0db8)) return false
  return true
}
function hostAllowed(hostname, allowHosts) {
  if (!Array.isArray(allowHosts) || !allowHosts.length) return true
  const host=hostname.toLowerCase().replace(/\.$/,'')
  return allowHosts.some(value=>{
    const allowed=String(value||'').toLowerCase().replace(/\.$/,'')
    return allowed && (host===allowed || host.endsWith('.'+allowed))
  })
}
async function resolvePublicAddress(hostname) {
  if (net.isIP(hostname)) {
    if (!isPublicAddress(hostname)) throw new Error('Blocked non-public destination address')
    return {address:hostname,family:net.isIP(hostname)}
  }
  const records=await dns.lookup(hostname,{all:true,verbatim:true})
  if (!records.length || records.some(record=>!isPublicAddress(record.address))) {
    throw new Error('Hostname resolved to a non-public or mixed destination')
  }
  return records[0]
}
function requestOnce(url,{timeoutMs,maxBytes,headers}) {
  return new Promise((resolve,reject)=>{
    const transport=url.protocol==='https:'?https:http
    let absoluteTimer
    let dnsTimedOut = false
    const dnsTimer=setTimeout(()=>{ dnsTimedOut = true; reject(new Error('DNS lookup timed out')) },Math.min(timeoutMs,3000))
    resolvePublicAddress(url.hostname).then(({address,family})=>{
      clearTimeout(dnsTimer)
      if (dnsTimedOut) return
      const req=transport.request(url,{
        method:'GET',headers,
        lookup:(_hostname,_options,callback)=>callback(null,address,family),
        servername:url.protocol==='https:'&&!net.isIP(url.hostname)?url.hostname:undefined
      },response=>{
        const chunks=[]
        let bytes=0
        const declared=Number(response.headers['content-length']||0)
        if(declared>maxBytes){clearTimeout(absoluteTimer);response.destroy();reject(new Error('Response exceeded byte limit'));return}
        response.on('data',chunk=>{
          bytes+=chunk.length
          if(bytes>maxBytes){response.destroy(new Error('Response exceeded byte limit'));return}
          chunks.push(chunk)
        })
        response.on('end',()=>{clearTimeout(absoluteTimer);resolve({status:response.statusCode||0,headers:response.headers,body:Buffer.concat(chunks).toString('utf8')})})
        response.on('error',error=>{clearTimeout(absoluteTimer);reject(error)})
      })
      absoluteTimer=setTimeout(()=>req.destroy(new Error('Request timed out')),timeoutMs)
      req.on('error',error=>{clearTimeout(absoluteTimer);reject(error)})
      req.end()
    }).catch(error=>{clearTimeout(dnsTimer);reject(error)})
  })
}
async function safeFetchTextWithRequest(input,options={},requester=requestOnce) {
  const timeoutMs=Math.max(250,Math.min(Number(options.timeoutMs)||5000,15000))
  const maxBytes=Math.max(1024,Math.min(Number(options.maxBytes)||1048576,8*1024*1024))
  const maxRedirects=Math.max(0,Math.min(Number(options.maxRedirects??3),5))
  const headers=options.headers||{}
  let target=new URL(input)
  for(let hop=0;hop<=maxRedirects;hop++){
    if(!['http:','https:'].includes(target.protocol)||target.username||target.password) throw new Error('Only credential-free HTTP(S) URLs are allowed')
    if(options.requireHttps && target.protocol !== 'https:') throw new Error('HTTPS is required for this destination')
    if(!hostAllowed(target.hostname,options.allowHosts)) throw new Error('Destination host is not on the configured allowlist')
    const response=await requester(target,{timeoutMs,maxBytes,headers})
    if(!REDIRECTS.has(response.status)){
      return {status:response.status,ok:response.status>=200&&response.status<300,headers:{get:name=>response.headers[String(name).toLowerCase()]||null},text:async()=>response.body}
    }
    const location=response.headers.location
    if(!location||hop===maxRedirects) throw new Error('Redirect limit exceeded')
    const nextTarget=new URL(location,target)
    if(options.requireHttps && nextTarget.protocol !== 'https:') throw new Error('HTTPS downgrade redirect is not allowed')
    target=nextTarget
  }
  throw new Error('Redirect limit exceeded')
}
async function safeFetchText(input,options={}) {
  return safeFetchTextWithRequest(input,options,requestOnce)
}
module.exports={safeFetchText,safeFetchTextWithRequest,isPublicAddress,hostAllowed}
