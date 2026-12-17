
import { config } from './config.js';
const $ = (id) => document.getElementById(id);
const di = (t) => { $('puerta-texto').textContent = t; };
const demo = !config || new URLSearchParams(location.search).has('demo');
if (demo) {
  window.panel.demo().catch((e) => { console.error(e); di('No se han podido cargar los datos de muestra.'); });
} else {
  const V = 'https://www.gstatic.com/firebasejs/12.4.0/';
  try {
    const [{ initializeApp }, auth, api] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-database.js')]);
    const app = initializeApp(config), a = auth.getAuth(app), entrar = $('entrar');
    let dentro = false, negada = false;
    a.languageCode = 'es';
    entrar.addEventListener('click', async () => {
      entrar.disabled = true; negada = false;
      try {
        const g = new auth.GoogleAuthProvider();
        g.setCustomParameters({ prompt: 'select_account' });
        await auth.signInWithPopup(a, g);
      } catch (e) {
        const c = e?.code ?? '';
        di(c === 'auth/popup-blocked' ? 'El navegador ha bloqueado la ventana de Google. Permítela y vuelve a tocar el botón.'
          : c === 'auth/unauthorized-domain' ? 'Esta dirección no está autorizada en Firebase.'
          : c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' ? 'Has cerrado la ventana antes de entrar.'
          : 'No se ha podido entrar. Vuelve a intentarlo.');
      } finally { entrar.disabled = false; }
    });
    $('salir').addEventListener('click', () => auth.signOut(a));
    auth.onAuthStateChanged(a, (u) => {
      if (!u) {
        if (dentro) { location.reload(); return; }
        entrar.hidden = false;
        if (!negada) di('Entra con tu cuenta de Google para ver los datos.');
        return;
      }
      entrar.hidden = true; di('Comprobando el permiso…');
      window.panel.real(api, api.getDatabase(app), () => {
        negada = true; di('Esa cuenta no puede ver este panel.'); auth.signOut(a);
      }).then(() => { dentro = true; $('salir').hidden = false; }).catch((e) => { console.error(e); di('No se ha podido cargar el panel. Recarga la página.'); });
    });
  } catch (e) { console.error(e); di('No se ha podido conectar. Comprueba la conexión y recarga la página.'); }
}
