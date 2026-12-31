import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtempSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const NAVEGADORES=[process.env.NAVEGADOR,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome'];
export const espera=ms=>new Promise(r=>setTimeout(r,ms));

// O jogo vive num bloco fechado: só a cópia servida ao teste ganha o eval que enxerga lá dentro.
export async function abrir(paginas){
  const servidor=createServer((q,r)=>{const html=paginas[q.url.split('?')[0]];if(!html){const f=q.url.match(/^\/(som\/\w+\.\w+)$/)?.[1];try{r.setHeader('content-type',f.endsWith('js')?'text/javascript':'audio/mpeg');return r.end(readFileSync(new URL('../'+f,import.meta.url)))}catch{r.writeHead(404);return r.end()}}
    r.setHeader('content-type','text/html; charset=utf-8');r.end(html.replace(/\}\s*<\/script>\s*<\/body>/,';window.T=s=>eval(s)}</script></body>'))});
  await new Promise(r=>servidor.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+servidor.address().port;
  const proc=spawn(NAVEGADORES.find(p=>p&&existsSync(p)),['--headless=new','--remote-debugging-port=0','--no-first-run','--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--user-data-dir='+mkdtempSync(join(tmpdir(),'festa-')),'about:blank']);
  const url=await new Promise((ok,erro)=>{let s='';proc.stderr.on('data',d=>{s+=d;const m=s.match(/ws:\/\/\S+/);if(m)ok(m[0])});setTimeout(()=>erro(Error('navegador não abriu: '+s)),20000)});
  const ws=new WebSocket(url);await new Promise(r=>ws.onopen=r);
  let n=0;const pend=new Map(),erros=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const[ok,no]=pend.get(m.id);m.error?no(Error(m.error.message)):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')erros.push(m.params.exceptionDetails.exception?.description)};
  const cdp=(method,params={},sessionId)=>new Promise((ok,no)=>{pend.set(++n,[ok,no]);ws.send(JSON.stringify({id:n,method,params,sessionId}))});
  async function aba(caminho,lentidao=1){
    // contexto próprio: uma janela por aba, senão a aba de trás para o requestAnimationFrame
    const{browserContextId}=await cdp('Target.createBrowserContext');
    const{targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId,newWindow:true,width:420,height:900});
    const{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
    const s=(m,p)=>cdp(m,p,sessionId);
    await s('Runtime.enable');await s('Page.enable');await s('Emulation.setCPUThrottlingRate',{rate:lentidao});
    await s('Emulation.setDeviceMetricsOverride',{width:420,height:900,deviceScaleFactor:2,mobile:false});
    await s('Page.navigate',{url:base+caminho});
    const js=async x=>{const r=await s('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};
    const ate=async(x,ms=20000)=>{for(const fim=Date.now()+ms;Date.now()<fim;await espera(100))if(await js(x).catch(()=>false))return;throw Error('tempo esgotado: '+x)};
    await ate('!!window.T');
    return{js,ate,tamanho:(width,height)=>s('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false}),T:x=>js(`T(${JSON.stringify(x)})`),foto:async()=>Buffer.from((await s('Page.captureScreenshot')).data,'base64'),fechar:()=>cdp('Target.closeTarget',{targetId})};
  }
  return{aba,erros,fechar:async()=>{await cdp('Browser.close').catch(()=>{});servidor.close()}};
}
