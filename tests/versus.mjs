// node tests/versus.mjs — duas janelas de verdade, ligadas pelo servidor público do PeerJS (precisa de internet)
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {abrir,espera} from './navegador.mjs';
const nav=await abrir({'/':readFileSync(new URL('../index.html',import.meta.url),'utf8')});
const clica=(a,id)=>a.js(`document.getElementById('${id}').click()`);
const texto=(a,id)=>a.js(`document.getElementById('${id}').textContent`);
const melancia=a=>a.T(`mkFruit(200,1000,F.length-2);mkFruit(520,1000,F.length-2);0`);
const passo=n=>console.log('ok',n);
let falhou=false;
try{
  const a=await nav.aba('/');
  const cortadas=await a.js(`T('F').flatMap((f,l)=>{T('stamp')(T('ctx'),l,0,0,0,1);const c=T('sprites')[l],n=c.width,g=c.getContext('2d');
    return[[0,0,n,1],[0,n-1,n,1],[0,0,1,n],[n-1,0,1,n]].some(r=>g.getImageData(...r).data.some(v=>v))?[f.n]:[]})`);
  assert.deepEqual(cortadas,[]);
  passo('nenhuma fruta cortada na borda da figura');

  assert.equal(await a.js(`document.getElementById('musica').paused`),true);
  await a.T('ligaSom()');await a.ate(`Object.keys(T('ondas')).length===Object.keys(EFEITOS).length&&!document.getElementById('musica').paused&&document.getElementById('musica').currentTime>0`);
  await a.T(`(()=>{const o=ac.createBufferSource.bind(ac);window.N=0;ac.createBufferSource=()=>{N++;return o()}})()`);
  await a.T(`fresh({});mkFruit(200,1000,3);mkFruit(300,1000,3);0`);await a.ate('N===3');
  await clica(a,'mu');assert.equal(await a.js(`document.getElementById('musica').paused`),true);
  await a.T(`fresh({});mkFruit(200,1000,3);mkFruit(300,1000,3);0`);await a.ate(`T('S.score')>0`);assert.equal(await a.js('N'),3);
  await clica(a,'mu');assert.equal(await a.js(`document.getElementById('musica').paused`),false);await a.T('fresh({})');
  passo('som: junção toca, música começa no toque, botão cala tudo');

  const desliza=(id,v)=>a.js(`(()=>{const i=document.getElementById('${id}');i.value=${v};i.dispatchEvent(new Event('input'))})()`);
  await a.T('fresh({cur:1,next:2});mkFruit(360,300,5);0');await clica(a,'pz');await espera(150);
  const y=await a.T('fruits()[0].position.y');await espera(300);assert.equal(await a.T('fruits()[0].position.y'),y);
  await clica(a,'mu');await desliza('vmu',100);assert.equal(await a.T('saidaMusica.gain.value'),1);assert.equal(await a.T('som'),true);
  await desliza('vfx',0);assert.equal(await a.T('saidaEfeitos.gain.value'),0);assert.equal(await a.T('saidaMusica.gain.value'),1);
  assert.equal(await a.js(`localStorage.getItem('festa-volume')`),'{"vmu":100,"vfx":0}');
  if(process.env.FOTO)writeFileSync(process.env.FOTO,await a.foto());
  await clica(a,'pk');await a.ate(`T('fruits()[0].position.y')>${y}`,5000);
  await clica(a,'pz');await clica(a,'rs');await espera(100);assert.equal(await a.T('fruits().length'),0);assert.equal(await a.T('paused'),false);
  passo('pausa: jogo para, cada slide mexe só no seu volume, continuar e recomeçar funcionam');

  // posições medidas no Fruity Fiesta: maçã solta em y=150 a 30 px por passo
  assert.deepEqual(await a.T(`fresh({});paused=true;(()=>{const f=mkFruit(360,150,5),v=[];Body.setVelocity(f,{x:0,y:30});for(let i=0;i<=35;i++){if(i%5===0)v.push(Math.round(f.position.y));Engine.update(engine,1000/60)}fresh({});return v})()`),[150,300,449,597,746,893,1041,1100]);
  passo('queda igual à do jogo de referência');

  await a.T('melons=0');await melancia(a);
  await a.ate(`T('melons')===1`);assert.equal(await a.T('over'),false);
  passo('solo: melancia vira ponto e o jogo segue');

  await a.js(`document.getElementById('wrap').style.cssText='flex:none;height:0'`);await espera(300);await a.js(`document.getElementById('wrap').style.cssText=''`);
  const t0=await a.T('last');await espera(300);assert.ok(await a.T('last')>t0);
  passo('tela espremida até zero não trava o jogo');

  await clica(a,'vs');await a.js(`document.getElementById('vn').value='Ana'`);await clica(a,'vcriar');
  await a.ate(`!!T('room')`);const cod=await texto(a,'vsala');
  assert.equal(await a.js(`document.getElementById('vgo').disabled`),true);
  const b=await nav.aba('/#sala='+cod);
  await b.js(`document.getElementById('vn').value='<b>Bia'`);await clica(b,'vir');
  await b.ate(`T('room')?.players.length===2`);await a.ate(`T('room').players.length===2`);
  assert.match(await texto(a,'vl'),/<b>Bia/);
  passo('sala criada e convite aceito');

  await clica(a,'vgo');await b.ate(`T('room').on`);
  const seq=x=>x.js(`(()=>{const s=T('rng')(T('room.seed'));return Array.from({length:20},()=>Math.floor(s()*5)).join()})()`);
  assert.equal(await seq(a),await seq(b));
  assert.equal(await a.T('S.cur+","+S.next'),await b.T('S.cur+","+S.next'));
  for(let i=0;i<4;i++){for(const x of[a,b])await x.T('cool=0;aim=90+'+i*170+';drop()');assert.equal(await a.T('S.next'),await b.T('S.next'))}
  passo('mesma sequência de frutas');
  for(const x of[a,b])await x.ate(`T('visto(rivais[0].id,performance.now())?.b.length')>0`);
  const caixas=()=>a.js(`['cv','riv'].map(i=>{const e=document.getElementById(i),r=(i==='riv'?e.children[0]:e).getBoundingClientRect();return{x:r.x,d:r.right,y:r.y,b:r.bottom,w:r.width,h:r.height}})`);
  for(const[w,h]of[[1366,650],[390,760],[1920,950]]){await a.tamanho(w,h);await espera(300);const[eu,ele]=await caixas();ele.w=Math.min(ele.w,ele.h*9/16);const rot=w+'x'+h+' '+JSON.stringify([eu,ele]);
    if(process.env.FOTO)writeFileSync(process.env.FOTO.replace('.png','-'+w+'.png'),await a.foto());
    assert.ok(ele.x>=eu.d&&ele.d<=w+1,rot);assert.ok(Math.abs((eu.y+eu.b)/2-(ele.y+ele.b)/2)<4,rot);
    if(w>h)assert.ok(Math.abs(eu.w-ele.w)<4&&Math.abs(eu.h-ele.h)<4&&ele.x-eu.d<40,rot);else assert.ok(ele.w>=w*.28,rot)}
  await a.tamanho(420,900);
  passo('potes lado a lado no computador e no celular');

  const solta=await a.T('cool=0;aim=360;drop();fruits().at(-1).id');
  const quadros=await b.js(`new Promise(ok=>{const v=[],t0=performance.now();(function q(){const f=T('visto(rivais[0].id,performance.now())')?.b.find(f=>f[4]===${solta});if(f)v.push(f[1]);performance.now()-t0<900?requestAnimationFrame(q):ok(v)})()})`);
  const ys=[...new Set(quadros)],salto=Math.max(...ys.slice(1).map((y,i)=>Math.abs(y-ys[i])));
  console.log('   posições na queda:',ys.length,'maior salto:',Math.round(salto),'px');
  assert.ok(ys.length>=15&&salto<130,JSON.stringify(ys));
  passo('queda do amigo aparece contínua');
  await clica(a,'pz');assert.equal(await a.T('paused'),false);assert.equal(await a.js(`document.getElementById('rs').hidden`),true);await clica(a,'pk');
  passo('um vê o pote do outro');

  await melancia(b);await a.ate(`T('ended')>0`);await b.ate(`T('ended')>0`);
  assert.equal(await texto(b,'ot'),'Você venceu!');assert.equal(await texto(a,'ot'),'<b>Bia venceu!');
  passo('convidado vence pela melancia');

  await clica(a,'again');await b.ate(`T('room').on&&!T('over')`);
  assert.equal(await a.T('over'),false);
  await a.T(`mkFruit(300,120,4);mkFruit(330,120,5);0`);
  await b.ate(`T('ended')===T('room.seed')`);
  assert.equal(await texto(b,'ot'),'Você venceu!');assert.equal(await texto(a,'ot'),'<b>Bia venceu!');
  passo('revanche e eliminação por transbordo');

  await clica(a,'again');await b.ate(`T('room').on&&!T('over')`);await b.fechar();
  await a.ate(`T('ended')===T('room.seed')`,30000);assert.equal(await texto(a,'ot'),'Você venceu!');
  passo('adversário saiu no meio');

  const c=await nav.aba('/#sala='+cod);await clica(c,'vir');await c.ate(`T('room')?.players.length===2`);
  assert.equal(await c.T('over'),false);await espera(500);assert.equal(await c.js(`document.getElementById('ov').classList.contains('on')`),false);
  passo('quem entra entre partidas não vê o fim da anterior');

  const d=await nav.aba('/#sala='+cod);await clica(d,'vir');await a.ate(`T('room').players.length===3`);
  await clica(a,'again');for(const x of[c,d])await x.ate(`T('playing')`);
  const e=await nav.aba('/#sala='+cod);await clica(e,'vir');await e.ate(`T('room')?.players.length===4`);
  for(const[w,h]of[[390,760],[768,1024],[360,560],[1366,650]]){await a.tamanho(w,h);await espera(300);
    for(const r of await a.js(`[...document.getElementById('riv').children].map(c=>{const r=c.getBoundingClientRect();return{y:r.y,b:r.bottom,certo:Math.min(r.width,r.height*9/16),px:c.width}})`))
      assert.ok(r.y>=-1&&r.b<=h+1&&Math.abs(r.px-r.certo)<2,w+'x'+h+' '+JSON.stringify(r))}
  await a.tamanho(390,760);await espera(300);
  const letras=await a.T(`(()=>{const el=$('riv').children[0],g=el.getContext('2d'),v=[];g.fillText=()=>v.push(parseFloat(g.font.match(/([\\d.]+)px/)[1])*el.width/W/Math.min(devicePixelRatio,2));renderRival(el,rivais[0],performance.now());delete g.fillText;return v})()`);
  assert.ok(letras.length===2&&letras[0]>=12.9&&letras[1]>=10.9,'letras '+letras);
  await a.tamanho(420,900);
  passo('quatro potes inteiros e nítidos em qualquer tela');
  assert.equal(await e.T('playing'),false);await e.T('melons=0');await melancia(e);await e.ate(`T('melons')===1`);await espera(1200);
  assert.equal(await e.T('melons'),1);assert.equal(await e.T('won'),false);
  passo('quem entra no meio joga solo até a próxima');
  const f=await nav.aba('/#sala='+cod);await clica(f,'vir');await f.ate(`document.getElementById('vm').textContent==='Sala cheia.'`);await f.fechar();
  passo('quinto jogador recebe sala cheia');
  await d.T('over=true;report()');await a.ate(`T('room').players[2].out`);assert.equal(await a.T('room.on'),true);
  await melancia(c);await d.ate(`T('ended')===T('room.seed')`);await a.ate(`T('ended')===T('room.seed')`);
  assert.equal(await texto(c,'ot'),'Você venceu!');assert.match(await texto(d,'ot'),/ venceu!$/);assert.equal(await e.T('over'),false);
  passo('três jogando: um eliminado não encerra, melancia encerra');

  await a.T('idle=3000');await clica(a,'again');for(const x of[c,d,e])await x.ate(`T('playing')`);
  await d.T('sent=1e15');await d.ate(`T('over')`);assert.equal(await a.T('room.on'),true);assert.equal(await c.T('over'),false);
  passo('quem some fica fora, os outros continuam');
  await a.T(`peer.emit('error',{type:'peer-unavailable'})`);assert.equal(await a.T('!!room'),true);
  passo('convidado que desiste não derruba a sala');

  await a.T('quit()');await c.ate(`!T('room')`);assert.equal(await texto(c,'vm'),'A sala foi fechada.');
  assert.equal(await a.T('over'),false);
  passo('anfitrião fecha a sala e todos voltam ao solo');
  assert.deepEqual(nav.erros,[]);console.log('tudo certo');
}catch(e){falhou=true;console.error(e,nav.erros)}
await nav.fechar();process.exit(falhou?1:0);
