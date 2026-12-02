(function(){
  'use strict';
  var api=window.OveliaLiturgia;
  if(!api)return;
  var tempo=document.getElementById('tempoAtual'),hoje=document.getElementById('santoHoje'),status=document.getElementById('santosStatus'),lista=document.getElementById('santosLista'),detalhe=document.getElementById('santoDetalhe'),busca=document.getElementById('buscaSantos');
  function msg(r){return r.estado==='offline'?'Você está offline. O acervo aprovado não está disponível neste aparelho.':'Conteúdo em revisão editorial. Ainda não há dados aprovados disponíveis.'}
  function contexto(data){
    api.obterDia(data).then(function(r){
      var el=document.getElementById('litContextoNucleo'),input=document.getElementById('litDataEscolhida');if(!el||!input||input.value!==data)return;
      if(!r.valor){el.textContent=r.estado==='pendente'?'Calendário editorial em revisão. As referências existentes aparecem abaixo.':r.estado==='offline'?'Calendário editorial não salvo neste aparelho.':'Calendário editorial indisponível para esta data.';return}
      var d=r.valor;el.textContent=['Calendário editorial '+data,d.tempoLiturgico,d.semanaLiturgica?d.semanaLiturgica+'ª semana':null,d.corLiturgica?'Cor: '+d.corLiturgica:null,r.estado==='offline'?'Cópia salva offline':r.estado==='desatualizado'?'Cópia salva; não foi possível verificar atualização':null].filter(Boolean).join(' · ');
    });
  }
  function atualiza(){
    api.obterHoje().then(function(r){
      var d=r.valor;
      tempo.textContent=d&&d.tempoLiturgico?[d.tempoLiturgico,d.semanaLiturgica?d.semanaLiturgica+'ª semana':null,d.corLiturgica?'Cor: '+d.corLiturgica:null,r.estado==='offline'?'Cópia salva offline':r.estado==='desatualizado'?'Cópia salva; atualização não verificada':null].filter(Boolean).join(' · '):msg(r);
      var faixa=document.getElementById('resumoTempo');if(faixa)faixa.hidden=!(d&&d.tempoLiturgico);
    });
    var p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),o={};p.forEach(function(x){o[x.type]=x.value});
    api.obterSantos(o.year+'-'+o.month+'-'+o.day).then(function(r){hoje.textContent=r.valor.length?r.valor.map(function(s){return s.nome}).join(', '):'Ainda não disponível';});
  }
  function mostrarDetalhe(s){
    detalhe.textContent='';lista.hidden=true;detalhe.hidden=false;
    var voltar=document.createElement('button');voltar.type='button';voltar.className='btn g';voltar.textContent='Voltar à biblioteca';voltar.addEventListener('click',function(){detalhe.hidden=true;lista.hidden=false;busca.focus()});detalhe.appendChild(voltar);
    var h=document.createElement('h3');h.textContent=s.nome;detalhe.appendChild(h);
    ['identificacao','biografia','reflexao','oracao'].forEach(function(k){if(typeof s[k]==='string'&&s[k]){var p=document.createElement('p');p.textContent=s[k];detalhe.appendChild(p)}});
    if(s.fontesIds&&s.fontesIds.length){var f=document.createElement('p');f.textContent='Referências: '+s.fontesIds.join(', ');detalhe.appendChild(f)}
  }
  function pesquisar(){
    var q=busca.value;api.buscarSantos(q).then(function(r){
      lista.textContent='';detalhe.hidden=true;lista.hidden=false;
      if(!r.valor.length){status.textContent=r.estado==='disponivel'?(q?'Nenhum santo encontrado. Tente outro nome.':'Nenhum santo disponível no acervo.'):msg(r);return}
      status.textContent=r.valor.length+' resultado(s).';
      r.valor.forEach(function(s){var b=document.createElement('button');b.type='button';b.className='btn g santo-item';b.textContent=s.nome;b.addEventListener('click',function(){mostrarDetalhe(s)});lista.appendChild(b)});
    });
  }
  busca.addEventListener('input',pesquisar);atualiza();pesquisar();
  window.addEventListener('ovelia:liturgia-data',function(e){contexto(e.detail)});
  contexto(document.getElementById('litDataEscolhida').value);
  window.addEventListener('online',function(){atualiza();pesquisar()});
  document.addEventListener('visibilitychange',function(){document.body.classList.toggle('pagina-oculta',document.hidden);if(!document.hidden)atualiza()});
  var painel=document.getElementById('painelTexto'),mov=document.createElement('button');
  mov.type='button';mov.className='btn g';mov.id='movimentoBtn';
  var parado=false;try{parado=localStorage.getItem('ovelia-movimento-reduzido')==='1'}catch(e){}
  function aplicar(){document.body.classList.toggle('mascotes-parados',parado);mov.setAttribute('aria-pressed',String(parado));mov.textContent=parado?'Ativar animações dos mascotes':'Desativar animações dos mascotes'}
  mov.addEventListener('click',function(){parado=!parado;try{localStorage.setItem('ovelia-movimento-reduzido',parado?'1':'0')}catch(e){}aplicar()});painel.appendChild(mov);aplicar();
  var mascotes=document.querySelector('.home-mascotes');
  if(mascotes&&'IntersectionObserver' in window)new IntersectionObserver(function(entries){entries.forEach(function(e){mascotes.classList.toggle('fora-de-tela',!e.isIntersecting)})}).observe(mascotes);
})();
