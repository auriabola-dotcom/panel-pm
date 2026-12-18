
import { config } from './config.js';
const $ = (id) => document.getElementById(id);
const di = (t) => { $('puerta-texto').textContent = t; };
const espera = (ms, v) => new Promise((ok) => setTimeout(() => ok(v), ms));
const AVISO = 'puerta-aviso';
const leeAviso = () => { try { const t = sessionStorage.getItem(AVISO); sessionStorage.removeItem(AVISO); return t; } catch { return null; } };
const guardaAviso = (t) => { try { sessionStorage.setItem(AVISO, t); } catch {  } };
const V = 'https://www.gstatic.com/firebasejs/12.4.0/';
try {
  const [{ initializeApp }, auth, api] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-database.js')]);
  api.forceWebSockets();
  const app = initializeApp(config), a = auth.getAuth(app), db = api.getDatabase(app), entrar = $('entrar');
  let dentro = false, negada = false, atascada = false, intento = 0;
  const aviso = leeAviso();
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
  const sinPuerta = () => $('puerta').hidden;
  async function reintentar(u) {
    try { api.goOffline(db); api.goOnline(db); } catch {  }
    u.getIdToken(true).catch(() => {});
  }
  async function reiniciar(u, sigue) {
    let conectado = null;
    const off = api.onValue(api.ref(db, '.info/connected'), (s) => { conectado = s.val(); });
    const pase = await Promise.race([u.getIdToken(true).then(() => 'bien', (e) => e?.code || 'error'), espera(6e3, 'sin respuesta')]);
    off();
    console.warn('Panel atascado al entrar', { conectado, pase });
    if (!sigue()) return;
    if (pase !== 'bien') {
      di('Sin conexión. En cuanto vuelva la red, entrará sola.');
      espera(20e3).then(() => { if (sigue()) reiniciar(u, sigue); });
      return;
    }
    atascada = true;
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('firebase:')) localStorage.removeItem(k); } catch {  }
    guardaAviso(`La conexión se había quedado atascada y la he reiniciado. Vuelve a entrar con Google. (conexión: ${conectado ? 'sí' : 'no'} · sesión: ${pase})`);
    try { await auth.signOut(a); } catch {  }
    location.reload();
  }
  auth.onAuthStateChanged(a, (u) => {
    if (!u) {
      intento++;
      if (dentro) { location.reload(); return; }
      entrar.hidden = false;
      if (!negada && !atascada) di(aviso ?? 'Entra con tu cuenta de Google para ver los datos.');
      return;
    }
    entrar.hidden = true; di('Comprobando el permiso…');
    const vez = ++intento, sigue = () => vez === intento && !atascada && !negada && !sinPuerta();
    espera(8e3).then(() => { if (sigue()) { di('Tarda más de lo normal en conectar…'); reintentar(u); } });
    espera(20e3).then(() => { if (sigue()) reiniciar(u, sigue); });
    window.panel.real(api, db, () => {
      if (atascada) return;
      negada = true; di('Esa cuenta no puede ver este panel.'); auth.signOut(a);
    }).then(() => { dentro = true; $('salir').hidden = false; }).catch((e) => { console.error(e); di('No se ha podido cargar el panel. Recarga la página.'); });
  });
} catch (e) { console.error(e); di('No se ha podido conectar. Comprueba la conexión y recarga la página.'); }
