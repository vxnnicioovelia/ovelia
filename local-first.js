/* Base local isolada por usuário; não envia dados e não altera as chaves legadas. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.OveliaLocalFirst=factory()})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 var tipos=['favorito','marcacao','leitura','estudo','preferencia'];
 function plain(x){return x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype}
 function validar(user,record){
  if(typeof user!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(user))throw Error('Usuário inválido');
  if(!plain(record)||tipos.indexOf(record.tipo)<0||typeof record.id!=='string'||record.id.length<1||record.id.length>160||!plain(record.valor))throw Error('Registro inválido');
  var allowed={favorito:['tipo','referencia'],marcacao:['livro','capitulo','versiculo','traducao'],leitura:['livro','capitulo','versiculo','traducao'],estudo:['licao','concluida','bonus','revisada'],preferencia:['tema','fonte','perfil']}[record.tipo];
  if(Object.keys(record.valor).some(function(k){return allowed.indexOf(k)<0})||JSON.stringify(record.valor).length>1000)throw Error('Campo não permitido');
  if(record.removido!==undefined&&typeof record.removido!=='boolean')throw Error('Remoção inválida');
  if(record.tipo==='estudo'&&record.removido===true)throw Error('O progresso não pode ser removido por sincronização');
  if(record.tipo==='favorito'&&(['biblia','oracao','licao','liturgia'].indexOf(record.valor.tipo)<0||typeof record.valor.referencia!=='string'||record.valor.referencia.length>256))throw Error('Favorito inválido');
  if(record.tipo==='preferencia'&&((record.valor.perfil!==undefined&&['adult','senior'].indexOf(record.valor.perfil)<0)||(record.valor.tema!==undefined&&['light','dark','auto'].indexOf(record.valor.tema)<0)||(record.valor.fonte!==undefined&&['padrao','legivel'].indexOf(record.valor.fonte)<0)))throw Error('Preferência inválida');
  if(['marcacao','leitura'].indexOf(record.tipo)>=0&&(!/^[A-Z0-9]{2,5}$/.test(record.valor.livro||'')||!Number.isInteger(record.valor.capitulo)||record.valor.capitulo<1||record.valor.capitulo>150||(record.valor.versiculo!==undefined&&(!Number.isInteger(record.valor.versiculo)||record.valor.versiculo<1||record.valor.versiculo>300))||typeof record.valor.traducao!=='string'||!/^[a-z0-9-]{1,40}$/.test(record.valor.traducao)))throw Error('Posição inválida');
  if(record.tipo==='estudo'&&(!Number.isInteger(record.valor.licao)||record.valor.licao<1||record.valor.licao>10000||['concluida','bonus','revisada'].some(function(k){return record.valor[k]!==undefined&&typeof record.valor[k]!=='boolean'})))throw Error('Estudo inválido');
  return true;
 }
 function resolver(local,remoto){
  if(!local)return remoto;if(!remoto)return local;if(local.tipo!==remoto.tipo||local.id!==remoto.id)throw Error('Registros diferentes');
  var lt=Date.parse(local.atualizadoEm),rt=Date.parse(remoto.atualizadoEm);if(!Number.isFinite(lt)||!Number.isFinite(rt))throw Error('Data inválida');
  if(local.tipo==='estudo')return Object.assign({},lt>=rt?local:remoto,{removido:false,valor:Object.assign({},lt>=rt?local.valor:remoto.valor,{concluida:!!(local.valor.concluida||remoto.valor.concluida),bonus:!!(local.valor.bonus||remoto.valor.bonus),revisada:!!(local.valor.revisada||remoto.valor.revisada)})});
  if(lt===rt&&local.tipo==='favorito'&&!!local.removido!==!!remoto.removido)return local.removido?local:remoto;
  return lt>=rt?local:remoto;
 }
 function abrir(){return new Promise(function(resolve,reject){if(typeof indexedDB==='undefined')return reject(Error('Armazenamento indisponível'));var req=indexedDB.open('ovelia-local-first-v1',1);req.onupgradeneeded=function(){var db=req.result;db.createObjectStore('registros',{keyPath:['usuario','tipo','id']});var q=db.createObjectStore('fila',{keyPath:'operacaoId'});q.createIndex('usuario','usuario')};req.onsuccess=function(){resolve(req.result)};req.onerror=function(){reject(req.error)}})}
 async function registrar(usuario,record,consentimento){
  if(consentimento!==true)throw Error('A migração exige consentimento');validar(usuario,record);
  if(!globalThis.crypto||typeof globalThis.crypto.randomUUID!=='function')throw Error('Identificador seguro indisponível');
  var db=await abrir(),id=globalThis.crypto.randomUUID(),now=new Date().toISOString();
  return new Promise(function(resolve,reject){var tx=db.transaction(['registros','fila'],'readwrite'),value={usuario:usuario,tipo:record.tipo,id:record.id,valor:record.valor,removido:record.removido===true,atualizadoEm:now};tx.objectStore('registros').put(value);tx.objectStore('fila').add({operacaoId:id,usuario:usuario,registro:value});tx.oncomplete=function(){db.close();resolve(id)};tx.onerror=function(){db.close();reject(tx.error)};tx.onabort=function(){db.close();reject(tx.error||Error('Transação cancelada'))}});
 }
 async function pendentes(usuario){if(typeof usuario!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(usuario))throw Error('Usuário inválido');var db=await abrir();return new Promise(function(resolve,reject){var tx=db.transaction('fila','readonly'),r=tx.objectStore('fila').index('usuario').getAll(usuario);r.onsuccess=function(){resolve(r.result)};r.onerror=function(){reject(r.error)};tx.oncomplete=function(){db.close()}})}
 return {validar:validar,resolver:resolver,registrar:registrar,pendentes:pendentes};
});
