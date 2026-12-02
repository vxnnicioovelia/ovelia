/* Ovelia — site estático. Sem cadastro e sem coleta de dados pessoais.
   Perfil, preferências de leitura e progresso de estudo ficam somente no armazenamento local deste aparelho. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
function esc(t){var d=document.createElement('div');d.textContent=t==null?'':t;return d.innerHTML}

/* ---------- Perfis e navegação ---------- */
var PROFILE_NAMES={kids:'Pequenas Ovelias',adult:'Ovelias em Caminhada',senior:'Ovelias Sábias'};
var profile='';
try{profile=localStorage.getItem('ovelia-perfil')||''}catch(e){}
/* Migra a escolha antiga sem obrigar a pessoa a selecionar o perfil novamente. */
var PERFIL_ANTIGO={easy:'senior','60+':'senior','60':'senior',idoso:'senior',normal:'adult',adulto:'adult',infantil:'kids',crianca:'kids','criança':'kids'};
if(PERFIL_ANTIGO[profile])profile=PERFIL_ANTIGO[profile];
/* Evita que um valor antigo/inválido deixe a tela inicial sem escolha de perfil. */
if(['kids','adult','senior'].indexOf(profile)<0)profile='';
var perfilInicio=$('#perfilInicio'),perfilBtn=$('#perfilBtn'),perfilAtual=$('#perfilAtual');
var kidsHome=$('#kidsHome'),seniorHome=$('#seniorHome');
function pagesForProfile(){
  if(profile==='kids')return [['home','Início'],['infantil','Histórias e quiz'],['criatividade','Criatividade'],['oracoes','Orações infantis'],['favoritos','Favoritos infantis'],['instalarOvelia','Instalar Ovelia']];
  if(profile==='senior')return [['home','Início'],['liturgia','Liturgia diária'],['santos','Biblioteca de Santos'],['oracoes','Oração e terço'],['biblia','Bíblia'],['favoritos','Favoritos'],['instalarOvelia','Instalar Ovelia'],['sobre','Sobre']];
  return [['home','Início'],['liturgia','Liturgia'],['santos','Biblioteca de Santos'],['biblia','Bíblia'],['oracoes','Oração e terço'],['estudos','Estudos bíblicos'],['favoritos','Favoritos'],['infantil','Área infantil'],['instalarOvelia','Instalar Ovelia'],['sobre','Sobre']];
}
var PAGES=pagesForProfile(),menu=$('#menu'),menuBtn=$('#menuBtn');
function renderMenu(){PAGES=pagesForProfile();menu.innerHTML=PAGES.map(function(p){return '<li><a href="#'+p[0]+'">'+p[1]+'</a></li>'}).join('')}
function setProfileControls(){
  var senior=profile==='senior',kids=profile==='kids';
  var contrasteTopo=$('#aCont');if(contrasteTopo){contrasteTopo.textContent=senior?'Alto contraste':'Contraste';contrasteTopo.setAttribute('aria-label','Ativar ou desativar alto contraste');}
  var compact=profile==='adult';
  var voicePanel=$('#vozControles'),voiceToggle=$('#vozToggle');
  if(voicePanel&&voiceToggle){voicePanel.hidden=true;voicePanel.classList.remove('voz-aberto');voiceToggle.setAttribute('aria-expanded','false')}
  $('#textoBtn').hidden=false;$('#temaBtn').hidden=false;
  var contrasteTopo=$('#aCont');if(contrasteTopo)contrasteTopo.hidden=true;
  $('#perfilBtn').hidden=false; /* Kids precisa sempre ter caminho de volta. */
  /* O contraste fica concentrado no painel Aa para evitar dois botões com a mesma função. */
}
function applyProfile(){
  document.body.classList.remove('perfil-kids','perfil-senior','perfil-easy','perfil-adult');
  if(profile==='adult')document.body.classList.add('perfil-adult');
  if(profile==='kids')document.body.classList.add('perfil-kids');
  if(profile==='senior')document.body.classList.add('perfil-senior');
  $$('[data-profile]',perfilInicio).forEach(function(b){var on=b.getAttribute('data-profile')===profile;b.setAttribute('aria-pressed',String(on));b.classList.toggle('selecionado',on)});
  perfilAtual.textContent=profile?'Perfil ativo: '+PROFILE_NAMES[profile]+'. Para mudar, toque em “Trocar perfil”.':'';
  renderMenu();setProfileControls();
  if(kidsHome)kidsHome.hidden=profile!=='kids';
  if(seniorHome)seniorHome.hidden=profile!=='senior';
  var prayerTitle=$('#oracoes h2');if(prayerTitle)prayerTitle.textContent=profile==='kids'?'Orações para crianças':'Orações';
  if(typeof renderPrayerLibrary==='function')renderPrayerLibrary();
  try{if(profile)localStorage.setItem('ovelia-perfil',profile)}catch(e){}
  if(perfilInicio)perfilInicio.hidden=!!profile;
  if(profile==='senior'){
    try{if(localStorage.getItem('ovelia-letra-normal')===null)localStorage.setItem('ovelia-letra-normal',String(tam))}catch(e){}
    tam=Math.max(1,tam);applyPrefs();
  }
  if(profile==='kids')applyPrefs();
  if(profile==='adult'){
    try{if(localStorage.getItem('ovelia-letra-normal')!==null)tam=+(localStorage.getItem('ovelia-letra-normal')||0)}catch(e){}
    applyPrefs();
  }
}
function chooseProfile(p){
  if(['kids','adult','senior'].indexOf(p)<0)return;
  var old=profile;
  if(p==='senior'&&old!=='senior'){try{localStorage.setItem('ovelia-letra-normal',String(tam))}catch(e){}}
  if(p==='adult'&&old==='senior'){try{tam=+(localStorage.getItem('ovelia-letra-normal')||0)}catch(e){tam=0}}
  profile=p;applyProfile();if(location.hash!=='#home')location.hash='home';else show(false);
}
$$('[data-profile]').forEach(function(b){b.addEventListener('click',function(){chooseProfile(b.getAttribute('data-profile'))})});
function openProfileChooser(){
  if(profile==='kids'&&!window.confirm('Sair das Pequenas Ovelias? Peça ajuda a um adulto.'))return;
  perfilInicio.hidden=false;
  var first=$('[data-profile].selecionado',perfilInicio)||$('[data-profile]',perfilInicio);if(first)first.focus();
}
perfilBtn.addEventListener('click',openProfileChooser);
/* Mantém o foco dentro do seletor enquanto ele estiver aberto. */
perfilInicio.addEventListener('keydown',function(e){
  if(perfilInicio.hidden)return;
  if(e.key==='Escape'){
    if(profile){e.preventDefault();perfilInicio.hidden=true;perfilBtn.focus()}
    else e.preventDefault();
    return;
  }
  if(e.key!=='Tab')return;
  var itens=$$('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',perfilInicio).filter(function(el){return !el.hidden});
  if(!itens.length)return;
  var first=itens[0],last=itens[itens.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
var menuNav=menu?menu.closest('nav[aria-label="Menu principal"]'):null;
function toggleMainMenu(force){var o=typeof force==='boolean'?force:!menu.classList.contains('open');menu.classList.toggle('open',o);if(menuNav)menuNav.classList.toggle('menu-aberto',o);if(menuBtn)menuBtn.setAttribute('aria-expanded',String(o));return o;}
if(menuBtn)menuBtn.addEventListener('click',function(){toggleMainMenu()});
var menuVoltar=$('#menuVoltar');if(menuVoltar)menuVoltar.addEventListener('click',function(){toggleMainMenu(false);if(menuBtn)menuBtn.focus()});document.addEventListener('keydown',function(e){if(e.key==='Escape'&&menu.classList.contains('open')){toggleMainMenu(false);if(menuBtn)menuBtn.focus()}});
window.OveliaMainMenu={toggle:toggleMainMenu,close:function(){toggleMainMenu(false)}};
renderMenu();
if(!profile){perfilInicio.hidden=false;var firstProfile=$('[data-profile]',perfilInicio);if(firstProfile)firstProfile.focus()}
function show(first){
  var rota=window.OveliaRotas?window.OveliaRotas.analisar(location.hash):{id:location.hash.slice(1),partes:[]},id=rota.id;if(!$('section.pg[id="'+id+'"]'))id='home';
  if(profile==='kids'&&['liturgia','santos','terco','rosario','estudos','biblia','sobre'].indexOf(id)>=0){id='home';if(location.hash!=='#home')history.replaceState(null,'',location.pathname+location.search+'#home');}
  $$('section.pg').forEach(function(s){s.classList.toggle('on',s.id===id)});
  $$('#menu a').forEach(function(a){if(a.getAttribute('href')==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  menu.classList.remove('open');if(menuNav)menuNav.classList.remove('menu-aberto');if(menuBtn)menuBtn.setAttribute('aria-expanded','false');
  if(typeof Voz!=='undefined')Voz.parar();
  window.scrollTo(0,0);
  var t=PAGES.filter(function(p){return p[0]===id})[0],subTitles={terco:'Terço guiado',rosario:'Santo Rosário'};document.title=(id==='home'?(profile==='kids'?'Pequenas Ovelias — histórias e orações':profile==='senior'?'Ovelias Sábias — fé e oração':'Ovelia — Bíblia, Liturgia Diária e orações católicas'):((t?t[1]:subTitles[id]||id)+' — Ovelia'));
  if(!first){var h=$('#'+id+' h1,#'+id+' h2');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}}
  if(id==='liturgia'&&rota.partes[0]&&/^\d{4}-\d{2}-\d{2}$/.test(rota.partes[0])){var data=$('#litDataEscolhida');if(data&&dataDeIso(rota.partes[0])){data.value=rota.partes[0];data.dispatchEvent(new Event('change',{bubbles:true}))}}
  if(id==='biblia'&&rota.partes.length>=2&&/^[A-Z0-9]{2,4}$/i.test(rota.partes[0])&&/^\d+$/.test(rota.partes[1])){var livro=rota.partes[0].toUpperCase(),cap=+rota.partes[1];setTimeout(function(){if(window.OVELIA_BIBLIA)window.OVELIA_BIBLIA.abrir(livro,cap)},100)}
}
window.addEventListener('hashchange',function(){show(false)});
document.addEventListener('click',function(e){
  var g=e.target.closest('[data-scroll]');if(g){var el=document.getElementById(g.getAttribute('data-scroll'));if(el){el.scrollIntoView();el.setAttribute('tabindex','-1');el.focus({preventScroll:true})}}
});

/* ---------- Tema claro/escuro e controle único de texto ---------- */
var temaBtn=$('#temaBtn'),temaIcone=$('#temaIcone'),textoBtn=$('#textoBtn'),painelTexto=$('#painelTexto'),textoRange=$('#textoRange'),textoPreview=$('#textoPreview'),altoContrasteBtn=$('#altoContrasteBtn'),temaSelect=$('#temaSelect'),fonteSelect=$('#fonteSelect'),filtroQuente=$('#filtroQuente'),filtroIntensidade=$('#filtroIntensidade'),filtroPreview=$('#filtroPreview');
var preferenciaTema='auto',mediaEscuro=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
function temaAtual(){return document.body.classList.contains('tema-escuro')?'dark':'light'}
function aplicarTema(tema,guardar){preferenciaTema=tema==='dark'||tema==='light'?tema:'auto';var efetivo=preferenciaTema==='auto'?(mediaEscuro&&mediaEscuro.matches?'dark':'light'):preferenciaTema;document.body.classList.toggle('tema-escuro',efetivo==='dark');document.body.classList.toggle('tema-claro',efetivo==='light');temaIcone.textContent=efetivo==='dark'?'☀':'☾';temaBtn.setAttribute('aria-label',efetivo==='dark'?'Ativar tema claro':'Ativar tema escuro');temaBtn.setAttribute('aria-pressed',String(efetivo==='dark'));if(temaSelect)temaSelect.value=preferenciaTema;if(guardar){try{localStorage.setItem('ovelia-tema',preferenciaTema)}catch(e){}}}
var temaGuardado=null;try{temaGuardado=localStorage.getItem('ovelia-tema')}catch(e){};aplicarTema(temaGuardado==='dark'||temaGuardado==='light'?temaGuardado:'auto',false);
if(mediaEscuro){var temaMudou=function(){if(preferenciaTema==='auto')aplicarTema('auto',false)};if(mediaEscuro.addEventListener)mediaEscuro.addEventListener('change',temaMudou);else if(mediaEscuro.addListener)mediaEscuro.addListener(temaMudou)}
if(temaSelect)temaSelect.addEventListener('change',function(){aplicarTema(temaSelect.value,true)});
temaBtn.addEventListener('click',function(){aplicarTema(temaAtual()==='dark'?'light':'dark',true)});
function aplicarFiltro(){var ligado=!!(filtroQuente&&filtroQuente.checked),nivel=filtroIntensidade?+filtroIntensidade.value:20;document.body.classList.toggle('filtro-quente-ativo',ligado);document.documentElement.classList.toggle('filtro-quente-global',ligado);document.documentElement.style.setProperty('--ovelia-filtro-quente',String(nivel/45));document.documentElement.style.setProperty('--ovelia-filtro-quente-percent',nivel+'%');document.documentElement.style.setProperty('--ovelia-filtro-quente-opacidade',String(ligado?(nivel/45)*0.42:0));if(filtroPreview){filtroPreview.style.setProperty('--preview-calor',String(nivel/45));filtroPreview.style.setProperty('--preview-calor-percent',nivel+'%');filtroPreview.classList.add('preview-quente')}try{localStorage.setItem('ovelia-filtro-quente',JSON.stringify({ativo:ligado,intensidade:nivel}))}catch(e){}}
try{var fq=JSON.parse(localStorage.getItem('ovelia-filtro-quente')||'null');if(fq&&typeof fq==='object'){filtroQuente.checked=!!fq.ativo;filtroIntensidade.value=Math.max(0,Math.min(45,+fq.intensidade||0))}}catch(e){}
if(filtroQuente)filtroQuente.addEventListener('change',aplicarFiltro);if(filtroIntensidade)filtroIntensidade.addEventListener('input',aplicarFiltro);aplicarFiltro();
if(fonteSelect){try{fonteSelect.value=localStorage.getItem('ovelia-fonte-legivel')==='1'?'legivel':'padrao'}catch(e){};document.body.classList.toggle('fonte-legivel',fonteSelect.value==='legivel');fonteSelect.addEventListener('change',function(){document.body.classList.toggle('fonte-legivel',fonteSelect.value==='legivel');try{localStorage.setItem('ovelia-fonte-legivel',fonteSelect.value==='legivel'?'1':'0')}catch(e){}})}
textoBtn.addEventListener('click',function(){var abrir=painelTexto.hidden; painelTexto.hidden=!abrir;textoBtn.setAttribute('aria-expanded',String(abrir));if(abrir)textoRange.focus()});
textoRange.addEventListener('input',function(){tam=+textoRange.value;applyPrefs();textoPreview.className='';textoPreview.style.fontSize=['1rem','1.18rem','1.4rem'][tam]});
$('#textoPadrao').addEventListener('click',function(){tam=0;textoRange.value='0';applyPrefs();textoPreview.style.fontSize='1rem';if(fonteSelect)fonteSelect.value='padrao';document.body.classList.remove('fonte-legivel');if(filtroQuente)filtroQuente.checked=false;if(filtroIntensidade)filtroIntensidade.value='20';if(fonteSelect){try{localStorage.setItem('ovelia-fonte-legivel','0')}catch(e){}}body.classList.remove('contraste');var ct=$('#aCont');if(ct)ct.setAttribute('aria-pressed','false');if(altoContrasteBtn)altoContrasteBtn.setAttribute('aria-pressed','false');applyPrefs();aplicarFiltro();aplicarTema('auto',true)});
altoContrasteBtn.addEventListener('click',function(){var on=body.classList.toggle('contraste');altoContrasteBtn.setAttribute('aria-pressed',String(on));var ct=$('#aCont');if(ct)ct.setAttribute('aria-pressed',String(on));applyPrefs()});
/* ---------- Acessibilidade: letra e contraste (só preferências locais) ---------- */
var tam=0,body=document.body;
function applyPrefs(){body.classList.remove('t1','t2');if(tam)body.classList.add('t'+tam);if(textoRange)textoRange.value=String(tam);if(textoPreview)textoPreview.style.fontSize=['1rem','1.18rem','1.4rem'][tam];if(altoContrasteBtn)altoContrasteBtn.setAttribute('aria-pressed',String(body.classList.contains('contraste')));
  try{localStorage.setItem('ovelia-letra',tam);localStorage.setItem('ovelia-contraste',body.classList.contains('contraste')?'1':'0')}catch(e){}}
try{tam=+localStorage.getItem('ovelia-letra')||0;if(localStorage.getItem('ovelia-contraste')==='1'){body.classList.add('contraste')}}catch(e){}
if(window.matchMedia&&window.matchMedia('(prefers-contrast: more)').matches&&!body.classList.contains('contraste')){try{if(localStorage.getItem('ovelia-contraste')===null)body.classList.add('contraste')}catch(e){}}
var cb=$('#aCont');if(cb){cb.setAttribute('aria-pressed',body.classList.contains('contraste'));cb.addEventListener('click',function(){var on=body.classList.toggle('contraste');cb.setAttribute('aria-pressed',on);applyPrefs()});}
applyPrefs();


/* ---------- Leitura em voz alta: compatibilidade reforçada com Safari/iPhone ---------- */
var Voz=(function(){
  var ok=('speechSynthesis' in window)&&('SpeechSynthesisUtterance' in window),voices=[],sel=$('#vozSel'),vel=$('#vozVel'),st=$('#vozStatus'),pz=$('#vozPausa'),prefV=null,queue=[],active=false,runId=0,current=null,startTimer=null,watchdog=null;
  try{prefV=localStorage.getItem('ovelia-voz');vel.value=localStorage.getItem('ovelia-vel')||'0.85'}catch(e){}
  if(!ok){document.body.classList.add('sem-voz');st.textContent='A leitura por voz não é compatível com este navegador. Atualize o Safari ou tente outro navegador.';return {disponivel:function(){return false},falar:function(){st.textContent='A leitura por voz não está disponível neste navegador.'},parar:function(){},texto:function(){return ''}}}
  function carregar(){
    try{voices=window.speechSynthesis.getVoices()||[]}catch(e){voices=[]}
    function rank(v){
      var lang=(v.lang||'').replace('_','-').toLowerCase(),name=(v.name||'').toLowerCase(),score=0;
      if(lang==='pt-br')score+=300;
      else if(lang.indexOf('pt-')===0||lang==='pt')score+=200;
      if(/natural|enhanced|premium|neural/i.test(name))score+=20;
      if(/compact|basic/i.test(name))score-=10;
      return score;
    }
    voices.sort(function(a,b){return rank(b)-rank(a)});
    var old=sel.value,html='';
    voices.forEach(function(v,i){html+='<option value="'+i+'">'+esc((v.name||'Voz')+' ('+(v.lang||'idioma não informado')+')')+'</option>'});
    sel.innerHTML=html;
    var chosen=-1;
    voices.forEach(function(v,i){if(prefV&&(v.name+'|'+v.lang)===prefV)chosen=i});
    if(chosen<0)voices.forEach(function(v,i){if(chosen<0&&prefV&&v.name===prefV)chosen=i});
    if(chosen>=0)sel.value=String(chosen);
    else if(voices.length){sel.value='0';try{prefV=voices[0].name+'|'+voices[0].lang}catch(e){}}
    sel.disabled=!voices.length;
    var hasPt=voices.some(function(v){return /^pt([_-]|$)/i.test(v.lang||'')});
    if(!voices.length){
      st.textContent='O navegador ainda não disponibilizou vozes. Aguarde um instante ou confira as vozes instaladas nas configurações do aparelho.';
    } else if(!hasPt){
      st.textContent='Não há voz em português disponível neste aparelho. Você pode escolher uma voz listada, mas a pronúncia em português pode não ser correta.';
    } else {
      st.textContent='Vozes disponíveis no aparelho; português brasileiro aparece primeiro. A Ovelia só lista vozes reais fornecidas pelo dispositivo. Se a página estiver traduzida pelo navegador, escolha uma voz do idioma traduzido.';
    }
  }
  carregar();
  if(window.speechSynthesis.addEventListener)window.speechSynthesis.addEventListener('voiceschanged',carregar);
  window.speechSynthesis.onvoiceschanged=carregar;
  sel.addEventListener('change',function(){try{var v=voices[+sel.value];if(v){prefV=v.name+'|'+v.lang;localStorage.setItem('ovelia-voz',prefV)}}catch(e){}});
  vel.addEventListener('input',function(){try{localStorage.setItem('ovelia-vel',vel.value)}catch(e){}});
  function parar(silent){var was=active||window.speechSynthesis.speaking||window.speechSynthesis.paused;runId++;queue=[];active=false;current=null;if(startTimer){clearTimeout(startTimer);startTimer=null}if(watchdog){clearTimeout(watchdog);watchdog=null}try{window.speechSynthesis.cancel()}catch(e){}pz.textContent='Pausar';if(!silent)st.textContent=was?'Leitura interrompida.':''}
  function next(id){
    if(id!==runId)return;
    if(!queue.length){active=false;current=null;if(watchdog){clearTimeout(watchdog);watchdog=null}pz.textContent='Pausar';st.textContent='Leitura concluída.';return}
    var part=queue.shift(),u=new SpeechSynthesisUtterance(part),v=voices[+sel.value];current=u;
    /* A língua da fala deve acompanhar a voz escolhida. Isso permite que vozes inglesas/espanholas leiam páginas traduzidas pelo navegador; para texto em português, prefira uma voz pt-BR. */u.lang=(v&&v.lang)||'pt-BR';if(v)u.voice=v;u.rate=+vel.value||0.85;u.pitch=1;u.volume=1;
    u.onstart=function(){if(id!==runId)return;if(watchdog){clearTimeout(watchdog);watchdog=null}st.textContent='Reproduzindo áudio…';};
    u.onend=function(){if(id===runId){current=null;if(watchdog){clearTimeout(watchdog);watchdog=null}var fim=(part.slice(-1)==='?'||part.slice(-1)==='!')?380:(part.slice(-1)==='.'?300:180);startTimer=setTimeout(function(){next(id)},fim)}};
    u.onerror=function(e){if(id!==runId)return;if(e.error==='canceled'||e.error==='interrupted')return;if(watchdog){clearTimeout(watchdog);watchdog=null}active=false;current=null;st.textContent='O navegador informou que não conseguiu reproduzir a voz ('+(e.error||'erro')+'). Verifique o volume e as vozes do iPhone.'};
    try{
      window.speechSynthesis.speak(u);
      if(watchdog)clearTimeout(watchdog);
      watchdog=setTimeout(function(){if(id===runId&&active&&current===u&&!window.speechSynthesis.speaking){st.textContent='O iPhone não iniciou o áudio. Verifique o volume, o modo silencioso e Ajustes > Acessibilidade > Conteúdo Falado.'}},3500);
    }catch(e){active=false;current=null;st.textContent='Não foi possível iniciar o áudio: '+(e&&e.message?e.message:'erro do navegador')+'.'}
  }
  function partir(t){var r=t.match(/[^.!?;:\n]+[.!?;:]?\s*/g)||[t],o=[],c='';r.forEach(function(x){if((c+x).length>160&&c){o.push(c);c=x}else c+=x});if(c)o.push(c);return o}
  function falar(txt,tit){
    txt=(txt||'').replace(/\s+/g,' ').trim();if(!txt){st.textContent='Não há texto para ler nesta seção.';return}
    carregar();var precisaCancelar=active||window.speechSynthesis.speaking||window.speechSynthesis.pending||window.speechSynthesis.paused;runId++;var id=runId;queue=partir(txt);active=true;st.textContent='Toque recebido. Preparando áudio: '+(tit||'texto')+'.';
    if(startTimer){clearTimeout(startTimer);startTimer=null}if(precisaCancelar){try{window.speechSynthesis.cancel()}catch(e){}}pz.textContent='Pausar';
    /* Inicia a primeira fala dentro do toque do usuário; no Safari móvel, adiar speak() pode bloquear o áudio. */
    try{next(id)}catch(e){active=false;current=null;st.textContent='Não foi possível iniciar a leitura neste aparelho: '+(e&&e.message?e.message:'erro do navegador')+'.'}
  }
  $('#vozPag').addEventListener('click',function(){var s=$('section.pg.on');if(!s){st.textContent='Abra uma seção para ouvir o conteúdo.';return}var h=s.querySelector('h1,h2');falar(texto(s),h?h.textContent:'página')});
  var vozToggle=$('#vozToggle'),vozControles=$('#vozControles');if(vozToggle&&vozControles){vozToggle.addEventListener('click',function(){var abrir=vozControles.hidden;vozControles.hidden=!abrir;vozToggle.setAttribute('aria-expanded',String(abrir));vozControles.classList.toggle('voz-aberto',abrir);if(abrir)$('#vozPag').focus()})}
  var testar=$('#vozTestar');if(testar)testar.addEventListener('click',function(){falar('Olá! Esta é a voz da Ovelia. Se você está ouvindo esta mensagem, a leitura por áudio está funcionando.','teste de áudio')});
  var diagnostico=$('#vozDiagnostico');if(diagnostico)diagnostico.addEventListener('click',function(){diagnosticar()});
  pz.addEventListener('click',function(){if(window.speechSynthesis.paused){window.speechSynthesis.resume();pz.textContent='Pausar';st.textContent='Leitura retomada.'}else if(window.speechSynthesis.speaking){window.speechSynthesis.pause();pz.textContent='Continuar';st.textContent='Leitura pausada.'}});
  $('#vozParar').addEventListener('click',function(){parar(false)});
  $('#vozCfg').addEventListener('click',function(){var o=$('#vozOpc');o.hidden=!o.hidden;this.setAttribute('aria-expanded',!o.hidden);if(!o.hidden)carregar()});
  window.addEventListener('pagehide',function(){parar(true)});
  function texto(no,tudo){var c=no.cloneNode(true);$$('button,select,input,label,script,.beads,.prog,.vozbar,[aria-hidden="true"],[hidden],.perfil-overlay',c).forEach(function(x){x.parentNode&&x.parentNode.removeChild(x)});
    if(!tudo)$$('details',c).forEach(function(d){if(!d.open)[].slice.call(d.children).forEach(function(x){if(x.tagName!=='SUMMARY')d.removeChild(x)})});
    $$('h1,h2,h3,p,li,summary,div,td,th,caption,small,a.btn,.tag',c).forEach(function(x){x.appendChild(document.createTextNode('. '))});
    return c.textContent.replace(/\.\s*\.(\s*\.)*/g,'.').replace(/([!?:;])\s*\./g,'$1')}
  function diagnosticar(){
    st.textContent='Botão acionado. Verificando se o navegador inicia a voz…';
    if(!ok){st.textContent='Este navegador não oferece a função de leitura por voz. Abra o site no Safari atualizado.';return}
    var was=active||window.speechSynthesis.speaking||window.speechSynthesis.pending||window.speechSynthesis.paused;
    if(was){try{window.speechSynthesis.cancel()}catch(e){}}
    active=false;queue=[];current=null;runId++;var id=runId,started=false,ended=false,u;
    try{u=new SpeechSynthesisUtterance('Olá. Este é o teste de áudio da Ovelia.');u.lang='pt-BR';u.volume=1;u.rate=1;
      u.onstart=function(){if(id!==runId)return;started=true;st.textContent='A voz começou a tocar. Se não estiver ouvindo, confira o volume de mídia do iPhone.'};
      u.onend=function(){if(id!==runId)return;ended=true;st.textContent='Teste concluído. Se não ouviu a voz, o problema está na reprodução do navegador ou nas configurações de áudio do aparelho.'};
      u.onerror=function(e){if(id!==runId)return;st.textContent='O navegador retornou erro de áudio ('+(e&&e.error?e.error:'sem detalhe')+'). Tente abrir a Ovelia no Safari e confira Ajustes > Acessibilidade > Conteúdo Falado.'};
      window.speechSynthesis.speak(u);
      setTimeout(function(){if(id!==runId||started||ended)return;if(!window.speechSynthesis.speaking){st.textContent='O botão foi acionado, mas o Safari não iniciou a voz. Recarregue a página e teste novamente; se persistir, será preciso usar áudio pré-gravado em vez da voz do navegador.'}},3000);
    }catch(e){st.textContent='Falha ao iniciar o teste: '+(e&&e.message?e.message:'erro do navegador')+'.'}
  }
  return {disponivel:function(){return voices.length>0},falar:falar,parar:function(){parar(false)},pausar:function(){if(window.speechSynthesis.speaking&&!window.speechSynthesis.paused){window.speechSynthesis.pause();pz.textContent='Continuar';st.textContent='Leitura pausada.'}},continuar:function(){if(window.speechSynthesis.paused){window.speechSynthesis.resume();pz.textContent='Pausar';st.textContent='Leitura retomada.'}},texto:texto,diagnosticar:diagnosticar};
})();

/* ---------- Orações (textos tradicionais em uso no Brasil — ver LEIA-ME, pendência de revisão) ---------- */
var P={
 sinal:{n:'Sinal da Cruz',t:'Em nome do Pai, e do Filho, e do Espírito Santo. Amém.'},
 sinalLongo:{n:'Sinal da Cruz (forma longa)',t:'Pelo sinal da Santa Cruz, livrai-nos Deus, Nosso Senhor, dos nossos inimigos.\nEm nome do Pai, e do Filho, e do Espírito Santo. Amém.'},
 pai:{n:'Pai-Nosso',t:'Pai nosso, que estais nos céus,\nsantificado seja o vosso nome,\nvenha a nós o vosso reino,\nseja feita a vossa vontade\nassim na terra como no céu.\nO pão nosso de cada dia nos dai hoje,\nperdoai-nos as nossas ofensas\nassim como nós perdoamos a quem nos tem ofendido,\ne não nos deixeis cair em tentação,\nmas livrai-nos do mal. Amém.'},
 ave:{n:'Ave-Maria',t:'Ave Maria, cheia de graça,\no Senhor é convosco,\nbendita sois vós entre as mulheres\ne bendito é o fruto do vosso ventre, Jesus.\nSanta Maria, Mãe de Deus,\nrogai por nós, pecadores,\nagora e na hora da nossa morte. Amém.'},
 gloria:{n:'Glória ao Pai',t:'Glória ao Pai, ao Filho e ao Espírito Santo.\nComo era no princípio, agora e sempre. Amém.'},
 credo:{n:'Credo (Símbolo dos Apóstolos)',t:'Creio em Deus Pai todo-poderoso, Criador do céu e da terra;\ne em Jesus Cristo, seu único Filho, nosso Senhor,\nque foi concebido pelo poder do Espírito Santo,\nnasceu da Virgem Maria,\npadeceu sob Pôncio Pilatos,\nfoi crucificado, morto e sepultado;\ndesceu à mansão dos mortos;\nressuscitou ao terceiro dia;\nsubiu aos céus,\nestá sentado à direita de Deus Pai todo-poderoso,\ndonde há de vir a julgar os vivos e os mortos.\nCreio no Espírito Santo,\nna santa Igreja Católica,\nna comunhão dos santos,\nna remissão dos pecados,\nna ressurreição da carne,\nna vida eterna. Amém.'},
 salve:{n:'Salve-Rainha',t:'Salve, Rainha, Mãe de misericórdia,\nvida, doçura e esperança nossa, salve!\nA vós bradamos, os degredados filhos de Eva;\na vós suspiramos, gemendo e chorando neste vale de lágrimas.\nEia, pois, advogada nossa,\nesses vossos olhos misericordiosos a nós volvei;\ne depois deste desterro mostrai-nos Jesus,\nbendito fruto do vosso ventre,\nó clemente, ó piedosa, ó doce sempre Virgem Maria.\nRogai por nós, Santa Mãe de Deus,\npara que sejamos dignos das promessas de Cristo. Amém.'},
 anjo:{n:'Santo Anjo',t:'Santo Anjo do Senhor,\nmeu zeloso guardador,\nse a ti me confiou a piedade divina,\nsempre me rege, guarda, governa e ilumina. Amém.'},
 espirito:{n:'Oração ao Espírito Santo',t:'Vinde, Espírito Santo, enchei os corações dos vossos fiéis\ne acendei neles o fogo do vosso amor.\nEnviai o vosso Espírito e tudo será criado,\ne renovareis a face da terra.\n\nOremos: Ó Deus, que instruístes os corações dos vossos fiéis com a luz do Espírito Santo, concedei-nos que, no mesmo Espírito, saibamos o que é reto e gozemos sempre da sua consolação. Por Cristo, Senhor nosso. Amém.'},
 miguel:{n:'Oração a São Miguel Arcanjo',t:'São Miguel Arcanjo, defendei-nos no combate,\nsede o nosso refúgio contra as maldades e ciladas do demônio.\nOrdene-lhe Deus, instantemente o pedimos,\ne vós, príncipe da milícia celeste,\npelo poder divino, precipitai no inferno a satanás\ne a todos os espíritos malignos\nque andam pelo mundo para perdição das almas. Amém.'},
 fatima:{n:'Jaculatória de Fátima (opcional)',t:'Ó meu Jesus, perdoai-nos, livrai-nos do fogo do inferno,\nlevai as almas todas para o céu,\nprincipalmente as que mais precisarem.'}
};
var CATS=[
 {t:'Orações básicas',o:'tradicional',ids:['sinal','sinalLongo','pai','ave','gloria','credo']},
 {t:'Orações a Maria, ao Anjo e ao Espírito Santo',o:'tradicional',ids:['salve','anjo','espirito','miguel']},
 {t:'Orações da Ovelia para o dia a dia',o:'original',ids:['manha','noite','agradecimento','familias','dificeis']},
 {t:'Ao acordar',o:'kids',ids:['criancaManha']},
 {t:'Antes das refeições',o:'kids',ids:['criancaRefeicao']},
 {t:'Antes de estudar',o:'kids',ids:['criancaEstudo']},
 {t:'Quando sentir medo ou tristeza',o:'kids',ids:['criancaMedo']},
 {t:'Antes de dormir',o:'kids',ids:['criancaNoite']}
];
var ORIG={
 manha:{n:'Para a manhã',t:'Senhor, obrigado por este novo dia.\nGuia os meus passos, os meus pensamentos e as minhas palavras.\nQue eu viva hoje com amor e com coragem. Amém.'},
 noite:{n:'Para a noite',t:'Senhor, ao fim deste dia, agradeço o que recebi\ne peço perdão pelo que deixei de fazer.\nGuarda o meu descanso e o de quem amo. Amém.'},
 agradecimento:{n:'De agradecimento',t:'Obrigado, Senhor, pela vida, pelas pessoas ao meu lado\ne por tantas coisas que recebo sem perceber.\nAjuda-me a reconhecer os teus dons e a partilhá-los. Amém.'},
 familias:{n:'Pelas famílias',t:'Senhor, abençoa a nossa família.\nDá-nos paciência, respeito e perdão uns com os outros.\nQue a nossa casa seja lugar de paz e de oração. Amém.'},
 dificeis:{n:'Para momentos difíceis',t:'Senhor, estou cansado e preciso da tua ajuda.\nSegura-me quando eu não tiver forças\ne coloca no meu caminho pessoas que me apoiem.\nEu confio em ti. Amém.'},
 criancaManha:{n:'Oração da criança pela manhã',t:'Bom dia, meu Deus!\nObrigado por este novo dia.\nAjuda-me a aprender, brincar e tratar todos com carinho.\nAbençoa minha família e meus amigos. Amém.'},
 criancaNoite:{n:'Oração da criança antes de dormir',t:'Meu Deus, obrigado por este dia.\nCuida da minha família e de todas as crianças.\nPerdoa quando eu erro e ajuda-me a fazer o bem amanhã.\nSanto Anjo, fica comigo. Amém.'},
 criancaRefeicao:{n:'Oração da criança antes do almoço',t:'Papai do Céu, obrigado por este alimento,\npelas pessoas que o prepararam\ne por todos que vão partilhar esta refeição.\nAbençoa quem tem fome e ensina-nos a repartir.\nAmém.'},
  criancaEstudo:{n:'Oração da criança antes de estudar',t:'Jesus, ajuda-me a prestar atenção, ter paciência e aprender com alegria.\nAbençoa meus professores e colegas.\nAjuda-me a usar o que aprendo para fazer o bem. Amém.'},
  criancaMedo:{n:'Oração da criança quando sentir medo ou tristeza',t:'Jesus, estou com medo ou com o coração triste.\nFica perto de mim e ajuda-me a conversar com um adulto em quem confio.\nDá-me coragem, consolo e esperança. Amém.'}
};
for(var k in ORIG)P[k]=ORIG[k];
var lo=$('#listaOracoes');
function renderPrayerLibrary(){
  if(!lo)return;
  /* As categorias infantis existem apenas nas Pequenas Ovelias; não são mostradas no perfil geral/+60. */
  var visibleCats=CATS.filter(function(c){return c.o!=='kids'||profile==='kids';});
  lo.innerHTML=visibleCats.map(function(c){return '<div class="categoria-oracao '+(c.o==='kids'?'kids-cat':c.o==='original'?'original-cat':'trad-cat')+'"><h3>'+esc(c.t)+'</h3>'+(c.o==='original'||c.o==='kids'?'<p class="aviso"><b>'+(c.o==='kids'?'Orações infantis originais da Ovelia.':'Composições originais da Ovelia.')+'</b> Não são textos oficiais da Igreja.</p>':'')+c.ids.map(function(id){var p=P[id];
    return '<details id="or-'+id+'"><summary>'+esc(p.n)+'</summary><div class="oracao" id="t-'+id+'">'+esc(p.t)+'</div><button class="btn g" type="button" data-copiar="'+id+'">Copiar texto</button> <span class="tag '+(c.o==='original'||c.o==='kids'?'pd':'ok')+'">'+(c.o==='original'||c.o==='kids'?'Original da Ovelia':'Oração tradicional')+'</span><span class="sr" role="status" aria-live="polite" style="margin-left:8px"></span></details>'}).join('')+'</div>'}).join('');
}
renderPrayerLibrary();
lo.addEventListener('click',function(e){var b=e.target.closest('[data-copiar]');if(!b)return;var t=P[b.getAttribute('data-copiar')].t,st=b.parentNode.querySelector('.sr');
  function ok(){st.textContent='Texto copiado.'}function fail(){st.textContent='Não foi possível copiar. Selecione o texto e copie manualmente.'}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,fail)}else fail()});

/* ---------- Terço: passos, meditações originais e progresso local ---------- */
var MIST={
 Gozosos:['A Anunciação do Anjo a Maria','A Visitação de Maria a Isabel','O Nascimento de Jesus em Belém','A Apresentação de Jesus no Templo','A Perda e o Encontro de Jesus no Templo'],
 Luminosos:['O Batismo de Jesus no Jordão','A auto-revelação de Jesus nas Bodas de Caná','O anúncio do Reino de Deus e o convite à conversão','A Transfiguração de Jesus','A instituição da Eucaristia'],
 Dolorosos:['A Agonia de Jesus no Horto','A Flagelação de Jesus','A Coroação de espinhos','Jesus carrega a cruz até o Calvário','A Crucificação e Morte de Jesus'],
 Gloriosos:['A Ressurreição de Jesus','A Ascensão de Jesus ao Céu','A vinda do Espírito Santo sobre os Apóstolos','A Assunção de Maria ao Céu','A Coroação de Maria no Céu']
};
var MEDITACOES={
 Gozosos:['Maria acolhe a vontade de Deus com confiança. Que passo de confiança posso dar hoje, mesmo sem conhecer todo o caminho?','Maria vai ao encontro de Isabel. Quem precisa hoje da minha presença, escuta ou ajuda concreta?','Jesus nasce na simplicidade. Como posso abrir espaço para Deus e para quem precisa de acolhida?','Maria e José apresentam Jesus ao Senhor. O que desejo colocar hoje nas mãos de Deus?','Maria e José procuram Jesus com perseverança. Quando me sinto perdido, onde posso voltar a procurá-lo?'],
 Luminosos:['Jesus entra nas águas e assume sua missão. Como posso viver com fidelidade minha vocação cotidiana?','Em Caná, Maria aponta para Jesus. Que situação precisa da minha confiança e de uma atitude generosa?','Jesus anuncia o Reino e chama à conversão. Qual pequena mudança pode aproximar minhas atitudes do Evangelho?','Os discípulos contemplam a glória de Jesus. Que luz da fé pode me sustentar nas dificuldades de hoje?','Jesus se entrega como alimento. Como posso oferecer meu tempo e meus dons para alimentar a esperança de alguém?'],
 Dolorosos:['No Horto, Jesus enfrenta a angústia em oração. O que preciso entregar a Deus e quem posso procurar para não sofrer sozinho?','Jesus é flagelado. Como posso respeitar a dignidade de quem sofre e evitar causar feridas com minhas palavras?','Jesus é humilhado com espinhos. Como respondo às injustiças sem abandonar a dignidade e a caridade?','Jesus carrega a cruz. Que peso posso ajudar alguém a carregar hoje?','Jesus entrega a vida por amor. Como posso praticar um amor que se traduz em serviço e perdão?'],
 Gloriosos:['A Ressurreição anuncia que a morte não tem a última palavra. Onde preciso reacender a esperança?','Jesus retorna ao Pai e confia uma missão aos discípulos. Que responsabilidade posso assumir com amor?','O Espírito Santo fortalece a comunidade. Peço coragem para falar e agir com verdade, bondade e sabedoria.','Maria participa plenamente da promessa de Deus. Como posso caminhar com esperança e fidelidade?','A glória de Maria aponta para a promessa de Deus ao seu povo. Como posso celebrar o bem sem inveja e servir com humildade?']
};
var DIAS={0:'Gloriosos',1:'Gozosos',2:'Dolorosos',3:'Gloriosos',4:'Luminosos',5:'Dolorosos',6:'Gozosos'};
var TERCO_KEY='ovelia-terco-progresso',grp=DIAS[new Date().getDay()],steps=[],n=0;
try{var savedTerco=JSON.parse(localStorage.getItem(TERCO_KEY)||'null');if(savedTerco&&MIST[savedTerco.grupo]){grp=savedTerco.grupo;n=Math.max(0,Math.min(Number(savedTerco.passo)||0,999));}}catch(e){}
function saveTerco(){try{localStorage.setItem(TERCO_KEY,JSON.stringify({grupo:grp,passo:n,atualizado:new Date().toISOString()}));}catch(e){}}
function buildSteps(){
 steps=[{p:'sinal',x:'Faça o Sinal da Cruz, segurando o crucifixo.',b:0},{p:'credo',x:'Reze o Credo no crucifixo.',b:0},{p:'pai',x:'Reze um Pai-Nosso na primeira conta grande.',b:1}];
 for(var i=1;i<=3;i++)steps.push({p:'ave',x:'Reze a Ave-Maria '+i+' de 3, pedindo fé, esperança e caridade.',b:1});
 steps.push({p:'gloria',x:'Reze o Glória ao Pai antes das cinco dezenas.',b:0});
 for(var d=1;d<=5;d++){var m=MIST[grp][d-1];
  steps.push({p:null,x:d+'º mistério: '+m+'.',b:0,m:d,med:MEDITACOES[grp][d-1]});
  steps.push({p:'pai',x:d+'ª dezena: reze o Pai-Nosso na conta grande.',b:1,m:d});
  for(var k=1;k<=10;k++)steps.push({p:'ave',x:d+'ª dezena: Ave-Maria '+k+' de 10.',b:1,m:d});
  steps.push({p:'gloria',x:'Ao terminar a '+d+'ª dezena, reze o Glória ao Pai.',b:0,m:d});
 }
 steps.push({p:'salve',x:'Ao terminar as cinco dezenas, reze a Salve-Rainha.',b:0},{p:'sinal',x:'Conclua com o Sinal da Cruz. O terço foi concluído.',b:0});
 n=Math.min(n,steps.length);
}
function drawTerco(){
 var contas=[],h='',last=-1;
 steps.forEach(function(s,i){if(s.b){last++;var state=i<n?'feita':(i===n?'atual':'');var label=(s.p==='pai'?'Conta grande':'Conta pequena')+' · passo '+(i+1)+': '+s.x;
  h+='<button type="button" class="bead '+(s.p==='pai'?'big ':'')+state+'" data-terco-step="'+(i+1)+'" aria-label="'+esc(label)+'" aria-current="'+(i===n?'step':'false')+'" title="Ir para: '+esc(s.x)+'"></button>';contas.push(i);}});
 $('#contas').innerHTML=h;$('#contas').querySelectorAll('[data-terco-step]').forEach(function(b){b.addEventListener('click',function(){n=Number(b.getAttribute('data-terco-step'));saveTerco();drawTerco();});});
 $('#progFill').style.width=Math.round(n/steps.length*100)+'%';$('#progTxt').textContent='Passo '+n+' de '+steps.length+' · '+Math.round(n/steps.length*100)+'% concluído';
 var box=$('#passo'),med=$('#meditacao')||{hidden:true,innerHTML:''},s=n?steps[n-1]:null;
 if(!s){box.innerHTML='<h4>Pronto para começar?</h4><p>O terço completo inclui as orações iniciais, cinco mistérios, cinco dezenas e as orações finais.</p>';med.hidden=true;med.innerHTML='';}
 else {box.innerHTML='<h3>'+(s.p?esc(P[s.p].n):'Mistério '+s.m)+'</h3><p>'+esc(s.x)+'</p>'+(s.p?'<div class="oracao">'+esc(P[s.p].t)+'</div>':'');if(s.med){med.hidden=false;med.innerHTML='<h4>Meditação do mistério</h4><p>'+esc(s.med)+'</p><p class="terco-reflexao">Reserve alguns instantes para refletir em silêncio.</p>';}else{med.hidden=true;med.innerHTML='';}}
 $('#tAnt').disabled=n===0;$('#tProx').disabled=n>=steps.length;$('#tProx').textContent=n===0?'Começar a rezar':(n>=steps.length?'Terço concluído':'Próximo passo →');
 var tStat=$('#tercoStatus')||{};tStat.textContent=n>=steps.length?'Terço concluído. Que a paz acompanhe você.':(n?'Progresso salvo neste aparelho. Você está no passo '+n+' de '+steps.length+'.':'Escolha os mistérios e toque em “Começar a rezar”.');
 if(n>0&&$('#vozPasso').checked)lerPasso(false);
}
var sel=$('#selMist');sel.innerHTML=Object.keys(MIST).map(function(g){return '<option value="'+g+'"'+(g===grp?' selected':'')+'>'+esc(g)+(g===DIAS[new Date().getDay()]?' · recomendado para hoje':'')+'</option>'}).join('');
sel.addEventListener('change',function(){if(n>0&&!window.confirm('Trocar os mistérios reinicia a posição deste terço. Deseja continuar?')){sel.value=grp;return;}grp=sel.value;n=0;buildSteps();listMist();saveTerco();drawTerco();});
function listMist(){$('#listaMist').innerHTML=MIST[grp].map(function(m,i){return '<li><strong>'+esc(m)+'</strong><p class="mist-lista-med">'+esc(MEDITACOES[grp][i])+'</p></li>'}).join('')}
function lerPasso(showStatus){if(n<1)return;var s=steps[n-1];Voz.parar();Voz.falar(s.x+(s.p&&P[s.p]?' '+P[s.p].t:'')+(s.med?' Meditação: '+s.med:''),'passo '+n+' do terço');}
$('#vozPassoBtn').addEventListener('click',function(){if(n<1){n=1;saveTerco();drawTerco();}lerPasso(true);});
$('#tProx').addEventListener('click',function(){if(n<steps.length){Voz.parar();n++;saveTerco();drawTerco();}});
$('#tAnt').addEventListener('click',function(){if(n>0){Voz.parar();n--;saveTerco();drawTerco();}});
$('#tZero').addEventListener('click',function(){if(!window.confirm('Deseja recomeçar o terço do início? O progresso atual será substituído.'))return;Voz.parar();n=0;saveTerco();drawTerco();});
buildSteps();listMist();drawTerco();

/* ---------- Bíblia: lista dos 73 livros com busca ---------- */
var B=[
 ['Antigo Testamento · Pentateuco',['Gênesis','Êxodo','Levítico','Números','Deuteronômio']],
 ['Antigo Testamento · Livros históricos',['Josué','Juízes','Rute','1 Samuel','2 Samuel','1 Reis','2 Reis','1 Crônicas','2 Crônicas','Esdras','Neemias','Tobias','Judite','Ester','1 Macabeus','2 Macabeus']],
 ['Antigo Testamento · Livros sapienciais e poéticos',['Jó','Salmos','Provérbios','Eclesiastes','Cântico dos Cânticos','Sabedoria','Eclesiástico (Sirácida)']],
 ['Antigo Testamento · Profetas',['Isaías','Jeremias','Lamentações','Baruc','Ezequiel','Daniel','Oseias','Joel','Amós','Abdias','Jonas','Miqueias','Naum','Habacuc','Sofonias','Ageu','Zacarias','Malaquias']],
 ['Novo Testamento · Evangelhos e Atos',['Mateus','Marcos','Lucas','João','Atos dos Apóstolos']],
 ['Novo Testamento · Cartas de São Paulo',['Romanos','1 Coríntios','2 Coríntios','Gálatas','Efésios','Filipenses','Colossenses','1 Tessalonicenses','2 Tessalonicenses','1 Timóteo','2 Timóteo','Tito','Filêmon','Hebreus']],
 ['Novo Testamento · Cartas católicas e Apocalipse',['Tiago','1 Pedro','2 Pedro','1 João','2 João','3 João','Judas','Apocalipse']]
];
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function drawLivros(q){q=norm(q||'');var total=0;
  var h=B.map(function(g){var l=g[1].filter(function(x){return norm(x).indexOf(q)>-1});total+=l.length;return l.length?'<details class="biblia-grupo-livros"'+(q?' open':'')+'><summary>'+esc(g[0])+'</summary><ul class="livros">'+l.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></details>':''}).join('');
  $('#livros').innerHTML=h||'<p>Nenhum livro encontrado com esse nome.</p>';$('#livrosN').textContent=total+' livro'+(total===1?'':'s')+' exibido'+(total===1?'':'s')+' (de 73)'}
$('#buscaLivro').addEventListener('input',function(e){drawLivros(e.target.value)});drawLivros('');

/* ---------- Liturgia diária automática, dentro da Ovelia ----------
   Fonte principal: dados/liturgia/AAAA-MM-DD.json (gravado todo dia pelo workflow "Liturgia diária").
   Se o arquivo do dia não existir, tenta a API comunitária ao vivo; por último, o arquivo manual liturgia.js.
   Referências e metadados podem aparecer sem o texto integral. Sem autorização editorial confirmada, a interface oferece consulta externa identificada. */
/* Decisão do responsável pelo site: exibir o texto das leituras vindo da fonte ao vivo. Para voltar a mostrar só as referências, troque para false. */
var LIT_MOSTRAR_TEXTO=false;
function dataHojeSaoPaulo(){var p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(p);if(m)return new Date(+m[1],+m[2]-1,+m[3],12);var parts=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),o={};parts.forEach(function(x){o[x.type]=x.value});return new Date(+o.year,+o.month-1,+o.day,12)}
var hoje=dataHojeSaoPaulo();
function pad2(n){return ('0'+n).slice(-2)}
function isoDe(dt){return dt.getFullYear()+'-'+pad2(dt.getMonth()+1)+'-'+pad2(dt.getDate())}
function dataDeIso(t){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(t||'');if(!m)return null;var d=new Date(+m[1],+m[2]-1,+m[3]);return(d.getFullYear()===+m[1]&&d.getMonth()===+m[2]-1&&d.getDate()===+m[3])?d:null}
function dataLonga(dt){return dt.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
var iso=isoDe(hoje),dataBR=dataLonga(hoje),litSeq=0;
var litStatus=$('#litStatus'),litDia=$('#litDia'),litSem=$('#litSem'),litReflexao=$('#litReflexao'),litEstudoDia=$('#litEstudoDia'),estudoLiturgia=$('#estudoLiturgia');
$('#litData').textContent=dataBR;
$('#litAtual').textContent='';
var LIT_API='https://liturgia.up.railway.app/v2/';
/* Segunda versão do mesmo serviço público. */
var LIT_API_V3='https://liturgia.up.railway.app/v3/';
var temasEstudo=[
 {id:'misericordia',palavras:['misericórdia','misericordia','perdo','compaix','perdão'],titulo:'Misericórdia e perdão',versos:['Lucas 15,11-32','Efésios 4,32','Salmo 103,8-13'],reflexao:'A misericórdia de Deus nos convida a recomeçar e a tratar os outros com compaixão.',pergunta:'A quem posso oferecer perdão, escuta ou uma nova oportunidade?',acao:'Faça um gesto concreto de reconciliação, respeitando também os limites necessários.'},
 {id:'amor',palavras:['amor','amar','caridade','próximo','proximo'],titulo:'Amar a Deus e ao próximo',versos:['Lucas 10,25-37','João 13,34-35','1 Coríntios 13,4-7'],reflexao:'O amor cristão aparece em escolhas concretas: cuidar, escutar, servir e respeitar.',pergunta:'Quem precisa que eu pare e lhe dê atenção hoje?',acao:'Pratique um ato de caridade discreto, sem esperar recompensa.'},
 {id:'fe',palavras:['fé','fe ','crer','acredit','confiança','confiar'],titulo:'Fé e confiança em Deus',versos:['Hebreus 11,1-6','Marcos 4,35-41','Salmo 23'],reflexao:'A fé não elimina todas as dificuldades, mas nos ajuda a atravessá-las buscando a presença e a sabedoria de Deus.',pergunta:'Qual preocupação posso apresentar a Deus e qual passo responsável posso dar?',acao:'Faça uma oração breve e identifique uma atitude possível para enfrentar uma preocupação.'},
 {id:'oracao',palavras:['orar','oração','oracao','rez','pai-nosso'],titulo:'Aprender a rezar',versos:['Mateus 6,5-13','Filipenses 4,6-7','Salmo 141,1-2'],reflexao:'A oração é encontro com Deus. Podemos falar com sinceridade, agradecer, pedir ajuda e também permanecer em silêncio.',pergunta:'Minha oração tem espaço para agradecer e escutar, além de pedir?',acao:'Reze o Pai-Nosso devagar, prestando atenção em cada frase.'},
 {id:'esperanca',palavras:['esperança','esperanca','vida eterna','ressusc','alegria'],titulo:'Esperança em Deus',versos:['Romanos 15,13','João 11,25-26','Salmo 27,1'],reflexao:'A esperança cristã nos ajuda a caminhar sem negar a dor, confiando que Deus permanece conosco.',pergunta:'Que palavra de esperança posso partilhar com alguém?',acao:'Envie uma mensagem de ânimo ou visite alguém que precise de companhia.'},
 {id:'servico',palavras:['servi','serviço','servico','humild','pobres','pequenos'],titulo:'Servir com humildade',versos:['Marcos 10,42-45','João 13,12-15','Filipenses 2,3-5'],reflexao:'Jesus ensina que a grandeza passa pelo serviço e pelo cuidado com a dignidade de cada pessoa.',pergunta:'Como posso ajudar sem querer aparecer ou controlar o outro?',acao:'Ofereça ajuda prática a alguém da família ou da comunidade.'},
 {id:'palavra',palavras:['palavra do senhor','escutai','escuta','lei do senhor','escritura'],titulo:'Escutar e viver a Palavra',versos:['Tiago 1,22-25','Salmo 119,105','2 Timóteo 3,16-17'],reflexao:'Ler a Bíblia é um começo; a Palavra amadurece em nós quando a acolhemos e procuramos colocá-la em prática.',pergunta:'O que o texto me revela sobre Deus e que atitude me convida a mudar?',acao:'Anote uma frase da leitura e transforme-a numa ação simples para hoje.'}
];
function primeira(arr){return Array.isArray(arr)?(arr[0]||null):arr||null}
function refLeitura(obj){if(!obj)return '';return obj.referencia||obj.ref||obj.referenciaBiblica||obj.titulo||''}
function tituloEvangelhoCorrigido(titulo,referencia){var nomes={mt:'Mateus',mateus:'Mateus',mc:'Marcos',marcos:'Marcos',lc:'Lucas',lucas:'Lucas',jo:'João',joao:'João',joão:'João'};var m=String(referencia||'').match(/(?:^|\b)(Mt|Mateus|Mc|Marcos|Lc|Lucas|Jo(?:ão|ao)?)(?=\s|\d|\.|,)/i);if(!m)return titulo||'';var canonico=nomes[m[1].normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()];if(!canonico)return titulo||'';var texto=String(titulo||'');return texto.replace(/(segundo\s+)(Mateus|Marcos|Lucas|João|Joao)/i,'$1'+canonico)}
function textoDados(d){try{return JSON.stringify({liturgia:d.liturgia,leituras:d.leituras}).toLowerCase()}catch(e){return ''}}
function escolherTema(d){var texto=textoDados(d),melhor=null,pontos=0;temasEstudo.forEach(function(t){var n=t.palavras.reduce(function(s,p){return s+(texto.indexOf(p)>=0?1:0)},0);if(n>pontos){pontos=n;melhor=t}});if(melhor)return melhor;var n=Math.floor((new Date(hoje.getFullYear(),hoje.getMonth(),hoje.getDate())-new Date(hoje.getFullYear(),0,0))/86400000);return temasEstudo[n%temasEstudo.length]}
function renderEstudo(tema,leituras,origem){var refs=leituras.map(function(x){return x.titulo+': '+x.ref}).filter(function(x){return x.indexOf(': ')>0});var html='<span class="tag pd">Trilha de estudo da Ovelia</span><h3>'+esc(tema.titulo)+'</h3><p>'+esc(tema.reflexao)+'</p>';
 if(refs.length)html+='<h4>Leituras litúrgicas de hoje</h4><ul>'+refs.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>';
 html+='<h4>Outros versículos para estudar o mesmo tema</h4><p class="versos">'+tema.versos.map(esc).join(' · ')+'</p><p><b>Pergunta para meditar:</b> '+esc(tema.pergunta)+'</p><p><b>Prática de hoje:</b> '+esc(tema.acao)+'</p><p class="muted-note">Leia as referências na sua Bíblia católica. A seleção é uma sugestão de estudo editorial da Ovelia, não uma nota oficial da liturgia.</p>';
 if(origem)html+='<p class="muted-note">Referências obtidas automaticamente; confirme a celebração com a sua paróquia.</p>';else if(!refs.length)html+='<p class="muted-note">A conexão automática não está disponível neste momento. Este é um tema geral de estudo e não está confirmado como relacionado à liturgia de hoje.</p>';
 if(estudoLiturgia)estudoLiturgia.innerHTML=html;if(litEstudoDia)litEstudoDia.innerHTML='<div class="card estudo-do-dia"><span class="tag">Estudo relacionado</span><h3>'+esc(tema.titulo)+'</h3><p>'+esc(tema.reflexao)+'</p><p class="versos">'+tema.versos.map(esc).join(' · ')+'</p><a class="btn g" href="#estudos">Abrir estudo guiado</a></div>';
 litReflexao.innerHTML='<span class="tag pd">Reflexão da Ovelia · conteúdo original</span><h3>'+esc(tema.titulo)+'</h3><p>'+esc(tema.reflexao)+'</p><p><b>Para refletir:</b> '+esc(tema.pergunta)+'</p><p><b>Para colocar em prática:</b> '+esc(tema.acao)+'</p>';
}
function textoHtml(t){return String(t||'').split(/\n+/).map(function(p){return p.trim()}).filter(Boolean).map(function(p){return '<p>'+esc(p)+'</p>'}).join('')}
function renderLiturgy(d,origem,dt,opts){var antiga=!!(opts&&opts.antiga),pedida=opts&&opts.pedida,leituraObj=d.leituras||{},defs=[['Primeira leitura',leituraObj.primeiraLeitura],['Salmo responsorial',leituraObj.salmo],['Segunda leitura',leituraObj.segundaLeitura],['Aclamação ao Evangelho',leituraObj.aclamacao||leituraObj.aleluia],['Evangelho',leituraObj.evangelho]];var refs=[],blocos='';
 /* Texto integral só é renderizado se o próprio registro declarar autorização e identificar a licença. */
 var textoPorLicenca=origem==='arquivo'&&d.publicacaoAutorizada===true&&typeof d.decisaoCentralId==='string'&&d.decisaoCentralId.trim().length>=8&&d.textoIntegralAutorizado===true&&typeof d.licencaTexto==='string'&&d.licencaTexto.trim().length>=8;
 var textoAoVivo=false;
 var textoIntegralLiberado=textoPorLicenca||textoAoVivo;
 defs.forEach(function(def){var arr=Array.isArray(def[1])?def[1]:(def[1]?[def[1]]:[]);if(!arr.length)return;var unique=[];
  arr.forEach(function(o){var r=refLeitura(o),titulo=o&&o.titulo?(def[0]==='Evangelho'?tituloEvangelhoCorrigido(o.titulo,r):o.titulo):'';if(r&&unique.indexOf(r)<0)unique.push(r);
    var texto=textoIntegralLiberado&&o&&typeof o.texto==='string'?o.texto.trim():'';
    var refrao=textoIntegralLiberado&&o&&typeof o.refrao==='string'?o.refrao.trim():'';
    blocos+='<section class="lit-bloco"><h4>'+esc(def[0])+'</h4>'+(titulo&&titulo!==r?'<p class="lit-titulo">'+esc(titulo)+'</p>':'')+(r?'<p class="lit-ref">'+esc(r)+'</p><button class="btn g" type="button" data-lit-biblia="'+esc(r).replace(/"/g,'&quot;')+'">Abrir referência na Bíblia</button><p class="muted-note" role="status"></p>':'')+(refrao?'<p class="lit-refrao"><strong>Refrão:</strong> '+esc(refrao)+'</p>':'')+(texto?'<div class="lit-texto">'+textoHtml(texto)+'</div><div class="row"><button class="btn g" type="button" data-lit-acao="ouvir">Ouvir leitura</button><button class="btn g" type="button" data-lit-acao="copiar">Copiar leitura</button><button class="btn g" type="button" data-lit-acao="compartilhar">Compartilhar leitura</button></div><p class="muted-note" data-lit-acao-status role="status"></p>':'')+'</section>'});
  if(unique.length)refs.push({titulo:def[0],ref:unique.join(' / ')})});
 var celebracao=d.liturgia||d.celebracao||'Liturgia do dia';var cor=d.cor||d.corLiturgica||'';
 $('#litData').textContent=dataLonga(antiga&&pedida?pedida:dt);
 var atualizado='';try{if(d.atualizadoEm)atualizado=' · atualizado em '+new Date(d.atualizadoEm).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(e){}
 var qualFonte=d.origemDados|| (origem==='arquivo'?'arquivo salvo pela Ovelia':(origem==='api'?'consulta ao vivo a um serviço público de liturgia':'cadastro manual da Ovelia'));
 $('#litAtual').textContent='Fonte: '+qualFonte+' · dados de '+dt.toLocaleDateString('pt-BR')+(origem==='arquivo'?atualizado:'')+(antiga?' (anteriores à data pedida)':'')+'.';
 $('#litAtual').style.fontSize='.88rem';
 var aviso=antiga?'<div class="aviso" role="alert"><p><strong>Atenção: esta NÃO é a liturgia de '+(pedida?pedida.toLocaleDateString('pt-BR'):'hoje')+'.</strong></p><p>Não conseguimos carregar os dados desse dia agora. Abaixo está a última liturgia salva, de '+dataLonga(dt)+'. Não use estas leituras como as de hoje.</p><button class="btn g" type="button" id="litTentarNovamente">Tentar novamente</button> <a class="btn g" href="https://liturgia.cancaonova.com/pb/" target="_blank" rel="noopener noreferrer">Consultar a Liturgia no site da Canção Nova ↗</a></div>':'';
 var html=aviso+'<div class="card"><div class="liturgia-meta">'+(antiga?'<span class="tag">Dados de '+dt.toLocaleDateString('pt-BR')+'</span>':'<span class="tag ok">Liturgia do dia</span>')+''+(cor?'<span class="tag">Cor litúrgica: '+esc(cor)+'</span>':'')+'</div><h3 style="margin-top:10px">'+esc(celebracao)+'</h3>';
 if(blocos)html+='<div class="liturgia-leituras">'+blocos+'</div>';
 else html+='<p>Não foi possível identificar as leituras desta data.</p>';
 if(blocos&&!textoIntegralLiberado)html+='<p class="muted-note">Quando disponíveis, as referências são consultadas na Bíblia Portuguesa Mundial, em revisão. O texto bíblico pode diferir da redação oficial da missa; referências ambíguas exigem validação.</p><p><a class="btn g" href="https://liturgia.cancaonova.com/pb/" target="_blank" rel="noopener noreferrer">Consultar fonte externa ↗</a></p>';
 if(blocos&&textoPorLicenca)html+='<p class="muted-note">Texto exibido conforme a licença identificada: '+esc(d.licencaTexto)+'.</p>';
 if(blocos&&LIT_MOSTRAR_TEXTO&&origem!=='api'&&!textoPorLicenca)html+='<p class="muted-note">Nesta consulta o texto das leituras não veio junto; mostramos as referências.</p>';
 if(blocos&&textoAoVivo&&!textoPorLicenca)html+='<p class="muted-note">Texto obtido agora de um serviço externo de liturgia. Os textos litúrgicos pertencem aos seus detentores de direitos. Em caso de dúvida sobre a celebração, confirme com a sua paróquia.</p>';
 if(!textoAoVivo)html+='<p class="muted-note">As referências vêm de um serviço automático. A permissão de acesso à API não comprova, por si só, permissão para redistribuir os textos das leituras. Em caso de dúvida sobre a celebração, confirme com a sua paróquia.</p>';
 html+='</div>';
 litDia.innerHTML=html;litStatus.style.display='none';
 window.dispatchEvent(new CustomEvent('ovelia:liturgia-renderizada'));
 if(antiga){var rt=$('#litTentarNovamente');if(rt&&pedida)rt.addEventListener('click',function(){carregarLiturgia(isoDe(pedida))})}
 if(!antiga&&isoDe(dt)===iso)$('#homeLit').textContent=celebracao+(cor?' · '+cor:'')+'. Toque para consultar os dados e referências da liturgia de hoje.';
 var tema=escolherTema(d);renderEstudo(tema,antiga?[]:refs,!antiga&&(origem==='arquivo'||origem==='api'));
}
litDia.addEventListener('click',function(e){var acao=e.target.closest('[data-lit-acao]');if(acao){var bloco=acao.closest('.lit-bloco'),texto=bloco.querySelector('.lit-texto'),estado=bloco.querySelector('[data-lit-acao-status]'),conteudo=texto?texto.textContent.trim():'';if(!conteudo)return;var tipo=acao.getAttribute('data-lit-acao');if(tipo==='ouvir'){Voz.falar(conteudo,'leitura litúrgica');return}if(tipo==='copiar'){if(!navigator.clipboard){estado.textContent='Cópia indisponível neste navegador.';return}navigator.clipboard.writeText(conteudo).then(function(){estado.textContent='Leitura copiada.'},function(){estado.textContent='Não foi possível copiar agora.'});return}if(tipo==='compartilhar'){if(!navigator.share){estado.textContent='Compartilhamento indisponível; use Copiar leitura.';return}navigator.share({text:conteudo}).catch(function(){estado.textContent='Compartilhamento cancelado ou indisponível.'});return}}var botao=e.target.closest('[data-lit-biblia]');if(!botao)return;var bib=window.OVELIA_BIBLIA,refs=window.OveliaReferencias,saida=botao.parentElement.querySelector('[role="status"]');if(!bib||!refs){saida.textContent='A Bíblia ainda não está pronta. Tente novamente.';return}var r=refs.analisar(botao.getAttribute('data-lit-biblia'),bib.books);if(!r.ok){saida.textContent=r.motivo+' Consulte uma fonte autorizada.';return}var voltar=$('#bibliaVoltarLiturgia');if(voltar)voltar.hidden=false;location.hash='#biblia';setTimeout(function(){bib.abrir(r.livro.code,r.capitulo,null,r.trechos[0].inicio)},80)});
var voltarLiturgia=$('#bibliaVoltarLiturgia');if(voltarLiturgia)voltarLiturgia.addEventListener('click',function(){voltarLiturgia.hidden=true;location.hash='#liturgia'});
function esperar(ms){return new Promise(function(r){setTimeout(r,ms)})}
function comTimeout(p,ms){return Promise.race([p,new Promise(function(_,rej){setTimeout(function(){rej(new Error('tempo esgotado'))},ms)})])}
function buscaJson(url,ms){ms=ms||9000;var ctrl=window.AbortController?new AbortController():null,t=setTimeout(function(){if(ctrl)ctrl.abort()},ms);
 return comTimeout(fetch(url,{cache:'no-cache',headers:{'Accept':'application/json'},signal:ctrl?ctrl.signal:undefined}).then(function(r){if(!r.ok){var e=new Error('HTTP '+r.status);e.status=r.status;throw e}return r.json()}),ms+500).then(function(d){clearTimeout(t);return d},function(e){clearTimeout(t);throw e})}
/* Repete em falhas de rede, tempo esgotado ou erro 5xx. Erros 4xx (ex.: 404 = não existe) não são repetidos. */
function buscaComRetry(url,tentativas,ms){var n=0;function tenta(){n++;return buscaJson(url,ms).catch(function(e){if((e&&e.status>=400&&e.status<500)||n>=tentativas)throw e;return esperar(1200*n).then(tenta)})}return tenta()}
function mesmaData(txt,dt){var t=String(txt||''),m=/(\d{2})\/(\d{2})\/(\d{4})/.exec(t),ano,mes,dia;if(m){dia=+m[1];mes=+m[2];ano=+m[3]}else{m=/(\d{4})-(\d{2})-(\d{2})/.exec(t);if(!m)return isoDe(dt)===iso;ano=+m[1];mes=+m[2];dia=+m[3]}return ano===dt.getFullYear()&&mes===dt.getMonth()+1&&dia===dt.getDate()}
function temLeitura(v){return Array.isArray(v)?v.length>0:!!v}
function leiturasOk(d){return !!(d&&typeof d==='object'&&d.leituras&&typeof d.leituras==='object'&&(d.liturgia||d.celebracao)&&(temLeitura(d.leituras.primeiraLeitura)||temLeitura(d.leituras.salmo)||temLeitura(d.leituras.evangelho)))}
/* Converte a resposta da v3 (celebracoes[].leituras[].opcoes[]) para o formato usado pelo app. */
function deV3(d){var c=d&&d.celebracoes;if(!Array.isArray(c)||!c.length)return null;var p=c.filter(function(x){return x&&x.principal})[0]||c[0],L={primeiraLeitura:[],salmo:[],segundaLeitura:[],aclamacao:[],evangelho:[]},n=0;
 (p.leituras||[]).slice().sort(function(a,b){return (a.ordem||0)-(b.ordem||0)}).forEach(function(l){var ops=(l.opcoes||[]).map(function(o){return{referencia:o.referencia||'',titulo:o.titulo||'',refrao:o.refrao||'',texto:o.texto||''}}),rot=String(l.rotulo||'').toLowerCase();
  if(l.tipo==='salmo')L.salmo=ops;else if(l.tipo==='evangelho')L.evangelho=ops;else if(l.tipo==='leitura'){if(/aclama|aleluia/.test(rot))L.aclamacao=ops;else if(/segunda/.test(rot))L.segundaLeitura=ops;else if(/primeira/.test(rot)||n++===0)L.primeiraLeitura=ops;else L.segundaLeitura=ops}});
 return{data:d.data,liturgia:p.liturgia,cor:p.cor,leituras:L}}
function urlApi(base,dt){return base+'?dia='+dt.getDate()+'&mes='+(dt.getMonth()+1)+'&ano='+dt.getFullYear()}
/* Sempre pede a data explícita (o servidor pode estar em outro fuso e devolver "amanhã" no fim da noite no Brasil). */
function apiAoVivo(dt){
 var valida=function(d){if(Array.isArray(d))d=d[0];if(!leiturasOk(d)||!mesmaData(d.data,dt))throw new Error('resposta inesperada');return d};
 return buscaComRetry(urlApi(LIT_API,dt),2,12000).then(valida).catch(function(e1){
  return buscaComRetry(urlApi(LIT_API_V3,dt),1,10000).then(function(d){return valida(deV3(d))}).catch(function(){throw e1})})}
function arquivoDoDia(dt){var k=isoDe(dt);return buscaComRetry('dados/liturgia/'+k+'.json',2,8000).then(function(d){if(!leiturasOk(d)||!mesmaData(d.data||k,dt))throw new Error('arquivo inválido');return d})}
/* Último dia salvo (até 10 dias antes da data pedida). Só é exibido com aviso claro de que NÃO é a data pedida. */
function ultimoSalvo(dt){var pedido=isoDe(dt);
 return buscaJson('dados/liturgia/index.json',8000).then(function(ix){var lim=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()-10),limIso=isoDe(lim);
  var datas=((ix&&ix.datas)||[]).filter(function(x){return dataDeIso(x)&&x<pedido&&x>=limIso}).sort();if(!datas.length)throw new Error('sem dias salvos');
  var k=datas[datas.length-1],dk=dataDeIso(k);return buscaJson('dados/liturgia/'+k+'.json',8000).then(function(d){if(!leiturasOk(d)||!mesmaData(d.data||k,dk))throw new Error('arquivo inválido');return{d:d,dt:dk}})})}
function fallbackLiturgy(dt,seq){var dtIso=isoDe(dt),L=window.LITURGIA||{dias:[]},manual=(L.dias||[]).filter(function(x){return x.data===dtIso})[0];
 if(manual){var conv=function(x){return x?[{referencia:x.ref||x.referencia||'',texto:x.texto||'',refrao:x.refrao||''}]:[]};renderLiturgy({data:dtIso,liturgia:manual.celebracao,leituras:{primeiraLeitura:conv(manual.primeiraLeitura),salmo:conv(manual.salmo),segundaLeitura:conv(manual.segundaLeitura),aclamacao:conv(manual.aclamacao),evangelho:conv(manual.evangelho)},cor:''},'manual',dt);return}
 ultimoSalvo(dt).then(function(r){if(seq!==litSeq)return;renderLiturgy(r.d,'arquivo',r.dt,{antiga:true,pedida:dt})}).catch(function(){if(seq!==litSeq)return;indisponivel(dt)})}
function indisponivel(dt){var dtIso=isoDe(dt);
 litStatus.style.display='none';$('#litAtual').textContent='';
 litDia.innerHTML='<div class="card" role="alert"><span class="tag">Indisponível agora</span><h3>Não conseguimos carregar a liturgia de '+esc(dt.toLocaleDateString('pt-BR'))+'</h3><p>A fonte dos dados não respondeu ou enviou algo inesperado. Não vamos inventar nem mostrar leituras de outro dia. Verifique sua conexão e tente de novo, ou consulte a liturgia em um site externo.</p><div class="row"><button class="btn" type="button" id="litTentarNovamente">Tentar novamente</button><a class="btn g" href="https://liturgia.cancaonova.com/pb/" target="_blank" rel="noopener noreferrer">Consultar a Liturgia no site da Canção Nova ↗</a></div></div>';
 var retry=$('#litTentarNovamente');if(retry)retry.addEventListener('click',function(){carregarLiturgia(dtIso)});
 var n=Math.floor((new Date(dt.getFullYear(),dt.getMonth(),dt.getDate())-new Date(dt.getFullYear(),0,0))/86400000);renderEstudo(temasEstudo[n%temasEstudo.length],[],false);
}
function carregarLiturgia(isoSel){var dt=dataDeIso(isoSel)||new Date(),seq=++litSeq;isoSel=isoDe(dt);
 window.dispatchEvent(new CustomEvent('ovelia:liturgia-data',{detail:isoSel}));
 litDia.innerHTML='';$('#litAtual').textContent='';
 litStatus.style.display='';litStatus.textContent='Buscando a liturgia de '+dt.toLocaleDateString('pt-BR')+'…';
 $('#litData').textContent=dataLonga(dt);
 var lento=setTimeout(function(){if(seq===litSeq&&litStatus.style.display!=='none'){litStatus.textContent='A consulta está demorando. Verificando uma alternativa…';setTimeout(function(){if(seq===litSeq&&litStatus.style.display!=='none'){litStatus.style.display='none';indisponivel(dt)}},18000)}},8000);
 var fArq=function(){return arquivoDoDia(dt).then(function(d){return{d:d,o:'arquivo'}})};
 var fApi=function(){return apiAoVivo(dt).then(function(d){return{d:d,o:'api'}})};
 (LIT_MOSTRAR_TEXTO?fApi():fArq())
  .catch(function(){return (LIT_MOSTRAR_TEXTO?fArq():fApi())})
  .then(function(r){clearTimeout(lento);if(seq!==litSeq)return;renderLiturgy(r.d,r.o,dt)},function(){clearTimeout(lento);if(seq!==litSeq)return;fallbackLiturgy(dt,seq)});
}
(function(){var input=$('#litDataEscolhida');if(!input)return;input.value=iso;
 function ir(t){if(!dataDeIso(t))return;input.value=t;carregarLiturgia(t)}
 function deslocar(n){var dt=dataDeIso(input.value)||new Date();dt.setDate(dt.getDate()+n);ir(isoDe(dt))}
 input.addEventListener('change',function(){ir(input.value)});
 var h=$('#litHoje'),a=$('#litAnterior'),p=$('#litProximo');
 if(h)h.addEventListener('click',function(){ir(isoDe(dataHojeSaoPaulo()))});if(a)a.addEventListener('click',function(){deslocar(-1)});if(p)p.addEventListener('click',function(){deslocar(1)});
})();
$('#homeLit').textContent='Consulte a liturgia de hoje e o estudo relacionado na Ovelia.';
carregarLiturgia(iso);
/* Se o app ficou aberto de um dia para o outro, volta para a liturgia do novo dia ao reabrir. */
document.addEventListener('visibilitychange',function(){if(document.hidden)return;var novo=isoDe(dataHojeSaoPaulo());if(novo===iso)return;var input=$('#litDataEscolhida'),seguia=!input||input.value===iso;iso=novo;hoje=dataHojeSaoPaulo();dataBR=dataLonga(hoje);if(seguia){if(input)input.value=iso;carregarLiturgia(iso)}});

/* ---------- Infantil: histórias em detalhes + quiz sem coleta de dados ---------- */
var Q=[
 ['Quem construiu a arca, seguindo o pedido de Deus?',['Noé','Moisés','Davi'],0,'Isso mesmo! Noé confiou em Deus e construiu a arca.'],
 ['Que sinal bonito Deus colocou no céu depois do dilúvio?',['Uma estrela','O arco-íris','Uma nuvem dourada'],1,'Muito bem! O arco-íris lembra a promessa de Deus.'],
 ['De qual animal Davi cuidava quando era jovem?',['Ovelhas','Camelos','Cavalos'],0,'Certo! Davi era pastor de ovelhas, como a nossa Ovelinha.'],
 ['Quem Davi enfrentou com a ajuda de Deus?',['Golias','Faraó','Herodes'],0,'Acertou! Davi enfrentou Golias.'],
 ['Qual é uma lição que aparece em várias histórias bíblicas?',['Nunca ajudar ninguém','Confiar em Deus e fazer o bem','Pensar apenas em si mesmo'],1,'Muito bem! Muitas histórias ensinam a confiar em Deus e amar o próximo.'],
 ['Onde Jesus foi colocado quando nasceu?',['Numa manjedoura','Num palácio','Num barco'],0,'Muito bem! Jesus nasceu com humildade e foi colocado numa manjedoura.'],
 ['O que Jesus fez durante a tempestade?',['Escondeu-se','Acalmou o vento e o mar','Abandonou o barco'],1,'Isso mesmo! A história nos lembra de confiar e pedir ajuda quando sentimos medo.'],
 ['Quem parou para ajudar o homem ferido?',['O samaritano','Um soldado romano','Ninguém'],0,'Certo! O samaritano mostrou amor com uma atitude concreta.'],
 ['O que o pastor fez quando uma ovelha se perdeu?',['Esqueceu dela','Foi procurá-la','Vendeu as outras'],1,'Muito bem! Jesus ensina que cada pessoa é preciosa para Deus.'],
 ['O que o menino ofereceu a Jesus para partilhar com a multidão?',['Cinco pães e dois peixes','Uma cesta de frutas','Água e mel'],0,'Isso! Partilhar o que temos pode ajudar muitas pessoas.']
];
var qi=0,acertos=0,qb=$('#quiz');
function drawQ(){
  if(qi>=Q.length){qb.innerHTML='<h3>Você terminou!</h3><p>Você acertou '+acertos+' de '+Q.length+'. Parabéns por aprender com a Ovelinha!</p><button class="btn lg" type="button" id="qRef">Jogar de novo</button>';$('#qRef').addEventListener('click',function(){qi=0;acertos=0;drawQ()});return}
  var q=Q[qi];qb.innerHTML='<p><b>Pergunta '+(qi+1)+' de '+Q.length+'</b></p><h3>'+esc(q[0])+'</h3><button class="btn g voz-btn" type="button" id="qOuvir">🔊 Ouvir a pergunta</button><div class="opcoes">'+q[1].map(function(o,i){return '<button class="btn lg" type="button" data-o="'+i+'">'+esc(o)+'</button>'}).join('')+'</div><p id="qMsg" role="status" aria-live="polite"></p>';
  $('#qOuvir').addEventListener('click',function(){Voz.falar(q[0]+' Opções: '+q[1].join(', ')+'.','pergunta')});
  $$('[data-o]',qb).forEach(function(b){b.addEventListener('click',function(){
    var i=+b.getAttribute('data-o'),ok=i===q[2];if(ok)acertos++;
    $$('[data-o]',qb).forEach(function(x){x.disabled=true;if(+x.getAttribute('data-o')===q[2])x.classList.add('certo')});if(!ok)b.classList.add('errado');
    $('#qMsg').innerHTML=(ok?'✔ ':'✖ Quase! A resposta certa está marcada em verde. ')+esc(q[3])+'<br><button class="btn" type="button" id="qNext">'+(qi+1<Q.length?'Próxima pergunta':'Ver resultado')+'</button>';
    $('#qNext').focus();$('#qNext').addEventListener('click',function(){qi++;drawQ();var f=$('[data-o],#qRef',qb);if(f)f.focus()})})})
}
drawQ();
var seniorVoiceHelp=$('#seniorVoiceHelp');
if(seniorVoiceHelp)seniorVoiceHelp.addEventListener('click',function(){Voz.falar('Bem-vindo à Ovelia. Escolha uma opção: liturgia diária, orações, rezar o terço ou Bíblia. Para ouvir o conteúdo, use o botão Ouvir esta página. Para aumentar as letras, toque em Aumentar texto.','orientações da Ovelia 60+')});

$$('details').forEach(function(d){var s=d.querySelector('summary'),b=document.createElement('button');b.type='button';b.className='btn g voz-btn';b.textContent='🔊 Ouvir';b.setAttribute('aria-label','Ouvir: '+s.textContent.trim());b.addEventListener('click',function(){Voz.falar(Voz.texto(d,true),s.textContent.trim())});s.insertAdjacentElement('afterend',b)});
/* ---------- Progresso local das trilhas (somente neste aparelho) ---------- */
$$('[data-progress]:not([data-progress^="kids-"])').forEach(function(c){var key='ovelia-progresso-'+c.getAttribute('data-progress');try{c.checked=localStorage.getItem(key)==='1'}catch(e){}c.addEventListener('change',function(){try{localStorage.setItem(key,c.checked?'1':'0')}catch(e){}})});
/* Ajustes finais de cada perfil: telas, navegação e acessibilidade próprias. */
applyProfile();
$('#ano').textContent=new Date().getFullYear();
show(true);
})();
