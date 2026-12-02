/* Interpretação conservadora: não adivinha numeração, subdivisões nem alternativas. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.OveliaReferencias=factory()})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  var aliases={gn:'GEN',ex:'EXO',lv:'LEV',nm:'NUM',dt:'DEU',js:'JOS',jz:'JDG',rt:'RUT',is:'ISA',jr:'JER',ez:'EZK',dn:'DAG',os:'HOS',jl:'JOL',am:'AMO',ab:'OBA',jn:'JON',mq:'MIC',na:'NAM',hab:'HAB',sf:'ZEP',ag:'HAG',zc:'ZEC',ml:'MAL',sl:'PSA',salmo:'PSA',salmos:'PSA',pr:'PRO',sb:'WIS',eclo:'SIR',br:'BAR',mt:'MAT',mc:'MRK',lc:'LUK',jo:'JHN',at:'ACT',rm:'ROM',gl:'GAL',ef:'EPH',fl:'PHP',cl:'COL',hb:'HEB',tg:'JAS',jd:'JUD',ap:'REV','1cor':'1CO','2cor':'2CO','1corintios':'1CO','2corintios':'2CO','1pd':'1PE','2pd':'2PE','1jo':'1JN','2jo':'2JN','3jo':'3JN'};
  function normal(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\./g,'').replace(/\s+/g,'').toLowerCase()}
  function parse(text,books){
    var original=String(text||'').trim(),m=/^(.+?)\s*(\d+)\s*,\s*(.+)$/.exec(original);
    if(!m)return {ok:false,motivo:'Referência incompleta ou em formato não reconhecido.'};
    var name=normal(m[1]),book=(books||[]).find(function(b){return normal(b.name)===name||normal(b.code)===name||b.code===aliases[name]});
    if(!book)return {ok:false,motivo:'Livro não reconhecido com segurança.'};
    if(book.code==='PSA')return {ok:false,motivo:'Numeração dos salmos ainda precisa ser validada para esta tradução.'};
    var chapter=+m[2],rest=m[3].trim().replace(/[–—]/g,'-');
    if(chapter<1||chapter>book.chapters)return {ok:false,motivo:'Capítulo fora do catálogo.'};
    if(!/^\d+(?:\s*-\s*\d+)?(?:\s*[. ;]\s*\d+(?:\s*-\s*\d+)?)*$/.test(rest))return {ok:false,motivo:'Subdivisão, alternativa ou múltiplos capítulos exigem validação antes da leitura.'};
    var ranges=rest.split(/[.;\s]+/).filter(Boolean),segments=[];
    for(var i=0;i<ranges.length;i++){var v=/^(\d+)(?:-(\d+))?$/.exec(ranges[i]);if(!v)return {ok:false,motivo:'Intervalo não reconhecido.'};var a=+v[1],b=+(v[2]||v[1]);if(a<1||b<a||b-a>200)return {ok:false,motivo:'Intervalo inválido.'};segments.push({inicio:a,fim:b})}
    return {ok:true,original:original,livro:book,capitulo:chapter,trechos:segments};
  }
  return {analisar:parse};
});
