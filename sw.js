/* Interface e dados litúrgicos locais consultados; APIs externas não são armazenadas. */
'use strict';
var CACHE='ovelia-shell-v73-u004c01c', CACHE_LEGADO='ovelia-liturgia-legado-v1'
var SHELL=[
  './','./index.html',
  './estilo.css?v=ove-u004-4','./favoritos.css?v=20261023-parte10','./biblia.css?v=20261024-versiculos-bpm1','./biblia-leitor.css?v=ove-u004-4','./biblia-hub.css?v=ove-u004-3',
  './calendario-liturgico.css?v=ove-exec-002','./navegacao-inferior.css?v=20261022-hotfix2','./identidade-visual.css?v=ove-u004-4',
  './inicio.css?v=ove-u004-4','./experiencia-liturgica.css?v=ove-u004-4','./ovelia-onda1.css?v=ove-u004-4','./ovelia-update002.css?v=ove-u004-4','./tema-escuro.css?v=ove-u004-4','./estudos.css?v=20261024-versiculos-legiveis1','./ovelia-pwa.css?v=20261019-1','./ovelia-interface.css?v=ove-u004-4',
  './inicio-dados.js?v=20261018-inicio1','./liturgia.js?v=20261020-liturgia11','./rotas-onda1.js?v=3','./referencias-liturgicas.js?v=update002-1','./nucleo-liturgico.js?v=ove-exec-004','./experiencia-liturgica.js?v=ove-onda1','./app.js?v=ove-u004-4',
  './navegacao-inferior.js?v=ove-rotas2','./favoritos.js?v=ove004c01a6-1','./biblia.js?v=ove004c01c-1','./liturgia-interna.js?v=ove004c01b-1','./biblia-leitor.js?v=ove-u004-3','./biblia-hub.js?v=ove-u004-3',
  './calendario-liturgico.js?v=ove-exec-002','./inicio.js?v=ove-cls1',
  './regras.js?v=20261019-estudos4','./trilha.js?v=ove-u004-6',
  './progresso.js?v=20261023-modulos1','./licoes-001-010.js?v=20261023-modulos1',
  './interface.js?v=20261024-versiculos-bpm1','./licoes-011-020.js?v=20261023-modulos1','./ovelia-pwa.js?v=20261019-2','./ovelia-kids.js?v=20261022-usabilidade2','./conta-config.js?v=update002-1','./conta-interface.js?v=update002-1','./conta-firebase.mjs','./local-first.js',
  './icone-128.png','./favicon-64.png','./apple-touch-icon.png','./ovelha.png','./ovelha-biblia.png','./pomba.png','./assets/personagens/ovelhinha/com-biblia.webp','./assets/personagens/pombinha/completa.webp',
  './pwa-192.png','./pwa-512.png','./manifest.webmanifest?v=20261129-identidade1'
]
self.addEventListener('install',function(event){
  event.waitUntil(caches.open(CACHE).then(function(cache){return cache.addAll(SHELL)}).then(function(){return self.skipWaiting()}));
});
var limpezaPendente=null;
function limparCachesAntigos(){
  if(limpezaPendente)return limpezaPendente;
  limpezaPendente=caches.keys().then(function(keys){
    /* Um worker anterior nunca deve apagar um cache ainda sendo instalado. */
    var atualVersao=/^ovelia-shell-v(\d+)/.exec(CACHE),numeroAtual=atualVersao?+atualVersao[1]:0;
    var antigas=keys.filter(function(key){var m=/^ovelia-shell-v(\d+)/.exec(key);return m&&+m[1]<numeroAtual});
    return caches.open(CACHE_LEGADO).then(function(destino){return Promise.all(antigas.map(function(nome){
      return caches.open(nome).then(function(origem){return origem.keys().then(function(reqs){return Promise.all(reqs.filter(function(req){return new URL(req.url).pathname.indexOf(new URL('./dados/liturgia/',self.registration.scope).pathname)===0}).map(function(req){return destino.match(req).then(function(existe){return existe||origem.match(req).then(function(res){if(res)return destino.put(req,res)})})}))})});
    }))}).then(function(){return Promise.all(antigas.map(function(nome){return caches.delete(nome)}))});
  });
  limpezaPendente=limpezaPendente.then(function(){limpezaPendente=null},function(e){limpezaPendente=null;throw e});
  return limpezaPendente;
}
self.addEventListener('activate',function(event){
  event.waitUntil(limparCachesAntigos().then(function(){return self.clients.claim()}));
});
self.addEventListener('message',function(event){if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',function(event){
  var req=event.request;
  if(req.method!=='GET')return;
  var url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  /* Um pedido iniciado pelo worker anterior pode recriar seu cache depois da ativação. */
  event.waitUntil(limparCachesAntigos().catch(function(){}));
  if(url.pathname.endsWith('.json')){
    var base=new URL('./dados/liturgia/',self.registration.scope).pathname;
    if(url.pathname.indexOf(base)!==0||!/^(?:\d{4}-\d{2}-\d{2}|index)\.json$/.test(url.pathname.slice(base.length)))return;
    event.respondWith(fetch(req).then(function(response){
      if(!response.ok)return response;
      var copy=response.clone();
      return caches.open(CACHE_LEGADO).then(function(cache){return cache.put(req,copy)}).catch(function(){}).then(function(){return response});
    }).catch(function(){return caches.match(req).then(function(hit){return hit||Response.error()})}));
    return;
  }
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).then(function(response){
      if(response&&response.ok){var copy=response.clone();caches.open(CACHE).then(function(cache){cache.put('./index.html',copy);});}
      return response;
    }).catch(function(){return caches.open(CACHE).then(function(cache){return cache.match(req).then(function(hit){return hit||cache.match('./index.html').then(function(index){return index||cache.match('./');});});});}));
    return;
  }
  if(/\.(?:css|m?js|png|webp|webmanifest|svg|woff2?)$/i.test(url.pathname)){
    event.respondWith(fetch(req).then(function(response){
      if(response&&response.ok){var copy=response.clone();caches.open(CACHE).then(function(cache){cache.put(req,copy);});}
      return response;
    }).catch(function(){return caches.open(CACHE).then(function(cache){return cache.match(req).then(function(hit){return hit||caches.match(req);});});}));
  }
});
