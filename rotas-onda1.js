/* Rotas antigas continuam válidas; estado de navegação permanece somente nesta aba. */
(function(){
  'use strict';
  var areas=['home','liturgia','santos','biblia','oracoes','terco','rosario','estudos','favoritos','infantil','criatividade','instalarOvelia','sobre'];
  var memoria=Object.create(null),pilhas=Object.create(null),atual=null,voltando=false,indice=0,retorno=null;
  function analisar(hash){
    var raw=String(hash||'#home').replace(/^#\/?/,'').split('/'),id=raw[0]||'home';
    if(areas.indexOf(id)<0)return {id:'home',partes:[],valida:false};
    return {id:id,partes:raw.slice(1),valida:true};
  }
  function aba(id){if(id==='terco'||id==='rosario')return 'oracoes';if(['santos'].indexOf(id)>=0)return 'liturgia';return id}
  function registrar(){
    var h=location.hash||'#home',r=analisar(h);
    var destinoIndice=history.state&&history.state.oveliaIndice;
    if(typeof destinoIndice==='number'&&destinoIndice<indice&&atual&&aba(analisar(atual).id)!==aba(r.id)&&r.id!=='home'){
      if(destinoIndice>0){indice=destinoIndice;history.go(-destinoIndice);return}
      history.replaceState(Object.assign({},history.state||{},{oveliaIndice:0}),'','#home');h='#home';r=analisar(h);
    }
    if(atual)memoria[aba(analisar(atual).id)]={hash:atual,y:window.scrollY||0};
    var anteriorAba=atual&&aba(analisar(atual).id),novaAba=aba(r.id),anteriorPilha=pilhas[anteriorAba]||[];
    if(anteriorPilha.length&&anteriorPilha[anteriorPilha.length-1].hash===atual)anteriorPilha[anteriorPilha.length-1].y=window.scrollY||0;
    var pilha=pilhas[novaAba]||(pilhas[novaAba]=[]),estadoIndice=history.state&&history.state.oveliaIndice;
    if(retorno===h)retorno=null;
    else if(h==='#'+novaAba&&pilha.some(function(x){return x.hash===h})){
      while(pilha.length>1&&pilha[pilha.length-1].hash!==h)pilha.pop();
    }
    else if(typeof estadoIndice==='number'&&estadoIndice<indice&&pilha.some(function(x){return x.hash===h})){
      while(pilha.length>1&&pilha[pilha.length-1].hash!==h)pilha.pop();
    }else if(!pilha.length||pilha[pilha.length-1].hash!==h)pilha.push({hash:h,y:0});
    atual=h;
    var anterior=history.state&&history.state.oveliaIndice;
    if(typeof anterior==='number'){indice=anterior;voltando=true}
    else {indice++;history.replaceState(Object.assign({},history.state||{},{oveliaIndice:indice}),'',location.href);voltando=false}
    window.dispatchEvent(new CustomEvent('ovelia:rota',{detail:{rota:r,hash:h,voltando:voltando}}));
  }
  if(!history.state||typeof history.state.oveliaIndice!=='number'){
    var inicial=location.hash||'#home',primeira=analisar(inicial);
    if(primeira.valida&&primeira.id!=='home'){
      history.replaceState(Object.assign({},history.state||{},{oveliaIndice:0}),'','#home');
      history.pushState(Object.assign({},history.state||{},{oveliaIndice:1}),'',inicial);indice=1;
    }else history.replaceState(Object.assign({},history.state||{},{oveliaIndice:0}),'',location.href);
  }else indice=history.state.oveliaIndice;
  atual=location.hash||'#home';
  pilhas[aba(analisar(atual).id)]=[{hash:atual,y:window.scrollY||0}];
  window.addEventListener('hashchange',registrar);
  function abrirAba(id){
    var alvo=aba(id),corrente=aba(analisar(location.hash).id);
    if(atual)memoria[corrente]={hash:location.hash||'#home',y:window.scrollY||0};
    if(corrente===alvo){if((location.hash||'#home')!=='#'+id)location.hash=id;else window.scrollTo(0,0);return}
    var salva=memoria[alvo],destino=salva?salva.hash:'#'+id;
    if(destino===location.hash){window.scrollTo(0,salva?salva.y:0);return}
    /* A primeira saída do início conserva uma entrada para voltar ao início.
       Trocas posteriores substituem a entrada atual, sem acumular abas. */
    if(indice===0&&corrente==='home'&&alvo!=='home'){
      indice=1;history.pushState(Object.assign({},history.state||{},{oveliaIndice:indice}),'',location.href);
    }
    var anteriorUrl=location.href;
    history.replaceState(Object.assign({},history.state||{},{oveliaIndice:indice}),'',destino);
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:anteriorUrl,newURL:location.href}));
    if(salva)window.setTimeout(function(){window.scrollTo(0,salva.y)},50);
  }
  var toque=null;
  document.addEventListener('touchstart',function(e){if(e.touches.length===1&&e.touches[0].clientX<=20)toque={x:e.touches[0].clientX,y:e.touches[0].clientY};else toque=null},{passive:true});
  document.addEventListener('touchend',function(e){if(!toque||!e.changedTouches.length)return;var t=e.changedTouches[0],dx=t.clientX-toque.x,dy=Math.abs(t.clientY-toque.y);toque=null;if(dx<=100||dy>=45)return;var atualAba=aba(analisar(location.hash).id),pilha=pilhas[atualAba]||[];if(pilha.length>1){pilha.pop();var alvo=pilha[pilha.length-1];retorno=alvo.hash;location.hash=alvo.hash;window.setTimeout(function(){window.scrollTo(0,alvo.y)},50)}else if(atualAba!=='home')abrirAba('home');else if(indice>0)history.back()},{passive:true});
  window.OveliaRotas={analisar:analisar,abrirAba:abrirAba,aba:aba};
})();
