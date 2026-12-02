const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const listeners = {};
const docListeners = {};
const location = { hash: '#home', href: 'https://example.test/#home' };
const history = { state: null, backCalls: 0, replaceState(state, title, url) { this.state = state; if (url && url[0] === '#') location.hash=url; }, pushState(state) { this.state=state; }, back() { this.backCalls++; } };
const window = { scrollY: 0, addEventListener(n, f) { listeners[n] = f; }, dispatchEvent(e) { if(e.type==='hashchange')listeners.hashchange(); }, setTimeout(f) { f(); }, scrollTo(x, y) { this.scrollY = y; } };
const document = { addEventListener(n, f) { docListeners[n] = f; } };
vm.runInNewContext(fs.readFileSync('rotas-onda1.js', 'utf8'), { window, document, location, history, CustomEvent: function(n, o) { this.type=n;this.detail = o.detail; },HashChangeEvent:function(n){this.type=n} });
for (const id of ['home', 'liturgia', 'santos', 'biblia', 'oracoes', 'terco', 'rosario', 'estudos', 'favoritos', 'infantil', 'criatividade', 'instalarOvelia', 'sobre']) {
  assert.strictEqual(window.OveliaRotas.analisar('#' + id).id, id, id);
}
assert.strictEqual(window.OveliaRotas.analisar('#/liturgia/2026-12-02').partes[0], '2026-12-02');
assert.strictEqual(window.OveliaRotas.analisar('#/biblia/GN/1').id, 'biblia');
window.scrollY = 321;
window.OveliaRotas.abrirAba('biblia');
assert.strictEqual(location.hash, '#biblia');
window.scrollY = 10;
window.OveliaRotas.abrirAba('home');
assert.strictEqual(location.hash, '#home');
assert.strictEqual(window.scrollY, 321);
docListeners.touchstart({ touches: [{ clientX: 5, clientY: 90 }] });
docListeners.touchend({ changedTouches: [{ clientX: 150, clientY: 95 }] });
assert.strictEqual(history.backCalls, 1);
console.log('PASSOU (simulação): análise dos hashes de seção, rotas com segmentos, memória de rolagem e gesto de borda.');
