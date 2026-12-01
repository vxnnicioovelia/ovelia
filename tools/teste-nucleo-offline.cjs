const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const source=fs.readFileSync('nucleo-liturgico.js','utf8');
const storage=new Map();
const cache={open:async()=>({put:async(k,v)=>storage.set(k,await v.text()),match:async k=>storage.has(k)?new Response(storage.get(k)):undefined})};
function instancia(manifest,data,online,interromper){
  const bytes=Buffer.from(JSON.stringify(data));
  const scope={navigator:{onLine:online},Intl,Date,TextEncoder,TextDecoder,Uint8Array,Array,JSON,Promise,Response,caches:cache,crypto:crypto.webcrypto};
  scope.window={crypto:crypto.webcrypto,caches:cache,addEventListener:()=>{}};
  scope.fetch=async url=>{if(!online||interromper)throw Error('rede');return url.endsWith('index.json')?{ok:true,json:async()=>manifest}:{ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}};
  vm.runInNewContext(source,scope);return scope.window.OveliaLiturgia;
}
(async()=>{
 const dia={data:'2027-01-01',publicacaoAutorizada:true,santosIds:[],validacaoCampos:{}},dados={dias:[dia],santos:[]};
 const digest=crypto.createHash('sha256').update(JSON.stringify(dados)).digest('hex');
 const manifest={schemaVersion:2,publicacaoAutorizada:true,revisaoId:'teste',decisaoCentralId:'teste',versaoDados:'teste',cobertura:{inicio:dia.data,fim:dia.data,totalDias:1},pacote:{arquivo:'pacote-teste.json',sha256:digest}};
 let r=await instancia(manifest,dados,true).obterDia(dia.data);assert.equal(r.estado,'disponivel');assert.equal(r.valor.data,dia.data);assert.equal(storage.size,1);
 r=await instancia(manifest,dados,false).obterDia(dia.data);assert.equal(r.estado,'offline');assert.equal(r.valor.data,dia.data);
 r=await instancia(manifest,dados,true,true).obterDia(dia.data);assert.equal(r.estado,'desatualizado');assert.equal(r.valor.data,dia.data);
 r=await instancia({...manifest,publicacaoAutorizada:false},dados,true).obterDia(dia.data);assert.equal(r.estado,'pendente');assert.equal(r.valor,null);
 r=await instancia({...manifest,pacote:{...manifest.pacote,sha256:'0'.repeat(64)}},dados,true).obterDia(dia.data);assert.equal(r.estado,'desatualizado');assert.equal(r.valor.data,dia.data);
 const first=storage.keys().next().value,record=JSON.parse(storage.get(first));record.texto='{}';storage.set(first,JSON.stringify(record));
 r=await instancia(manifest,dados,false).obterDia(dia.data);assert.equal(r.estado,'offline');assert.equal(r.valor,null);
 console.log('PASSOU: atualização aprovada, leitura offline, interrupção, recusa editorial, hash inválido e cache corrompido (dados sintéticos).');
})().catch(e=>{console.error(e);process.exitCode=1});
