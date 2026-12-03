/* Leitura de referências exatas usando a Bíblia já disponível na Ovelia. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.OveliaLeituraLiturgica=factory()})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 function consultar(ref,bib,parser){
  if(!bib||!parser||typeof bib.textoReferencia!=='function'||typeof bib.traducaoSelecionada!=='function')return Promise.reject(Error('Bíblia indisponível.'));
  if(bib.traducaoSelecionada()!=='bpm')return Promise.reject(Error('Esta tradução não está disponível para consulta interna.'));
  var parsed=parser.analisar(ref,bib.books);if(!parsed.ok)return Promise.reject(Error(parsed.motivo));
  return Promise.all(parsed.trechos.map(function(t){return bib.textoReferencia(parsed.livro.name+' '+parsed.capitulo+','+t.inicio+'-'+t.fim).then(function(r){
   var verses=r&&r.versiculos;if(!Array.isArray(verses)||verses.length!==t.fim-t.inicio+1)throw Error('Trecho incompleto.');
   verses.forEach(function(v,i){if(String(v.numero)!==String(t.inicio+i)||typeof v.texto!=='string'||!v.texto.trim())throw Error('Numeração não corresponde à referência.')});return verses;
  })})).then(function(partes){return {referencia:ref,versiculos:[].concat.apply([],partes)}});
 }
 function iniciar(){
  var area=document.getElementById('litDia'),pronta=false;if(!area)return;
  function atualizar(){if(!pronta&&(!window.OVELIA_BIBLIA||!window.OVELIA_BIBLIA.traducaoSelecionada()))return;area.querySelectorAll('.lit-bloco').forEach(function(bloco){
   var b=bloco.querySelector('[data-lit-biblia]');if(!b||bloco.querySelector('.lit-texto')||bloco.dataset.leituraInterna)return;
   bloco.dataset.leituraInterna='1';var aviso=document.createElement('p');aviso.className='muted-note';aviso.setAttribute('role','status');aviso.textContent='Consultando texto bíblico…';bloco.appendChild(aviso);
   consultar(b.getAttribute('data-lit-biblia'),window.OVELIA_BIBLIA,window.OveliaReferencias).then(function(r){
    if(!bloco.isConnected)return;aviso.remove();var texto=document.createElement('div');texto.className='lit-texto';r.versiculos.forEach(function(v){var p=document.createElement('p');p.textContent=String(v.numero)+' '+v.texto;texto.appendChild(p)});bloco.appendChild(texto);
    var credito=document.createElement('p');credito.className='muted-note';credito.textContent='Bíblia Portuguesa Mundial (BPM), domínio público, tradução em revisão. Texto bíblico correspondente; pode diferir do Lecionário oficial.';bloco.appendChild(credito);
    var acoes=document.createElement('div');acoes.className='row';[['ouvir','Ouvir leitura'],['copiar','Copiar leitura'],['compartilhar','Compartilhar leitura']].forEach(function(x){var button=document.createElement('button');button.type='button';button.className='btn g';button.dataset.litAcao=x[0];button.textContent=x[1];acoes.appendChild(button)});bloco.appendChild(acoes);var status=document.createElement('p');status.className='muted-note';status.dataset.litAcaoStatus='';status.setAttribute('role','status');bloco.appendChild(status);
   }).catch(function(e){if(bloco.isConnected){aviso.textContent='Texto não disponível aqui.';var fonte=document.getElementById('litFonteAlternativa');if(fonte)fonte.hidden=false}});
  })}
  window.addEventListener('ovelia:liturgia-renderizada',atualizar);window.addEventListener('ovelia:biblia-pronta',function(){pronta=true;atualizar()});atualizar();
 }
 if(typeof window!=='undefined'&&typeof document!=='undefined')iniciar();
 return {consultar:consultar};
});
