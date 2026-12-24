/* gestao — Service Worker v161
   Abre SEMPRE da cópia guardada no aparelho (na hora, com ou sem internet) e, por trás, pergunta ao site se mudou.
   A pergunta é só o cabeçalho (ETag, ~1 KB); o app inteiro só é baixado quando existe versão nova.
   Quem troca a tela para a versão nova é a página (checkUpdate), quando não há nada sendo digitado. */
const CACHE='guimas-gestao-shell-v158',PREFIX='guimas-gestao-shell-v',LIBS='guimas-gestao-libs-v1',D3='guimas-gestao-3d-v1',AN='guimas-gestao-anuncio-v1';
const RAIZ=new URL('./',self.registration.scope).pathname,INDEX=new URL('./index.html',self.registration.scope).href,INFO=new URL('./__versao',self.registration.scope).href;
const semW=e=>String(e||'').replace(/^W\//,'');
/* guarda o app novo só se veio inteiro e com número de versão */
async function guarda(r){if(!r||!r.ok)return 0;const etag=semW(r.headers.get('etag')),b=await r.text(),m=b.match(/APP_VER=(\d+)/);if(!m||!/<\/html>\s*$/i.test(b))return 0;
 const c=await caches.open(CACHE);await c.put(INDEX,new Response(b,{headers:{'content-type':'text/html; charset=utf-8'}}));await c.put(INFO,new Response(JSON.stringify({v:+m[1],etag})));return +m[1]}
async function info(){const c=await caches.open(CACHE),r=await c.match(INFO);try{return r?await r.json():null}catch(e){return null}}
let emCurso=null;
function confere(){return emCurso||(emCurso=(async()=>{const i=await info();
  if(i&&i.etag&&await temCopia()){const h=await fetch(INDEX,{method:'HEAD',cache:'no-store'});if(h.ok&&semW(h.headers.get('etag'))===i.etag)return i.v}
  const r=await fetch(INDEX+'?upd='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('http '+r.status);const v=await guarda(r);return v||(i&&i.v)||0})().finally(()=>{emCurso=null}))}
async function temCopia(){const c=await caches.open(CACHE);return !!(await c.match(INDEX))}
self.addEventListener('install',e=>e.waitUntil((async()=>{try{await guarda(await fetch(INDEX,{cache:'no-store'}))}catch(x){}await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(!e.data||e.data.t!=='confere'||!e.ports[0])return;const p=e.ports[0];e.waitUntil(confere().then(v=>p.postMessage({v}),()=>p.postMessage({erro:1})))});
async function doSite(req){const r=await fetch(req,{cache:'no-store'});try{if(r.ok)await guarda(r.clone())}catch(x){}return r}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
 /* bibliotecas do Firebase e do PDF: endereço com versão fixa, nunca muda; ficam guardadas para o app abrir e montar o contrato sem internet */
 if((u.origin==='https://www.gstatic.com'&&u.pathname.startsWith('/firebasejs/9.23.0/'))||(u.origin==='https://cdnjs.cloudflare.com'&&/^\/ajax\/libs\/(jspdf\/2\.5\.1|pdf\.js\/3\.11\.174)\//.test(u.pathname))){e.respondWith((async()=>{const c=await caches.open(LIBS),h=await c.match(u.href);if(h)return h;const r=await fetch(u.href,{mode:'cors',credentials:'omit'});if(r.ok)await c.put(u.href,r.clone());return r})());return}
 /* carro 3D: o endereço leva a versão, então a cópia guardada nunca fica velha. Entrou a nova, sai a antiga do mesmo arquivo. */
 /* anúncio: mesma regra; os leitores (.onnx) o próprio anúncio guarda */
 const an=u.pathname.startsWith(RAIZ+'anuncio/');if(an&&u.pathname.endsWith('.onnx'))return;
 if(u.origin===self.location.origin&&(an||u.pathname.startsWith(RAIZ+'3d/'))){e.respondWith((async()=>{const c=await caches.open(an?AN:D3),h=await c.match(u.href);if(h)return h;
   try{const r=await fetch(u.href);if(r.ok){await c.put(u.href,r.clone());for(const k of await c.keys())if(k.url!==u.href&&new URL(k.url).pathname===u.pathname)await c.delete(k)}return r}catch(x){const v=await c.match(u.href,{ignoreSearch:true});if(v)return v;throw x}})());return}
 if(u.origin!==self.location.origin||req.mode!=='navigate')return;
 if(u.pathname!==RAIZ&&u.pathname!==RAIZ+'index.html')return; /* multas/ e robo/ têm vida própria */
 const upd=+u.searchParams.get('_upd')||0,forca=upd&&Date.now()-upd<120000;
 e.respondWith((async()=>{const c=await caches.open(CACHE);
  if(!forca){const h=await c.match(INDEX);if(h){e.waitUntil(confere().catch(()=>0));return h}}
  try{return await doSite(req)}catch(x){const h=await c.match(INDEX);if(h)return h;throw x}})())});
