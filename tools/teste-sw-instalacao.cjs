const vm=require('vm'),fs=require('fs'),assert=require('assert');
const code=fs.readFileSync('sw.js','utf8');
async function instalar(falhar){
 const handlers={},calls={skip:0,add:0};
 const self={registration:{scope:'https://exemplo.test/ovelia/'},location:{origin:'https://exemplo.test'},clients:{claim:()=>Promise.resolve()},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:()=>{calls.skip++;return Promise.resolve()}};
 const caches={open:async()=>({addAll:async urls=>{calls.add=urls.length;if(falhar)throw Error('rede')}})};
 vm.runInNewContext(code,{self,caches,URL,Promise,Response});
 let promise;handlers.install({waitUntil:p=>promise=p});
 try{await promise}catch(e){assert(falhar)}
 return calls;
}
(async()=>{let ok=await instalar(false);assert(ok.add>30);assert.equal(ok.skip,1);let erro=await instalar(true);assert.equal(erro.skip,0);console.log('PASSOU: instalação completa ativa; falha de download impede ativação parcial (service worker simulado).')})().catch(e=>{console.error(e);process.exitCode=1});
