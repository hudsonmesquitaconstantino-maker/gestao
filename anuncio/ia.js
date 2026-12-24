/* Leitura da placa e recorte do carro: tudo roda no próprio aparelho, a foto não sai daqui. */
import * as ort from './ort.js';
var B=self.location.href.replace(/[^/]*$/,'');
ort.env.wasm.wasmPaths={wasm:B+'ort.wasm'};ort.env.wasm.numThreads=1;ort.env.logLevel='error';
var AZ='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_';
/* baixa direto para o guardado do aparelho, sem segurar cópias na memória */
async function arq(n){var c=null;try{caches.delete('guimas-anuncio-v1');c=await caches.open('guimas-anuncio-v2');var h=await c.match(B+n);if(h)return await h.arrayBuffer()}catch(e){c=null}
 var r=await fetch(B+n);if(!r.ok)throw new Error('Não consegui baixar o leitor. Confira a internet e tente de novo.');
 if(c&&r.body&&typeof TransformStream==='function'){var tot=+r.headers.get('content-length')||0,q=0,at=0;try{await c.put(B+n,new Response(r.body.pipeThrough(new TransformStream({transform:function(p,k){q+=p.length;if(q-at>1e6){at=q;postMessage({t:'baixa',n:n,q:q,tot:tot})}k.enqueue(p)}})),{headers:{'content-type':'application/octet-stream'}}));h=await c.match(B+n);if(h)return await h.arrayBuffer()}catch(e){}r=await fetch(B+n)}
 return await r.arrayBuffer()}
/* um leitor por vez na memória: abre, usa e solta */
var AT=null;
async function roda(n,t){if(!AT||AT.n!==n){await solta();var o={executionProviders:['wasm'],graphOptimizationLevel:'all',enableCpuMemArena:false,enableMemPattern:false},b;
 /* recorte: o desenho da rede vem separado dos pesos, e os pesos entram uma vez só na memória */
 if(n==='carro512.onnx'){o.graphOptimizationLevel='disabled';o.extra={session:{disable_prepacking:'1'}};o.externalData=[{path:n,data:new Uint8Array(await arq(n))}];b=new Uint8Array(await arq('mapa512.onnx'))}else b=new Uint8Array(await arq(n));
 AT={n:n,s:await ort.InferenceSession.create(b,o)};o=b=null}
 var s=AT.s,f={};f[s.inputNames[0]]=t;var r=await s.run(f);return r[s.outputNames[0]]}
async function solta(){if(AT){var s=AT.s;AT=null;try{await s.release()}catch(e){}}}
/* px: RGBA quadrado n×n */
function chw(px,n,fn){var o=new Float32Array(3*n*n),k=n*n;for(var i=0,j=0;i<k;i++,j+=4){o[i]=fn(px[j]);o[i+k]=fn(px[j+1]);o[i+2*k]=fn(px[j+2])}return new ort.Tensor('float32',o,[1,3,n,n])}
var OP={
 placa:async function(m){var r=await roda('placa.onnx',chw(m.px,512,function(v){return v/255})),o=[];for(var i=0;i<r.dims[0];i++){var d=r.data.subarray(i*7,i*7+7);o.push([d[1],d[2],d[3],d[4],d[6]])}return o},
 letras:async function(m){var o=[],k=64*128;var u=new Uint8Array(k*3);for(var i=0;i<k;i++){u[i*3]=m.px[i*4];u[i*3+1]=m.px[i*4+1];u[i*3+2]=m.px[i*4+2]}
  var r=await roda('letras.onnx',new ort.Tensor('uint8',u,[1,64,128,3])),t='';for(var p=0;p<10;p++){var b=0,bv=-1e9;for(var c=0;c<37;c++){var v=r.data[p*37+c];if(v>bv){bv=v;b=c}}t+=AZ[b]}return t.replace(/_/g,'')},
 recorte:async function(m){var px=m.px,mx=1;for(var i=0;i<px.length;i++)if(i%4<3&&px[i]>mx)mx=px[i];
  var r=await roda('carro512.onnx',chw(px,512,function(v){return v/mx-.5})),d=r.data,a=1e9,b=-1e9;for(i=0;i<d.length;i++){if(d[i]<a)a=d[i];if(d[i]>b)b=d[i]}
  var o=new Uint8Array(d.length),k=255/((b-a)||1);for(i=0;i<d.length;i++)o[i]=(d[i]-a)*k+.5;return o}
};
self.onmessage=async function(e){var m=e.data;try{var r=await OP[m.op](m);postMessage({id:m.id,r:r},r&&r.buffer?[r.buffer]:[])}catch(x){postMessage({id:m.id,erro:String(x&&x.message||x)})}};
