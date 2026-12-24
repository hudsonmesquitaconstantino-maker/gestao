/* Gerador de anúncio da Guimas Car: lê a foto, recorta o carro, cobre a placa e desenha o story em 4K.
   A foto é usada no tamanho original e nunca sai do aparelho. */
(function(G){'use strict';
var A=G.Anuncio||(G.Anuncio={}),BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'');
A.BASE=BASE;
/* ---------- conversa com o leitor (roda por trás, a tela não trava) ---------- */
var W=null,N=0,P={};A.aoBaixar=null;
function ia(op,o,tr){if(!W){W=new Worker(A.BASE+'ia.js'+(A.VER?'?v='+A.VER:''),{type:'module'});W.onmessage=function(e){var m=e.data;if(m.t==='baixa'){if(A.aoBaixar)A.aoBaixar(m);return}var p=P[m.id];delete P[m.id];if(p)m.erro?p[1](new Error(m.erro)):p[0](m.r)};
  W.onerror=function(e){for(var k in P)P[k][1](new Error(e.message||'O leitor parou'));P={};W=null}}
 return new Promise(function(s,f){var id=++N;P[id]=[s,f];o.op=op;o.id=id;W.postMessage(o,tr||[])})}
A.fecharIA=function(){if(W){W.terminate();W=null;var q=P;P={};for(var k in q)q[k][1](new Error('parou'))}};
function cv(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function c2(c,r){var x=c.getContext('2d',r?{willReadFrequently:true}:undefined);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';return x}
A.cv=cv;A.c2=c2;
function im(src){return new Promise(function(s,f){var i=new Image();i.onload=function(){s(i)};i.onerror=function(){f(new Error('Não consegui abrir essa foto'))};i.src=src})}
A.abre=function(b){if(b instanceof HTMLImageElement)return Promise.resolve(b);var u=typeof b==='string'?b:URL.createObjectURL(b);return im(u)};
/* a foto em pé, já girada. O Safari recorta o lugar errado quando pega um pedaço direto da foto deitada do iPhone,
   então primeiro ela vai inteira para uma tela própria (6 milhões de pontos bastam para o painel em 4K e poupam memória) */
A.normal=function(i,mx){if(i.getContext)return i;var w=i.naturalWidth,h=i.naturalHeight,s=Math.min(1,Math.sqrt((mx||6.4e6)/(w*h))),c=cv(w*s,h*s);c2(c).drawImage(i,0,0,c.width,c.height);c.naturalWidth=c.width;c.naturalHeight=c.height;c.arq=i.arq;return c};
/* pedaço da foto, reduzido em etapas para não perder nitidez */
function pedaco(img,sx,sy,sw,sh,w,h){w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));var c=cv(w,h),x=c2(c,true);
 if(sw/w<=2&&sh/h<=2){x.drawImage(img,sx,sy,sw,sh,0,0,w,h);return c}
 var tw=w,th=h;while(sw/tw>2||sh/th>2){tw=Math.min(tw*2,sw);th=Math.min(th*2,sh);if(tw*th>16e6)break}
 var t=cv(tw,th);c2(t).drawImage(img,sx,sy,sw,sh,0,0,t.width,t.height);
 while(t.width/w>2||t.height/h>2){var n=cv(Math.max(w,t.width/2),Math.max(h,t.height/2));c2(n).drawImage(t,0,0,n.width,n.height);t=n}
 x.drawImage(t,0,0,w,h);return c}
A.pedaco=pedaco;

/* ---------- máscara do carro ---------- */
function morf(b,w,h,r,cresce){var o=new Uint8Array(b.length),q=new Uint8Array(b.length),v=cresce?1:0,i,x,y,k;
 for(y=0;y<h;y++){k=-1e9;for(x=0;x<w;x++){i=y*w+x;if(b[i]===v)k=x;o[i]=x-k<=r?v:1-v}k=1e9;for(x=w-1;x>=0;x--){i=y*w+x;if(b[i]===v)k=x;if(k-x<=r)o[i]=v}}
 for(x=0;x<w;x++){k=-1e9;for(y=0;y<h;y++){i=y*w+x;if(o[i]===v)k=y;q[i]=y-k<=r?v:1-v}k=1e9;for(y=h-1;y>=0;y--){i=y*w+x;if(o[i]===v)k=y;if(k-y<=r)q[i]=v}}return q}
function ilha(b,w,h,v,todas){var L=new Int32Array(b.length),n=0,mx=0,qual=0,pil=new Int32Array(b.length),tam=[0],borda=[0];
 for(var s=0;s<b.length;s++){if(b[s]!==v||L[s])continue;n++;var t=0,p=0,bd=0;pil[p++]=s;L[s]=n;while(p){var i=pil[--p],x=i%w,y=(i/w)|0;t++;if(!x||!y||x===w-1||y===h-1)bd=1;
   if(x&&b[i-1]===v&&!L[i-1]){L[i-1]=n;pil[p++]=i-1}if(x<w-1&&b[i+1]===v&&!L[i+1]){L[i+1]=n;pil[p++]=i+1}if(y&&b[i-w]===v&&!L[i-w]){L[i-w]=n;pil[p++]=i-w}if(y<h-1&&b[i+w]===v&&!L[i+w]){L[i+w]=n;pil[p++]=i+w}}
  tam.push(t);borda.push(bd);if(t>mx){mx=t;qual=n}}
 return{L:L,qual:qual,borda:borda,tam:tam}}
/* poste, galho, muro ou fio atrás do carro às vezes vêm grudados no teto. O que sobe do carro e é estreito (menos de 16% da largura) sai,
   e o teto é refeito pela curva dos dois lados. Devolve o mapa do que foi cortado, ou null */
function poda(b,w,h){var bx=caixa(b,w,h,0);if(!bx)return null;var W=bx.x1-bx.x0,H=bx.y1-bx.y0,mn=Math.max(6,W*.16),x,y,T=new Int32Array(w).fill(-1),M=new Int32Array(w).fill(-1);
 for(y=bx.y0;y<bx.y1;y++){var o=y*w;for(x=bx.x0;x<bx.x1;x++){if(!b[o+x])continue;var a=x;while(x<bx.x1&&b[o+x])x++;for(var j=a;j<x;j++)if(M[j]<0)M[j]=y;if(x-a>=mn)for(j=a;j<x;j++)if(T[j]<0)T[j]=y}}
 var ti=1e9,L=-1,D=-1;for(x=bx.x0;x<bx.x1;x++)if(T[x]>=0){if(L<0)L=x;D=x;if(T[x]<ti)ti=T[x]}if(L<0)return null;
 var corpo=bx.y1-ti,tol=Math.max(2,corpo*.03),ruim=new Uint8Array(w),n=0;for(x=bx.x0;x<bx.x1;x++){if(M[x]<0)continue;var tx=T[x]>=0?T[x]:x<L?T[L]:x>D?T[D]:ti;if(M[x]<tx-tol){ruim[x]=1;n++}}if(!n)return null;
 var folga=Math.max(2,Math.round(W*.008)),r2=new Uint8Array(w);for(x=0;x<w;x++)if(ruim[x])for(j=Math.max(0,x-folga);j<=Math.min(w-1,x+folga);j++)r2[j]=1;
 var cut=new Uint8Array(b.length),q=0;for(x=bx.x0;x<bx.x1;x++){if(!r2[x])continue;var x0=x;while(x<bx.x1&&r2[x])x++;var x1=x-1,P=[],al=Math.max(8,W*.07),k;
  for(k=x0-1;k>=bx.x0&&k>x0-al;k--)if(!r2[k]&&T[k]>=0)P.push([k,M[k]]);var ne=P.length;for(k=x1+1;k<bx.x1&&k<x1+al;k++)if(!r2[k]&&T[k]>=0)P.push([k,M[k]]);var nd=P.length-ne,f=null;
  if(ne>3&&nd>3)f=curva(P,2);else if(P.length>3)f=curva(P,1);
  for(k=x0;k<=x1;k++){var y1;if(T[k]<0)y1=ruim[k]||ruim[Math.min(w-1,k+folga)]||ruim[Math.max(0,k-folga)]?h:-1;else{y1=T[k];if(f)y1=Math.min(T[k]+corpo*.10,Math.max(T[k],f(k)))}for(y=bx.y0;y<y1&&y<h;y++)if(b[y*w+k]){b[y*w+k]=0;cut[y*w+k]=1;q++}}}
 return q?{c:cut,n:q}:null}
/* curva de grau g que passa pelos pontos (mínimos quadrados) */
function curva(P,g){var m=0,i,j,k;P.forEach(function(p){m+=p[0]/P.length});var e=Math.max(1,Math.abs(P[0][0]-P[P.length-1][0])),N=g+1,A2=[];for(i=0;i<N;i++){A2[i]=new Array(N+1).fill(0)}P.forEach(function(p){var u=(p[0]-m)/e,v=[1,u,u*u];for(i=0;i<N;i++){for(j=0;j<N;j++)A2[i][j]+=v[i]*v[j];A2[i][N]+=v[i]*p[1]}});
 for(i=0;i<N;i++){var pv=i;for(j=i+1;j<N;j++)if(Math.abs(A2[j][i])>Math.abs(A2[pv][i]))pv=j;var t=A2[i];A2[i]=A2[pv];A2[pv]=t;if(Math.abs(A2[i][i])<1e-9)return null;for(j=0;j<N;j++)if(j!==i){var f=A2[j][i]/A2[i][i];for(k=i;k<=N;k++)A2[j][k]-=f*A2[i][k]}}
 var c=A2.map(function(l,i){return l[N]/l[i]});return function(x){var u=(x-m)/e;return c[0]+c[1]*u+(g>1?c[2]*u*u:0)}}
/* fica só com o carro, tapa buraco de roda e vidro, segura a borda suave */
function limpa(m,w,h){var n=w*h,b=new Uint8Array(n),i;for(i=0;i<n;i++)b[i]=m[i]>127?1:0;
 var a=ilha(b,w,h,1);for(i=0;i<n;i++)b[i]=a.L[i]===a.qual&&a.qual?1:0;
 var f=morf(morf(b,w,h,8,true),w,h,8,false);for(i=0;i<n;i++)if(f[i])b[i]=1;
 f=morf(morf(b,w,h,6,false),w,h,6,true);var fi=new Uint8Array(n);for(i=0;i<n;i++)fi[i]=b[i]&&!f[i]?1:0;var fl=ilha(fi,w,h,1);for(i=0;i<n;i++)if(fi[i]&&fl.tam[fl.L[i]]>70)b[i]=0;
 var z=ilha(b,w,h,0);for(i=0;i<n;i++)if(!b[i]&&!z.borda[z.L[i]])b[i]=1;
 var po=poda(b,w,h);if(po){a=ilha(b,w,h,1);for(i=0;i<n;i++)if(b[i]&&a.L[i]!==a.qual)b[i]=0}
 var d=morf(b,w,h,3,false),p=morf(b,w,h,3,true),o=new Uint8Array(n);for(i=0;i<n;i++)o[i]=d[i]?255:p[i]&&!(po&&po.c[i])?m[i]:0;o.podou=po?po.n:0;return o}
A._limpa=limpa;A._poda=poda;
function caixa(m,w,h,c){var x0=w,y0=h,x1=-1,y1=-1;for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(m[y*w+x]>c){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return x1<0?null:{x0:x0,y0:y0,x1:x1+1,y1:y1+1}}
function borra(a,w,h,r){var b=new Float32Array(a.length),k=1/(2*r+1),x,y,s;for(y=0;y<h;y++){s=0;var o=y*w;for(x=-r;x<=r;x++)s+=a[o+Math.min(w-1,Math.max(0,x))];for(x=0;x<w;x++){b[o+x]=s*k;s+=a[o+Math.min(w-1,x+r+1)]-a[o+Math.max(0,x-r)]}}
 var c=new Float32Array(a.length),l=new Float32Array(w);for(x=0;x<w;x++)l[x]=0;for(y=-r;y<=r;y++){o=Math.min(h-1,Math.max(0,y))*w;for(x=0;x<w;x++)l[x]+=b[o+x]}
 for(y=0;y<h;y++){o=y*w;var e=Math.min(h-1,y+r+1)*w,t=Math.max(0,y-r)*w;for(x=0;x<w;x++){c[o+x]=l[x]*k;l[x]+=b[e+x]-b[t+x]}}return c}
function aumenta(m,w,h,W2,H2){var c=cv(w,h),x=c2(c),d=x.createImageData(w,h),i;for(i=0;i<m.length;i++){d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=m[i];d.data[i*4+3]=255}x.putImageData(d,0,0);
 var g=cv(W2,H2),y=c2(g,true);y.drawImage(c,0,0,W2,H2);var q=y.getImageData(0,0,W2,H2).data,o=new Uint8Array(W2*H2);for(i=0;i<o.length;i++)o[i]=q[i*4];return o}

/* ---------- placa ---------- */
function grad(c){var w=c.width,h=c.height,d=c2(c,true).getImageData(0,0,w,h).data,l=new Float32Array(w*h),i;for(i=0;i<l.length;i++)l[i]=.3*d[i*4]+.5*d[i*4+1]+.2*d[i*4+2];l=borra(l,w,h,1);
 var gx=new Float32Array(w*h),gy=new Float32Array(w*h);for(var y=1;y<h-1;y++)for(var x=1;x<w-1;x++){i=y*w+x;gx[i]=l[i+1]-l[i-1];gy[i]=l[i+w]-l[i-w]}return{w:w,h:h,gx:gx,gy:gy,l:l}}
function forca(g,a,b){var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,n=Math.max(12,Math.round(L/2)),s=0;for(var k=0;k<=n;k++){var t=.05+.9*k/n,x=Math.round(a[0]+dx*t),y=Math.round(a[1]+dy*t);if(x<1||y<1||x>=g.w-1||y>=g.h-1)continue;var i=y*g.w+x;s+=Math.min(60,Math.abs(g.gx[i]*nx+g.gy[i]*ny))}return s/(n+1)}
/* placa Mercosul: a faixa azul diz onde é o topo, as pontas e a altura (30 de 130 mm). Dela saem os 4 cantos, mesmo com a placa bem torta */
function pelaFaixa(img,cx){var bw=cx[2]-cx[0],bh=cx[3]-cx[1],mx=bw*.34,my=Math.max(bh*.7,bw*.16),sx=cx[0]-mx,sy=cx[1]-my,sw=bw+2*mx,sh=bh+2*my,z=480/sw,W=480,H=Math.round(sh*z),c=pedaco(img,sx,sy,sw,sh,W,H),D=c2(c,true).getImageData(0,0,W,H).data,g=grad(c),b=new Uint8Array(W*H),i,x,y;
 for(i=0;i<b.length;i++){var r=D[i*4],v=D[i*4+1],a=D[i*4+2];b[i]=a>26&&a>v*1.12&&a>r*1.3&&a-Math.min(r,v)>a*.4?1:0}
 b=morf(morf(b,W,H,3,true),W,H,3,false);var L=ilha(b,W,H,1),n=L.tam.length-1,mel=null,k;if(!n)return null;var cxs=[];for(k=0;k<=n;k++)cxs.push([W,H,-1,-1]);for(y=0;y<H;y++)for(x=0;x<W;x++){k=L.L[y*W+x];if(!k)continue;var q=cxs[k];if(x<q[0])q[0]=x;if(x>q[2])q[2]=x;if(y<q[1])q[1]=y;if(y>q[3])q[3]=y}
 for(k=1;k<=n;k++){var w=cxs[k][2]-cxs[k][0]+1,ar=L.tam[k],alt=ar/w;if(w<bw*z*.5||alt<4||alt>w*.42)continue;var Q=cxs[k],ym=(Q[1]+Q[3])/2,cen=((Q[0]+Q[2])/2-W/2)/W;if(ym<(my-bh*.55)*z||ym>(my+bh*.62)*z||Math.abs(cen)>.2)continue;
  /* embaixo da faixa tem de vir o claro da placa, com as letras escuras */
  var cl=0,az=0,nc=0;for(x=Q[0]+4;x<Q[2]-4;x+=3){var yb=-1;for(y=Q[3];y>=Q[1];y--)if(L.L[y*W+x]===k){yb=y;break}if(yb<0)continue;var m=0;for(var d=2;d<alt*1.4&&yb+d<H;d+=2)m=Math.max(m,g.l[(yb+d)*W+x]);cl+=m;az+=g.l[Math.max(0,Math.round(yb-alt*.5))*W+x];nc++}
  if(!nc||cl/nc<az/nc*1.55+8)continue;var no=w*alt/(Q[3]-Q[1]+1)*(1-Math.abs(cen));if(!mel||no>mel.no)mel={k:k,no:no,q:Q}}if(!mel)return null;
 var T=[],B=[],q=mel.q;for(x=q[0];x<=q[2];x++){var a0=-1,a1=-1;for(y=q[1];y<=q[3];y++)if(L.L[y*W+x]===mel.k){if(a0<0)a0=y;a1=y}if(a0>=0){T.push([x,a0]);B.push([x,a1+1])}}
 var bom=T.map(function(p,i){var yb=B[i][1],e=yb-p[1],m=0;for(var d=2;d<e*1.5&&yb+d<H;d+=2)m=Math.max(m,g.l[(yb+d)*W+p[0]]);var z0=g.l[Math.min(H-1,Math.round((p[1]+yb)/2))*W+p[0]];return[e,m>z0*1.4+6]}),me=bom.map(function(v){return v[0]}).sort(function(a,b){return a-b})[bom.length>>1];bom=bom.map(function(v){return v[1]&&v[0]>me*.55&&v[0]<me*1.6});
 var ia=0,ib=bom.length-1,cheio=function(i,d){for(var j=0,n=0;j<14;j++)if(bom[i+j*d])n++;return n>=11};while(ia<ib-60&&!cheio(ia,1))ia++;while(ib>ia+60&&!cheio(ib,-1))ib--;while(ia<ib&&!bom[ia])ia++;while(ib>ia&&!bom[ib])ib--;/* perto da ponta fica a bandeira verde: só apara se a sobra for grande */if(ia<bom.length*.13)ia=0;if(ib>bom.length*.86)ib=bom.length-1;T=T.slice(ia,ib+1);B=B.slice(ia,ib+1);if(T.length<bw*z*.5)return null;q=[T[0][0],q[1],T[T.length-1][0],q[3]];
 function reta(P){var u=P.slice(Math.round(P.length*.06),Math.round(P.length*.94)),m=0,h=0;for(var it=0;it<7;it++){var n=u.length,X=0,Y=0,XX=0,XY=0;u.forEach(function(p){X+=p[0];Y+=p[1];XX+=p[0]*p[0];XY+=p[0]*p[1]});m=(n*XY-X*Y)/((n*XX-X*X)||1);h=(Y-m*X)/n;var e=u.map(function(p){return Math.abs(p[1]-m*p[0]-h)}).sort(function(a,b){return a-b}),lim=Math.max(1.2,e[Math.floor(e.length*.7)]*1.2),o=u.filter(function(p){return Math.abs(p[1]-m*p[0]-h)<=lim});if(o.length<P.length*.3||o.length===u.length)break;u=o}return[m,h]}
 var t=reta(T),f=reta(B),Y=function(l,x){return l[0]*x+l[1]},xl=q[0],xr=q[2]+1,hl=Y(f,xl)-Y(t,xl),hr=Y(f,xr)-Y(t,xr),hm=(hl+hr)/2;if(hm<3)return null;var ra=Math.min(1.35,Math.max(.74,hl/(hr||1)));hl=hm*2*ra/(1+ra);hr=hm*2/(1+ra);
 var AL=hl*4.33,AR=hr*4.33,best=null,mt=(t[0]+f[0])/2;
 /* lados e base: o contorno mais forte perto do tamanho que a faixa promete */
 for(var e=-.5;e<=.501;e+=.05)for(var hh=.78;hh<=1.26;hh+=.06){var l0=null,r0=null;for(var d=-7;d<=7;d+=2){var a=[xl+d,Y(t,xl+d)],b1=[a[0]+e*AL*hh,a[1]+AL*hh],s1=forca(g,a,b1)-.6*Math.abs(d);if(!l0||s1>l0[0])l0=[s1,a,b1];a=[xr+d,Y(t,xr+d)];b1=[a[0]+e*AR*hh,a[1]+AR*hh];s1=forca(g,a,b1)-.6*Math.abs(d);if(!r0||s1>r0[0])r0=[s1,a,b1]}
   var s=l0[0]+r0[0]+1.3*forca(g,l0[2],r0[2])-26*Math.abs(hh-1)-4*Math.abs(e);if(!best||s>best.s)best={s:s,q:[l0[1],r0[1],r0[2],l0[2]],l:l0,r:r0}}
 q=best.q;function nota(){var h1=q[3][1]-q[0][1],h2=q[2][1]-q[1][1];return forca(g,q[0],q[3])+forca(g,q[1],q[2])+1.3*forca(g,q[3],q[2])+.5*forca(g,q[0],q[1])-22*(Math.abs(h1/AL-1)+Math.abs(h2/AR-1))-60*Math.abs((q[2][1]-q[3][1])/(q[2][0]-q[3][0])-mt)-1.6*(Math.abs(q[0][1]-Y(t,q[0][0]))+Math.abs(q[1][1]-Y(t,q[1][0])))}
 var s0=nota();[4,2,1].forEach(function(p){for(var r=0;r<12;r++){var m=false;for(var i=0;i<4;i++)for(var j=0;j<4;j++){var dx=[p,-p,0,0][j],dy=[0,0,p,-p][j];q[i][0]+=dx;q[i][1]+=dy;var n=nota();if(n>s0+1e-3){s0=n;m=true}else{q[i][0]-=dx;q[i][1]-=dy}}if(!m)break}});
 return q.map(function(p){return[sx+p[0]/z,sy+p[1]/z]})}
/* acha os 4 cantos da placa a partir da caixa do leitor */
function cantos(img,cx){var pf=pelaFaixa(img,cx);if(pf)return pf;var bw=cx[2]-cx[0],bh=cx[3]-cx[1],mx=bw*.22,my=bh*.3,sx=cx[0]-mx,sy=cx[1]-my,sw=bw+2*mx,sh=bh+2*my,z=420/sw,c=pedaco(img,sx,sy,sw,sh,420,sh*z),g=grad(c),D=c2(c,true).getImageData(0,0,c.width,c.height).data;
 /* faixa azul do Mercosul: se sobrou azul para fora da linha de cima, a linha está baixa demais */
 function azulFora(q){var n=0,k,h1=(q[3][1]-q[0][1]+q[2][1]-q[1][1])/2;for(k=1;k<20;k++){var t=k/20,x=Math.round(q[0][0]+(q[1][0]-q[0][0])*t),y=Math.round(q[0][1]+(q[1][1]-q[0][1])*t-h1*.11);if(x<0||y<0||x>=c.width||y>=c.height)continue;var i=(y*c.width+x)*4;if(D[i+2]>50&&D[i+2]>D[i]*1.4&&D[i+2]>D[i+1]*1.12)n++}return n/19}
 var B=[mx*z,my*z,(mx+bw)*z,(my+bh)*z],w=B[2]-B[0],h=B[3]-B[1],best=null,q,s;
 function nota(q){var f=forca(g,q[0],q[1])+forca(g,q[3],q[2])+.7*forca(g,q[0],q[3])+.7*forca(g,q[1],q[2]);
  var x0=Math.min(q[0][0],q[3][0]),x1=Math.max(q[1][0],q[2][0]),y0=Math.min(q[0][1],q[1][1]),y1=Math.max(q[2][1],q[3][1]),e=Math.abs(x0-B[0])/w+Math.abs(x1-B[2])/w+Math.abs(y0-B[1])/h+Math.abs(y1-B[3])/h;
  var h1=q[3][1]-q[0][1],h2=q[2][1]-q[1][1],lt=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]);if(h1<8||h2<8||lt<20)return-1e9;var rz=lt/((h1+h2)/2),pr=rz>3.15?(rz-3.15)*2:rz<1.5?1.5-rz:0,tp=(q[1][1]-q[0][1])/(q[1][0]-q[0][0]),bt=(q[2][1]-q[3][1])/(q[2][0]-q[3][0]);
  return f-26*azulFora(q)-38*e-20*pr-30*Math.abs(tp-bt)-14*Math.abs(Math.log(h1/h2))}
 var mx0=(B[0]+B[2])/2,my0=(B[1]+B[3])/2,cand=[];for(var mm=-.42;mm<=.421;mm+=.035){var F=[],ys=[];for(var y=my0-h*.72;y<=my0+h*.72;y+=2){ys.push(y);F.push(forca(g,[B[0]+w*.06,y+mm*(B[0]+w*.06-mx0)],[B[2]-w*.06,y+mm*(B[2]-w*.06-mx0)]))}
  for(var a=0;a<ys.length;a++)for(var b=a+4;b<ys.length;b++){var al=ys[b]-ys[a];if(al<w*.17||al>w*.62)continue;var no=F[a]+F[b]-34*Math.abs(al+Math.abs(mm)*w-h)/h-8*Math.abs((ys[a]+ys[b])/2-my0)/h;cand.push([no,mm,ys[a],ys[b]])}}
 cand.sort(function(a,b){return b[0]-a[0]});cand.slice(0,40).forEach(function(k){var tp=function(x){return k[2]+k[1]*(x-mx0)},bs=function(x){return k[3]+k[1]*(x-mx0)};for(var e=-.36;e<=.361;e+=.09){var al=k[3]-k[2];[-5,0,5].forEach(function(dl){[-5,0,5].forEach(function(dr){var x0=B[0]+Math.max(0,-e*al)+dl,x1=B[2]-Math.max(0,e*al)+dr;q=[[x0,tp(x0)],[x1,tp(x1)],[x1+e*al,bs(x1+e*al)],[x0+e*al,bs(x0+e*al)]];s=nota(q);if(!best||s>best.s)best={s:s,q:q}})})}});
 q=best.q.map(function(p){return p.slice()});s=best.s;
 [9,5,3,2,1].forEach(function(p){for(var r=0;r<14;r++){var m=false;var mv=[];for(var i=0;i<4;i++)mv.push([[i,1,0]],[[i,-1,0]],[[i,0,1]],[[i,0,-1]]);[[0,1],[3,2],[0,3],[1,2]].forEach(function(e){mv.push([[e[0],0,1],[e[1],0,1]],[[e[0],0,-1],[e[1],0,-1]],[[e[0],1,0],[e[1],1,0]],[[e[0],-1,0],[e[1],-1,0]])});
   mv.forEach(function(l){l.forEach(function(d){q[d[0]][0]+=d[1]*p;q[d[0]][1]+=d[2]*p});var n=nota(q);if(n>s+1e-3){s=n;m=true}else l.forEach(function(d){q[d[0]][0]-=d[1]*p;q[d[0]][1]-=d[2]*p})});if(!m)break}});
 return q.map(function(p){return[sx+p[0]/z,sy+p[1]/z]})}
A.cantos=cantos;
var PL=null;
/* a placa de cortesia, desenhada nítida em qualquer tamanho */
function placaArte(){if(PL)return PL;var w=1200,h=390,c=cv(w,h),x=c2(c);function rr(a,b,l,t,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+l,b,a+l,b+t,r);x.arcTo(a+l,b+t,a,b+t,r);x.arcTo(a,b+t,a,b,r);x.arcTo(a,b,a+l,b,r);x.closePath()}
 rr(0,0,w,h,34);x.fillStyle='#0b1630';x.fill();rr(9,9,w-18,h-18,27);x.fillStyle='#f7f8fa';x.fill();x.save();rr(9,9,w-18,h-18,27);x.clip();x.fillStyle='#12265c';x.fillRect(0,0,w,94);x.restore();
 x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle='#fff';x.font="700 58px 'GC Condensada'";esp(x,'BRASIL',w/2,72,8,'center');
 x.fillStyle='#12265c';x.font="700 236px 'GC Condensada'";var t='GUIMAS CAR',l=x.measureText(t).width,al=1090;x.save();x.translate(w/2,284);x.scale(al/l,1);x.fillText(t,0,0);x.restore();
 x.font="700 44px 'GC Condensada'";esp(x,'LOCAÇÃO E GESTÃO DE FROTAS',w/2,345,5,'center');x.fillRect(60,328,170,5);x.fillRect(w-230,328,170,5);
 [[58,50],[w-58,50]].forEach(function(p){x.beginPath();x.arc(p[0],p[1],15,0,7);x.fillStyle='#aeb6c4';x.fill();x.beginPath();x.arc(p[0],p[1],15,0,7);x.lineWidth=3;x.strokeStyle='#0a1530';x.stroke();x.beginPath();x.moveTo(p[0]-8,p[1]+4);x.lineTo(p[0]+8,p[1]-4);x.stroke()});
 var m=cv(600,195);c2(m).drawImage(c,0,0,600,195);return PL=[c,m]}
A.placaArte=placaArte;
function esp(x,t,px,py,e,al){var l=0,i;for(i=0;i<t.length;i++)l+=x.measureText(t[i]).width+(i?e:0);var q=al==='center'?px-l/2:al==='right'?px-l:px,g=x.textAlign;x.textAlign='left';for(i=0;i<t.length;i++){x.fillText(t[i],q,py);q+=x.measureText(t[i]).width+e}x.textAlign=g;return l}
/* matriz que leva o ponto da foto para dentro da placa */
function homo(q,w,h){var s=[[0,0],[w,0],[w,h],[0,h]],M=[],i,j,k;for(i=0;i<4;i++){var x=q[i][0],y=q[i][1],u=s[i][0],v=s[i][1];M.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])}
 for(i=0;i<8;i++){var p=i;for(j=i+1;j<8;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;var t=M[i];M[i]=M[p];M[p]=t;for(j=0;j<8;j++)if(j!==i){var f=M[j][i]/M[i][i];for(k=i;k<9;k++)M[j][k]-=f*M[i][k]}}
 return M.map(function(r,i){return r[8]/r[i]})}
function cresce(q,f){var cx=0,cy=0;q.forEach(function(p){cx+=p[0]/4;cy+=p[1]/4});return q.map(function(p){return[cx+(p[0]-cx)*f,cy+(p[1]-cy)*f]})}
/* cola a placa de cortesia por cima da real, na mesma inclinação e com a luz da foto */
function cobre(c,q0){var q=cresce(q0,1.085),x0=1e9,y0=1e9,x1=0,y1=0;q.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});x0=Math.max(0,Math.floor(x0)-2);y0=Math.max(0,Math.floor(y0)-2);x1=Math.min(c.width,Math.ceil(x1)+2);y1=Math.min(c.height,Math.ceil(y1)+2);
 var w=x1-x0,h=y1-y0;if(w<4||h<4)return;var ctx=c2(c,true),D=ctx.getImageData(x0,y0,w,h),d=D.data,art=placaArte()[w>620?0:1],aw=art.width,ah=art.height,S=c2(art,true).getImageData(0,0,aw,ah).data,H=homo(q,aw,ah);
 var hi=[],i,j;var Hq=homo(q0,1,1);for(j=0;j<h;j+=2)for(i=0;i<w;i+=2){var X=i+x0,Y=j+y0,z=Hq[6]*X+Hq[7]*Y+1,u=(Hq[0]*X+Hq[1]*Y+Hq[2])/z,v=(Hq[3]*X+Hq[4]*Y+Hq[5])/z;if(u>.04&&u<.96&&v>.32&&v<.94){var k=(j*w+i)*4;hi.push([d[k]+d[k+1]+d[k+2],d[k],d[k+1],d[k+2]])}}
 var L=[1,1,1];if(hi.length>30){hi.sort(function(a,b){return b[0]-a[0]});var n=Math.max(8,hi.length*.3|0),s=[0,0,0];for(i=0;i<n;i++){s[0]+=hi[i][1];s[1]+=hi[i][2];s[2]+=hi[i][3]}var md=(s[0]+s[1]+s[2])/3/n;L=s.map(function(t){var c=t/n/247;return Math.min(1,Math.max(.74,c*.8+md/247*.2))})}
 var N=4;for(j=0;j<h;j++)for(i=0;i<w;i++){var r=0,g=0,b=0,a=0;for(var m=0;m<N*N;m++){X=i+x0+((m%N)+.5)/N;Y=j+y0+((m/N|0)+.5)/N;z=H[6]*X+H[7]*Y+1;u=(H[0]*X+H[1]*Y+H[2])/z;v=(H[3]*X+H[4]*Y+H[5])/z;if(u<0||v<0||u>=aw||v>=ah)continue;k=((v|0)*aw+(u|0))*4;var al=S[k+3]/255;r+=S[k]*al;g+=S[k+1]*al;b+=S[k+2]*al;a+=al}
  if(!a)continue;k=(j*w+i)*4;a/=N*N;r/=N*N;g/=N*N;b/=N*N;d[k]=d[k]*(1-a)+r*L[0];d[k+1]=d[k+1]*(1-a)+g*L[1];d[k+2]=d[k+2]*(1-a)+b*L[2];d[k+3]=Math.max(d[k+3],a*255)}
 ctx.putImageData(D,x0,y0)}
A.cobre=cobre;

/* ---------- da foto ao carro recortado ---------- */
var LARG=2092; /* largura do carro no story 4K */
A.fontes=function(){if(A._f)return A._f;var l=[["GC Condensada",'bc700.woff2',{weight:'700'}],["GC Condensada",'bc800i.woff2',{weight:'800',style:'italic'}]].map(function(f){var k=new FontFace(f[0],'url('+BASE+f[1]+')',f[2]);return k.load().then(function(x){document.fonts.add(x)})});
 l.push.apply(l,['logo-azul','logo-cor','logo-branca'].map(function(n){return im(BASE+n+'.png').then(function(i){A['_'+n]=i})}));return A._f=Promise.all(l)};
A.lerPlacas=async function(img,r){r=r||[0,0,img.naturalWidth,img.naturalHeight];var sw=r[2]-r[0],sh=r[3]-r[1],k=512/Math.max(sw,sh),p=pedaco(img,r[0],r[1],sw,sh,sw*k,sh*k),c=cv(512,512),x=c2(c,true),ox=(512-p.width)/2|0,oy=(512-p.height)/2|0;x.fillStyle='rgb(114,114,114)';x.fillRect(0,0,512,512);x.drawImage(p,ox,oy);
 var d=x.getImageData(0,0,512,512).data,o=await ia('placa',{px:d},[d.buffer]);o=o.filter(function(b){return b[4]>.3}).map(function(b){return{cx:[r[0]+(b[0]-ox)/k,r[1]+(b[1]-oy)/k,r[0]+(b[2]-ox)/k,r[1]+(b[3]-oy)/k],conf:b[4]}});
 for(var i=0;i<o.length;i++){var q=o[i].cx,mx=(q[2]-q[0])*.02,my=(q[3]-q[1])*.02,l=pedaco(img,q[0]-mx,q[1]-my,q[2]-q[0]+2*mx,q[3]-q[1]+2*my,128,64),e=c2(l,true).getImageData(0,0,128,64).data;o[i].txt=await ia('letras',{px:e},[e.buffer])}
 return o.sort(function(a,b){return b.conf*(b.cx[2]-b.cx[0])-a.conf*(a.cx[2]-a.cx[0])})};
/* o leitor olha 512×512; três olhares (foto toda, carro de perto e carro de perto espelhado) dão um contorno melhor que um só */
var Q=512;
async function olha(p,r,esp){var c=pedaco(p,r[0],r[1],r[2]-r[0],r[3]-r[1],Q,Q);if(esp){var e=cv(Q,Q),x=c2(e,true);x.translate(Q,0);x.scale(-1,1);x.drawImage(c,0,0);c=e}var d=c2(c,true).getImageData(0,0,Q,Q).data;return ia('recorte',{px:d},[d.buffer])}
/* soma a máscara m (que cobre r) numa grade w×h que cobre R */
function junta(ac,m,r,R,w,h,esp){var sx=(R[2]-R[0])/w,sy=(R[3]-R[1])/h,kx=Q/(r[2]-r[0]),ky=Q/(r[3]-r[1]);for(var y=0;y<h;y++){var v=(R[1]+(y+.5)*sy-r[1])*ky-.5;if(v<-.5||v>Q-.5)continue;v=Math.min(Q-1,Math.max(0,v));var y0=v|0,y1=Math.min(Q-1,y0+1),fy=v-y0;for(var x=0;x<w;x++){var u=(R[0]+(x+.5)*sx-r[0])*kx-.5;if(u<-.5||u>Q-.5)continue;u=Math.min(Q-1,Math.max(0,u));if(esp)u=Q-1-u;var x0=u|0,x1=Math.min(Q-1,x0+1),fx=u-x0;
   ac[y*w+x]+=(m[y0*Q+x0]*(1-fx)+m[y0*Q+x1]*fx)*(1-fy)+(m[y1*Q+x0]*(1-fx)+m[y1*Q+x1]*fx)*fy}}}
/* a foto original entra só no fim, já no tamanho e no lugar certos */
A.revela=async function(f,o){var i=await A.abre(f),c=cv((o.R[2]-o.R[0])*o.k,(o.R[3]-o.R[1])*o.k);c2(c,true).drawImage(i,-o.R[0]*o.k,-o.R[1]*o.k,i.naturalWidth*o.k,i.naturalHeight*o.k);if(typeof f!=='string'){URL.revokeObjectURL(i.src);i.src=''}return c};
/* versão pequena para os leitores: 3 milhões de pontos */
A.pequena=async function(f){var i=await A.abre(f),c=A.normal(i,3.1e6);c.W=i.naturalWidth;c.H=i.naturalHeight;if(typeof f!=='string'){URL.revokeObjectURL(i.src);i.src=''}return c};
/* 1ª parte: onde está o carro, o contorno e os cantos da placa. Só usa a versão pequena; o resultado cabe em 1 MB e pode ser guardado */
var GW=1024,GH=1024;
A.acha=async function(p,pls,op){op=op||{};var passo=op.passo||function(){},w=p.width,h=p.height,z=p.W/w,i;
 var m=cv(64,64),mx=c2(m,true);mx.drawImage(p,0,0,64,64);var a=mx.getImageData(0,0,64,64).data,vaz=0;for(i=3;i<a.length;i+=4)if(a[i]<8)vaz++;
 var o={pronto:vaz>200},b,m1,md=null;if(!o.pronto)passo('carro');
 if(o.pronto){var pd=c2(p,true).getImageData(0,0,w,h).data,al=new Uint8Array(w*h);for(i=0;i<al.length;i++)al[i]=pd[i*4+3];b=caixa(al,w,h,60);if(!b)throw new Error('Essa imagem está vazia');b=[b.x0,b.y0,b.x1,b.y1]}
 else{m1=await olha(p,[0,0,w,h]);b=caixa(limpa(m1,Q,Q),Q,Q,127);if(!b)throw new Error('Não achei o carro nessa foto');b=[b.x0*w/Q,b.y0*h/Q,b.x1*w/Q,b.y1*h/Q]}
 var lw=b[2]-b[0],lh=b[3]-b[1],cor=function(px,py){return[Math.max(0,b[0]-lw*px),Math.max(0,b[1]-lh*py),Math.min(w,b[2]+lw*px),Math.min(h,b[3]+lh*py)].map(Math.round)},R=cor(.06,.08);
 if(!o.pronto){passo('perto');var ac=new Float32Array(GW*GH),nv=1;junta(ac,m1,[0,0,w,h],R,GW,GH);m1=await olha(p,R);if(op.leve){ac.fill(0);nv=0}junta(ac,m1,R,R,GW,GH);nv++;if(!op.leve){var r3=cor(.06,.30);m1=await olha(p,r3,true);junta(ac,m1,r3,R,GW,GH,true);nv++}
  md=new Uint8Array(GW*GH);for(i=0;i<md.length;i++)md[i]=ac[i]/nv+.5;ac=m1=null;md=limpa(md,GW,GH)}
 A.fecharIA();var serve=function(q){var x=(q.cx[0]+q.cx[2])/2,y=(q.cx[1]+q.cx[3])/2;return x>b[0]&&x<b[2]&&y>b[1]+lh*.25&&y<b[3]&&(q.cx[2]-q.cx[0])>lw*.05&&(q.txt.length>4||q.conf>.6)},pk=pls.filter(serve);if(!pk.length){pk=(await A.lerPlacas(p,R)).filter(serve);A.fecharIA()}
 o.placas=pk;o.txt=pk[0]?pk[0].txt:'';o.q=pk[0]?cantos(p,pk[0].cx).map(function(q){return[q[0]*z,q[1]*z]}):null;
 o.R=R.map(function(v){return Math.round(v*z)});o.R[2]=Math.min(p.W,o.R[2]);o.R[3]=Math.min(p.H,o.R[3]);var RW=o.R[2]-o.R[0],RH=o.R[3]-o.R[1];o.k=Math.min(LARG/(lw*z),1800/RH,2600/RW);o.nitido=1/o.k;o.md=md;return o};
/* 2ª parte: a foto original entra só aqui, já no tamanho e no lugar certos */
A.monta=async function(f,st,md){var o={R:st.R,k:st.k,q:st.q,pronto:st.pronto,nitido:st.nitido,placas:st.placas||[],semPlaca:!!st.semPlaca,mexeu:st.mexeu||0},i;o.foto=await A.revela(f,o);var W2=o.foto.width,H2=o.foto.height;
 if(o.pronto){var fd=c2(o.foto,true).getImageData(0,0,W2,H2).data;o.m=new Uint8Array(W2*H2);for(i=0;i<o.m.length;i++)o.m[i]=fd[i*4+3]}else o.m=aumenta(md,GW,GH,W2,H2);
 A.acaba(o);return o};
/* carro já recortado que veio com poste ou galho grudado (ou que a pessoa limpou no dedo): acha de novo o tamanho certo, para o carro ficar grande.
   mk: contorno guardado; g: {R,k}. Devolve o recorte novo, ou null se não há o que mudar */
A.enxuga=function(mk,g,podar){var c=cv(GW,GH),x=c2(c,true),i;x.drawImage(mk,0,0,GW,GH);var d=x.getImageData(0,0,GW,GH).data,m=new Uint8Array(GW*GH);for(i=0;i<m.length;i++)m[i]=d[i*4];
 var a=caixa(m,GW,GH,127);if(!a)return null;var l=podar?limpa(m,GW,GH):m;if(podar&&!l.podou)return null;var b=caixa(l,GW,GH,127);if(!b||(!podar&&(b.y1-b.y0)>GH*.78))return null;
 var fx=(g.R[2]-g.R[0])/GW,fy=(g.R[3]-g.R[1])/GH,X0=g.R[0]+b.x0*fx,X1=g.R[0]+b.x1*fx,Y0=g.R[1]+b.y0*fy,Y1=g.R[1]+b.y1*fy,lw=X1-X0,lh=Y1-Y0,R=[Math.max(g.R[0],X0-lw*.06),Math.max(g.R[1],Y0-lh*.08),Math.min(g.R[2],X1+lw*.06),Math.min(g.R[3],Y1+lh*.08)].map(Math.round),RW=R[2]-R[0],RH=R[3]-R[1],k=Math.min(LARG/lw,1800/RH,2600/RW);
 var D=x.createImageData(GW,GH);for(i=0;i<l.length;i++){D.data[i*4]=D.data[i*4+1]=D.data[i*4+2]=l[i];D.data[i*4+3]=255}x.putImageData(D,0,0);var e=cv(GW,GH),y=c2(e,true);y.fillRect(0,0,GW,GH);y.drawImage(c,(R[0]-g.R[0])/fx,(R[1]-g.R[1])/fy,RW/fx,RH/fy,0,0,GW,GH);var q=y.getImageData(0,0,GW,GH).data,md=new Uint8Array(GW*GH);for(i=0;i<md.length;i++)md[i]=q[i*4];
 return{R:R,k:k,nitido:1/k,md:md}};
/* tudo de uma vez: usado nos testes */
A.recorta=async function(f,passo,achou,p,pls){passo=passo||function(){};p=p||await A.pequena(f);if(!pls){passo('placa');pls=await A.lerPlacas(p);A.fecharIA()}var st=await A.acha(p,pls,{passo:passo});if(achou&&st.txt)achou(st.txt);p.width=p.height=1;passo('borda');return A.monta(f,st,st.md)};
/* cantos da placa mais perto de onde ela já estava marcada: conserta os anúncios guardados pela versão antiga */
A.replaca=async function(f,q){var p=await A.pequena(f),z=p.W/p.width,cx=(q[0][0]+q[2][0])/2/z,cy=(q[0][1]+q[2][1])/2/z,l=await A.lerPlacas(p);A.fecharIA();l=l.filter(function(b){var w=b.cx[2]-b.cx[0];return Math.abs((b.cx[0]+b.cx[2])/2-cx)<w*.8&&Math.abs((b.cx[1]+b.cx[3])/2-cy)<w*.8});var r=l[0]?cantos(p,l[0].cx).map(function(v){return[v[0]*z,v[1]*z]}):null;p.width=p.height=1;return r};
/* quanto vermelho de lanterna há em volta da placa: separa traseira de frente */
A.lanterna=function(p,cx){var w=cx[2]-cx[0],h=cx[3]-cx[1],x0=Math.max(0,cx[0]-w*4.5),y0=Math.max(0,cx[1]-h*4),x1=Math.min(p.width,cx[2]+w*4.5),y1=Math.min(p.height,cx[3]+h*2),c=pedaco(p,x0,y0,x1-x0,y1-y0,200,100),d=c2(c,true).getImageData(0,0,200,100).data,n=0;for(var i=0;i<d.length;i+=4)if(d[i]>95&&d[i]>d[i+1]*1.9&&d[i]>d[i+2]*1.7)n++;return n/20000};
/* borda lisa, sem halo do fundo antigo, e a placa por cima */
A.acaba=function(o){var c=cv(o.foto.width,o.foto.height),x=c2(c,true),w=c.width,h=c.height;x.drawImage(o.foto,0,0);var D=x.getImageData(0,0,w,h),d=D.data,m,i,n=w*h;
 if(o.pronto&&!o.mexeu){m=new Float32Array(n);for(i=0;i<n;i++)m[i]=o.m[i]/255}
 else{m=borra(borra(o.m,w,h,3),w,h,3);for(i=0;i<n;i++){var v=(m[i]/255-.44)/.22;v=v<0?0:v>1?1:v;m[i]=v*v*(3-2*v)}
  /* cor da beirada puxada de dentro do carro */
  var fim=new Uint8Array(n),bd=[],r0=borra(o.m,w,h,5);for(i=0;i<n;i++){if(r0[i]>250)fim[i]=1;else if(m[i]>.01)bd.push(i)}
  for(var p=0;p<14&&bd.length;p++){var rs=[],nv=[];for(var k=0;k<bd.length;k++){i=bd[k];var X=i%w,s0=0,s1=0,s2=0,q=0;for(var dy=-1;dy<2;dy++)for(var dx=-1;dx<2;dx++){if(X+dx<0||X+dx>=w)continue;var j=i+dy*w+dx;if(j<0||j>=n||fim[j]!==1)continue;j*=4;s0+=d[j];s1+=d[j+1];s2+=d[j+2];q++}if(q)nv.push(i,s0/q,s1/q,s2/q);else rs.push(i)}
   for(k=0;k<nv.length;k+=4){i=nv[k];var f=p<3?.35:.85,z=i*4;d[z]+=(nv[k+1]-d[z])*f;d[z+1]+=(nv[k+2]-d[z+1])*f;d[z+2]+=(nv[k+3]-d[z+2])*f;fim[i]=1}bd=rs}}
 for(i=0;i<n;i++)d[i*4+3]=m[i]*255+.5;x.putImageData(D,0,0);
 if(o.q&&!o.semPlaca)cobre(c,o.q.map(function(p){return[(p[0]-o.R[0])*o.k,(p[1]-o.R[1])*o.k]}));
 var bx=null,x0=w,y0=h,x1=0,y1=0,fundo=[],topo;for(var cx=0;cx<w;cx+=2){var ult=-1,pri=-1;for(var cy=0;cy<h;cy+=2)if(m[cy*w+cx]>.5){if(pri<0)pri=cy;ult=cy}if(ult<0)continue;if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(pri<y0)y0=pri;if(ult>y1)y1=ult;fundo.push([cx,ult])}
 o.c=c;o.b={x0:x0,y0:y0,x1:x1+2,y1:y1+2};o.fundo=fundo;return o};
/* borracha e pincel: raio e pontos em pixels do carro */
A.risca=function(o,pts,r,poe){var c=cv(o.foto.width,o.foto.height),x=c2(c,true),i;x.lineCap=x.lineJoin='round';x.lineWidth=2*r;x.strokeStyle=x.fillStyle='#fff';x.beginPath();x.moveTo(pts[0][0],pts[0][1]);pts.forEach(function(p){x.lineTo(p[0]+.01,p[1])});x.stroke();var d=x.getImageData(0,0,c.width,c.height).data;for(i=0;i<o.m.length;i++)if(d[i*4+3]>127)o.m[i]=poe?255:0;o.mexeu=1};

/* ---------- desenho ---------- */
function casco(p){var h=[];p.forEach(function(q){while(h.length>1){var a=h[h.length-2],b=h[h.length-1];if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])>=0)h.pop();else break}h.push(q)});return h}
/* o carro com a sombra no chão. x,y = centro e base do carro; w = largura */
function poeCarro(ctx,o,cx,base,w,esc){var b=o.b,k=w/(b.x1-b.x0),dx=cx-(b.x0+b.x1)/2*k,dy=base-b.y1*k,H=b.y1-b.y0,f=casco(o.fundo.filter(function(p){return p[1]>b.y0+H*.55}));
 ctx.save();ctx.shadowColor='rgba(6,12,30,'+esc*.55+')';var off=20000,E=ctx.getTransform().a;[[.052,1.5],[.018,.6]].forEach(function(s,i){ctx.shadowBlur=w*s[0]*E;ctx.shadowOffsetX=off*E;ctx.shadowOffsetY=w*.006*s[1]*E;ctx.beginPath();var sobe=H*(i?.10:.13);f.forEach(function(p,n){var X=dx+p[0]*k-off,Y=dy+(p[1]-(i?H*.02:0))*k;n?ctx.lineTo(X,Y):ctx.moveTo(X,Y)});for(var n=f.length-1;n>=0;n--)ctx.lineTo(dx+f[n][0]*k-off,dy+(f[n][1]-sobe)*k);ctx.closePath();ctx.fillStyle='#000';ctx.fill()});ctx.restore();
 ctx.drawImage(o.c,dx,dy,o.c.width*k,o.c.height*k)}
A.poeCarro=poeCarro;
var AZUL='#0D1B3E',OURO='#F2A900',VERDE='#007F80',ANIL='#14295C',BR='#FFFFFF';
A.CORES={ouro:{fundo:OURO,letra:AZUL,texto:AZUL,tag:AZUL,tagL:OURO,faixa:AZUL,faixaF:OURO,faixaL:BR,logo:'logo-azul',esc:1},
 verde:{fundo:VERDE,letra:BR,texto:BR,tag:OURO,tagL:AZUL,faixa:AZUL,faixaF:OURO,faixaL:BR,logo:'logo-branca',esc:1},
 azul:{fundo:ANIL,letra:OURO,texto:BR,tag:OURO,tagL:AZUL,faixa:OURO,faixaF:AZUL,faixaL:AZUL,logo:'logo-cor',esc:1.4}};
function fI(s){return "italic 800 "+s+"px 'GC Condensada'"}function fN(s){return "700 "+s+"px 'GC Condensada'"}
function cabe(x,t,f,s,l){x.font=f(s);var w=x.measureText(t).width;return w>l?s*l/w:s}
function topo(x,p,tag,y){x.drawImage(A['_'+p.logo],52,y,352,97.5);if(!tag)return;x.font=fI(70);var w=x.measureText(tag).width+52;x.fillStyle=p.tag;x.fillRect(1028-w,y+2,w,94);x.fillStyle=p.tagL;x.textAlign='left';x.fillText(tag,1028-w+24,y+73)}
function quadro(W){var c=cv(W,W*16/9),x=c2(c);x.scale(W/1080,W/1080);x.textBaseline='alphabetic';return[c,x]}
/* Story principal: o nome gigante com o carro na frente */
A.story=function(o,d,cor,W){var q=quadro(W||2160),x=q[1],p=A.CORES[cor]||A.CORES.ouro;x.fillStyle=p.fundo;x.fillRect(0,0,1080,1920);topo(x,p,'DISPONÍVEL',196);
 x.font=fI(100);var g=d.grande,lw=x.measureText(g).width,s=Math.min(470,97600/lw),cap=s*.7,es=Math.min(1.38,Math.max(1,292/cap)),y=778;x.fillStyle=p.letra;x.textAlign='left';x.save();x.translate(46,y);x.scale(1,es);x.font=fI(s);x.fillText(g,0,0);x.restore();
 var yy=y-cap*es-34;x.font=fI(cabe(x,d.linha,fI,116,700));x.fillText(d.linha,52,yy);x.font=fI(116);x.textAlign='right';x.fillText(d.ano,1028,yy);
 var b=o.b,r=(b.y1-b.y0)/(b.x1-b.x0),w=Math.min(1046,624/r);poeCarro(x,o,540,1254,w,p.esc);
 x.textAlign='left';x.fillStyle=p.letra;x.font=fI(cabe(x,d.motor,fI,118,976));x.fillText(d.motor,52,1390);pontos(x,p,d.pontos||[],1560);
 rodape(x,p,d.frase,d.chama);return q[0]};
/* vantagens lado a lado: rótulo pequeno em cima, a palavra forte embaixo, ocupando a largura toda */
function pontos(x,p,l,y){l=l.map(function(t){t=String(t||'').trim().toUpperCase();var i=t.indexOf(' ');return i<0?['',t]:[t.slice(0,i),t.slice(i+1)]}).filter(function(v){return v[1]});if(!l.length)return;
 var s=92,g=46,w,larg=function(){x.font=fI(s);var a=l.map(function(v){return x.measureText(v[1]).width});x.font=fN(s*.47);return a.map(function(q,i){return Math.max(q,x.measureText(l[i][0]).width)})};w=larg();var tot=w.reduce(function(a,b){return a+b},0),lim=976-g*2*(l.length-1);if(tot>lim){s*=lim/tot;w=larg();tot=w.reduce(function(a,b){return a+b},0)}var sob=l.length>1?Math.max(g*2,(976-tot)/(l.length-1)):0,X=52;
 x.fillStyle=p.texto;x.textAlign='left';l.forEach(function(v,i){x.font=fN(s*.47);x.fillText(v[0],X,y-s*.7-20);x.font=fI(s);x.fillText(v[1],X-2,y);X+=w[i]+sob;if(i<l.length-1){x.save();x.globalAlpha=.45;x.fillRect(X-sob/2-2,y-s*.7-20-s*.33,4,s*1.03+22);x.restore()}})}
/* faixa de baixo: a frase forte, a chamada e o lugar do link do WhatsApp */
function rodape(x,p,f,c){x.fillStyle=p.faixa;x.fillRect(0,1604,1080,316);f=String(f||'').toUpperCase();var y=1604+38;x.textAlign='left';if(f){x.font=fI(100);var s=Math.min(118,97600/x.measureText(f).width);x.font=fI(s);y+=s*.7;x.fillStyle=p.faixaF;x.fillText(f,52,y)}else y+=6;if(c){x.fillStyle=p.faixaL;var z=cabe(x,c,fN,52,976);x.font=fN(z);x.fillText(c,52,y+24+z*.72)}}
/* Segundo story: painel e traseira */
A.dentro=function(tras,foto,d,cor,W,foco){foto=A.normal(foto);var q=quadro(W||2160),x=q[1],p=A.CORES[cor]||A.CORES.ouro,K=(W||2160)/1080;x.fillStyle=p.fundo;x.fillRect(0,0,1080,1920);topo(x,p,d.curto,196);
 x.fillStyle=p.letra;x.textAlign='left';var t='POR DENTRO';x.font=fI(100);var s=97600/x.measureText(t).width;x.font=fI(s);var cap=s*.7;x.fillText(t,48,340+cap);var y0=Math.round(340+cap+34),y1=tras?1210:1590,h=y1-y0,iw=foto.naturalWidth,ih=foto.naturalHeight,sw=iw,sh=iw*h/1080;if(sh>ih){sh=ih;sw=ih*1080/h}
 var fy=foco==null?.66:foco,sy=Math.min(ih-sh,Math.max(0,ih*fy-sh/2));x.drawImage(pedaco(foto,(iw-sw)/2,sy,sw,sh,1080*K,h*K),0,y0,1080,h);
 if(tras){var b=tras.b,r=(b.y1-b.y0)/(b.x1-b.x0),w=Math.min(980,560/r);poeCarro(x,tras,540,1556,w,p.esc)}
 rodape(x,p,d.frase2||d.frase,d.chama);return q[0]};
/* apaga o que a pessoa riscou (o km do painel, uma marca): preenche com o que está em volta, como um visor desligado.
   riscos: [{r:raio, p:[[x,y],…]}], tudo em fração da largura da foto */
A.apaga=function(c,riscos){var W=c.width,ct=c2(c,true);riscos.forEach(function(k){var r=Math.max(2,k.r*W),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;k.p.forEach(function(q){x0=Math.min(x0,q[0]*W);x1=Math.max(x1,q[0]*W);y0=Math.min(y0,q[1]*W);y1=Math.max(y1,q[1]*W)});var g=Math.max(5,r*.5);x0=Math.max(0,Math.floor(x0-r-g));y0=Math.max(0,Math.floor(y0-r-g));x1=Math.min(c.width,Math.ceil(x1+r+g));y1=Math.min(c.height,Math.ceil(y1+r+g));var w=x1-x0,h=y1-y0;if(w<4||h<4)return;
 var mk=cv(w,h),m=c2(mk,true);m.lineCap=m.lineJoin='round';m.lineWidth=2*r;m.strokeStyle='#fff';m.beginPath();m.moveTo(k.p[0][0]*W-x0,k.p[0][1]*W-y0);k.p.forEach(function(q){m.lineTo(q[0]*W-x0+.01,q[1]*W-y0)});m.stroke();var M=m.getImageData(0,0,w,h).data,D=ct.getImageData(x0,y0,w,h),d=D.data,n=w*h,al=new Float32Array(n),ok=new Uint8Array(n),l=[],i;
 for(i=0;i<n;i++){al[i]=M[i*4+3]/255;if(al[i]<.02){ok[i]=1;l.push(.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2])}}if(!l.length)return;
 /* o que destoa da vizinhança (resto de número, brilho, aro) não serve de amostra */
 l.sort(function(a,b){return a-b});var md=l[l.length>>1],tol=Math.max(26,(l[l.length*.8|0]-l[l.length*.2|0])*1.1);for(i=0;i<n;i++)if(ok[i]&&Math.abs(.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2]-md)>tol)ok[i]=0;
 /* pirâmide: junta as amostras nos níveis pequenos e desce preenchendo */
 var N=[{w:w,h:h,v:new Float32Array(n*3),p:new Float32Array(n)}],a=N[0];for(i=0;i<n;i++)if(ok[i]){a.p[i]=1;a.v[i*3]=d[i*4];a.v[i*3+1]=d[i*4+1];a.v[i*3+2]=d[i*4+2]}
 while(a.w>1||a.h>1){var b={w:Math.max(1,a.w+1>>1),h:Math.max(1,a.h+1>>1)};b.v=new Float32Array(b.w*b.h*3);b.p=new Float32Array(b.w*b.h);for(var y=0;y<a.h;y++)for(var x=0;x<a.w;x++){var s=y*a.w+x,e=(y>>1)*b.w+(x>>1),q=a.p[s];if(!q)continue;b.p[e]+=q;for(var z=0;z<3;z++)b.v[e*3+z]+=a.v[s*3+z]*q}for(i=0;i<b.p.length;i++)if(b.p[i]){for(z=0;z<3;z++)b.v[i*3+z]/=b.p[i];b.p[i]=Math.min(1,b.p[i])}N.push(b);a=b}
 for(var j=N.length-2;j>=0;j--){a=N[j];b=N[j+1];for(y=0;y<a.h;y++)for(x=0;x<a.w;x++){s=y*a.w+x;if(a.p[s]>=1)continue;var u=Math.min(b.w-1,Math.max(0,(x+.5)/2-.5)),v=Math.min(b.h-1,Math.max(0,(y+.5)/2-.5)),ux=u|0,vy=v|0,u1=Math.min(b.w-1,ux+1),v1=Math.min(b.h-1,vy+1),fu=u-ux,fv=v-vy;for(z=0;z<3;z++){var t=(b.v[(vy*b.w+ux)*3+z]*(1-fu)+b.v[(vy*b.w+u1)*3+z]*fu)*(1-fv)+(b.v[(v1*b.w+ux)*3+z]*(1-fu)+b.v[(v1*b.w+u1)*3+z]*fu)*fv;a.v[s*3+z]=a.v[s*3+z]*a.p[s]+t*(1-a.p[s])}}for(i=0;i<a.p.length;i++)a.p[i]=1}
 var V=N[0].v,R=[0,1,2].map(function(z){var f=new Float32Array(n);for(i=0;i<n;i++)f[i]=V[i*3+z];var q=Math.max(1,Math.round(r*.18));return borra(borra(f,w,h,q),w,h,q)}),sd=7;
 for(i=0;i<n;i++){if(!al[i])continue;sd=(sd*1103515245+12345)&2147483647;var gr=(sd/2147483647-.5)*5;for(z=0;z<3;z++)d[i*4+z]=d[i*4+z]*(1-al[i])+(R[z][i]+gr)*al[i]}
 ct.putImageData(D,x0,y0)});return c};
/* Todos os parados: no máximo 5 por tela, dividindo por igual (6 = 3+3, 7 = 4+3, 11 = 4+4+3) */
A.telas=function(l){var n=Math.max(1,Math.ceil(l.length/5)),r=[],i=0;for(var k=0;k<n;k++){var q=Math.ceil((l.length-i)/(n-k));r.push(l.slice(i,i+q));i+=q}return r};
/* o desenho muda com a quantidade: 1 = carro gigante; 2 = nome de lado a lado com o carro na frente; 3 a 5 = nome à esquerda e carro à direita.
   Na mesma tela, todo carro tem o mesmo tamanho, todo nome a mesma letra, e cada linha fica centrada na sua faixa */
A.lista=function(l,W,pg,tot,cor){var q=quadro(W||2160),x=q[1],n=Math.max(1,l.length),um=n===1&&!(tot>1);x.fillStyle=AZUL;x.fillRect(0,0,1080,1920);x.drawImage(A['_logo-cor'],52,176,352,97.5);
 if(tot>1){var tg=pg+' DE '+tot;x.font=fI(70);var tw=x.measureText(tg).width+52;x.fillStyle=OURO;x.fillRect(1028-tw,178,tw,94);x.fillStyle=AZUL;x.textAlign='left';x.fillText(tg,1028-tw+24,249)}
 x.fillStyle=OURO;x.textAlign='left';var t=um?'DISPONÍVEL':'DISPONÍVEIS';x.font=fI(100);var s=97600/x.measureText(t).width;x.font=fI(s);x.fillText(t,48,340+s*.7);
 var y0=Math.round(340+s*.7+36),y1=1604,h=(y1-y0)/n,c=[[OURO,AZUL],[VERDE,BR]],ini=cor||0;l.forEach(function(i,k){x.fillStyle=c[(k+ini)%2][0];x.fillRect(0,y0+h*k,1080,h+1)});
 var junto=function(lim,mx){var m=mx;l.forEach(function(i){x.font=fI(100);m=Math.min(m,lim*100/x.measureText(i.modelo).width)});return m},alt=function(o,w){return w*(o.b.y1-o.b.y0)/(o.b.x1-o.b.x0)},bx=1e9,by=0;
 l.forEach(function(i){if(i.o)by=Math.max(by,alt(i.o,1))});by=by||.56;
 if(n<=2){var g=n===1,w=g?980:640,z=junto(976,g?360:226),cap=z*.7,te=n===1?56:34,topoN=te;if(w*by>h-te-cap*.72-(g?190:22))w=(h-te-cap*.72-(g?190:22))/by;
  l.forEach(function(i,k){var y=y0+h*k,f=c[(k+ini)%2][1],b=y+h-(g?196:30),yn=y+topoN+cap;x.fillStyle=f;x.textAlign='left';x.font=fI(z);x.fillText(i.modelo,48,yn);
   if(i.o)poeCarro(x,i.o,g?540:1080-34-w/2,b,w,1);x.fillStyle=f;x.textAlign='left';
   if(g){x.font=fI(116);x.fillText(i.ano,52,y+h-58);var aw=x.measureText(i.ano).width;x.fillRect(52+aw+34,y+h-58-88,4,96);x.font=fI(cabe(x,i.motor,fI,72,900-aw));x.fillText(i.motor,52+aw+72,y+h-92);x.font=fN(44);x.fillText(i.cor,52+aw+72,y+h-46)}
   else{var lm=i.o?1080-34-w-52-10:976,ls=[[i.ano,fI,104]].concat([[i.motor,fN,46],[i.cor,fN,46]].filter(function(v){return v[0]})),yb=y+h-46;for(var m=ls.length-1;m>=0;m--){var v=ls[m],tt=cabe(x,v[0],v[1],v[2],lm);x.font=v[1](tt);x.fillText(v[0],52,yb);yb-=m===1?66:56}}})}
 else{w=n===3?512:n===4?424:372;w=Math.min(w,(h-(n===3?44:26))/by);var col=1080-34-w-52-26;z=junto(col,n===3?128:n===4?106:92);var st=n===3?46:n===4?42:38,ga=n===3?24:20;
  l.forEach(function(i,k){var y=y0+h*k+h/2,f=c[(k+ini)%2][1];if(i.o){var a=alt(i.o,w);poeCarro(x,i.o,1080-34-w/2,y+a/2-3,w,1)}x.fillStyle=f;x.textAlign='left';var a1=z*.7,a2=st*.72,tt=a1+ga+a2,b1=y-tt/2+a1;x.font=fI(z);x.fillText(i.modelo,50,b1);
   var d=[i.ano,i.motor,i.cor].filter(Boolean).join(', ');x.font=fN(cabe(x,d,fN,st,col));x.fillText(d,52,b1+ga+a2)})}
 rodape(x,A.CORES.ouro,'Aluguel para motorista de app',(um?'F':'Escolha o seu e f')+'ale com a gente no WhatsApp');return q[0]};
A.blob=function(c,tipo,q){return new Promise(function(s){c.toBlob(s,tipo||'image/png',q)})};
})(window);
