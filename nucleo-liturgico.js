/* Núcleo de leitura: somente dados explicitamente aprovados e íntegros são expostos. */
(function(){
  'use strict';
  var manifesto='./dados/calendario-liturgico/index.json', pacote=null, estado='pendente', tarefa=null;
  var CACHE_DADOS='ovelia-dados-aprovados-v1', CHAVE='./dados/calendario-liturgico/ultimo-aprovado';
  function resultado(valor){return {estado:estado,valor:valor,versao:pacote?pacote.versao:null,salvoEm:pacote?pacote.salvoEm:null}}
  function dataValida(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;var d=new Date(s+'T12:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s}
  function hoje(){var partes=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),o={};partes.forEach(function(p){o[p.type]=p.value});return o.year+'-'+o.month+'-'+o.day}
  function normalizar(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
  function validar(m,d){
    if(!m||m.schemaVersion!==2||m.publicacaoAutorizada!==true||!m.revisaoId||!m.decisaoCentralId||!m.versaoDados||!m.cobertura||!Array.isArray(d.dias)||!Array.isArray(d.santos))return false;
    if(!dataValida(m.cobertura.inicio)||!dataValida(m.cobertura.fim)||d.dias.length!==m.cobertura.totalDias||!d.dias.length)return false;
    var inicio=Date.parse(m.cobertura.inicio+'T12:00:00Z'),fim=Date.parse(m.cobertura.fim+'T12:00:00Z');
    if((fim-inicio)/86400000+1!==d.dias.length)return false;
    var ids={};for(var i=0;i<d.santos.length;i++){var s=d.santos[i];if(!s||s.publicacaoAutorizada!==true||typeof s.id!=='string'||!s.id||ids[s.id]||typeof s.nome!=='string'||!s.nome||!Array.isArray(s.fontesIds)||!s.fontesIds.length)return false;
      if(['nome','aliases','identificacao','biografia','reflexao','oracao'].some(function(k){var v=s[k],tem=v!==null&&v!==undefined&&v!==''&&(!Array.isArray(v)||v.length>0);return tem&&(!s.validacaoCampos||!s.validacaoCampos[k]||s.validacaoCampos[k].nivel!=='V5')}))return false;
      ids[s.id]=true}
    for(var j=0;j<d.dias.length;j++){var x=d.dias[j],esperado=new Date(inicio+j*86400000).toISOString().slice(0,10);if(!x||x.data!==esperado||x.publicacaoAutorizada!==true||!Array.isArray(x.santosIds)||x.santosIds.some(function(id){return !ids[id]}))return false;
      var campos=['tempoLiturgico','semanaLiturgica','cicloDominical','cicloFerial','celebracaoPrincipalId','celebracoesAlternativasIds','formulariosIds','santosIds','corLiturgica','preceito'];
      if(campos.some(function(k){var v=x[k],tem=v!==null&&v!==undefined&&(!Array.isArray(v)||v.length>0);return tem&&(!x.validacaoCampos||!x.validacaoCampos[k]||x.validacaoCampos[k].nivel!=='V5')}))return false;
    }
    return true;
  }
  function verificar(m,bytes,salvoEm){
    if(!m||m.publicacaoAutorizada!==true||!m.pacote||!/^pacote-[a-zA-Z0-9._-]+\.json$/.test(m.pacote.arquivo||'')||!/^[a-f0-9]{64}$/.test(m.pacote.sha256||'')||!window.crypto||!crypto.subtle)throw Error('manifesto inválido');
    return crypto.subtle.digest('SHA-256',bytes).then(function(hash){
      var h=Array.from(new Uint8Array(hash)).map(function(b){return b.toString(16).padStart(2,'0')}).join('');
      if(h!==m.pacote.sha256)throw Error('integridade');
      var texto=new TextDecoder('utf-8',{fatal:true}).decode(bytes),d=JSON.parse(texto);
      if(!validar(m,d))throw Error('dados inválidos');
      return {versao:m.versaoDados,dias:d.dias,santos:d.santos,salvoEm:salvoEm,texto:texto,manifesto:m};
    });
  }
  function salvar(p){
    if(!('caches' in window))return Promise.resolve();
    var registro={manifesto:p.manifesto,texto:p.texto,salvoEm:p.salvoEm};
    return caches.open(CACHE_DADOS).then(function(c){return c.put(CHAVE,new Response(JSON.stringify(registro),{headers:{'Content-Type':'application/json'}}))}).catch(function(){});
  }
  function recuperar(){
    if(!('caches' in window))return Promise.resolve(null);
    return caches.open(CACHE_DADOS).then(function(c){return c.match(CHAVE)}).then(function(r){return r?r.json():null}).then(function(r){
      if(!r||typeof r.texto!=='string')return null;
      return verificar(r.manifesto,new TextEncoder().encode(r.texto),r.salvoEm);
    }).catch(function(){return null});
  }
  function carregar(){
    if(tarefa)return tarefa;
    tarefa=fetch(manifesto,{cache:'no-cache'}).then(function(r){if(!r.ok)throw Error('manifesto indisponível');return r.json()}).then(function(m){
      if(m.publicacaoAutorizada!==true){estado='pendente';pacote=null;return null}
      if(!m.pacote||!/^pacote-[a-zA-Z0-9._-]+\.json$/.test(m.pacote.arquivo||''))throw Error('manifesto inválido');
      return fetch('./dados/calendario-liturgico/'+m.pacote.arquivo,{cache:'no-cache'}).then(function(r){if(!r.ok)throw Error('pacote indisponível');return r.arrayBuffer()}).then(function(bytes){return verificar(m,bytes,new Date().toISOString())}).then(function(p){pacote=p;estado='disponivel';return salvar(p)});
    }).catch(function(){return recuperar().then(function(p){pacote=p;estado=p?(navigator.onLine?'desatualizado':'offline'):(navigator.onLine?'indisponivel':'offline')})}).then(function(){return resultado(null)});
    return tarefa;
  }
  function dia(data){return carregar().then(function(){return resultado(pacote?pacote.dias.find(function(x){return x.data===data})||null:null)})}
  function campos(data,nome){return dia(data).then(function(r){return {estado:r.estado,versao:r.versao,valor:r.valor?r.valor[nome]??null:null}})}
  function todos(){return carregar().then(function(){return pacote?pacote.santos:[]})}
  window.addEventListener('online',function(){tarefa=null});
  window.addEventListener('offline',function(){if(pacote)estado='offline'});
  window.OveliaLiturgia={
    obterDia:dia,obterHoje:function(){return dia(hoje())},
    obterMes:function(ano,mes){return carregar().then(function(){var p=String(ano)+'-'+String(mes).padStart(2,'0')+'-';return resultado(pacote?pacote.dias.filter(function(x){return x.data.indexOf(p)===0}):[])})},
    obterAnoLiturgico:function(ano){return carregar().then(function(){return resultado(pacote?pacote.dias.filter(function(x){return x.anoLiturgico===ano}):[])})},
    obterTempo:function(d){return campos(d,'tempoLiturgico')},obterSemana:function(d){return campos(d,'semanaLiturgica')},
    obterCiclos:function(d){return dia(d).then(function(r){return {estado:r.estado,versao:r.versao,valor:r.valor?{dominical:r.valor.cicloDominical,ferial:r.valor.cicloFerial}:null}})},
    obterCelebracoes:function(d){return dia(d).then(function(r){return {estado:r.estado,versao:r.versao,valor:r.valor?{principal:r.valor.celebracaoPrincipalId,alternativas:r.valor.celebracoesAlternativasIds}:null}})},obterPreceito:function(d){return campos(d,'preceito')},
    obterSantos:function(d){return dia(d).then(function(r){return todos().then(function(a){return {estado:r.estado,versao:r.versao,valor:r.valor?a.filter(function(s){return r.valor.santosIds.indexOf(s.id)>=0}):[]}})})},
    obterSanto:function(id){return todos().then(function(a){return resultado(a.find(function(s){return s.id===id})||null)})},
    buscarSantos:function(termo){return todos().then(function(a){var q=normalizar(termo);return resultado(a.filter(function(s){return normalizar([s.nome].concat(s.aliases||[]).join(' ')).indexOf(q)>=0}))})},
    obterEstadoOffline:function(){return {estado:navigator.onLine?estado:'offline',versao:pacote?pacote.versao:null}},
    obterVersao:function(){return carregar().then(function(){return resultado(pacote?pacote.versao:null)})}
  };
})();
