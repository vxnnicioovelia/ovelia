/* Ovelia — leitor bíblico em estilo de livro digital. Camada visual, reaproveita biblia.js. */
(function () {
  'use strict';
  var root = document.getElementById('bibliaLeitorUX');
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  var view = $('blRolagem'), content = $('blConteudo'), title = $('blLivroCapitulo');
  var locationLabel = $('blLocalizacao'), footerLabel = $('blCapituloRodape');
  var progress = $('blProgresso'), sheet = $('blSeletor'), settings = $('blAjustes');
  var selectorList = $('blResultadosBusca'), chapterList = $('blListaCapitulos');
  var current = { code: 'GEN', chapter: 1, verse: null };
  var lastRenderedSignature = '';
  var touch = null, immersive = false, menuScroll = 0, restoreAfterRoute = false, readerOpenedFromHub = false;
  var books = [];
  var STORAGE_KEY = 'ovelia-biblia-leitor-ui-v1';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function getAPI() { return window.OVELIA_BIBLIA || null; }
  function translationName() {
    var api=getAPI(), id=api&&api.traducaoSelecionada(), all=api&&api.traducoes&&api.traducoes();
    var t=all&&all.find(function(x){return x.id===id}); return t?t.nome:'Bíblia';
  }
  function apiBooks() {
    var api = getAPI();
    if (api && Array.isArray(api.books) && api.books.length) return api.books;
    return [];
  }
  function titleFromLegacy() {
    var api=getAPI(),state=api&&api.estado&&api.estado();
    if(state&&state.livro)return {book:state.livro,chapter:Number(state.capitulo)||1};
    return {book:books.find(function(x){return x.code===current.code})||books[0],chapter:current.chapter};
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function setThemeFromApp() {
    var dark = document.body.classList.contains('tema-escuro');
    root.classList.toggle('bl-escuro', dark);
    root.classList.remove('bl-quente');
    var state = $('blTemaEstado');
    if (state) state.textContent = dark ? 'Tema escuro do aplicativo' : 'Tema claro do aplicativo';
  }

  function syncBlueLightFromGlobal() {
    var toggle = $('filtroQuente');
    var range = $('filtroIntensidade');
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('ovelia-filtro-quente') || 'null'); } catch (e) {}
    $('blLuzAzul').checked = toggle ? !!toggle.checked : !!(saved && saved.ativo);
    var level = range ? Number(range.value) : (saved && Number.isFinite(+saved.intensidade) ? +saved.intensidade : 20);
    level = Math.max(0, Math.min(45, Number.isFinite(level) ? level : 20));
    $('blLuzAzulNivel').value = String(level);
    $('blLuzAzulValor').value = level + '%';
  }

  function applyBlueLightToGlobal() {
    var toggle = $('filtroQuente');
    var range = $('filtroIntensidade');
    var level = Math.max(0, Math.min(45, Number($('blLuzAzulNivel').value) || 0));
    if (range) {
      range.value = String(level);
      range.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (toggle) {
      toggle.checked = !!$('blLuzAzul').checked;
      toggle.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      document.documentElement.classList.toggle('filtro-quente-global', !!$('blLuzAzul').checked);
      document.documentElement.style.setProperty('--ovelia-filtro-quente-opacidade', String($('blLuzAzul').checked ? level / 45 * 0.42 : 0));
    }
    $('blLuzAzulValor').value = level + '%';
    try { localStorage.setItem('ovelia-filtro-quente', JSON.stringify({ ativo: !!$('blLuzAzul').checked, intensidade: level })); } catch (e) {}
  }
  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        font: $('blFonte').value,
        spacing: $('blEspaco').value,
        immersive: immersive
      }));
    } catch (e) {}
  }
  function restoreSettings() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!data) return;
      if (['1.05rem', '1.2rem', '1.4rem', '1.65rem'].indexOf(data.font) >= 0) $('blFonte').value = data.font;
      if (['1.65', '1.92', '2.15', '2.4'].indexOf(String(data.spacing)) >= 0) $('blEspaco').value = String(data.spacing);
      immersive = !!data.immersive;
    } catch (e) {}
    applyType();
    setThemeFromApp();
    syncBlueLightFromGlobal();
    setImmersive(immersive, false);
  }
  function applyType() {
    content.style.setProperty('--bl-font', $('blFonte').value);
    content.style.setProperty('--bl-line-height', $('blEspaco').value);
    saveSettings();
  }
  function setImmersive(on, persist) {
    immersive = !!on;
    root.classList.toggle('bl-controles-ocultos', immersive);
    $('blImersivoBtn').setAttribute('aria-pressed', String(immersive));
    $('blImersivoBtn').setAttribute('aria-label', immersive ? 'Mostrar controles de leitura' : 'Ocultar controles de leitura');
    if (persist !== false) saveSettings();
  }
  function highlightPendingVerse() {
    if (!current.verse) return;
    var targets = content.querySelectorAll('[data-versiculo], .biblia-v, .biblia-versiculo');
    for (var i=0;i<targets.length;i++) {
      var n = targets[i].getAttribute('data-versiculo') || targets[i].getAttribute('data-n') || targets[i].getAttribute('data-numero');
      if (String(n) === String(current.verse)) { targets[i].classList.add('bl-verse-highlight'); targets[i].scrollIntoView({block:'center',behavior:reduced?'auto':'smooth'}); break; }
    }
  }
  function applyPendingReference() {
    var raw = null;
    try { raw = sessionStorage.getItem('ovelia-biblia-passagem-pendente'); } catch (e) {}
    if (!raw) return false;
    var pending = null;
    try { pending = JSON.parse(raw); } catch (e) {}
    if (!pending || !pending.code || !Number.isFinite(+pending.chapter)) return false;
    var api = getAPI();
    var book = apiBooks().find(function (b) { return b.code === pending.code; });
    if (!api || !book) return false;
    try { sessionStorage.removeItem('ovelia-biblia-passagem-pendente'); } catch (e) {}
    current.code = book.code; current.chapter = +pending.chapter; current.verse = pending.verse ? +pending.verse : null;
    api.abrir(book.code, current.chapter, pending.translation || 'bpm', current.verse);
    title.textContent = book.name + ' ' + current.chapter;
    locationLabel.textContent = translationName() + ' · ' + book.testament;
    footerLabel.textContent = 'Capítulo ' + current.chapter;
    content.classList.add('bl-loading');
    content.innerHTML = '<div class="bl-skeleton" role="status" aria-label="Carregando capítulo"></div>';
    lastRenderedSignature = book.code + ':' + current.chapter;
    return true;
  }

  function enterReader() {
    if(root.hidden){menuScroll=window.scrollY||0;readerOpenedFromHub=location.hash==='#biblia'}
    document.documentElement.classList.add('biblia-leitor-ativo');
    document.body.classList.add('biblia-leitor-ativo');
    root.hidden = false;
    if(location.hash==='#biblia')location.hash='#biblia/leitor';
    setThemeFromApp();
    syncBlueLightFromGlobal();
    syncFromLegacy();
    showLegacyStatus();
    renderBookList();
    applyPendingReference();
    if (current.verse) {
      window.setTimeout(function () {
        var v = content.querySelector('[data-versiculo="' + String(current.verse).replace(/\D/g, '') + '"]');
        if (v) v.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      }, 100);
    }
  }
  function exitReader() {
    document.documentElement.classList.remove('biblia-leitor-ativo');
    document.body.classList.remove('biblia-leitor-ativo');
    root.hidden = true;
    settings.hidden = true;
    sheet.hidden = true;
    immersive = false;
    root.classList.remove('bl-controles-ocultos');
    $('blImersivoBtn').setAttribute('aria-pressed', 'false');
    if(location.hash==='#biblia/leitor'){restoreAfterRoute=true;if(readerOpenedFromHub)history.back();else location.hash='#biblia'}else if(location.hash==='#biblia')window.scrollTo(0,menuScroll);
  }
  function syncFromLegacy() {
    books = apiBooks();
    var info = titleFromLegacy(), api = getAPI();
    if (!info.book) return;
    current.code = info.book.code;
    current.chapter = info.chapter;
    if (!api || !content) return;
    var state=api.estado(), signature=current.code+':'+current.chapter+':'+(state.traducao||'');
    if(state.html){content.classList.remove('bl-loading');content.innerHTML=state.html;lastRenderedSignature=signature;highlightPendingVerse()}else showLegacyStatus();
    title.textContent = info.book.name + ' ' + info.chapter;
    locationLabel.textContent = translationName() + ' · ' + info.book.testament;
    footerLabel.textContent = 'Capítulo ' + info.chapter;
    var chapterSelect = $('bibliaCapitulo');
    var atEnd = chapterSelect && info.chapter >= Number(chapterSelect.options.length || 1);
    $('blAnterior').disabled = !api || (info.chapter === 1 && books[0] && info.book.code === books[0].code);
    $('blProximo').disabled = atEnd && (!books[books.indexOf(info.book) + 1]);
    updateProgress();
  }
  function updateProgress() {
    var h = view.scrollHeight - view.clientHeight;
    var ratio = h > 0 ? view.scrollTop / h : 0;
    progress.style.width = Math.max(0, Math.min(100, ratio * 100)) + '%';
  }
  function navigate(delta) {
    var api = getAPI();
    if (!api) return;
    var before = titleFromLegacy();
    var book = before.book;
    if (!book) return;
    var chapter = before.chapter + delta;
    var target = book;
    if (chapter < 1) {
      var i = books.findIndex(function (b) { return b.code === book.code; });
      if (i <= 0) return;
      target = books[i - 1]; chapter = target.chapters;
    } else if (chapter > book.chapters) {
      var j = books.findIndex(function (b) { return b.code === book.code; });
      if (j < 0 || j >= books.length - 1) return;
      target = books[j + 1]; chapter = 1;
    }
    current.code = target.code; current.chapter = chapter; current.verse = null;
    api.abrir(target.code, chapter);
    title.textContent = target.name + ' ' + chapter;
    locationLabel.textContent = translationName() + ' · ' + target.testament;
    footerLabel.textContent = 'Capítulo ' + chapter;
    content.classList.add('bl-loading'); content.innerHTML = '<div class="bl-skeleton" role="status" aria-label="Carregando capítulo"></div>';
    lastRenderedSignature = target.code + ':' + chapter;
    view.scrollTop = 0;
    // The core script updates asynchronously; observe the original text node for the completed result.
    renderChapterButtons(target);
  }
  function showLegacyStatus() {
    var api=getAPI(),state=api&&api.estado&&api.estado();if(root.hidden||!state||state.html)return;
    content.textContent='';var message=document.createElement('p');message.className='bl-reader-empty';if(/^Carregando/.test(state.status||'')){message.className='bl-skeleton';message.setAttribute('aria-label','Carregando capítulo')}else message.textContent=state.status||'Escolha um livro para começar a leitura.';content.appendChild(message);
    if(state.podeRepetir){var retry=document.createElement('button');retry.type='button';retry.className='btn g';retry.textContent='Tentar novamente';retry.addEventListener('click',function(){api.recarregar()});content.appendChild(retry)}
  }
  function renderBookList(filter) {
    books = apiBooks();
    if (!books.length) return;
    var search = filter == null ? $('blBuscaLivro').value : filter;
    var normalized = String(search || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    var testaments = ['Antigo Testamento', 'Novo Testamento'];
    selectorList.innerHTML = '';
    testaments.forEach(function (testament) {
      var group = books.filter(function (book) {
        var hay = (book.name + ' ' + book.testament).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        return book.testament === testament && hay.indexOf(normalized) >= 0;
      });
      if (!group.length) return;
      var heading = document.createElement('p'); heading.className = 'bl-testament-label'; heading.textContent = testament;
      selectorList.appendChild(heading);
      var grid = document.createElement('div'); grid.className = 'bl-book-grid';
      group.forEach(function (book) {
        var button = document.createElement('button'); button.type = 'button'; button.textContent = book.name;
        button.setAttribute('aria-current', String(book.code === current.code));
        button.addEventListener('click', function () {
          current.code = book.code; current.chapter = 1; current.verse = null;
          $('blSeletorCapitulos').hidden = false;
          $('blTituloSeletor').textContent = book.name + ' — escolher capítulo';
          renderChapterButtons(book);
        });
        grid.appendChild(button);
      });
      selectorList.appendChild(grid);
    });
  }
  function renderChapterButtons(book) {
    chapterList.innerHTML = '';
    for (var i = 1; i <= book.chapters; i++) {
      (function (chapter) {
        var button = document.createElement('button'); button.type = 'button'; button.textContent = chapter;
        button.setAttribute('aria-current', String(book.code === current.code && chapter === current.chapter));
        button.addEventListener('click', function () {
          var api = getAPI();
          current.code = book.code; current.chapter = chapter; current.verse = null;
          if (api) api.abrir(book.code, chapter);
          $('blTituloSeletor').textContent = book.name + ' — capítulo ' + chapter;
          sheet.hidden = true;
          content.classList.add('bl-loading'); content.innerHTML = '<div class="bl-skeleton" role="status" aria-label="Carregando capítulo"></div>';
          lastRenderedSignature = book.code + ':' + chapter;
          title.textContent = book.name + ' ' + chapter;
          locationLabel.textContent = translationName() + ' · ' + book.testament;
          footerLabel.textContent = 'Capítulo ' + chapter;
          view.scrollTop = 0;
        });
        chapterList.appendChild(button);
      })(i);
    }
    $('blSeletorCapitulos').hidden = false;
  }
  function openSelector() {
    books = apiBooks();
    $('blBuscaLivro').value = '';
    $('blSeletorCapitulos').hidden = true;
    $('blTituloSeletor').textContent = 'Escolher livro';
    renderBookList('');
    sheet.hidden = false;
    $('blBuscaLivro').focus();
  }
  function closeSelector() { sheet.hidden = true; $('blAbrirLivros').focus(); }
  function syncTranslationSelector() {
    var source=$('bibliaTraducao'), target=$('blTraducao'); if(!source||!target)return;
    target.textContent=''; Array.prototype.forEach.call(source.options,function(o){var item=document.createElement('option');item.value=o.value;item.textContent=o.textContent;item.disabled=o.disabled;target.appendChild(item)});
    target.value=source.value;target.disabled=source.disabled;
  }
  function toggleSettings(force) {
    var open = force == null ? settings.hidden : !!force;
    settings.hidden = !open;
    $('blAjustesBtn').setAttribute('aria-expanded', String(open));
    if (open) { syncTranslationSelector(); $('blTraducao').focus(); }
  }
  function onTouchStart(event) {
    if (event.touches.length !== 1 || sheet.hidden === false) { touch = null; return; }
    var t = event.touches[0]; if(t.clientX<=20){touch={edge:true,x:t.clientX,y:t.clientY,time:Date.now()};return} touch = { x: t.clientX, y: t.clientY, time: Date.now(), target: event.target };
  }
  function onTouchEnd(event) {
    if (!touch || event.changedTouches.length !== 1 || immersive && event.target.closest('button,input,select,a')) { touch = null; return; }
    var t = event.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    var start = touch; touch = null;
    if(start.edge){if(dx>100&&Math.abs(dy)<45){event.stopPropagation();exitReader()}return;}
    if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.35 || Date.now() - start.time > 850) return;
    if (start.target.closest('button,input,select,a') || start.target.closest('.biblia-favoritar')) return;
    navigate(dx < 0 ? 1 : -1);
  }
  function trackLegacyState() {
    books = apiBooks();
    var info = titleFromLegacy();
    if (!info.book) return;
    current.code = info.book.code;
    current.chapter = info.chapter;
    title.textContent = info.book.name + ' ' + info.chapter;
    locationLabel.textContent = translationName() + ' · ' + info.book.testament;
    footerLabel.textContent = 'Capítulo ' + info.chapter;
    renderBookList();
    renderChapterButtons(info.book);
  }
  function bind() {
    $('blAbrirLivros').addEventListener('click', openSelector);
    $('blSair').addEventListener('click', exitReader);
    $('blAjustesBtn').addEventListener('click', function () { toggleSettings(); });
    $('blTraducao').addEventListener('change',function(){var source=$('bibliaTraducao');if(!source)return;source.value=this.value;source.dispatchEvent(new Event('change',{bubbles:true}));locationLabel.textContent=translationName();});
    $('blFecharAjustes').addEventListener('click', function () { toggleSettings(false); });
    $('blFecharSeletor').addEventListener('click', closeSelector);
    sheet.addEventListener('click', function (event) { if (event.target === sheet) closeSelector(); });
    $('blBuscaLivro').addEventListener('input', function () { renderBookList(this.value); });
    $('blAnterior').addEventListener('click', function () { navigate(-1); });
    $('blProximo').addEventListener('click', function () { navigate(1); });
    $('blImersivoBtn').addEventListener('click', function () { setImmersive(!immersive, true); });
    $('blFonte').addEventListener('change', applyType);
    $('blEspaco').addEventListener('change', applyType);
    $('blLuzAzul').addEventListener('change', applyBlueLightToGlobal);
    $('blLuzAzulNivel').addEventListener('input', applyBlueLightToGlobal);
    var themeObserver = new MutationObserver(setThemeFromApp);
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    var globalToggle = $('filtroQuente'), globalRange = $('filtroIntensidade');
    if (globalToggle) globalToggle.addEventListener('change', syncBlueLightFromGlobal);
    if (globalRange) globalRange.addEventListener('input', syncBlueLightFromGlobal);
    view.addEventListener('scroll', updateProgress, { passive: true });
    view.addEventListener('click', function (event) {
      if (!immersive || event.target.closest('button,a,input,select')) return;
      setImmersive(false, true);
    });
    view.addEventListener('touchstart', onTouchStart, { passive: true });
    view.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('keydown', function (event) {
      if (root.hidden) return;
      if (event.key === 'Escape') {
        if (!sheet.hidden) closeSelector();
        else if (!settings.hidden) toggleSettings(false);
        else exitReader();
      }
      if (event.key === 'ArrowLeft' && !sheet.hidden && !settings.hidden) return;
      if (event.key === 'ArrowLeft' && event.altKey) navigate(-1);
      if (event.key === 'ArrowRight' && event.altKey) navigate(1);
    });
    var openReader=$('bibliaAbrirLeitor');
    if(openReader)openReader.addEventListener('click',enterReader);
    window.addEventListener('ovelia:biblia-abrir',function(){if(root.hidden)enterReader()});
    document.addEventListener('click', function (event) {
      if (root.hidden) return;
      if (event.target.closest('.bl-reading-content')) {
        if (immersive) setImmersive(false, true);
      }
    });
    window.addEventListener('hashchange', function () {
      if(location.hash==='#biblia/leitor'){if(root.hidden)enterReader();return}
      if(!root.hidden)exitReader();
      if(location.hash==='#biblia'&&restoreAfterRoute){restoreAfterRoute=false;window.setTimeout(function(){window.scrollTo(0,menuScroll)},30)}
    });
    window.addEventListener('ovelia:biblia-atualizou',function(){if(root.hidden)return;syncFromLegacy();renderBookList();var info=titleFromLegacy();if(info.book)renderChapterButtons(info.book)});
  }
  restoreSettings();
  bind();
  if(location.hash==='#biblia/leitor')window.setTimeout(enterReader,0);
})();
