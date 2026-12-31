// node tests/desempenho.mjs — compara o jogo original (primeiro commit) com o atual, com CPU 4x mais lenta
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {abrir,espera} from './navegador.mjs';
const raiz=fileURLToPath(new URL('..',import.meta.url));
const nav=await abrir({'/antes':execFileSync('git',['show','13759f0:index.html'],{cwd:raiz,encoding:'utf8'}),'/depois':readFileSync(raiz+'/index.html','utf8')});
const medir=`(async()=>{
  const k=T("W")/400,bodies=[];for(let i=0;i<40;i++)bodies.push({x:k*(50+(i%8)*42),y:k*(200+Math.floor(i/8)*85),l:[0,1,2,3,4,5,6][(i*3+Math.floor(i/8))%7],a:i});
  T('fresh')({bodies,cur:0,next:1});T('typeof safeUntil==="number"&&(safeUntil=1e12)');
  await new Promise(r=>setTimeout(r,2500));
  const med=(f,n)=>{const v=[];for(let i=0;i<n;i++){const t=performance.now();f();v.push(performance.now()-t)}return +v.sort((a,b)=>a-b)[n>>1].toFixed(2)};
  const desenho=med(()=>T('render()'),60),passos=T('typeof STEP==="number"')?60:120,fisica=med(()=>T('Engine.update(engine,'+1000/passos+')'),120);
  let q=0;const t0=performance.now();await new Promise(f=>{const g=()=>{q++;performance.now()-t0<3000?requestAnimationFrame(g):f()};requestAnimationFrame(g)});
  return{desenho_ms:desenho,fisica_ms_por_segundo:Math.round(fisica*passos),fps:Math.round(q/(performance.now()-t0)*1000),frutas:T('fruits().length')}})()`;
const res={};
for(const p of ['antes','depois']){const a=await nav.aba('/'+p,4);await espera(500);res[p]=await a.js(medir);await a.fechar()}
console.table(res);await nav.fechar();process.exit(res.depois.desenho_ms*3<res.antes.desenho_ms?0:1);
