/* Carregado somente a pedido; não há credenciais de serviço no cliente. */
const VERSION='13.4.0';
const BASE=`https://www.gstatic.com/firebasejs/${VERSION}/`;
export async function criarCliente(config,aoMudar){
 if(!config||config.ativo!==true||!config.firebase||!config.firebase.apiKey||!config.firebase.authDomain||!config.firebase.projectId)throw Error('Conta indisponível: configuração ainda não concluída.');
 if(!navigator.onLine)throw Error('Conecte-se para acessar sua conta.');
 const [app,api]=await Promise.all([import(BASE+'firebase-app.js'),import(BASE+'firebase-auth.js')]);
 const instancia=app.getApps().find(x=>x.name==='ovelia-conta')||app.initializeApp(config.firebase,'ovelia-conta');
 const auth=api.getAuth(instancia);await api.setPersistence(auth,api.browserLocalPersistence);
 api.onAuthStateChanged(auth,user=>aoMudar(user?{estado:user.emailVerified?'autenticado':'email-nao-verificado',nome:user.displayName||'',email:user.email||'',userId:user.uid}:{estado:'visitante'}),()=>aoMudar({estado:'erro'}));
 return {
  async cadastrar(nome,email,senha){const cred=await api.createUserWithEmailAndPassword(auth,email,senha);await api.updateProfile(cred.user,{displayName:nome});await api.sendEmailVerification(cred.user);return true},
  async entrar(email,senha){await api.signInWithEmailAndPassword(auth,email,senha)},
  async google(){const provider=new api.GoogleAuthProvider();if(config.redirectVerificado===true){await api.signInWithRedirect(auth,provider);return}await api.signInWithPopup(auth,provider)},
  async recuperar(email){await api.sendPasswordResetEmail(auth,email)},
  async reenviar(){if(!auth.currentUser)throw Error('Sessão indisponível.');await api.sendEmailVerification(auth.currentUser)},
  async sair(){await api.signOut(auth)},
  async trocarSenha(nova){if(!auth.currentUser)throw Error('Sessão indisponível.');await api.updatePassword(auth.currentUser,nova)},
  async resultadoRedirect(){return api.getRedirectResult(auth)}
 };
}
