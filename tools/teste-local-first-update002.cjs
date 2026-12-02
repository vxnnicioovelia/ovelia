const assert=require('node:assert/strict'),a=require('../local-first.js');
const fav={tipo:'favorito',id:'a',valor:{tipo:'biblia',referencia:'Jo 1,1'},atualizadoEm:'2026-01-01T00:00:00Z'};
assert.equal(a.validar('user_1',fav),true);assert.throws(()=>a.validar('user_1',{...fav,valor:{tipo:'biblia',nota:'intenção privada'}}));
assert.throws(()=>a.validar('user_1',{tipo:'preferencia',id:'p',valor:{perfil:'kids'}}));assert.throws(()=>a.validar('../x',fav));
assert.throws(()=>a.validar('user_1',{tipo:'estudo',id:'1',valor:{licao:1},removido:true}));
assert.equal(a.resolver(fav,{...fav,removido:true}).removido,true);
let l={tipo:'estudo',id:'1',valor:{licao:1,concluida:true,bonus:true},atualizadoEm:'2026-01-01T00:00:00Z'},r={...l,valor:{licao:1,concluida:false},atualizadoEm:'2026-01-02T00:00:00Z'};assert.equal(a.resolver(l,r).valor.concluida,true);assert.equal(a.resolver(l,r).valor.bonus,true);
assert.throws(()=>a.resolver(l,{...r,id:'2'}));
console.log('PASSOU: isolamento por identificador, campos permitidos, exclusão Kids e conflitos sem regressão.');
