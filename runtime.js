'use strict';
(() => {
  const INICIO = { epoca: '', periodo: '730', modo: 'dinero' };
  const fuentes = new Map(), calculos = new Map(), efectos = [];
  let params = { ...INICIO }, revParams = 0, anota = null, pendiente = false;
  const fuente = (id) => { if (!fuentes.has(id)) fuentes.set(id, { rev: 0, out: { status: 'loading', data: [] } }); return fuentes.get(id); };
  function nodo(id) {
    if (id === '*params') return { rev: revParams };
    const c = calculos.get(id);
    if (!c) return fuente(id);
    if (c.deps && [...c.deps].every(([d, rev]) => nodo(d).rev === rev)) return c;
    const antes = anota, deps = new Map();
    anota = deps;
    let out;
    try {
      const ins = c.def.inputs.map(leer), mal = ins.find((i) => i.status !== 'ok');
      out = mal ? { status: mal.status, data: null } : { status: 'ok', data: c.def.fn(...ins.map((i) => i.data)) };
    } catch (e) { console.error(id, e); out = { status: 'error', data: null }; } finally { anota = antes; }
    c.deps = deps;
    const firma = out.status + JSON.stringify(out.data);
    if (firma !== c.firma) { c.firma = firma; c.out = out; c.rev++; }
    return c;
  }
  function leer(id) { const n = nodo(id); if (anota) anota.set(id, n.rev); return n.out; }
  function correr() {
    pendiente = false;
    for (const e of efectos) {
      if (e.deps && [...e.deps].every(([d, rev]) => nodo(d).rev === rev)) continue;
      anota = e.deps = new Map();
      try { e.fn(); } catch (err) { console.error(err); } finally { anota = null; }
    }
  }
  const avisar = () => { if (!pendiente) { pendiente = true; queueMicrotask(correr); } };
  window.dash = {
    colors: ['var(--c1)', 'var(--c2)', 'var(--c3)'],
    data: leer,
    calc(id, def) { calculos.set(id, { def, rev: 0, out: { status: 'loading', data: null } }); avisar(); },
    onData(fn) { efectos.push({ fn }); avisar(); },
    params() { if (anota) anota.set('*params', revParams); return { ...params }; },
    setParams(o) { params = { ...params, ...o }; revParams++; avisar(); },
    resetParams() { params = { ...INICIO }; revParams++; avisar(); },
    setLink(n) { history.replaceState(null, '', location.pathname + location.search + '#' + n); },
  };
  let ancho = innerWidth, espera;
  addEventListener('resize', () => { if (innerWidth === ancho) return; ancho = innerWidth; clearTimeout(espera); espera = setTimeout(() => { efectos.forEach((e) => { e.deps = null; }); avisar(); }, 120); });
  const DATOS = ['resumen', 'posiciones', 'historial', 'epocas', 'operaciones', 'ejecuciones', 'senales', 'reales', 'embudo', 'liquidez', 'leyenda', 'mercados', 'vidas', 'normativa', 'temas', 'pruebas'];
  const AL_VERLO = { mercados: 'liquidez' };
  const $ = (id) => document.getElementById(id);
  const pon = (id, data) => { const f = fuente(id); if (f.out.status === 'ok' && JSON.stringify(f.out.data) === JSON.stringify(data)) return; f.rev++; f.out = { status: 'ok', data }; avisar(); };
  const falla = (id) => { const f = fuente(id); f.rev++; f.out = { status: 'error', data: null }; avisar(); };
  const recibido = {};
  let vivo = null, oidoEn = 0;
  function llega(id, data) { recibido[id] = data; if (id === 'posiciones' || id === 'resumen') mezcla(); else pon(id, data); }
  function mezcla() {
    const { posiciones, resumen } = recibido;
    if (!posiciones || !resumen?.length) return;
    const v = window.cuentas.ponerPrecios(posiciones, resumen, (p) => { const n = [].concat(vivo?.[window.cuentas.corto(p.id)] ?? [])[0]; return typeof n === 'number' ? { precio: n } : null; });
    pon('posiciones', v.posiciones.map((p) => { const n = vivo?.[window.cuentas.corto(p.id)]; return { ...p, cambio_hora: Array.isArray(n) && n[1] > 0 ? n[1] : null }; })); pon('resumen', v.resumen);
  }
  let abierto = null;
  function abrir() {
    if (!abierto) abierto = new Promise((ok, mal) => {
      $('puerta').hidden = true; $('panel').hidden = false;
      const s = document.createElement('script');
      s.src = 'app.js?v=' + VERSION; s.onerror = mal;
      s.onload = () => { ok(); const y = Number(lee('altura')); guarda('altura', ''); setTimeout(() => { if (y) scrollTo(0, y); else if (location.hash) $(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); }, 900); };
      document.body.append(s);
    });
    return abierto;
  }
  function alLlegar(id, fn) {
    const el = $(id);
    if (!el || !('IntersectionObserver' in window)) { fn(); return; }
    const o = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: '400px' });
    o.observe(el);
  }
  function avisos(lista) {
    $('avisos').replaceChildren(...(Array.isArray(lista) ? lista : []).slice(0, 5).map((a) => {
      const s = document.createElement('span');
      s.className = 'aviso' + (a.tono === 'mal' ? ' mal' : a.tono === 'ok' ? ' ok' : '');
      s.textContent = String(a.texto ?? '');
      return s;
    }));
  }
  let latido = 0, conectado = false;
  function pintarEstado() {
    const s = (Date.now() - latido) / 1000, bien = conectado && latido && s < 180;
    $('estado').className = 'estado ' + (bien ? 'vivo' : 'parado');
    $('estado').textContent = !conectado ? 'Sin conexión: lo que ves es lo último que llegó' : !latido ? 'Esperando datos' : bien ? (vivo ? 'En vivo' : 'En vivo · precios cada minuto')
      : `Sin datos nuevos desde hace ${s < 5400 ? Math.round(s / 60) + ' min' : Math.round(s / 3600) + ' h'}`;
  }
  function pintarPulso() {
    const s = Math.floor((Date.now() - oidoEn) / 1000);
    $('pulso').hidden = !(vivo && conectado && oidoEn && s < 45);
    $('pulso').lastElementChild.textContent = `hace ${s} s`;
  }
  setInterval(pintarEstado, 15e3); setInterval(pintarPulso, 1000);
  const VERSION = '67b379f3a0', lee = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, guarda = (k, v) => { try { sessionStorage.setItem(k, v); } catch {  } };
  let mirando = false;
  async function mirarVersion() {
    if (mirando || VERSION.startsWith('__')) return;
    mirando = true;
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }), v = r.ok ? (await r.json()).v : null;
      const [ya, cuando] = (lee('version') ?? '').split(' ');
      if (v && v !== VERSION && !(ya === v && Date.now() - cuando < 10 * 60e3)) {
        guarda('version', `${v} ${Date.now()}`); guarda('altura', String(Math.round(scrollY)));
        location.replace(location.pathname + '?v=' + encodeURIComponent(v) + location.hash);
      }
    } catch {  } finally { mirando = false; }
  }
  setInterval(mirarVersion, 60e3);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mirarVersion(); });
  for (const e of ['focus', 'online', 'pageshow']) addEventListener(e, mirarVersion);
  const tema = () => document.documentElement.dataset.tema === 'oscuro';
  const rotulo = () => { $('tema').title = tema() ? 'Ponerlo claro' : 'Ponerlo oscuro'; $('tema').setAttribute('aria-label', $('tema').title); };
  $('tema').addEventListener('click', () => { const o = !tema(); document.documentElement.dataset.tema = o ? 'oscuro' : 'claro'; try { localStorage.setItem('tema', o ? 'oscuro' : 'claro'); } catch {  } rotulo(); });
  rotulo();
  async function abrirPaquete(z) {
    const b = Uint8Array.from(atob(z), (c) => c.charCodeAt(0));
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  }
  window.panel = {
    async real(api, db, sinPermiso) {
      const oir = (ruta, fn, mal) => api.onValue(api.ref(db, ruta), (s) => fn(s.val()), mal);
      const escucha = (n) => {
        let turno = 0;
        oir('datos/' + n, async (v) => {
          const mio = ++turno;
          if (!v?.z) return;
          try { const j = await abrirPaquete(v.z); if (mio === turno) llega(n, j); } catch (e) { console.error(n, e); if (mio === turno) falla(n); }
        }, () => falla(n));
      };
      oir('.info/connected', (v) => { conectado = v === true; pintarEstado(); });
      await new Promise((ok) => {
        oir('estado', (v) => { latido = Number(v?.t) || 0; avisos(v?.avisos); pintarEstado(); ok(); }, () => { sinPermiso(); });
      });
      await abrir();
      for (const n of DATOS) if (n in AL_VERLO) alLlegar(AL_VERLO[n], () => escucha(n)); else escucha(n);
      oir('recientes', (v) => pon('recientes', v ? Object.values(v) : []), () => pon('recientes', []));
      oir('vivo', (v) => { vivo = v; mezcla(); pintarEstado(); pintarPulso(); }, () => { vivo = null; mezcla(); });
      oir('pulso', (v) => { if (!v || Date.now() - v > 90e3) return; oidoEn = oidoEn ? Date.now() : Math.min(Date.now(), v); pintarPulso(); }, () => {});
    },
  };
})();
