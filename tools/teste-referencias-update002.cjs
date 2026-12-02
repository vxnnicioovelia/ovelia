const assert=require('node:assert/strict'),r=require('../referencias-liturgicas.js');
const books=[{name:'Mateus',code:'MAT',chapters:28},{name:'Isaías',code:'ISA',chapters:66},{name:'Salmos',code:'PSA',chapters:150},{name:'1 Coríntios',code:'1CO',chapters:16}];
assert.equal(r.analisar('Mt 15,29-37',books).livro.code,'MAT');
assert.deepEqual(r.analisar('Mt 5,1-3.5-7',books).trechos,[{inicio:1,fim:3},{inicio:5,fim:7}]);
assert.equal(r.analisar('1Cor 13,4-7',books).livro.code,'1CO');
for(const text of ['Is 25,6-10a','Sl 22(23)','Mt 5','Mt 5,1-6,3','Mt 99,1','Mt 5,7-3','Mt 5,1 ou 6,3'])assert.equal(r.analisar(text,books).ok,false,text);
console.log('PASSOU: referências exatas e recusa de subdivisões, salmos ambíguos, alternativas e dados incompletos.');
