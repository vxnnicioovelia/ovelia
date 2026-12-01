/* Interface e dados litúrgicos locais consultados; APIs externas não são armazenadas. */
'use strict';
var CACHE='ovelia-shell-v52-ove-exec-002'
var SHELL=[
  './','./index.html',
  './estilo.css?v=20261025-auditoria1','./favoritos.css?v=20261023-parte10','./biblia.css?v=20261024-versiculos-bpm1','./biblia-leitor.css?v=20261024-leitor-tema-global4',
  './calendario-liturgico.css?v=ove-exec-002','./navegacao-inferior.css?v=20261022-hotfix2','./identidade-visual.css?v=20261129-1',
  './inicio.css?v=ove-exec-002','./experiencia-liturgica.css?v=ove-exec-002','./estudos.css?v=20261024-versiculos-legiveis1','./ovelia-pwa.css?v=20261019-1','./ovelia-interface.css?v=20261025-auditoria1',
  './inicio-dados.js?v=20261018-inicio1','./liturgia.js?v=20261020-liturgia11','./nucleo-liturgico.js?v=ove-exec-002','./experiencia-liturgica.js?v=ove-exec-002','./app.js?v=ove-exec-002',
  './navegacao-inferior.js?v=ove-exec-002','./favoritos.js?v=20261023-parte10','./biblia.js?v=20261024-versiculos-bpm1','./biblia-leitor.js?v=20261025-kindle-selector-fix1',
  './calendario-liturgico.js?v=ove-exec-002','./inicio.js?v=20261024-versiculos-bpm1',
  './regras.js?v=20261019-estudos4','./trilha.js?v=20261023-modulos1',
  './progresso.js?v=20261023-modulos1','./licoes-001-010.js?v=20261023-modulos1',
  './interface.js?v=20261024-versiculos-bpm1','./licoes-011-020.js?v=20261023-modulos1','./ovelia-pwa.js?v=20261019-2','./ovelia-kids.js?v=20261022-usabilidade2',
  './icone-128.png','./favicon-64.png','./apple-touch-icon.png','./ovelha.png','./ovelha-biblia.png','./pomba.png',
  './pwa-192.png','./pwa-512.png','./manifest.webmanifest?v=20261129-identidade1'
]
self.addEventListener('install',function(event){
  event.waitUntil(caches.open(CACHE).then(function(cache){return Promise.all(SHELL.map(function(url){return cache.add(url).catch(function(){/* Um recurso opcional ausente não deve cancelar o cache dos demais. */});}));}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(event){
  event.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(key){return key.indexOf('ovelia-shell-')===0&&key!==CACHE;}).map(function(key){return caches.delete(key);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener('message',function(event){if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',function(event){
  var req=event.request;
  if(req.method!=='GET')return;
  var url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.endsWith('.json')){
    var base=new URL('./dados/liturgia/',self.registration.scope).pathname;
    if(url.pathname.indexOf(base)!==0||!/^(?:\d{4}-\d{2}-\d{2}|index)\.json$/.test(url.pathname.slice(base.length)))return;
    event.respondWith(fetch(req).then(function(response){
      if(!response.ok)return response;
      var copy=response.clone();
      return caches.open(CACHE).then(function(cache){return cache.put(req,copy)}).catch(function(){}).then(function(){return response});
    }).catch(function(){return caches.match(req).then(function(hit){return hit||Response.error()})}));
    return;
  }
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).then(function(response){
      if(response&&response.ok){var copy=response.clone();caches.open(CACHE).then(function(cache){cache.put('./index.html',copy);});}
      return response;
    }).catch(function(){return caches.match(req).then(function(hit){return hit||caches.match('./index.html')||caches.match('./');});}));
    return;
  }
  if(/\.(?:css|js|png|webmanifest|svg|woff2?)$/i.test(url.pathname)){
    event.respondWith(fetch(req).then(function(response){
      if(response&&response.ok){var copy=response.clone();caches.open(CACHE).then(function(cache){cache.put(req,copy);});}
      return response;
    }).catch(function(){return caches.match(req);}));
  }
});
