'use strict';
(() => {

  const NS = 'http://www.w3.org/2000/svg';
  const root = document.querySelector('.cp');
  const dec = (n, d) => { const [a, b] = Math.abs(n).toFixed(d).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };
  const int = (n) => dec(n, 0);
  const sg = (v) => (v < 0 ? '−' : '+');
  const fmtUsd = (n) => (Number(n) < 0 ? '−' : '') + dec(Number(n), 2) + ' $';
  const fmtSignedUsd = (n) => sg(Number(n)) + dec(Number(n), 2) + ' $';
  const fmtPct = (n) => sg(Number(n)) + dec(100 * Number(n), 1) + ' %';
  const fmtPrice = (n) => (n == null ? '—' : dec(Number(n), 3));
  const fmtShares = (n) => dec(Number(n), 2);
  const fmtWhen = (s) => (s ? new Date(s).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
  const tone = (n) => (Number(n) > 0.004 ? 'up' : Number(n) < -0.004 ? 'down' : 'flat');
  const usd = (v) => sg(v) + int(v) + ' $';
  const pct = (v, d = 0) => sg(v) + dec(v, d) + ' %';
  const share = (a, b) => dec((100 * a) / b, a / b < 0.1 ? 1 : 0) + ' %';
  const day = (t) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const lin = (a, b, c, d) => (x) => c + ((x - a) / (b - a)) * (d - c);
  const linePath = (p) => p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('');
  const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2 : 0; };
  function failedLine(container) {
    const line = document.createElement('div');
    line.className = 'cp-failed';
    line.textContent = 'No se ha podido cargar';
    container.replaceChildren(line);
  }
  function emptyLine(container, text) {
    const line = document.createElement('div');
    line.className = 'cp-empty';
    line.textContent = text;
    container.replaceChildren(line);
  }
  function bootInterval(vals, B = 400) {
    let seed = 7;
    const r = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const n = vals.length, m = [];
    for (let b = 0; b < B; b++) { let s = 0; for (let i = 0; i < n; i++) s += vals[Math.floor(r() * n)]; m.push(s / n); }
    m.sort((x, y) => x - y);
    return [m[Math.floor(B * 0.1)], m[Math.floor(B * 0.9)]];
  }
  function resumenPct(vals) {
    const n = vals.length;
    if (!n) return 'ninguna tiene aún resultado';
    if (n < 5) return `${n} con resultado; hacen falta 5 para dar una mediana`;
    const [a, b] = bootInterval(vals);
    const sin3 = n >= 6 ? ` · media sin las 3 mejores ${pct(mean([...vals].sort((x, y) => y - x).slice(3)), 1)}` : '';
    return `mediana ${pct(median(vals), 1)} · media ${pct(mean(vals), 1)} (entre ${pct(a)} y ${pct(b)})${sin3} · ${n} con resultado`;
  }
  function S(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'fill' || k === 'stroke') e.style[k] = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  function svgFor(el, h, label, width) {
    const w = width || Math.max(260, Math.floor(el.clientWidth) || 640);
    const s = S('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label, class: 'viz' });
    el.replaceChildren(s);
    return { s, w };
  }
  const tipEl = document.getElementById('tip');
  const hideTip = () => { tipEl.hidden = true; };
  function showTip(e, title, ...lines) {
    const b = document.createElement('b');
    b.textContent = title;
    tipEl.replaceChildren(b, ...lines.filter(Boolean).map((t) => Object.assign(document.createElement('div'), { textContent: t })));
    tipEl.hidden = false;
    const caja = tipEl.parentElement, box = caja.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const x = e.clientX - box.left, y = e.clientY - box.top + caja.scrollTop, dentro = (v) => Math.max(0, Math.min(v, box.width - w));
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      const ALTO = 44;
      if (e.clientY - ALTO - h >= 0) { tipEl.style.left = dentro(x - w / 2) + 'px'; tipEl.style.top = y - ALTO - h + 'px'; return; }
      const lado = x + 36 + w <= box.width ? x + 36 : x - 36 - w >= 0 ? x - 36 - w : null;
      if (lado == null) { tipEl.style.left = dentro(x - w / 2) + 'px'; tipEl.style.top = y + 28 + 'px'; return; }
      tipEl.style.left = lado + 'px';
      tipEl.style.top = Math.max(caja.scrollTop - box.top + 4, y - h / 2) + 'px';
      return;
    }
    tipEl.style.left = dentro(x + 12) + 'px';
    tipEl.style.top = (e.clientY + 16 + h > innerHeight ? y - h - 10 : y + 16) + 'px';
  }
  function tip(node, title, ...lines) {
    node.addEventListener('pointerenter', (e) => showTip(e, title, ...lines));
    node.addEventListener('pointermove', (e) => showTip(e, title, ...lines));
    node.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
  }
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('svg.viz')) hideTip(); });
  function pick(node, label, fn) {
    node.classList.add('pick');
    node.setAttribute('role', 'button'); node.setAttribute('tabindex', '0'); node.setAttribute('aria-label', label);
    node.addEventListener('click', fn);
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }
  const NOMBRE = { 182: '6 meses', 365: '1 año', 730: '2 años' }, PRIMER_DIA = Date.parse('2026-09-24');
  function corte(params, epocas, resumen) {
    const ahora = Date.parse(resumen?.[0]?.actualizado) || Date.now();
    const ep = params?.epoca ? (epocas ?? []).find((e) => e.id === params.epoca) : null;
    if (ep) return { desde: Date.parse(ep.fecha), ahora, epoca: ep, texto: 'desde ese cambio' };
    const dias = Number(params?.periodo) || 0;
    const nombre = NOMBRE[dias] ?? `${dias} días`, desde = Math.floor((ahora - dias * 864e5) / 36e5) * 36e5;
    if (dias && desde > PRIMER_DIA) return { desde, ahora, epoca: null, dias, nombre, texto: `en ${dias < 60 ? 'los últimos ' : ''}${nombre}` };
    return { desde: 0, ahora, epoca: null, texto: 'desde el principio' };
  }
  dash.calc('reloj', { inputs: ['resumen'], title: 'Hora de los datos', description: 'Cuándo se actualizaron los datos, de donde cuentan los periodos, y lo ganado en cerradas.', fn: (resumen) => [{ actualizado: resumen[0]?.actualizado ?? null, ganancia_realizada: resumen[0]?.ganancia_realizada ?? null }] });
  const corteAhora = () => corte(dash.params(), dash.data('epocas').data, dash.data('reloj').data);
  const modo = () => (dash.params().modo === 'papel' ? 'papel' : 'dinero');
  const desdeCorte = (fecha) => { const { desde } = corteAhora(); return !desde || Date.parse(fecha) >= desde; };
  function estado(r, m) {
    if (m === 'papel') return r.abierta ? 'abierta' : r.papel_pct == null ? 'sindato' : r.papel_pct > 0 ? 'gana' : 'pierde';
    if (r.dinero !== 'con_dinero' && r.dinero !== 'vendida_a_mano') return 'sin';
    if (r.dinero_abierta) return 'abierta';
    return r.ganancia_usd == null ? 'sindato' : r.ganancia_usd > 0 ? 'gana' : 'pierde';
  }
  const draws = [];
  const on = (fn) => { draws.push(fn); dash.onData(fn); };
  const abiertasDelTodo = new Set();
  function filas(body, rows, cuantas = 10) {
    const tabla = body.closest('table'), caja = tabla.closest('.cp-table-wrap'), clave = tabla.dataset.source;
    let b = caja.nextElementSibling?.classList.contains('js-resto') ? caja.nextElementSibling : null;
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'cp-mas js-resto';
      b.addEventListener('click', () => { if (!abiertasDelTodo.delete(clave)) abiertasDelTodo.add(clave); b.pinta(); });
      caja.after(b);
    }
    b.pinta = () => {
      const todo = abiertasDelTodo.has(clave);
      body.replaceChildren(...(todo ? rows : rows.slice(0, cuantas)));
      b.hidden = rows.length <= cuantas; b.textContent = todo ? 'Ver menos' : `Ver las ${rows.length}`;
    };
    b.pinta();
  }
  function celda(texto, debajo, cls) {
    const c = document.createElement('td');
    if (cls) c.className = cls;
    c.append(texto);
    if (debajo) c.append(Object.assign(document.createElement('small'), { textContent: debajo }));
    return c;
  }
  const hace = (t) => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 5 ? 'ahora mismo' : s < 60 ? `hace ${Math.floor(s)} s` : s < 3600 ? `hace ${Math.floor(s / 60)} min` : s < 86400 ? `hace ${Math.floor(s / 3600)} h` : `hace ${Math.floor(s / 86400)} d`; };
  function abre(mercado, cual) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cp-abre'; b.textContent = mercado; b.title = 'Ver su historia';
    b.addEventListener('click', () => window.cp.historia(mercado, cual));
    return b;
  }
  const van = (n, una, varias) => `${int(n)} ${n === 1 ? una : varias}`;
  const ganaron = (n) => van(n, 'ganó', 'ganaron'), perdieron = (n) => van(n, 'perdió', 'perdieron'), siguen = (n) => van(n, 'sigue abierta', 'siguen abiertas');
  window.cp = { ganaron, perdieron, siguen, filas, celda, abre, hace, fmtUsd, fmtSignedUsd, fmtPct, fmtPrice, fmtShares, fmtWhen, tone, failedLine, emptyLine, int, dec, usd, pct, share, day, lin, linePath, mean, median, bootInterval, resumenPct, S, svgFor, showTip, hideTip, tip, pick, corte, corteAhora, desdeCorte, modo, estado, on,
    sort: { key: 'entrada', dir: -1 } };
  root.style.setProperty('--cp-inv', dash.colors[0]);
  const TABS = ['resultados', 'optimizacion'];
  function abrir(id) {
    root.querySelector('.js-modo').hidden = id !== 'optimizacion';
    TABS.forEach((t) => {
      document.getElementById(t).hidden = t !== id;
      const b = document.getElementById('tab-' + t);
      b.setAttribute('aria-selected', String(t === id)); b.tabIndex = t === id ? 0 : -1;
    });
    hideTip();
    draws.forEach((fn) => fn());
  }
  function abrirPorDireccion() {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    const tab = el && TABS.find((t) => document.getElementById(t).contains(el));
    if (tab) abrir(tab);
  }
  root.querySelector('.cp-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    abrir(b.dataset.tab);
    dash.setLink(b.dataset.tab);
  });
  root.querySelector('.cp-tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const otra = document.getElementById('optimizacion').hidden ? 'optimizacion' : 'resultados';
    abrir(otra); document.getElementById('tab-' + otra).focus();
  });
  addEventListener('hashchange', abrirPorDireccion);
  if (location.hash) setTimeout(abrirPorDireccion, 0);
  root.querySelector('.js-periodo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) dash.setParams({ epoca: '', periodo: b.dataset.v }); });
  root.querySelector('.js-modo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) dash.setParams({ modo: b.dataset.v }); });
  root.querySelector('.js-corte-quitar').addEventListener('click', () => dash.setParams({ epoca: '' }));
  dash.onData(() => {
    const c = corteAhora(), m = modo(), p = String(dash.params().periodo);
    root.querySelectorAll('.js-periodo button').forEach((b) => b.setAttribute('aria-pressed', String(!c.epoca && b.dataset.v === p)));
    root.querySelectorAll('.js-modo button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === m)));
    root.querySelector('.js-corte').hidden = !c.epoca;
    root.querySelector('.js-corte-texto').textContent = c.epoca ? `Desde el cambio ${c.epoca.numero} · ${day(c.epoca.fecha)} · ${c.epoca.texto}` : '';
  });
  dash.onData(() => {
    const r = dash.data('resumen');
    const row = r.status === 'ok' ? r.data[0] : null;
    document.querySelectorAll('[data-source="resumen"][data-field]').forEach((el) => {
      el.classList.toggle('dash-skeleton', r.status === 'loading');
      if (!row) { el.textContent = '—'; return; }
      const f = el.dataset.field;
      const v = row[f];
      el.textContent =
        f.endsWith('_pct') ? fmtPct(v)
        : f === 'beneficio' || f.startsWith('ganancia') ? fmtSignedUsd(v)
        : f === 'posiciones' ? String(v)
        : f === 'actualizado' ? fmtWhen(v)
        : fmtUsd(v);
      if (el.classList.contains('js-tone')) { el.classList.remove('up', 'down'); if (tone(v) !== 'flat') el.classList.add(tone(v)); }
    });
  });
  dash.calc('resultado_mercado', {
    inputs: ['operaciones', 'posiciones', 'resumen'],
    title: 'Resultado por mercado',
    description: 'Por mercado: cuándo entraste y saliste, si la compra y la venta fueron automáticas (del bot) o manuales, precio medio de compra y de venta, lo pagado, lo cobrado y lo ganado en lo ya vendido o cobrado (a precio medio de compra).',
    fn: (operaciones, posiciones, resumen) => {
      const abiertas = new Set(posiciones.map((p) => p.mercado)), ahora = Date.parse(resumen[0]?.actualizado);
      const byMarket = new Map();
      for (const o of operaciones) {
        if (o.id === 'ninguna' || !o.mercado) continue;
        const m = byMarket.get(o.mercado) ?? { mercado: o.mercado, bought: 0, paid: 0, sold: 0, got: 0, firstBuy: null, lastExit: null, buyBy: new Set(), exitBy: new Set() };
        if (o.tipo === 'Compra') {
          m.bought += Number(o.acciones) || 0; m.paid += Number(o.importe) || 0;
          if (!m.firstBuy || o.fecha < m.firstBuy) m.firstBuy = o.fecha;
          if (o.origen) m.buyBy.add(o.origen);
        } else {
          m.sold += Number(o.acciones) || 0; m.got += Number(o.importe) || 0;
          if (!m.lastExit || o.fecha > m.lastExit) m.lastExit = o.fecha;
          if (o.origen) m.exitBy.add(o.origen);
        }
        byMarket.set(o.mercado, m);
      }
      const who = (set) => (set.size ? [...set].sort().join(' + ').replace('Automática + Manual', 'Automática + manual') : null);
      return [...byMarket.values()].map((m) => {
        const ultima = Date.parse(m.lastExit && m.lastExit > m.firstBuy ? m.lastExit : m.firstBuy);
        const perdida = m.sold < m.bought - 0.05 && !abiertas.has(m.mercado) && ahora - ultima > 6 * 36e5;
        const cost = perdida ? m.paid : m.bought > 0 ? (m.paid * Math.min(m.sold, m.bought)) / m.bought : 0;
        const fin = perdida || m.sold > 0;
        return {
          fecha_entrada: m.firstBuy,
          fecha_salida: m.lastExit,
          entrada: who(m.buyBy),
          salida: who(m.exitBy),
          mercado: m.mercado,
          estado: perdida ? 'Cerrada' : m.sold === 0 ? 'Abierta' : m.sold >= m.bought - 0.05 ? 'Cerrada' : 'Parcial',
          precio_compra: m.bought ? m.paid / m.bought : null,
          precio_venta: m.sold ? m.got / m.sold : perdida ? 0 : null,
          pagado: m.paid,
          cobrado: m.got,
          resultado: fin ? m.got - cost : null,
          resultado_pct: fin && cost ? (m.got - cost) / cost : null,
        };
      });
    },
  });
  dash.calc('ganancia', {
    inputs: ['resumen', 'resultado_mercado', 'posiciones', 'epocas'],
    title: 'Lo ganado',
    description: 'Cerradas, abiertas y total de los mercados en los que se entró desde la época o el periodo elegidos. Sin elegir nada, los totales de la cuenta.',
    fn: (resumen, resultado_mercado, posiciones, epocas) => {
      const c = cp.corte(dash.params(), epocas, resumen);
      const r = resumen[0];
      const mk = resultado_mercado.filter((m) => m.fecha_entrada && Date.parse(m.fecha_entrada) >= c.desde);
      const cerradas = mk.filter((m) => m.estado === 'Cerrada');
      const n = { cerradas: cerradas.length, ganadas: cerradas.filter((m) => m.resultado > 0).length, perdidas: cerradas.filter((m) => m.resultado < 0).length };
      if (!c.desde) return [{ ...n, ganancia_realizada: r.ganancia_realizada, ganancia_realizada_pct: r.ganancia_realizada_pct, ganancia_abierta: r.ganancia_abierta, beneficio: r.beneficio, beneficio_pct: r.beneficio_pct, ganancia_total: r.ganancia_total, ganancia_total_pct: r.ganancia_total_pct }];
      const dentro = new Set(mk.map((m) => m.mercado));
      const pos = posiciones.filter((p) => dentro.has(p.mercado));
      const suma = (a, f) => a.reduce((s, x) => s + (Number(x[f]) || 0), 0);
      const pagado = suma(mk, 'pagado'), invertido = suma(pos, 'invertido'), abierta = suma(pos, 'beneficio');
      const total = suma(mk, 'cobrado') - pagado + suma(pos, 'valor');
      const realizada = total - abierta, coste = pagado - invertido;
      return [{ ...n, ganancia_realizada: realizada, ganancia_realizada_pct: coste > 0.5 ? realizada / coste : null, ganancia_abierta: abierta, beneficio: abierta, beneficio_pct: invertido ? abierta / invertido : null, ganancia_total: total, ganancia_total_pct: pagado ? total / pagado : null }];
    },
  });
})();
(() => {

  const { S, svgFor, lin, linePath, showTip, hideTip, fmtSignedUsd, usd, day, share, tone, corteAhora, on, failedLine, emptyLine } = window.cp;
  const MES = (t) => new Date(t).toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
  function alturas(lo, hi) {
    const bruto = (hi - lo) / 5, p = 10 ** Math.floor(Math.log10(bruto)), paso = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= bruto), out = [];
    for (let v = Math.ceil(lo / paso) * paso; v <= hi; v += paso) out.push(Math.round(v * 100) / 100 || 0);
    return out;
  }
  function fechas(t0, t1, caben) {
    if (t1 - t0 < 36 * 36e5) {
      const paso = [3, 6, 12].find((k) => (t1 - t0) / 36e5 / k <= caben * 2.2) ?? 12, h = new Date(t0), horas = [];
      h.setMinutes(0, 0, 0);
      for (; h.getTime() < t1; h.setHours(h.getHours() + 1)) if (h.getHours() % paso === 0 && h.getTime() > t0) horas.push(h.getTime());
      return horas;
    }
    const dias = Math.max(1, Math.ceil((t1 - t0) / 864e5 / caben)), d = new Date(t0), out = [];
    d.setHours(24, 0, 0, 0);
    for (; d.getTime() < t1; d.setDate(d.getDate() + dias)) out.push(d.getTime());
    return out;
  }
  let UID = 0;
  function dibuja(el, pts) {
    const movil = el.clientWidth < 560, h = movil ? 230 : 310, { s, w } = svgFor(el, h, 'Total ganado con el tiempo, en dólares'), id = 'luz' + (++UID);
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t, u = pts[pts.length - 1], vs = pts.map((p) => p.v), a = Math.min(0, ...vs), b = Math.max(0, ...vs), aire = Math.max((b - a) * 0.08, 2);
    const L = movil ? 50 : 60, D = movil ? 10 : 84, pie = h - 26, lo = a - (a < 0 ? aire : 0), hi = b + (b > 0 ? aire : 0), X = lin(t0, t1, L, w - D), Y = lin(lo, hi, pie, 12), y0 = Y(0);
    const largo = t1 - t0 > 300 * 864e5, corto = t1 - t0 < 36 * 36e5, color = u.v >= 0 ? 'var(--up)' : 'var(--down)';
    for (const t of fechas(t0, t1, Math.max(2, Math.floor((w - L - D) / 120)))) {
      const x = X(t);
      if (x < L + 24 || x > w - D - 20) continue;
      S('line', { x1: x, x2: x, y1: 12, y2: pie, stroke: 'var(--cds-chart-grid)', 'stroke-dasharray': '2 4' }, s);
      S('text', { x, y: h - 6, 'text-anchor': 'middle', class: 'num', text: largo ? MES(t) : corto && new Date(t).getHours() ? `${new Date(t).getHours()}:00` : day(t) }, s);
    }
    for (const v of alturas(lo, hi)) {
      if (v !== 0 && Math.abs(Y(v) - y0) < 14) continue;
      if (v !== 0) S('line', { x1: L, x2: w - D, y1: Y(v), y2: Y(v), stroke: 'var(--cds-chart-grid)', 'stroke-dasharray': '2 4' }, s);
      const n = S('text', { x: L - 10, y: Y(v) + 4, 'text-anchor': 'end', class: 'num', text: v === 0 ? '0 $' : usd(v) }, s);
      if (v === 0) { n.style.fill = 'var(--ink)'; n.style.fontWeight = 600; }
    }
    const defs = S('defs', {}, s), d = linePath(pts.map((p) => [X(p.t), Y(p.v)]));
    for (const [k, y, alto, c] of [['a', 0, y0, 'var(--up)'], ['b', y0, h - y0, 'var(--down)']]) {
      S('rect', { x: 0, y, width: w, height: Math.max(0, alto) }, S('clipPath', { id: id + k }, defs));
      const g = S('g', { 'clip-path': `url(#${id}${k})` }, s);
      S('path', { d: `${d}L${X(t1)},${y0}L${X(t0)},${y0}Z`, fill: c, 'fill-opacity': 0.09 }, g);
      S('path', { d, fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    }
    S('line', { x1: L, x2: w - D, y1: y0, y2: y0, stroke: 'var(--ink2)', 'stroke-width': 1 }, s);
    S('circle', { cx: X(u.t), cy: Y(u.v), r: 8, fill: color, class: 'ahora' }, s);
    S('circle', { cx: X(u.t), cy: Y(u.v), r: 4, fill: color, stroke: 'var(--bg)', 'stroke-width': 1.5 }, s);
    if (!movil) { const n = S('text', { x: X(u.t) + 12, y: Y(u.v) + 4, class: 'num', text: usd(u.v) }, s); n.style.fill = color; n.style.fontWeight = 600; }
    const raya = S('line', { y1: 0, y2: pie, stroke: 'var(--axis)', visibility: 'hidden' }, s), punto = S('circle', { r: 4, stroke: 'var(--bg)', 'stroke-width': 2, visibility: 'hidden' }, s);
    const zona = S('rect', { x: 0, y: 0, width: w, height: h, fill: 'transparent' }, s);
    s.style.touchAction = 'pan-y';
    const mueve = (e) => {
      const t = lin(L, w - D, t0, t1)(e.clientX - s.getBoundingClientRect().left);
      let i = 0, j = pts.length - 1;
      while (j - i > 1) { const m = (i + j) >> 1; if (pts[m].t <= t) i = m; else j = m; }
      const p = t - pts[i].t < pts[j].t - t ? pts[i] : pts[j];
      raya.setAttribute('x1', X(p.t)); raya.setAttribute('x2', X(p.t)); punto.setAttribute('cx', X(p.t)); punto.setAttribute('cy', Y(p.v)); punto.style.fill = p.v >= 0 ? 'var(--up)' : 'var(--down)';
      for (const q of [raya, punto]) q.setAttribute('visibility', 'visible');
      showTip(e, fmtSignedUsd(p.v), p.ahora ? 'ahora' : new Date(p.t).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }));
      mirando = true;
    };
    const deja = () => { hideTip(); mirando = false; for (const q of [raya, punto]) q.setAttribute('visibility', 'hidden'); if (pendiente) { pendiente = false; pinta(); } };
    for (const ev of ['pointerenter', 'pointermove', 'pointerdown']) zona.addEventListener(ev, mueve);
    for (const ev of ['pointerleave', 'pointercancel']) zona.addEventListener(ev, deja);
  }
  let mirando = false, pendiente = false;
  function pinta() {
    const box = document.querySelector('.js-linea'), chips = document.querySelector('.js-chips');
    const h = dash.data('historial'), r = dash.data('resumen'), ops = dash.data('operaciones'), c = corteAhora();
    box.classList.toggle('dash-skeleton', h.status === 'loading');
    if (h.status === 'error') { failedLine(box); chips.replaceChildren(); return; }
    if (h.status !== 'ok') { box.replaceChildren(); return; }
    const todo = h.data.map((x) => ({ t: Date.parse(x.fecha), v: Number(x.ganancia) })).filter((p) => p.t && Number.isFinite(p.v)).sort((a, b) => a.t - b.t);
    const primera = ops.status === 'ok' ? Math.min(...ops.data.filter((o) => o.fecha).map((o) => Date.parse(o.fecha))) : NaN;
    if (todo.length && primera < todo[0].t) todo.unshift({ t: primera, v: 0 });
    const vivo = r.status === 'ok' ? r.data[0]?.ganancia_total : null;
    if (todo.length && Number.isFinite(vivo)) todo.push({ t: Math.max(Date.now(), todo[todo.length - 1].t + 1), v: vivo, ahora: true });
    if (todo.length < 2) { emptyLine(box, 'La línea se irá dibujando con las próximas horas.'); return; }
    const en = (t) => { let p = todo[0]; for (const q of todo) { if (q.t > t) break; p = q; } return p.v; };
    const desde = Math.max(c.desde, todo[0].t), pts = c.desde > todo[0].t ? [{ t: desde, v: en(desde) }, ...todo.filter((p) => p.t > desde)] : todo;
    const fin = todo[todo.length - 1].v, va = fin - pts[0].v, hoy = fin - en(new Date().setHours(0, 0, 0, 0));
    const chip = (texto, v) => { const q = document.createElement('span'), b = document.createElement('b'); q.className = 'cp-globo'; b.textContent = fmtSignedUsd(v); if (tone(v) !== 'flat') b.className = tone(v); q.append(texto, b); return q; };
    const nota = document.createElement('span');
    nota.className = 'cp-globo'; nota.textContent = `Todo, desde el ${day(todo[0].t)}`;
    chips.replaceChildren(chip('Hoy', hoy), c.epoca ? chip(`Desde el cambio ${c.epoca.numero}`, va) : c.desde ? chip(c.nombre, va) : nota);
    if (mirando) { pendiente = true; return; }
    dibuja(box, pts);
  }
  on(pinta);
  dash.onData(() => {
    const r = dash.data('resumen'), m = dash.data('resultado_mercado'), f = r.status === 'ok' ? r.data[0] : null;
    const cerradas = m.status === 'ok' ? m.data.filter((x) => x.estado === 'Cerrada') : null;
    document.querySelector('.js-cerradas').textContent = cerradas ? `${cp.ganaron(cerradas.filter((x) => x.resultado > 0).length)} y ${cp.perdieron(cerradas.filter((x) => x.resultado < 0).length)}` : '';
    document.querySelector('.js-libre').textContent = f?.total > 0 ? `${share(f.efectivo, f.total)} de la cartera` : '';
  });
})();
(() => {

  const { S, svgFor, lin, linePath, showTip, hideTip, tip, pick, usd, pct, fmtSignedUsd, day, corteAhora, modo, on, failedLine, emptyLine } = window.cp;
  let UID = 0;
  function drawEpochCurve(el, d) {
    const L = 52, R = 10, gap = 19, f = d.fmt, id = 'ep' + (++UID);
    const t0 = d.points[0].t, t1 = d.points[d.points.length - 1].t;
    const w0 = Math.max(260, Math.floor(el.clientWidth) || 640), X = lin(t0, t1, L, w0 - R);
    const ends = [];
    const flags = d.flags.filter((fl) => fl.t >= t0 - 36e5 && fl.t <= t1).map((fl) => {
      const x = Math.max(L, X(fl.t));
      let lane = ends.findIndex((e) => x - e >= gap);
      if (lane < 0) lane = ends.length < 6 ? ends.length : ends.indexOf(Math.min(...ends));
      ends[lane] = x;
      return { ...fl, x, cy: 10 + lane * 18 };
    });
    const top = 24 + Math.max(1, ends.length) * 18, h = top + 170;
    const { s, w } = svgFor(el, h + 22, d.label);
    const vs = d.points.map((p) => p.v), lo = Math.min(0, ...vs), hi = Math.max(0, ...vs), pad = (hi - lo) * 0.08 || 1;
    const Y = lin(lo - pad, hi + pad, h, top), path = linePath(d.points.map((p) => [X(p.t), Y(p.v)]));
    [0, lo, hi].forEach((t, i) => {
      if (i && Math.abs(Y(t) - Y(0)) < 13) return;
      S('line', { x1: L, x2: w - R, y1: Y(t), y2: Y(t), stroke: t === 0 ? 'var(--axis)' : 'var(--grid)' }, s);
      S('text', { x: L - 5, y: Y(t) + 4, 'text-anchor': 'end', class: 'num', text: t === 0 ? '0' : f(t) }, s);
    });
    const defs = S('defs', {}, s);
    S('rect', { x: L, y: top, width: w - L - R, height: Math.max(0, Y(0) - top) }, S('clipPath', { id: id + 'a' }, defs));
    S('rect', { x: L, y: Y(0), width: w - L - R, height: Math.max(0, h - Y(0)) }, S('clipPath', { id: id + 'b' }, defs));
    const area = path + `L${X(t1)},${Y(0)}L${X(t0)},${Y(0)}Z`;
    S('path', { d: area, fill: 'var(--up)', 'fill-opacity': 0.14, 'clip-path': `url(#${id}a)` }, s);
    S('path', { d: area, fill: 'var(--down)', 'fill-opacity': 0.14, 'clip-path': `url(#${id}b)` }, s);
    S('path', { d: path, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2, 'stroke-linejoin': 'round' }, s);
    flags.forEach((fl) => {
      const act = fl.id === d.active;
      S('line', { x1: fl.x, x2: fl.x, y1: fl.cy + 8, y2: h, stroke: act ? 'var(--ink)' : 'var(--axis)', 'stroke-dasharray': act ? 'none' : '2 3' }, s);
    });
    d.points.forEach((p) => { if (p.r) S('circle', { cx: X(p.t), cy: Y(p.v), r: 2.5, fill: p.r.papel_pct > 0 ? 'var(--up)' : 'var(--down)' }, s); });
    const last = d.points[d.points.length - 1];
    S('circle', { cx: X(last.t), cy: Y(last.v), r: 4, fill: 'var(--ink)', stroke: 'var(--bg)', 'stroke-width': 2 }, s);
    S('text', { x: w - R, y: Math.max(top + 10, Y(last.v) - 10), 'text-anchor': 'end', class: 'lb num halo', text: f(last.v) }, s);
    const line = S('line', { y1: top, y2: h, stroke: 'var(--ink2)', visibility: 'hidden' }, s);
    const dot = S('circle', { r: 4, fill: 'var(--ink)', stroke: 'var(--bg)', 'stroke-width': 2, visibility: 'hidden' }, s);
    const zone = S('rect', { x: L, y: top, width: w - L - R, height: h - top, fill: 'transparent' }, s);
    const move = (e) => {
      const t = t0 + ((e.clientX - s.getBoundingClientRect().left - L) / (w - L - R)) * (t1 - t0);
      let a = 0, b = d.points.length - 1;
      while (b - a > 1) { const m = (a + b) >> 1; if (d.points[m].t <= t) a = m; else b = m; }
      const p = t - d.points[a].t < d.points[b].t - t ? d.points[a] : d.points[b];
      for (const [k, v] of [['x1', X(p.t)], ['x2', X(p.t)], ['visibility', 'visible']]) line.setAttribute(k, v);
      for (const [k, v] of [['cx', X(p.t)], ['cy', Y(p.v)], ['visibility', 'visible']]) dot.setAttribute(k, v);
      showTip(e, ...d.tip(p));
    };
    zone.addEventListener('pointerenter', move);
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hideTip(); line.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); } });
    flags.forEach((fl) => {
      const act = fl.id === d.active, g = S('g', {}, s);
      S('circle', { cx: fl.x, cy: fl.cy, r: 8, fill: act ? 'var(--ink)' : 'var(--bg)', stroke: 'var(--ink)', 'stroke-width': 1.3 }, g);
      S('text', { x: fl.x, y: fl.cy + 3.5, 'text-anchor': 'middle', class: 'num', fill: act ? 'var(--bg)' : 'var(--ink)', text: fl.n }, g);
      tip(g, `${fl.n} · ${day(fl.t)}`, fl.label, `En ${fl.donde} · lo aprobó ${fl.aprobo}`);
      pick(g, `Cambio ${fl.n}, ${day(fl.t)}: ${fl.label}${act ? ' (elegido)' : ''}`, () => { hideTip(); d.onPick(act ? '' : fl.id); });
    });
    [t0, t1].forEach((t, i) => S('text', { x: X(t), y: h + 15, 'text-anchor': i ? 'end' : 'start', class: 'num', text: day(t) }, s));
  }
  const when = (t) => new Date(t).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  let encima = false, debe = false, globo = false, espera;
  const suelta = () => { encima = false; if (debe) { debe = false; pinta(); } };
  document.querySelectorAll('.js-curva').forEach((box) => {
    for (const ev of ['pointerenter', 'pointerdown']) box.addEventListener(ev, () => { clearTimeout(espera); encima = globo = true; });
    for (const ev of ['pointerleave', 'pointercancel']) box.addEventListener(ev, (e) => { clearTimeout(espera); if (e.pointerType === 'mouse') { globo = false; suelta(); } else espera = setTimeout(suelta, 6000); });
    box.addEventListener('focusout', () => setTimeout(() => { if (debe && !encima && !box.contains(document.activeElement)) suelta(); }));
    document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) globo = false; });
  });
  function pinta() {
    const m = modo(), src = dash.data(m === 'papel' ? 'senales' : 'historial'), ep = dash.data('epocas'), ops = dash.data('operaciones'), sen = dash.data('senales'), res = dash.data('reloj');
    const ya = m === 'dinero' ? dash.data('resumen') : null;
    const c = corteAhora();
    let points = [], nota = '';
    if (src.status === 'ok' && m === 'dinero') {
      points = src.data.map((h) => ({ t: Date.parse(h.fecha), v: Number(h.ganancia), cerr: Number(h.realizada) })).filter((p) => p.t && Number.isFinite(p.v)).sort((a, b) => a.t - b.t);
      const first = ops.status === 'ok' ? Math.min(...ops.data.filter((o) => o.fecha).map((o) => Date.parse(o.fecha))) : NaN;
      if (points.length && first < points[0].t) points.unshift({ t: first, v: 0, cerr: 0, inicio: true });
      const v = ya.status === 'ok' ? ya.data[0]?.ganancia_total : null;
      if (points.length && Number.isFinite(v)) points.push({ t: Math.max(Date.now(), points[points.length - 1].t + 1), v, cerr: Number(ya.data[0].ganancia_realizada), vivo: true });
      nota = 'Hora a hora, en dólares, y el último punto es el de ahora mismo, el mismo total que en Resultados: lo ganado en las cerradas más lo que van ganando las abiertas; los depósitos y las retiradas no cuentan.';
      if (sen.status === 'ok' && res.status === 'ok') {
        const bot = sen.data.reduce((a, r) => a + (r.ganancia_usd || 0), 0);
        const pos = dash.data('posiciones'), tengo = pos.status === 'ok' ? new Set(pos.data.map((p) => String(p.num))) : null;
        const falta = tengo ? sen.data.filter((r) => r.dinero === 'con_dinero' && r.dinero_abierta && !tengo.has(String(r.num))) : [];
        if (falta.length) nota += ` Acaba de cerrarse ${falta.map((r) => '#' + r.num).join(', ')}: el reparto entre el bot y lo comprado a mano sale cuando se apunte su resultado.`;
        else nota += ` De lo ya cerrado desde el principio, lo que compró el bot lleva ${fmtSignedUsd(bot)} y lo comprado a mano, ${fmtSignedUsd(Number(res.data[0].ganancia_realizada) - bot)}.`;
      }
    } else if (src.status === 'ok') {
      const closed = src.data.filter((r) => r.clase === 'real' && r.abierta === false && r.papel_pct != null && r.cierre).map((r) => ({ t: Date.parse(r.cierre), p: r.papel_pct, r })).sort((a, b) => a.t - b.t);
      let v = 0;
      closed.forEach((x, i) => { points.push({ t: x.t, v, n: i }); v += x.p; points.push({ t: x.t, v, n: i + 1, r: x.r }); });
      const suma = (a) => a.reduce((x, y) => x + y, 0), g = closed.filter((x) => x.p > 0), q = closed.filter((x) => x.p <= 0);
      const ab = src.data.filter((r) => r.clase === 'real' && r.abierta && r.papel_pct != null), hoy = suma(ab.map((r) => r.papel_pct));
      if (points.length) {
        const t = Math.max(c.ahora, points[points.length - 1].t);
        points.push({ t, v, n: closed.length }, { t, v: v + hoy, n: closed.length, ab: ab.length, hoy });
      }
      nota = `En papel, no es tu dinero: lo que habría salido poniendo 100 $ en cada REAL de Python. De las ${closed.length} cerradas, ${cp.ganaron(g.length)} (${usd(suma(g.map((x) => x.p)))}) y ${cp.perdieron(q.length)} (${usd(suma(q.map((x) => x.p)))}): son los puntos verdes y rojos. El último escalón son las ${ab.length} que siguen abiertas, a su precio de hoy (${usd(hoy)}).`;
    }
    nota += ' Cada número es un cambio de reglas: tócalo y todo el dashboard cuenta desde ahí; tócalo otra vez para quitarlo.';
    if (c.desde && points.length) {
      const antes = points.filter((p) => p.t <= c.desde).pop(), dentro = points.filter((p) => p.t > c.desde);
      points = antes ? [{ ...antes, t: c.desde, r: undefined, inicio: false }, ...dentro] : dentro;
    }
    document.querySelectorAll('.js-curva-nota').forEach((n) => { n.textContent = nota; });
    document.querySelectorAll('.js-curva').forEach((box) => {
      box.classList.toggle('dash-skeleton', src.status === 'loading');
      if (src.status === 'error') { failedLine(box); return; }
      if (src.status !== 'ok') { box.replaceChildren(); return; }
      if (points.length < 2) { emptyLine(box, 'Aún no hay dos puntos para dibujar la curva.'); return; }
      const firma = [m, c.desde, c.epoca?.id, src.data.length, ep.status, ops.status, box.clientWidth].join('|');
      if (firma === box.dataset.firma && (encima || box.contains(document.activeElement))) { debe = true; return; }
      box.dataset.firma = firma;
      if (globo) { hideTip(); globo = false; }
      drawEpochCurve(box, {
        points, active: c.epoca?.id, fmt: usd,
        label: m === 'papel' ? 'Lo que habría salido en papel con 100 $ en cada REAL, con los cambios de reglas marcados' : 'Total ganado en dólares con el tiempo, con los cambios de reglas marcados',
        flags: ep.status === 'ok' ? ep.data.map((e) => ({ id: e.id, n: e.numero, t: Date.parse(e.fecha), label: e.texto, donde: e.donde === 'los dos' ? 'los dos bots' : e.donde, aprobo: e.aprobo })) : [],
        tip: m === 'papel'
          ? (p) => [when(p.t), `En papel: ${usd(p.v)} con ${p.n} REAL cerradas${p.ab ? ` y ${p.ab} abiertas (${usd(p.hoy)})` : ''}`, p.r ? `#${p.r.num} ${p.r.mercado}: ${pct(p.r.papel_pct, 1)}` : '']
          : (p) => [p.vivo ? 'Ahora mismo' : when(p.t) + (p.inicio ? ' · primera operación' : ''), `Total ganado: ${fmtSignedUsd(p.v)}`, `Cerradas ${fmtSignedUsd(p.cerr)} · abiertas ${fmtSignedUsd(p.v - p.cerr)}`],
        onPick: (id) => dash.setParams({ epoca: id }),
      });
    });
  }
  on(pinta);
})();
(() => {

  const { S, svgFor, tip, pct, fmtSignedUsd, fmtPrice, corteAhora, modo, estado, on, failedLine, emptyLine } = window.cp;
  const DINERO_REAL = '2026-10-21';
  const ORDEN = { gana: 0, pierde: 1, va_gana: 2, va_pierde: 3, abierta: 4, sindato: 5, sin: 6 };
  const COLOR = { gana: 'var(--up)', pierde: 'var(--down)', va_gana: 'var(--up)', va_pierde: 'var(--down)', abierta: 'var(--accent)', sindato: 'none', sin: 'var(--ghost)' };
  const DICE = { gana: 'ganó', pierde: 'perdió', va_gana: 'sigue abierta y va ganando', va_pierde: 'sigue abierta y va perdiendo', abierta: 'sigue abierta', sindato: 'cerrada, sin dato de lo ganado' };
  const ABIERTA = new Set(['va_gana', 'va_pierde']);
  const pinta = (st, c) => {
    if (st === 'sindato') return { o: 0.5, lado: c - 3, fill: 'none', stroke: 'var(--axis)', sw: 1 };
    if (ABIERTA.has(st)) return { o: 0.75, lado: c - 3.5, fill: COLOR[st], fo: 0.28, stroke: COLOR[st], sw: 1.5 };
    return { o: 0, lado: c - 2, fill: COLOR[st], stroke: 'none', sw: 0 };
  };
  function drawUnitDays(el, d) {
    const c = 11, top = 16, maxN = Math.max(3, ...d.days.map((x) => x.items.length)), base = top + maxN * c;
    const need = 24 + d.days.length * (c + 3) + 4;
    const pane = document.createElement('div');
    pane.className = 'cp-scroll'; pane.tabIndex = 0; pane.setAttribute('role', 'group'); pane.setAttribute('aria-label', 'REAL por día, se desliza hacia los lados');
    const key = document.createElement('div');
    el.replaceChildren(pane, key);
    const { s } = svgFor(pane, base + 18, d.label, Math.max(need, 260));
    S('line', { x1: 20, x2: need, y1: base + 1, y2: base + 1, stroke: 'var(--axis)' }, s);
    S('text', { x: 16, y: top + 9, 'text-anchor': 'end', class: 'num', text: maxN }, s);
    S('text', { x: 16, y: base, 'text-anchor': 'end', class: 'num', text: 0 }, s);
    const df = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const pocos = d.days.length < 10;
    d.days.forEach((dd, i) => {
      const x = 24 + i * (c + 3), dt = new Date(dd.date + 'T00:00:00Z');
      [...dd.items].sort((a, b) => ORDEN[a.st] - ORDEN[b.st]).forEach((it, k) => {
        const { o, lado, fill, fo, stroke, sw } = pinta(it.st, c);
        const q = S('rect', { x: x + o, y: base - (k + 1) * c + o, width: lado, height: lado, rx: 2, fill, ...(fo ? { 'fill-opacity': fo } : {}), stroke, 'stroke-width': sw, 'pointer-events': 'all' }, s);
        tip(q, `${df.format(dt)} · #${it.r.num}`, it.r.mercado, ...d.dice(it));
      });
      if (pocos ? i === 0 || (i === d.days.length - 1 && i > 3) : dt.getUTCDay() === 1) S('text', { x, y: base + 14, class: 'num', text: df.format(dt) }, s);
      if (d.flag === dd.date) {
        S('line', { x1: x - 2, x2: x - 2, y1: 2, y2: base, stroke: 'var(--ink2)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, s);
        S('text', { x: x + 3, y: 10, class: 'lb halo', text: 'empieza el dinero real' }, s);
      }
    });
    const ancho = Math.max(260, Math.floor(key.clientWidth) || 640), sitio = [];
    d.key.reduce(([x, f], [st, t]) => { const w = 30 + t.length * 5.6; if (x > 2 && x + w - 16 > ancho) [x, f] = [2, f + 1]; sitio.push({ st, t, x, f }); return [x + w, f]; }, [2, 0]);
    const { s: k } = svgFor(key, 20 + 18 * sitio.at(-1).f, 'Leyenda: ' + d.key.map((q) => q[1]).join(', '));
    for (const { st, t, x, f } of sitio) {
      const { fill, fo, stroke, sw } = pinta(st, 11), y = 18 * f;
      S('rect', { x: x + 0.75, y: y + 7.75, width: 7.5, height: 7.5, rx: 2, fill, ...(fo ? { 'fill-opacity': fo } : {}), stroke, 'stroke-width': sw }, k);
      S('text', { x: x + 14, y: y + 15, text: t }, k);
    }
    pane.scrollLeft = d.scroll ?? pane.scrollWidth;
  }
  const SIN_PORQUE = { plazo: 'acaba demasiado tarde', 'sin vendedores': 'no había bastante a la venta', tope: 'tope de compras juntas', 'confianza baja': 'confianza baja', otro: 'otro motivo' };
  const ficha = (r) => [[`${r.tipo_emoji ? r.tipo_emoji + ' ' : ''}${String(r.tipo ?? '').replace(/^REAL_/, '').replace(/_/g, ' ')}`, r.confianza == null ? '' : `confianza ${r.confianza}`, r.precio == null ? '' : `a ${fmtPrice(r.precio)}`].filter(Boolean).join(' · '), `Canal: ${r.canal ?? 'sin apuntar'}`];
  const enPapel = (r) => (r.papel_pct == null ? 'En papel, sin dato' : `En papel, ${r.abierta ? 'va' : 'cerró en'} ${pct(r.papel_pct, 1)}`);
  const conDinero = (r, va) => {
    const st = estado(r, 'dinero');
    if (st === 'sin') return r.dinero === 'antes_bot_real' ? 'Sin dinero: de antes de bot-real' : `Sin dinero: ${SIN_PORQUE[r.sin_dinero] ?? r.sin_dinero ?? 'no se sabe por qué'}`;
    const puso = r.entro_usd == null ? 'Con dinero' : `Con dinero (${Math.round(r.entro_usd)} $)`;
    if (st !== 'abierta') return `${puso}, ${DICE[st]}${r.ganancia_usd == null ? '' : ': ' + fmtSignedUsd(r.ganancia_usd)}`;
    if (va == null || !Number.isFinite(va)) return `${puso}, sigue abierta, sin precio ahora`;
    return va === 0 ? `${puso}, sigue abierta y vale lo mismo que al comprarla` : `${puso}, ${DICE[va > 0 ? 'va_gana' : 'va_pierde']}: ${fmtSignedUsd(va)}`;
  };
  const local = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  on(() => {
    const src = dash.data('senales'), c = corteAhora(), m = modo(), dinero = m === 'dinero', ok = src.status === 'ok';
    const firma = m + c.desde;
    const pos = dash.data('posiciones'), vaPor = new Map();
    if (pos.status === 'ok') for (const p of pos.data) for (const k of String(p.num ?? '').split('·').map((x) => Number(x.trim())).filter((x) => x > 0)) vaPor.set(k, Number(p.beneficio));
    const vaDe = (r) => (dinero ? vaPor.get(Number(r.num)) : r.papel_pct);
    const sub = (r, st) => { if (st !== 'abierta') return st; const v = vaDe(r); return v == null || !Number.isFinite(v) || v === 0 ? 'abierta' : v > 0 ? 'va_gana' : 'va_pierde'; };
    const reales = ok ? src.data.filter((r) => r.clase === 'real' && Date.parse(r.fecha) >= c.desde).map((r) => { const st = estado(r, m); return { r, st: sub(r, st), base: st }; }) : [];
    const n = (st) => reales.filter((x) => (x.base ?? x.st) === st).length, nv = (st) => reales.filter((x) => x.st === st).length;
    const days = [];
    if (reales.length) {
      const ini = c.desde ? local(c.desde) : src.data.reduce((a, r) => (r.dia < a ? r.dia : a), '9999-12-31'), fin = local(c.ahora);
      const por = new Map();
      for (const x of reales) { if (!por.has(x.r.dia)) por.set(x.r.dia, []); por.get(x.r.dia).push(x); }
      for (let t = Date.parse(ini + 'T00:00:00Z'); t <= Date.parse(fin + 'T00:00:00Z'); t += 864e5) { const date = new Date(t).toISOString().slice(0, 10); days.push({ date, items: por.get(date) ?? [] }); }
    }
    document.querySelectorAll('.js-dias-nota').forEach((el) => {
      el.textContent = dinero
        ? 'Un cuadrado por cada REAL de Opus 5.5 (desde el 24/09): en color si bot-real puso dinero y en gris si no. Relleno, ya cerrada (verde ganó, rojo perdió); claro y con borde, sigue abierta y va ganando (verde) o perdiendo (rojo) con el precio de ahora, el mismo de «Ganas» en las posiciones.'
        : 'Un cuadrado por cada REAL de Opus 5.5 (desde el 24/09), con su resultado en papel en el bot de Python, llevara dinero o no. Relleno, ya cerrada; claro y con borde, sigue abierta y va ganando (verde) o perdiendo (rojo) en papel.';
    });
    document.querySelectorAll('.js-dias-frase').forEach((el) => {
      const de = c.desde ? c.texto : 'en total';
      el.textContent = !ok ? '' : !reales.length ? `Ninguna REAL ${c.texto}.`
        : dinero ? `${reales.length} REAL ${de}; ${reales.length - n('sin')} con dinero: ${cp.ganaron(n('gana'))}, ${cp.perdieron(n('pierde'))} y ${cp.siguen(n('abierta'))}${n('abierta') ? `, ${nv('va_gana')} de ellas ganando ahora` : ''}${n('sindato') ? ` (${n('sindato')} sin dato)` : ''}.`
        : `${reales.length} REAL ${de}, en papel: ${cp.ganaron(n('gana'))}, ${cp.perdieron(n('pierde'))} y ${cp.siguen(n('abierta'))}${n('abierta') ? `, ${nv('va_gana')} de ellas ganando ahora` : ''}.`;
    });
    document.querySelectorAll('.js-dias').forEach((box) => {
      box.classList.toggle('dash-skeleton', src.status === 'loading');
      if (src.status === 'error') { failedLine(box); return; }
      if (!ok) { box.replaceChildren(); return; }
      if (!reales.length) { emptyLine(box, `Ninguna REAL ${c.texto}.`); return; }
      const pane = box.querySelector('.cp-scroll');
      drawUnitDays(box, {
        days, flag: DINERO_REAL,
        scroll: pane && box.dataset.firma === firma ? pane.scrollLeft : null,
        label: dinero ? 'REAL por día: con dinero y ganaron, con dinero y perdieron, abiertas y sin dinero' : 'REAL por día en papel: ganaron, perdieron y abiertas',
        key: [['gana', 'ganó'], ['pierde', 'perdió'], ['va_gana', 'abierta, va ganando'], ['va_pierde', 'abierta, va perdiendo'], ...(nv('abierta') ? [['abierta', dinero ? 'abierta, sin ganar ni perder' : 'abierta']] : []), ...(n('sindato') ? [['sindato', 'sin dato']] : []), ...(dinero ? [['sin', 'sin dinero']] : [])],
        dice: ({ r }) => { const p = [conDinero(r, vaPor.get(Number(r.num))), enPapel(r)]; return [...ficha(r), ...(dinero ? p : p.reverse())]; },
      });
      box.dataset.firma = box.clientWidth ? firma : '';
    });
  });
})();
(() => {

  const { S, svgFor, tip, pick, int, dec, share, pct, fmtSignedUsd, fmtPrice, fmtWhen, tone, estado, corteAhora, resumenPct, on, failedLine, emptyLine, hideTip } = window.cp;
  dash.calc('portada', {
    inputs: ['senales', 'ganancia', 'operaciones', 'resumen', 'epocas'],
    title: 'Tres cifras',
    description: 'REAL al día, parte de las cerradas que ganó y lo ganado al día, para la época o el periodo elegidos. En dinero, lo de bot-real; en papel, las REAL de Python en %.',
    fn: (senales, ganancia, operaciones, resumen, epocas) => {
      const p = dash.params(), c = cp.corte(p, epocas, resumen), papel = p.modo === 'papel', r = resumen[0];
      const reales = senales.filter((s) => s.clase === 'real' && Date.parse(s.fecha) >= c.desde);
      const primera = papel ? Math.min(...senales.map((s) => Date.parse(s.fecha))) : Math.min(...operaciones.filter((o) => o.fecha).map((o) => Date.parse(o.fecha)));
      const dias = (c.ahora - (c.desde || primera)) / 864e5, corto = dias < 1;
      const enDias = corto ? `en ${Math.max(1, Math.round(dias * 24))} h` : `en ${cp.dec(dias, dias < 10 ? 1 : 0)} días`;
      const est = reales.map((s) => ({ s, st: cp.estado(s, papel ? 'papel' : 'dinero') }));
      const n = (st) => est.filter((x) => x.st === st).length;
      const cuentan = papel ? reales.length : reales.length - n('sin');
      const gan = n('gana'), cerradas = gan + n('pierde');
      const out = {
        reales_titulo: papel ? (corto ? 'REAL de Python' : 'REAL de Python al día') : corto ? 'REAL con dinero' : 'REAL con dinero al día',
        reales_texto: corto ? String(cuentan) : cp.dec(cuentan / dias, 2),
        reales_nota: papel ? `${cuentan} REAL de Python ${enDias}, con o sin dinero` : `${cuentan} con dinero ${enDias}, de ${reales.length} REAL de Python${c.desde ? '' : ' desde el 24/09'}`,
        ganan_texto: cerradas >= 5 ? cp.share(gan, cerradas) : cerradas ? `${gan} de ${cerradas}` : '—',
        ganan_nota: (cerradas >= 5 ? `${gan} de ${cerradas} ya cerradas` : cerradas ? 'Muy pocas cerradas para dar un %' : 'Ninguna cerrada todavía') + ` · ${cp.siguen(n('abierta'))}, sin contar` + (n('sindato') ? ` · ${n('sindato')} sin dato` : ''),
        resultado_titulo: papel ? 'Rindió cada REAL cerrada (mediana)' : corto ? 'Ganado' : 'Ganado al día',
        capital_nota: `Capital usado ahora mismo: ${cp.int(r.invertido)} $ metidos en posiciones, que hoy valen el ${cp.share(r.valor_posiciones, r.total)} de los ${cp.int(r.total)} $ de la cartera.`,
      };
      if (papel) {
        const v = est.filter((x) => x.st === 'gana' || x.st === 'pierde').map((x) => x.s.papel_pct);
        const hay = v.length >= 5;
        return [{ ...out, resultado_texto: hay ? cp.pct(cp.median(v), 1) : '—', resultado_nota: hay ? cp.resumenPct(v) : `Van ${v.length} cerradas: hacen falta 5 para dar una mediana`, tono: hay ? cp.median(v) : 0 }];
      }
      const g = ganancia[0], t = g.ganancia_total;
      return [{ ...out, resultado_texto: cp.fmtSignedUsd(corto ? t : t / dias), resultado_nota: `${cp.fmtSignedUsd(t)} ${c.desde ? `con lo comprado ${enDias}` : enDias}: ${cp.fmtSignedUsd(g.ganancia_realizada)} en cerradas y ${cp.fmtSignedUsd(g.ganancia_abierta)} en abiertas${c.desde ? '. Lo comprado antes no entra aquí, pero sí en la curva' : ''}`, tono: t }];
    },
  });
  dash.onData(() => {
    const p = dash.data('portada'), row = p.status === 'ok' ? p.data[0] : null;
    document.querySelectorAll('[data-source="portada"][data-field]').forEach((el) => {
      el.classList.toggle('dash-skeleton', p.status === 'loading' && el.classList.contains('cp-big'));
      el.textContent = row ? row[el.dataset.field] : el.classList.contains('cp-big') ? '—' : '';
    });
    const u = document.querySelector('.js-p-usd');
    u.classList.remove('up', 'down');
    if (!row) return;
    document.querySelector('.js-p-reales-t').textContent = row.reales_titulo;
    document.querySelector('.js-p-usd-t').textContent = row.resultado_titulo;
    if (tone(row.tono) !== 'flat') u.classList.add(tone(row.tono));
  });
  const FILL = { pass: 'var(--accent)', up: 'var(--up)', down: 'var(--down)', open: 'color-mix(in srgb, var(--accent) 40%, var(--bg))', none: 'var(--axis)' };
  function drawFunnel(el, d) {
    const rowH = 66, bh = 20;
    const { s, w } = svgFor(el, d.stages.length * rowH - 18, 'Embudo de titulares a compras con dinero, etapa a etapa');
    const cunas = S('g', {}, s);
    d.stages.forEach((st, i) => {
      const y = i * rowH, by = y + 18;
      S('text', { x: 0, y: y + 12, class: 'lb halo', text: st.name }, s);
      S('text', { x: w, y: y + 12, 'text-anchor': 'end', class: 'lb num halo', text: int(st.n) }, s);
      if (!st.n) {
        S('rect', { x: 0, y: by, width: w, height: bh, rx: 2, fill: 'var(--well)' }, s);
        S('text', { x: 6, y: by + 14, text: 'Ninguna ' + d.texto }, s);
        return;
      }
      const parts = [...(st.pass && st.pass.n ? [{ ...st.pass, kind: 'pass' }] : []), ...st.parts.filter((p) => p.n)];
      let x = 0, pass = null;
      parts.forEach((p, j) => {
        const pw = (p.n / st.n) * w, elegido = d.sel && d.sel.stage === st.key && d.sel.key === p.key;
        const r = S('rect', { x: x + (j ? 1 : 0), y: by, width: Math.max(1, pw - (j ? 1 : 0)), height: bh, rx: 2, fill: FILL[p.kind] || (j % 2 ? 'var(--ghost)' : 'var(--grid)') }, s);
        tip(r, p.label, `${int(p.n)} · ${share(p.n, st.n)} de la etapa`, p.kind === 'pass' ? '' : 'Toca para ver qué hay dentro');
        if (p.kind === 'pass') pass = [x, x + pw, p];
        else {
          if (elegido) { r.style.stroke = 'var(--ink)'; r.setAttribute('stroke-width', 1.5); }
          pick(r, `${p.label}: ${int(p.n)}`, () => { hideTip(); d.onPick(elegido ? null : { stage: st.key, key: p.key }); });
          const txt = `${p.label} ${int(p.n)}`;
          if (pw > txt.length * 6.1 + 10) S('text', { x: x + 6, y: by + 14, class: 'lb num', fill: p.kind === 'up' || p.kind === 'down' ? 'var(--bg)' : 'var(--ink)', 'pointer-events': 'none', text: txt }, s);
        }
        x += pw;
      });
      if (pass && i < d.stages.length - 1) {
        const y2 = y + rowH + 18;
        S('path', { d: `M${pass[0]},${by + bh}L${pass[1]},${by + bh}L${w},${y2}L0,${y2}Z`, fill: 'var(--accent)', 'fill-opacity': 0.1 }, cunas);
        S('text', { x: w / 2, y: by + bh + 16, 'text-anchor': 'middle', class: 'lb num halo', text: `↓ ${pass[2].label}: ${int(pass[2].n)} · ${share(pass[2].n, st.n)}` }, s);
      }
    });
  }
  const SIN = { plazo: 'Fuera de plazo', 'sin vendedores': 'Sin vendedores', tope: 'Tope', 'confianza baja': 'Confianza baja', otro: 'Otro motivo' };
  const sinTexto = (s) => (s.dinero === 'antes_bot_real' ? 'Antes de bot-real' : s.sin_dinero ? SIN[s.sin_dinero] ?? s.sin_dinero : 'No se sabe');
  window.cp.sinTexto = sinTexto;
  function grupos(entries, max) {
    const all = [...entries].sort((a, b) => b.n - a.n);
    if (all.length <= max + 1) return all;
    const rest = all.slice(max);
    return [...all.slice(0, max), { key: '__otros', label: 'Otros', n: rest.reduce((s, x) => s + x.n, 0), de: rest }];
  }
  function cuenta(items, label) {
    const m = new Map();
    for (const it of items) { const k = label(it); if (!m.has(k)) m.set(k, { key: k, label: k, n: 0, items: [] }); const g = m.get(k); g.n++; g.items.push(it); }
    return [...m.values()];
  }
  const RECHAZADOS = 'Rechazados por Opus';
  function etapas(embudo, senales, desde) {
    const em = new Map();
    for (const r of embudo) if (Date.parse(r.t) >= desde) em.set(r.razon, (em.get(r.razon) ?? 0) + r.n);
    const pos = senales.filter((s) => s.embudo && Date.parse(s.fecha) >= desde);
    const rech = em.get(RECHAZADOS) ?? 0;
    em.delete(RECHAZADOS);
    const perdidos = [...em].map(([k, n]) => ({ key: k, label: k, n }));
    const real = pos.filter((s) => s.clase === 'real'), no = pos.filter((s) => s.clase !== 'real');
    const con = real.filter((s) => estado(s, 'dinero') !== 'sin'), sin = real.filter((s) => estado(s, 'dinero') === 'sin');
    const fin = (key, label, kind) => { const items = con.filter((s) => estado(s, 'dinero') === key); return { key, label, kind, n: items.length, items }; };
    return [
      { key: 'titulares', name: 'Titulares recibidos', n: perdidos.reduce((a, x) => a + x.n, 0) + rech + pos.length, pass: { label: 'los analiza Opus', n: rech + pos.length }, parts: grupos(perdidos, 5) },
      { key: 'analizados', name: 'Analizados por Opus', n: rech + pos.length, pass: { label: 'positivas', n: pos.length }, parts: [{ key: 'rechazados', label: 'Rechazados', n: rech }] },
      { key: 'positivas', name: 'Positivas', n: pos.length, pass: { label: 'REAL', n: real.length }, parts: grupos(cuenta(no, (s) => s.motivo_texto), 6) },
      { key: 'reales', name: 'REAL de Python', n: real.length, pass: { label: 'con dinero', n: con.length }, parts: grupos(cuenta(sin, sinTexto), 6) },
      { key: 'dinero', name: 'Con dinero en bot-real', n: con.length, pass: null, parts: [fin('gana', 'Ganaron', 'up'), fin('pierde', 'Perdieron', 'down'), fin('abierta', 'Abiertas', 'open'), fin('sindato', 'Sin dato', 'none')] },
    ];
  }
  let sel = null;
  const MAX = 60;
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function tabla(cols, rows) {
    const wrap = el('div', null, 'cp-table-wrap'), t = el('table', null, 'cp-table'), hr = el('tr'), head = el('thead'), body = el('tbody');
    cols.forEach((c) => hr.append(el('th', c[0], c[1])));
    head.append(hr); t.append(head, body); wrap.append(t);
    rows.forEach((r) => {
      const tr = el('tr');
      r.forEach((v, i) => { const [x, k] = Array.isArray(v) ? v : [v, '']; tr.append(el('td', x, [cols[i][1], k].filter(Boolean).join(' '))); });
      body.append(tr);
    });
    return wrap;
  }
  function detalle(box, stages) {
    const st = sel && stages.find((s) => s.key === sel.stage), part = st && st.parts.find((p) => p.key === sel.key && p.n);
    box.hidden = !part;
    if (!part) { box.replaceChildren(); return; }
    const head = el('div', null, 'cp-det-head'), close = el('button', 'cerrar');
    close.type = 'button';
    close.addEventListener('click', () => { sel = null; draw(); });
    head.append(el('b', `${st.name} → ${part.label}: ${int(part.n)} de ${int(st.n)}`), close);
    if (!part.items && !(part.de && part.de[0].items)) {
      const filas = (part.de ?? [part]).map((x) => [x.label, int(x.n), share(x.n, st.n)]);
      box.replaceChildren(head, el('p', 'De estos titulares solo se guardan los recuentos. El reparto por canal irá en el bloque «Qué entra».', 'cp-note'), tabla([['Motivo'], ['Titulares', 'num'], ['De la etapa', 'num']], filas));
      return;
    }
    const items = (part.items ?? part.de.flatMap((x) => x.items)).slice().sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
    const conUsd = st.key === 'dinero', porque = !part.de ? null : st.key === 'reales' ? sinTexto : (s) => s.motivo_texto;
    const cerr = items.filter((s) => s.abierta === false && s.papel_pct != null).map((s) => s.papel_pct);
    const abiertas = items.filter((s) => s.abierta).length, sinFila = items.filter((s) => s.clase === 'sin_fila').length;
    const frase = `En papel: ${resumenPct(cerr)}` + (abiertas ? ` · ${abiertas} abiertas, sin contar` : '') + (sinFila ? ` · ${sinFila} no se apuntaron ni como sombra, así que no tienen resultado` : '') + '.';
    const cols = [['#'], ['Fecha', 'cp-when'], ['Canal'], ['Mercado', 'cp-market'], ...(porque ? [['Motivo']] : []), ['Conf.', 'num'], ['Opus', 'num'], ['Precio', 'num'], ['En papel', 'num'], ...(conUsd ? [['Entró', 'num'], ['Ganancia', 'num']] : [])];
    const color = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : '');
    const filas = items.slice(0, MAX).map((s) => [
      s.num == null ? '—' : '#' + s.num, fmtWhen(s.fecha), s.canal ?? '—', s.mercado, ...(porque ? [porque(s)] : []),
      s.confianza == null ? '—' : String(s.confianza), s.prob_opus == null ? '—' : dec(100 * s.prob_opus, 0) + ' %', fmtPrice(s.precio),
      s.papel_pct == null ? '—' : s.abierta ? [pct(s.papel_pct, 1) + ' abierta', 'cp-tenue'] : [pct(s.papel_pct, 1), color(s.papel_pct)],
      ...(conUsd ? [s.entro_usd == null ? '—' : int(s.entro_usd) + ' $', s.ganancia_usd == null ? '—' : [fmtSignedUsd(s.ganancia_usd), color(s.ganancia_usd)]] : []),
    ]);
    const extra = items.length > MAX ? ` Aquí salen las ${MAX} más recientes de ${int(items.length)}.` : '';
    box.replaceChildren(head, el('p', frase, 'cp-ans'), el('p', `«En papel» es el resultado en el bot de Python, con las comisiones ya restadas; las abiertas salen tenues.${extra}`, 'cp-note'), tabla(cols, filas));
  }
  function draw() {
    const e = dash.data('embudo'), s = dash.data('senales'), c = corteAhora();
    const box = document.querySelector('.js-embudo'), det = document.querySelector('.js-embudo-det'), frase = document.querySelector('.js-embudo-frase');
    const st = e.status === 'error' || s.status === 'error' ? 'error' : e.status === 'ok' && s.status === 'ok' ? 'ok' : 'loading';
    box.classList.toggle('dash-skeleton', st === 'loading');
    if (st === 'error') { failedLine(box); return; }
    if (st !== 'ok') { box.replaceChildren(); return; }
    const stages = etapas(e.data, s.data, c.desde);
    window.cp.etapas = stages;
    if (!stages[0].n) { frase.textContent = ''; det.hidden = true; emptyLine(box, `Ningún titular ${c.texto}.`); return; }
    const [t, , p, r, d] = stages;
    const peor = p.parts.find((x) => x.key !== '__otros');
    frase.textContent = `De ${int(t.n)} titulares salen ${int(p.n)} positivas, ${int(r.n)} REAL y ${int(d.n)} con dinero.` + (peor ? ` El motivo que más positivas se lleva: «${peor.label}» (${int(peor.n)}, el ${share(peor.n, p.n)}).` : '');
    drawFunnel(box, { stages, sel, texto: c.texto, onPick: (x) => { sel = x; draw(); } });
    detalle(det, stages);
  }
  on(draw);
})();
(() => {

  const { S, svgFor, lin, linePath, usd, corteAhora, modo, estado, on, failedLine, emptyLine } = window.cp;
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)');
  const CURVAS = 40, MINIMO = 10;
  let reloj = null;
  const parar = () => { clearInterval(reloj); reloj = null; };
  function drawEnsemble(el, steps) {
    let seed = 11;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const n = steps.length, h = 210, top = 22, L = 58, R = 12;
    const cum = (a) => { let t = 0; return [0, ...a.map((v) => (t += v))]; };
    const real = cum(steps), sims = Array.from({ length: CURVAS }, () => cum(Array.from({ length: n }, () => steps[Math.floor(rnd() * n)])));
    const ends = sims.map((p) => p[n]), good = ends.filter((v) => v > 0).length, all = [...real, ...sims.flat()];
    const pane = document.createElement('div'), bar = document.createElement('div'), b = document.createElement('button'), note = document.createElement('span');
    bar.className = 'cp-ctl'; b.type = 'button'; b.className = 'cp-boton'; note.setAttribute('role', 'status');
    bar.append(b, note);
    el.replaceChildren(pane, bar);
    const { s, w } = svgFor(pane, h + 22, `Curva real y ${CURVAS} curvas con las mismas operaciones al azar: ${good} acaban en positivo`);
    const lo = Math.min(...all), hi = Math.max(...all), X = lin(0, n, L, w - R), Y = lin(lo, hi, h, top), path = (p) => linePath(p.map((v, i) => [X(i), Y(v)]));
    [0, lo, hi].forEach((t, i) => {
      if (i && Math.abs(Y(t) - Y(0)) < 13) return;
      S('line', { x1: L, x2: w - R, y1: Y(t), y2: Y(t), stroke: t === 0 ? 'var(--axis)' : 'var(--grid)' }, s);
      S('text', { x: L - 5, y: Y(t) + 4, 'text-anchor': 'end', class: 'num', text: t === 0 ? '0' : usd(t) }, s);
    });
    sims.forEach((p) => S('path', { d: path(p), fill: 'none', stroke: 'var(--ink2)', 'stroke-opacity': 0.25, 'stroke-width': 1 }, s));
    const one = S('path', { fill: 'none', stroke: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round' }, s);
    S('path', { d: path(real), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, s);
    S('circle', { cx: X(n), cy: Y(real[n]), r: 4, fill: 'var(--ink)', stroke: 'var(--bg)', 'stroke-width': 2 }, s);
    S('text', { x: X(n) - 8, y: Math.max(top + 10, Y(real[n]) - 8), 'text-anchor': 'end', class: 'lb num halo', text: 'real ' + usd(real[n]) }, s);
    S('text', { x: L, y: h + 15, class: 'num', text: 'primera operación' }, s);
    S('text', { x: w - R, y: h + 15, 'text-anchor': 'end', class: 'num', text: 'operación ' + n }, s);
    let k = -1, ok = 0;
    const step = () => {
      k = (k + 1) % CURVAS;
      if (k === 0) ok = 0;
      if (ends[k] > 0) ok++;
      one.setAttribute('d', path(sims[k])); one.style.stroke = ends[k] > 0 ? 'var(--up)' : 'var(--down)';
      note.textContent = `Curva ${k + 1} de ${CURVAS}: acaba en ${usd(ends[k])} · ${ok} de ${k + 1} en positivo`;
    };
    b.textContent = QUIETO.matches ? 'Siguiente curva' : 'Ver una a una';
    b.addEventListener('click', () => {
      if (QUIETO.matches) { step(); return; }
      if (reloj) { parar(); b.textContent = 'Seguir'; return; }
      step(); b.textContent = 'Pausar';
      reloj = setInterval(() => { if (!s.isConnected || !el.clientWidth) { parar(); b.textContent = 'Seguir'; return; } step(); }, 650);
    });
    return good;
  }
  on(() => {
    const src = dash.data('senales'), c = corteAhora(), m = modo(), box = document.querySelector('.js-suerte'), frase = document.querySelector('.js-suerte-frase');
    document.querySelector('.js-suerte-nota').textContent = (m === 'papel'
      ? 'En papel: 100 $ en cada REAL de Python ya cerrada.'
      : 'Las compras del bot con dinero ya cerradas; las que hiciste a mano no cuentan.')
      + ' La línea gruesa es lo que pasó. Las finas, 40 repeticiones con esas mismas operaciones sacadas al azar: unas salen más de una vez y otras ninguna. Si casi todas acaban arriba, no depende de dos o tres aciertos.';
    box.classList.toggle('dash-skeleton', src.status === 'loading');
    if (src.status !== 'ok') { parar(); box.dataset.firma = ''; frase.textContent = ''; if (src.status === 'error') failedLine(box); else box.replaceChildren(); return; }
    const steps = src.data.filter((r) => r.clase === 'real' && Date.parse(r.fecha) >= c.desde && ['gana', 'pierde'].includes(estado(r, m)))
      .sort((a, b) => Date.parse(a.cierre ?? a.fecha) - Date.parse(b.cierre ?? b.fecha) || (a.num ?? 0) - (b.num ?? 0)).map((r) => (m === 'papel' ? r.papel_pct : r.ganancia_usd));
    const firma = [m, box.clientWidth, ...steps].join('|');
    if (box.dataset.firma === firma) return;
    parar();
    box.dataset.firma = firma;
    if (steps.length < MINIMO) { frase.textContent = ''; emptyLine(box, `Hacen falta ${MINIMO} operaciones cerradas. Van ${steps.length}.`); return; }
    const good = drawEnsemble(box, steps);
    frase.textContent = `Con estas mismas ${steps.length} operaciones y otra suerte, ${good} de ${CURVAS} curvas acaban en positivo.`;
  });
})();
(() => {

  const { fmtSignedUsd, dec, celda, int, modo, on, failedLine, emptyLine } = window.cp;
  const nombre = (id) => id.replace('REAL_', '').replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
  const th = (texto, scope, cls) => { const e = document.createElement('th'); e.scope = scope; e.textContent = texto; if (cls) e.className = cls; return e; };
  const cuenta = (xs) => ({ n: xs.length, ganan: xs.filter((x) => x.v > 0).length, suma: xs.reduce((a, x) => a + x.v, 0), abiertas: xs.filter((x) => x.abierta).length });
  const conAbiertas = (td, n) => { if (n) td.append(Object.assign(document.createElement('small'), { textContent: `${n} ab.` })); return td; };
  const casilla = (xs) => {
    if (!xs.length) return celda('—', null, 'cp-tenue');
    const c = cuenta(xs), r = Math.round(c.suma);
    return conAbiertas(celda(r === 0 ? '0 $' : fmtSignedUsd(r).replace(/,00(?=\D|$)/, ''), `${c.ganan} de ${c.n}`, r > 0 ? 'up' : r < 0 ? 'down' : ''), c.abiertas);
  };
  const conEntra = (td, como) => {
    if (!como) return td;
    const linea = document.createElement('span'); linea.className = 'cp-entra-linea';
    linea.append(Object.assign(document.createElement('small'), { textContent: como, className: `cp-entra${como === 'no entra' ? ' cp-no' : ''}` }));
    td.append(linea);
    return td;
  };
  on(() => {
    const src = dash.data('senales'), pos = dash.data('posiciones'), ley = dash.data('leyenda'), dinero = modo() === 'dinero';
    const box = document.querySelector('.js-matriz'), frase = document.querySelector('.js-matriz-frase');
    const aj = ley.status === 'ok' ? ley.data.find((l) => l.grupo === 'ajuste' && l.id === 'matriz') : null;
    const DESDE = Date.parse(aj?.desde), CONF = aj?.confianzas ?? [], corte = Number(aj?.corte), dia = aj ? new Date(DESDE).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }) : '';
    const PRECIOS = [[`Compradas a más de ${dec(corte, 2)}`, (p) => p > corte], [`Compradas a ${dec(corte, 2)} o menos`, (p) => p <= corte]];
    document.querySelector('.js-matriz-nota').textContent = (dinero
      ? 'Las compras con dinero, en dólares: lo ya cobrado y, en las abiertas, lo que van ganando ahora (lo mismo que «Ganas» en las posiciones). Lo que vendiste a mano cuenta por lo que sacaste.'
      : 'En papel: 100 $ en cada REAL de Python, llevara dinero o no, con las comisiones restadas. Las abiertas, a lo que pagan hoy.')
      + ' Debajo de cada cifra, cuántas ganan, cuántas hubo y cuántas siguen abiertas («ab.»), que todavía pueden cambiar. Cuenta siempre desde el mismo día, el de las reglas de compra de ahora, y no cambia con el periodo de arriba. La etiqueta de cada casilla dice con cuánto dinero real entraría hoy una compra así, aunque las de antes entraran de otra forma. Con menos de 10 compras en una casilla, puede ser suerte.';
    const cargando = src.status === 'loading' || ley.status === 'loading' || (dinero && pos.status === 'loading');
    box.classList.toggle('dash-skeleton', cargando);
    if (!cargando && ley.status === 'ok' && !aj) { frase.textContent = ''; emptyLine(box, 'Aún no ha llegado este dato.'); return; }
    if (cargando || src.status !== 'ok' || ley.status !== 'ok' || (dinero && pos.status !== 'ok')) { frase.textContent = ''; if (cargando) box.replaceChildren(); else failedLine(box); return; }
    const va = new Map();
    if (dinero) for (const p of pos.data) for (const k of String(p.num ?? '').split('·').map(Number).filter((x) => x > 0)) va.set(k, p.beneficio);
    const todas = src.data.filter((r) => r.clase === 'real' && Date.parse(r.fecha) >= DESDE && (!dinero || r.dinero === 'con_dinero' || r.dinero === 'vendida_a_mano'))
      .map((r) => ({ tipo: r.tipo, conf: r.confianza, precio: r.precio, abierta: dinero ? Boolean(r.dinero_abierta) : Boolean(r.abierta), v: !dinero ? r.papel_pct : r.dinero_abierta ? va.get(Number(r.num)) : r.ganancia_usd }));
    const xs = todas.filter((x) => Number.isFinite(x.v) && x.conf != null && x.precio != null), fuera = todas.length - xs.length;
    if (!xs.length) { frase.textContent = ''; emptyLine(box, `Ninguna compra desde el ${dia}.`); return; }
    const t = cuenta(xs);
    frase.textContent = `${int(t.n)} ${dinero ? 'compras con dinero' : 'REAL en papel'} desde el ${dia}: ${int(t.ganan)} ganan y en total ${t.suma < 0 ? 'pierden' : 'ganan'} ${int(Math.abs(t.suma))} $.${fuera ? ` ${int(fuera)} sin contar, por falta de datos.` : ''}`;
    const tipos = [...new Set([...ley.data.filter((l) => l.grupo === 'real').map((l) => l.id), ...xs.map((x) => x.tipo)])];
    const col = (c) => (x) => Math.min(CONF.at(-1), Math.max(CONF[0], x.conf)) === c;
    const table = document.createElement('table'), head = document.createElement('thead'), hr = document.createElement('tr');
    table.className = 'cp-table cp-matriz';
    hr.append(th('Confianza', 'col'), ...CONF.map((c) => th(c === CONF.at(-1) ? `${c} o más` : c === CONF[0] && xs.some((x) => x.conf < c) ? `${c} o menos` : String(c), 'col')), th('Total', 'col'));
    head.append(hr); table.append(head);
    const fila = (texto, ys, cls, entra) => { const tr = document.createElement('tr'); if (cls) tr.className = cls; tr.append(th(texto, 'row'), ...CONF.map((c, i) => conEntra(casilla(ys.filter(col(c))), entra?.[i])), casilla(ys)); return tr; };
    for (const [i, [titulo, cabe]] of PRECIOS.entries()) {
      const body = document.createElement('tbody'), ys = xs.filter((x) => cabe(x.precio)), tr = document.createElement('tr'), cab = th(titulo, 'rowgroup', 'cp-corte-precio');
      cab.colSpan = CONF.length + 2; tr.append(cab);
      body.append(tr, ...tipos.map((k) => fila(nombre(k), ys.filter((x) => x.tipo === k), '', aj.entra?.[k]?.[i ? 'menos' : 'mas'])), fila('Total', ys, 'cp-suma'));
      table.append(body);
    }
    const wrap = document.createElement('div'); wrap.className = 'cp-table-wrap'; wrap.append(table);
    box.replaceChildren(wrap);
    if (aj.reglas) {
      const caja = document.createElement('div'), dl = document.createElement('dl'), el = (t, texto) => Object.assign(document.createElement(t), { textContent: texto });
      caja.className = 'cp-reglas-tipo'; dl.style.margin = 0;
      for (const k of tipos) if (aj.reglas[k]) dl.append(el('dt', nombre(k)), el('dd', aj.reglas[k]));
      caja.append(el('p', aj.comunes), dl); box.append(caja);
    }
  });
})();
(() => {

  const { fmtSignedUsd, celda, int, hace, on, failedLine, emptyLine } = window.cp;
  const ESTADOS = [['entero', 'Con dinero, entero'], ['mitad', 'Con dinero, a la mitad'], ['sombra', 'En sombra: se mide, sin dinero'], ['apagado', 'Apagados']];
  const con = (tag, texto, cls) => { const e = document.createElement(tag); e.textContent = texto; if (cls) e.className = cls; return e; };
  const casilla = (vs) => {
    if (!vs.length) return celda('—', null, 'num cp-tenue');
    const r = Math.round(vs.reduce((a, v) => a + v, 0));
    return celda(r === 0 ? '0 $' : fmtSignedUsd(r).replace(/,00(?=\D|$)/, ''), `${vs.filter((v) => v > 0).length} de ${vs.length}`, `num ${r > 0 ? 'up' : r < 0 ? 'down' : ''}`);
  };
  on(() => {
    const ley = dash.data('leyenda'), sen = dash.data('senales'), pos = dash.data('posiciones'), todo = [ley, sen, pos];
    const box = document.querySelector('.js-canales'), frase = document.querySelector('.js-canales-frase');
    const cargando = todo.some((x) => x.status === 'loading');
    box.classList.toggle('dash-skeleton', cargando);
    if (cargando || todo.some((x) => x.status !== 'ok')) { frase.textContent = ''; if (cargando) box.replaceChildren(); else failedLine(box); return; }
    const canales = ley.data.filter((l) => l.grupo === 'canal');
    if (!canales.length) { frase.textContent = ''; emptyLine(box, 'Aún no ha llegado la lista de canales.'); return; }
    const va = new Map();
    for (const p of pos.data) for (const k of String(p.num ?? '').split('·').map(Number).filter((x) => x > 0)) va.set(k, p.beneficio);
    const por = new Map(canales.map((c) => [c.nombre, { ...c, dinero: [], papel: [] }]));
    for (const r of sen.data) {
      const c = por.get(r.canal);
      if (!c) continue;
      const v = r.dinero === 'con_dinero' || r.dinero === 'vendida_a_mano' ? (r.dinero_abierta ? va.get(Number(r.num)) : r.ganancia_usd) : null;
      if (Number.isFinite(v)) c.dinero.push(v);
      if ((r.clase === 'real' || r.estrella) && Number.isFinite(r.papel_pct)) c.papel.push(r.papel_pct);
    }
    const suma = (vs) => vs.reduce((a, v) => a + v, 0), de = (e) => [...por.values()].filter((c) => c.estado === e);
    frase.textContent = `${de('entero').length} con dinero entero, ${de('mitad').length} a la mitad, ${de('sombra').length} en sombra y ${de('apagado').length} apagados.`;
    const table = con('table', '', 'cp-table cp-canales'), head = document.createElement('thead'), hr = document.createElement('tr');
    hr.append(con('th', 'Canal'), con('th', 'Con dinero', 'num'), con('th', 'En papel', 'num')); head.append(hr); table.append(head);
    for (const [e, titulo] of ESTADOS) {
      const cs = de(e).sort((a, b) => suma(b.dinero) - suma(a.dinero) || suma(b.papel) - suma(a.papel) || a.nombre.localeCompare(b.nombre));
      if (!cs.length) continue;
      const body = document.createElement('tbody'), tr = document.createElement('tr'), cab = con('th', `${titulo} (${int(cs.length)})`, 'cp-corte-precio');
      cab.colSpan = 3; cab.scope = 'rowgroup'; tr.append(cab); body.append(tr);
      for (const c of cs) {
        const f = document.createElement('tr'), g = document.createElement('tr'), n = con('th', c.nombre), p = con('td', c.cuando, 'cp-porque');
        const ult = Date.parse(c.ultimo), dias = (Date.now() - ult) / 864e5;
        if (c.mensajes_7d != null) p.append(con('small', `${Number.isFinite(ult) ? `Último mensaje ${hace(ult)}` : 'Sin mensajes todavía'} · en 7 días, ${int(c.mensajes_7d)} ${c.mensajes_7d === 1 ? 'mensaje' : 'mensajes'} y ${int(c.leidos_7d)} ${c.leidos_7d === 1 ? 'leído' : 'leídos'} por la IA`, dias > 3 && (e === 'entero' || e === 'mitad') ? 'down' : ''));
        n.scope = 'row'; p.colSpan = 3; f.className = 'cp-cifras-canal';
        f.append(n, casilla(c.dinero), casilla(c.papel)); g.append(p); body.append(f, g);
      }
      table.append(body);
    }
    const wrap = con('div', '', 'cp-table-wrap'); wrap.append(table);
    box.replaceChildren(wrap);
  });
})();
(() => {

  const { fmtSignedUsd, celda, int, on, failedLine, emptyLine } = window.cp;
  on(() => {
    const sen = dash.data('senales'), ley = dash.data('leyenda'), box = document.querySelector('.js-reglas'), frase = document.querySelector('.js-reglas-frase');
    const cargando = sen.status === 'loading' || ley.status === 'loading';
    box.classList.toggle('dash-skeleton', cargando);
    frase.textContent = '';
    if (cargando) { box.replaceChildren(); return; }
    if (sen.status !== 'ok' || ley.status !== 'ok') { failedLine(box); return; }
    const desde = Date.parse(ley.data.find((l) => l.grupo === 'ajuste' && l.id === 'matriz')?.desde), por = new Map();
    for (const r of sen.data) {
      if (!(Date.parse(r.fecha) >= desde) || !Number.isFinite(r.papel_pct)) continue;
      const sinDinero = r.clase === 'real' && r.dinero === 'real_sin_dinero';
      if (!sinDinero && (r.clase !== 'sombra' || r.motivo === 'canal_prueba')) continue;
      const k = sinDinero ? `Sin dinero en bot-real: ${r.sin_dinero}` : r.motivo_texto;
      if (!por.has(k)) por.set(k, []);
      por.get(k).push(r);
    }
    if (!por.size) { emptyLine(box, 'Todavía nada que contar.'); return; }
    const suma = (rs) => rs.reduce((a, r) => a + r.papel_pct, 0), todas = [...por.values()].flat(), total = suma(todas);
    frase.textContent = `Las ${int(todas.length)} que se quedaron fuera habrían ${total < 0 ? 'perdido' : 'ganado'} ${int(Math.abs(total))} $ con 100 $ en cada una.`;
    const table = document.createElement('table'), head = document.createElement('thead'), hr = document.createElement('tr'), body = document.createElement('tbody');
    table.className = 'cp-table cp-matriz';
    for (const t of ['Motivo', 'Habrían ganado', 'Habrían dado']) hr.append(Object.assign(document.createElement('th'), { textContent: t, scope: 'col' }));
    head.append(hr);
    for (const [k, rs] of [...por].sort((a, b) => b[1].length - a[1].length)) {
      const tr = document.createElement('tr'), v = Math.round(suma(rs)), ab = rs.filter((r) => r.abierta).length;
      tr.append(Object.assign(document.createElement('th'), { textContent: k, scope: 'row' }), celda(`${rs.filter((r) => r.papel_pct > 0).length} de ${rs.length}`, ab ? `${ab} ${ab === 1 ? 'abierta' : 'abiertas'}` : null),
        celda(v === 0 ? '0 $' : fmtSignedUsd(v).replace(/,00(?=\D|$)/, ''), null, v > 0 ? 'up' : v < 0 ? 'down' : ''));
      body.append(tr);
    }
    table.append(head, body);
    const wrap = document.createElement('div'); wrap.className = 'cp-table-wrap'; wrap.append(table);
    box.replaceChildren(wrap);
  });
})();
(() => {

  const { S, svgFor, tip, hideTip, pct, dec, int, fmtSignedUsd, fmtPrice, fmtWhen, corteAhora, estado, sinTexto, on, failedLine, emptyLine } = window.cp;
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)');
  const VISTAS = [['opus', 'Qué dijo Opus'], ['python', 'Qué hizo Python'], ['bot', 'Qué hizo bot-real'], ['fin', 'Cómo acabó']];
  const TOPE = 400, MOTIVOS = 6, GAP = 10, RADIO = 4, HUECO = 62;
  const COL = { gana: 'var(--up)', pierde: 'var(--down)', abierta: 'var(--accent)' };
  let vista = 'python', elegido = null, antes = null;
  function ficha(s) {
    const dinero = s.clase === 'real' ? estado(s, 'dinero') : null, papel = s.papel_pct == null ? null : estado(s, 'papel');
    if (dinero && dinero !== 'sin') return { tier: 'dinero', st: dinero, fin: { gana: 'Ganó', pierde: 'Perdió', abierta: 'Abierta', sindato: 'Sin dato' }[dinero] };
    if (dinero) return { tier: 'sin', st: papel, fin: 'REAL sin dinero' };
    return { tier: 'sombra', st: papel, fin: papel ? { gana: 'Habría ganado', pierde: 'Habría perdido', abierta: 'Sin resolver' }[papel] : 'Sin resultado' };
  }
  const FIN = ['Ganó', 'Perdió', 'Abierta', 'Sin dato', 'REAL sin dinero', 'Habría ganado', 'Habría perdido', 'Sin resolver', 'Sin resultado'];
  const TIERS = ['dinero', 'sin', 'sombra'], STS = ['gana', 'pierde', 'abierta', 'sindato', null];
  function preparar(senales) {
    const cuenta = new Map();
    for (const s of senales) if (s.clase !== 'real') cuenta.set(s.motivo_texto, (cuenta.get(s.motivo_texto) ?? 0) + 1);
    const orden = [...cuenta].sort((a, b) => b[1] - a[1]).map((x) => x[0]), caben = new Set(orden.length <= MOTIVOS + 1 ? orden : orden.slice(0, MOTIVOS));
    const items = senales.map((s) => {
      const f = ficha(s);
      return { s, id: s.id, ...f, g: {
        opus: s.decision,
        python: s.clase === 'real' ? 'REAL' : caben.has(s.motivo_texto) ? s.motivo_texto : 'Otros motivos',
        bot: f.tier === 'dinero' ? 'Con dinero' : f.tier === 'sin' ? sinTexto(s) : 'No era REAL',
        fin: f.fin } };
    });
    const bots = new Map();
    for (const it of items) bots.set(it.g.bot, (bots.get(it.g.bot) ?? 0) + 1);
    const botOrden = ['Con dinero', ...[...bots.keys()].filter((k) => k !== 'Con dinero' && k !== 'No era REAL').sort((a, b) => bots.get(b) - bots.get(a)), 'No era REAL'];
    return { items, orden: { opus: ['APPROVE', 'STRONG_RUMOR', 'RUMOR'], python: ['REAL', ...orden.filter((o) => caben.has(o)), 'Otros motivos'], bot: botOrden, fin: FIN } };
  }
  function drawUnitFlow(el, d, viaja) {
    const nombres = Object.fromEntries(VISTAS.map(([k]) => [k, d.orden[k].filter((n) => d.items.some((it) => it.g[k] === n))]));
    const masGrupos = Math.max(...Object.values(nombres).map((x) => x.length));
    const pane = document.createElement('div'), bar = document.createElement('div');
    pane.className = 'cp-scroll'; pane.tabIndex = 0; pane.setAttribute('role', 'group'); pane.setAttribute('aria-label', 'El recorrido de cada positiva, se desliza hacia los lados si no cabe');
    bar.className = 'cp-ctl cp-vistas';
    el.replaceChildren(bar, pane);
    const w = Math.max(260, Math.floor(pane.clientWidth) || 640, masGrupos * HUECO);
    const rank = (it) => TIERS.indexOf(it.tier) * 5 + STS.indexOf(it.st);
    const L = {};
    for (const [k] of VISTAS) {
      const names = nombres[k], slot = w / names.length, pos = new Map();
      let filas = 1;
      const cuentas = names.map((n, gi) => {
        const g = d.items.filter((it) => it.g[k] === n).sort((a, b) => rank(a) - rank(b) || (a.s.fecha < b.s.fecha ? -1 : 1));
        const per = Math.max(2, Math.min(Math.floor((slot - 12) / GAP), Math.max(9, Math.ceil(Math.sqrt(g.length) * 1.6))));
        g.forEach((it, i) => pos.set(it.id, [gi * slot + slot / 2 + ((i % per) - (per - 1) / 2) * GAP, -Math.floor(i / per) * GAP]));
        filas = Math.max(filas, Math.ceil(g.length / per));
        return g.length;
      });
      L[k] = { names, slot, cuentas, pos, filas };
    }
    const base = 10 + Math.max(...Object.values(L).map((l) => l.filas)) * GAP;
    const { s } = svgFor(pane, base + 58, `${d.items.length} positivas, un punto cada una, agrupadas según la vista elegida`, w);
    S('line', { x1: 0, x2: w, y1: base + 7, y2: base + 7, stroke: 'var(--axis)' }, s);
    const capas = {};
    for (const [k] of VISTAS) {
      const l = L[k], g = capas[k] = S('g', { class: 'lay' }, s), cabe = Math.max(6, Math.floor((l.slot - 4) / 6.3));
      l.names.forEach((n, gi) => {
        const lines = [''];
        n.split(' ').forEach((wd) => { const t = (lines[lines.length - 1] + ' ' + wd).trim(); if (t.length > cabe && lines[lines.length - 1]) lines.push(wd); else lines[lines.length - 1] = t; });
        const x = gi * l.slot + l.slot / 2;
        lines.slice(0, 3).forEach((t, i) => S('text', { x, y: base + 21 + i * 12, 'text-anchor': 'middle', class: t.length > cabe ? '' : 'lb', text: t }, g));
        S('text', { x, y: base + 21 + Math.min(3, lines.length) * 12, 'text-anchor': 'middle', class: 'num', text: int(l.cuentas[gi]) }, g);
      });
    }
    const en = (p) => `translate(${p[0].toFixed(1)}px,${(base + p[1]).toFixed(1)}px)`;
    const puntos = d.items.map((it) => {
      const hueco = it.tier === 'sombra' || it.st === 'sindato', col = it.tier === 'sombra' ? (it.st === 'gana' || it.st === 'pierde' ? COL[it.st] : it.st ? 'var(--ink2)' : 'var(--axis)') : COL[it.st] ?? 'var(--axis)';
      const c = S('circle', { r: hueco ? RADIO - 0.7 : RADIO, class: 'pick', fill: hueco ? 'var(--bg)' : it.tier === 'sin' ? 'var(--ghost)' : col, stroke: hueco ? col : 'none', 'stroke-width': 1.4, 'pointer-events': 'all' }, s);
      tip(c, (it.s.num == null ? '' : `#${it.s.num} · `) + it.s.mercado, `${it.s.decision} · ${it.g.python}`, it.fin + (it.tier === 'dinero' && it.s.ganancia_usd != null ? `: ${fmtSignedUsd(it.s.ganancia_usd)}` : it.s.papel_pct != null ? `: ${pct(it.s.papel_pct, 1)} en papel` : ''));
      c.addEventListener('click', () => { elegido = elegido === it.id ? null : it.id; detalle(d.items); marcar(); });
      return c;
    });
    const marcar = () => puntos.forEach((c, i) => { const si = d.items[i].id === elegido; c.style.outline = si ? '2px solid var(--ink)' : ''; c.style.outlineOffset = '1px'; });
    const botones = VISTAS.map(([k, t]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cp-boton'; b.textContent = t;
      b.addEventListener('click', () => { hideTip(); vista = k; poner(true); });
      bar.append(b);
      return b;
    });
    function poner(mover) {
      const anima = mover && !QUIETO.matches;
      puntos.forEach((c, i) => {
        c.classList.toggle('unit', anima);
        c.style.transitionDelay = anima ? Math.min(600, i * 3) + 'ms' : '';
        c.style.transform = en(L[vista].pos.get(d.items[i].id));
        c.style.opacity = '';
      });
      VISTAS.forEach(([k], i) => { capas[k].classList.toggle('on', k === vista); botones[i].setAttribute('aria-pressed', String(k === vista)); });
      antes = L[vista].pos;
    }
    if (viaja && antes && !QUIETO.matches) {
      const viejo = antes;
      puntos.forEach((c, i) => { const p = viejo.get(d.items[i].id); c.style.transform = en(p ?? L[vista].pos.get(d.items[i].id)); if (!p) c.style.opacity = 0; });
      s.getBoundingClientRect(); getComputedStyle(puntos[0]).transform;
      poner(true);
    } else poner(false);
    marcar();
  }
  function detalle(items) {
    const box = document.querySelector('.js-recorrido-det'), it = items.find((x) => x.id === elegido);
    box.hidden = !it;
    if (!it) { box.replaceChildren(); return; }
    const p = (t, cls) => Object.assign(document.createElement('p'), { textContent: t, className: cls }), s = it.s;
    const head = document.createElement('div'), b = document.createElement('b'), x = document.createElement('button');
    head.className = 'cp-det-head'; b.textContent = (s.num == null ? '' : `#${s.num} · `) + s.mercado;
    x.type = 'button'; x.textContent = 'cerrar'; x.addEventListener('click', () => { elegido = null; pinta(); });
    head.append(b, x);
    const papel = s.papel_pct == null ? 'En papel no tiene resultado, porque no se apuntó como sombra' : `En papel: ${pct(s.papel_pct, 1)}${s.abierta ? ', todavía abierta' : ''}`;
    box.replaceChildren(head,
      p(`${fmtWhen(s.fecha)} · ${s.canal ?? 'canal sin apuntar'} · Opus dijo ${s.decision}, confianza ${s.confianza ?? '—'}${s.prob_opus == null ? '' : ` y ${dec(100 * s.prob_opus, 0)} %`} · precio ${fmtPrice(s.precio)}`, 'cp-note'),
      p(`Python: ${s.clase === 'real' ? 'REAL' : `no fue REAL (${s.motivo_texto})`}. bot-real: ${it.g.bot === 'Con dinero' ? `puso ${s.entro_usd == null ? 'dinero' : int(s.entro_usd) + ' $'}` : it.g.bot === 'No era REAL' ? 'nada, no era REAL' : `sin dinero (${it.g.bot})`}.`, 'cp-ans'),
      p(`${papel}.${s.ganancia_usd == null ? '' : ` Con dinero: ${fmtSignedUsd(s.ganancia_usd)}${s.dinero_abierta ? ', todavía abierta' : ''}.`}`, 'cp-ans'));
  }
  let ultimo = null;
  function pinta() {
    const src = dash.data('senales'), c = corteAhora(), box = document.querySelector('.js-recorrido'), frase = document.querySelector('.js-recorrido-frase');
    box.classList.toggle('dash-skeleton', src.status === 'loading');
    if (src.status !== 'ok') { frase.textContent = ''; if (src.status === 'error') failedLine(box); else box.replaceChildren(); return; }
    const sen = src.data.filter((s) => s.embudo && Date.parse(s.fecha) >= c.desde);
    const viaja = ultimo != null && ultimo !== c.desde && box.clientWidth > 0;
    if (box.clientWidth) ultimo = c.desde;
    if (!sen.length) { antes = null; frase.textContent = ''; detalle([]); emptyLine(box, `Ninguna positiva ${c.texto}.`); return; }
    if (sen.length > TOPE) {
      antes = null; detalle([]);
      frase.textContent = '';
      emptyLine(box, `Son ${int(sen.length)} positivas ${c.texto}: demasiados puntos para verlos uno a uno. Elige un periodo más corto o un cambio de reglas. `);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cp-boton'; b.textContent = 'Ver los últimos 14 días';
      b.addEventListener('click', () => dash.setParams({ epoca: '', periodo: '14' }));
      box.firstChild.append(b);
      return;
    }
    const d = preparar(sen), n = (f) => d.items.filter(f).length;
    frase.textContent = `${int(sen.length)} positivas ${c.texto}: ${n((x) => x.s.clase === 'real')} fueron REAL y ${n((x) => x.tier === 'dinero')} llevaron dinero. De las que se quedaron en sombra y ya se saben, ${n((x) => x.tier === 'sombra' && x.st === 'gana')} habrían ganado y ${n((x) => x.tier === 'sombra' && x.st === 'pierde')} habrían perdido.`;
    drawUnitFlow(box, d, viaja);
    detalle(d.items);
  }
  on(pinta);
})();
(() => {

  const { failedLine, on } = window.cp;
  const FILL_ALERT = 0.6;
  const fmtPct0 = (v) => (v == null ? '—' : Math.round(100 * v) + ' %');
  const fmtM = (v) => (v == null ? '—' : v >= 1e9 ? (v / 1e9).toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' mil M$' : cp.int(v / 1e6) + ' M$');
  const fmtUsd0 = (v) => cp.int(Number(v)) + ' $';
  const shortDay = (d) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  dash.calc('llenado', {
    inputs: ['ejecuciones', 'epocas', 'resumen'],
    title: 'Entra de lo que quiere',
    description: 'Por cada REAL comprada: lo que quería meter el bot, lo que entró (con lo comprado después en compras a medias) y la media de las últimas 8.',
    fn: (ejecuciones, epocas, resumen) => {
      const { desde } = cp.corte(dash.params(), epocas, resumen);
      const byTrade = new Map();
      for (const e of ejecuciones) {
        if (e.tipo !== 'Compra' || e.trade_id == null || !(Number(e.presupuesto) > 0)) continue;
        const t = byTrade.get(e.trade_id) ?? { trade_id: e.trade_id, fecha: e.fecha, mercado: e.mercado, quiso: 0, entro: 0 };
        t.quiso = Math.max(t.quiso, Number(e.presupuesto));
        t.entro += Number(e.importe) || 0;
        if (e.fecha < t.fecha) t.fecha = e.fecha;
        byTrade.set(e.trade_id, t);
      }
      const rows = [...byTrade.values()].filter((t) => Date.parse(t.fecha) >= desde).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
      return rows.map((t, i) => {
        const last = rows.slice(Math.max(0, i - 7), i + 1);
        const quiso = last.reduce((s, x) => s + x.quiso, 0);
        const entro = last.reduce((s, x) => s + Math.min(x.entro, x.quiso), 0);
        return { ...t, pct: Math.min(1, t.entro / t.quiso), media_8: quiso ? entro / quiso : null };
      });
    },
  });
  dash.calc('parado', {
    inputs: ['historial', 'epocas', 'resumen'],
    title: 'Dinero parado',
    description: 'En cada actualización horaria: el efectivo sin invertir y qué parte del total de la cartera es.',
    fn: (historial, epocas, resumen) => {
      const { desde } = cp.corte(dash.params(), epocas, resumen);
      return historial
        .filter((h) => Number(h.total) > 0 && Date.parse(h.fecha) >= desde)
        .map((h) => ({ fecha: h.fecha, parado: Number(h.efectivo), parado_pct: Number(h.efectivo) / Number(h.total) }));
    },
  });
  dash.calc('capacidad', {
    inputs: ['llenado', 'parado', 'liquidez'],
    title: '¿Cabe tu dinero?',
    description: 'Lo último de cada cosa: media de lo que entra en las últimas 8 REAL, dinero parado ahora, dinero depositado en Polymarket International (y su cambio en 30 días) y su volumen de los últimos 30 días.',
    fn: (llenado, parado, liquidez) => {
      const days = liquidez.filter((d) => d.dia && d.dia !== 'ninguno');
      const tvl = days.filter((d) => Number(d.tvl) > 0);
      const now = tvl[tvl.length - 1];
      const before = now && tvl.filter((d) => d.dia <= new Date(Date.parse(now.dia) - 30 * 864e5).toISOString().slice(0, 10)).pop();
      const vol = days.filter((d) => Number(d.volumen) > 0).slice(-30);
      const idle = parado[parado.length - 1];
      const fill = llenado[llenado.length - 1];
      return [{
        entra_8: fill ? fill.media_8 : null,
        reales: llenado.length,
        reales_8: Math.min(8, llenado.length),
        parado: idle ? idle.parado : null,
        parado_pct: idle ? idle.parado_pct : null,
        tvl: now ? Number(now.tvl) : null,
        tvl_30d: now && before ? Number(now.tvl) / Number(before.tvl) - 1 : null,
        volumen_30d: vol.length ? vol.reduce((s, d) => s + Number(d.volumen), 0) : null,
      }];
    },
  });
  on(() => {
    const c = dash.data('capacidad');
    const row = c.status === 'ok' ? c.data[0] : null;
    document.querySelectorAll('[data-source="capacidad"][data-field]').forEach((el) => {
      el.classList.toggle('dash-skeleton', c.status === 'loading');
      const v = row ? row[el.dataset.field] : null;
      const f = el.dataset.field;
      el.textContent = !row || v == null ? '—'
        : f === 'entra_8' || f === 'parado_pct' ? (f === 'parado_pct' ? fmtPct0(v) + ' de la cartera' : fmtPct0(v))
        : f === 'reales' ? (v ? `${v} REAL medidas · aviso por debajo del 60 %` : 'Aún sin compras medidas')
        : f === 'reales_8' ? String(v)
        : f === 'parado' ? fmtUsd0(v)
        : f === 'tvl_30d' ? (v >= 0 ? '+' : '−') + Math.abs(100 * v).toFixed(1).replace('.', ',') + ' % en 30 días'
        : fmtM(v);
    });
  });
  function lineChart(box, pts, { fmtY, fmtTip, yDomain, color, label, refY }) {
    const width = Math.max(240, box.clientWidth), height = 180, left = 52, right = 10, top = 10, bottom = 24;
    const x = d3.scaleUtc(d3.extent(pts, (d) => d.at), [left, width - right]);
    const y = d3.scaleLinear(yDomain, [height - bottom, top]).nice();
    const long = pts[pts.length - 1].at - pts[0].at > 180 * 864e5;
    const svg = d3.create('svg').attr('width', '100%').attr('viewBox', `0 0 ${width} ${height}`).attr('role', 'img').attr('aria-label', label);
    const ticks = y.ticks(4);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', left).attr('x2', width - right)
      .attr('y1', (t) => y(t)).attr('y2', (t) => y(t)).attr('stroke', 'var(--cds-chart-grid)').attr('stroke-width', 1);
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', left - 8).attr('y', (t) => y(t)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((t) => fmtY(t));
    svg.append('g').selectAll('text').data(x.ticks(Math.max(2, Math.floor((width - left - right) / 90)))).join('text')
      .attr('x', (t) => x(t)).attr('y', height - 6).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)')
      .text((t) => (long ? t.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }) : shortDay(t)));
    if (refY != null) svg.append('line').attr('x1', left).attr('x2', width - right).attr('y1', y(refY)).attr('y2', y(refY))
      .attr('stroke', 'var(--color-fg-muted)').attr('stroke-dasharray', '4 3');
    svg.append('path').datum(pts).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2).attr('stroke-linejoin', 'round')
      .attr('stroke-linecap', 'round').attr('d', d3.line().x((d) => x(d.at)).y((d) => y(d.v)));
    const last = pts[pts.length - 1];
    svg.append('circle').attr('cx', x(last.at)).attr('cy', y(last.v)).attr('r', 4).attr('fill', color);
    const tip = document.createElement('div');
    tip.className = 'cp-tip';
    tip.hidden = true;
    const hover = svg.append('circle').attr('r', 4).attr('fill', color).attr('visibility', 'hidden');
    const bisect = d3.bisector((d) => d.at).center;
    svg.append('rect').attr('x', left).attr('y', 0).attr('width', width - left - right).attr('height', height).attr('fill', 'transparent')
      .on('pointermove', (event) => {
        const d = pts[bisect(pts, x.invert(d3.pointer(event)[0]))];
        hover.attr('cx', x(d.at)).attr('cy', y(d.v)).attr('visibility', 'visible');
        const when = document.createElement('div');
        when.className = 'when';
        when.textContent = d.at.toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
        const val = document.createElement('div');
        val.textContent = fmtTip(d);
        tip.replaceChildren(when, val);
        tip.hidden = false;
        const bw = box.clientWidth;
        tip.style.left = Math.min(Math.max(0, (x(d.at) / width) * bw - 60), bw - 150) + 'px';
        tip.style.top = Math.max(0, (y(d.v) / height) * box.clientHeight - 52) + 'px';
      })
      .on('pointerleave', () => { tip.hidden = true; hover.attr('visibility', 'hidden'); });
    box.replaceChildren(svg.node(), tip);
  }
  const empty = (box, text) => { const p = document.createElement('p'); p.className = 'cp-note'; p.textContent = text; box.replaceChildren(p); };
  const ready = (box, r) => {
    if (r.status === 'error') { failedLine(box); return false; }
    if (r.status !== 'ok') { box.replaceChildren(); box.classList.add('dash-skeleton'); return false; }
    box.classList.remove('dash-skeleton');
    return true;
  };
  on(() => {
    const box = document.querySelector('.js-fill');
    const r = dash.data('llenado');
    if (!ready(box, r)) return;
    const rows = r.data.map((d) => ({ ...d, at: new Date(d.fecha) }));
    if (!rows.length) { empty(box, `Ninguna compra medida ${cp.corteAhora().texto}: se irá llenando con cada REAL.`); return; }
    const width = Math.max(240, box.clientWidth), height = 180, left = 40, right = 10, top = 10, bottom = 24;
    const color = dash.colors[0];
    const x = d3.scaleBand(rows.map((d) => String(d.trade_id)), [left, width - right]).paddingInner(0.3).paddingOuter(0.1);
    const y = d3.scaleLinear([0, 1], [height - bottom, top]);
    const svg = d3.create('svg').attr('width', '100%').attr('viewBox', `0 0 ${width} ${height}`).attr('role', 'img')
      .attr('aria-label', 'Qué parte de lo que quería meter el bot entró en cada REAL');
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', left).attr('x2', width - right)
      .attr('y1', (t) => y(t)).attr('y2', (t) => y(t)).attr('stroke', 'var(--cds-chart-grid)').attr('stroke-width', 1);
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', left - 8).attr('y', (t) => y(t)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((t) => fmtPct0(t));
    const bw = Math.min(24, x.bandwidth());
    const bx = (d) => x(String(d.trade_id)) + (x.bandwidth() - bw) / 2;
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', bx).attr('width', bw)
      .attr('y', (d) => y(d.pct)).attr('height', (d) => Math.max(1, y(0) - y(d.pct))).attr('rx', Math.min(4, bw / 3)).attr('fill', color);
    svg.append('line').attr('x1', left).attr('x2', width - right).attr('y1', y(FILL_ALERT)).attr('y2', y(FILL_ALERT))
      .attr('stroke', 'var(--color-warn)').attr('stroke-width', 1.5).attr('stroke-dasharray', '4 3');
    if (rows.length > 1) svg.append('path').datum(rows).attr('fill', 'none').attr('stroke', 'var(--color-fg)').attr('stroke-width', 2)
      .attr('stroke-linejoin', 'round').attr('d', d3.line().x((d) => x(String(d.trade_id)) + x.bandwidth() / 2).y((d) => y(d.media_8)));
    const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((width - left - right) / 48))));
    svg.append('g').selectAll('text').data(rows.filter((d, i) => i % every === 0)).join('text')
      .attr('x', (d) => x(String(d.trade_id)) + x.bandwidth() / 2).attr('y', height - 6).attr('text-anchor', 'middle')
      .attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((d) => shortDay(d.at));
    const tip = document.createElement('div');
    tip.className = 'cp-tip';
    tip.hidden = true;
    svg.append('rect').attr('x', left).attr('y', 0).attr('width', width - left - right).attr('height', height).attr('fill', 'transparent')
      .on('pointermove', (event) => {
        const [mx] = d3.pointer(event);
        const d = rows[Math.max(0, Math.min(rows.length - 1, Math.floor((mx - left) / x.step())))];
        const when = document.createElement('div');
        when.className = 'when';
        when.textContent = `REAL #${d.trade_id} · ${shortDay(d.at)}`;
        const val = document.createElement('div');
        val.textContent = `Entró ${fmtUsd0(d.entro)} de ${fmtUsd0(d.quiso)} (${fmtPct0(d.pct)}) · media de 8: ${fmtPct0(d.media_8)}`;
        tip.replaceChildren(when, val);
        tip.hidden = false;
        const w = box.clientWidth;
        tip.style.left = Math.min(Math.max(0, ((bx(d) + bw / 2) / width) * w - 80), w - 260) + 'px';
        tip.style.top = Math.max(0, (y(d.pct) / height) * box.clientHeight - 52) + 'px';
      })
      .on('pointerleave', () => { tip.hidden = true; });
    box.replaceChildren(svg.node(), tip);
  });
  on(() => {
    const box = document.querySelector('.js-idle');
    const r = dash.data('parado');
    if (!ready(box, r)) return;
    const pts = r.data.map((d) => ({ at: new Date(d.fecha), v: d.parado_pct, usd: d.parado })).filter((d) => !Number.isNaN(d.at.getTime())).sort((a, b) => a.at - b.at);
    if (pts.length < 2) { empty(box, 'La línea se irá dibujando con las próximas horas.'); return; }
    lineChart(box, pts, { fmtY: fmtPct0, yDomain: [0, 1], color: dash.colors[1], label: 'Parte de la cartera sin invertir a lo largo del tiempo',
      fmtTip: (d) => `${fmtPct0(d.v)} parado (${fmtUsd0(d.usd)})` });
  });
  const tvlBox = document.querySelector('.js-tvl');
  const tvlFrom = document.querySelector('.js-tvl-from');
  const tvlTo = document.querySelector('.js-tvl-to');
  const tvlPresets = [...document.querySelectorAll('.js-tvl-presets button')];
  const tvl = { pts: [], range: null, months: 0, market: '', metric: 'liquidez', all: [], rows: [] };
  const tvlMarket = document.querySelector('.js-tvl-market');
  const tvlMetrics = document.querySelector('.js-tvl-metrics');
  const tvlTitle = document.querySelector('.js-tvl-title');
  const tvlNote = document.querySelector('.js-tvl-note');
  const METRICS = { liquidez: 'Liquidez', volumen_24h: 'Volumen 24 h', interes_abierto: 'Interés abierto', capitalizacion: 'Capitalización de tu opción' };
  const ALL_TITLE = tvlTitle.textContent, ALL_NOTE = tvlNote.textContent;
  const MARKET_NOTE = 'Foto horaria de Polymarket que guarda bot-real desde el 30/10 (el primer punto es el día que entraste, apuntado por el bot de Python, solo con liquidez y volumen). Liquidez: dinero en órdenes de compra y venta cerca del precio. Volumen 24 h: lo negociado en las 24 h anteriores a cada foto. Interés abierto: acciones en circulación (cada par SÍ + NO vale 1 $). Capitalización: interés abierto × precio de tu opción.';
  const tvlFmt = (v) => (tvl.market ? (v == null ? '—' : Math.round(v).toLocaleString('es-ES') + ' $') : fmtM(v));
  const tvlWhen = (d) => (tvl.market ? d.toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : longDay(d));
  const isoDay = (d) => d.toISOString().slice(0, 10);
  const longDay = (d) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  const fmtChange = (v) => (v >= 0 ? '+' : '−') + Math.abs(100 * v).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %';
  const tvlVisible = () => (tvl.range ? tvl.pts.filter((d) => d.at >= tvl.range[0] && d.at <= tvl.range[1]) : tvl.pts);
  function tvlControls() {
    tvlPresets.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.months) === tvl.months)));
    const [lo, hi] = d3.extent(tvl.pts, (d) => d.at);
    const [a, b] = tvl.range ?? [lo, hi];
    for (const [el, v] of [[tvlFrom, a], [tvlTo, b]]) {
      el.disabled = !lo;
      if (!lo) { el.value = ''; continue; }
      el.min = isoDay(lo);
      el.max = isoDay(hi);
      if (el !== document.activeElement) el.value = isoDay(v);
    }
  }
  function tvlStats(pts) {
    const p = document.createElement('div');
    p.className = 'cp-stats';
    const first = pts[0], last = pts[pts.length - 1];
    const max = pts.reduce((m, d) => (d.v > m.v ? d : m)), min = pts.reduce((m, d) => (d.v < m.v ? d : m));
    const change = last.v / first.v - 1;
    const vol = d3.sum(pts, (d) => d.vol || 0);
    const item = (label, value, cls) => {
      const s = document.createElement('span');
      s.append(label + ' ');
      const b = document.createElement('b');
      b.textContent = value;
      if (cls) b.className = cls;
      s.append(b);
      return s;
    };
    p.append(
      item(`Del ${tvlWhen(first.at)} al ${tvlWhen(last.at)}:`, `${tvlFmt(first.v)} → ${tvlFmt(last.v)}`),
      item('Cambio', first.v > 0 ? fmtChange(change) : '—', change > 0.0005 ? 'up' : change < -0.0005 ? 'down' : ''),
      item('Máximo', `${tvlFmt(max.v)} (${shortDay(max.at)})`),
      item('Mínimo', `${tvlFmt(min.v)} (${shortDay(min.at)})`),
    );
    if (vol > 0 && !tvl.market) p.append(item('Volumen en el rango', fmtM(vol)));
    return p;
  }
  function tvlMain(pts) {
    const wrap = document.createElement('div');
    wrap.className = 'cp-tvl-main';
    const color = dash.colors[2];
    const width = Math.max(260, tvlBox.clientWidth), height = width < 520 ? 240 : 320, left = 58, right = 14, top = 12, bottom = 26;
    const x = d3.scaleUtc(d3.extent(pts, (d) => d.at), [left, width - right]);
    const [lo, hi] = d3.extent(pts, (d) => d.v);
    const pad = Math.max((hi - lo) * 0.12, hi * 0.02);
    const y = d3.scaleLinear([Math.max(0, lo - pad), hi + pad], [height - bottom, top]).nice();
    const span = x.domain()[1] - x.domain()[0];
    const fmtX = (t) => (span > 180 * 864e5 ? t.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })
      : span > 75 * 864e5 ? t.toLocaleDateString('es-ES', { month: 'short' }) : shortDay(t));
    const svg = d3.create('svg').attr('width', '100%').attr('viewBox', `0 0 ${width} ${height}`).attr('role', 'img')
      .attr('aria-label', `${tvlTitle.textContent} del ${longDay(pts[0].at)} al ${longDay(pts[pts.length - 1].at)}`);
    const ticks = y.ticks(5);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', left).attr('x2', width - right)
      .attr('y1', (t) => y(t)).attr('y2', (t) => y(t)).attr('stroke', 'var(--cds-chart-grid)').attr('stroke-width', 1);
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', left - 8).attr('y', (t) => y(t)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((t) => tvlFmt(t));
    svg.append('g').selectAll('text').data(x.ticks(Math.max(2, Math.floor((width - left - right) / 90)))).join('text')
      .attr('x', (t) => x(t)).attr('y', height - 6).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)')
      .text(fmtX);
    svg.append('path').datum(pts).attr('fill', color).attr('fill-opacity', 0.1)
      .attr('d', d3.area().x((d) => x(d.at)).y0(height - bottom).y1((d) => y(d.v)));
    svg.append('path').datum(pts).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2).attr('stroke-linejoin', 'round')
      .attr('stroke-linecap', 'round').attr('d', d3.line().x((d) => x(d.at)).y((d) => y(d.v)));
    const last = pts[pts.length - 1];
    svg.append('circle').attr('cx', x(last.at)).attr('cy', y(last.v)).attr('r', 4).attr('fill', color);
    const tip = document.createElement('div');
    tip.className = 'cp-tip';
    tip.hidden = true;
    const rule = svg.append('line').attr('y1', top).attr('y2', height - bottom).attr('stroke', 'var(--color-fg-muted)')
      .attr('stroke-dasharray', '3 3').attr('visibility', 'hidden');
    const hover = svg.append('circle').attr('r', 5).attr('fill', color).attr('stroke', 'var(--color-panel)').attr('stroke-width', 2).attr('visibility', 'hidden');
    const bisect = d3.bisector((d) => d.at).center;
    svg.append('rect').attr('x', left).attr('y', 0).attr('width', width - left - right).attr('height', height).attr('fill', 'transparent')
      .on('pointermove', (event) => {
        const d = pts[bisect(pts, x.invert(d3.pointer(event)[0]))];
        rule.attr('x1', x(d.at)).attr('x2', x(d.at)).attr('visibility', 'visible');
        hover.attr('cx', x(d.at)).attr('cy', y(d.v)).attr('visibility', 'visible');
        const when = document.createElement('div');
        when.className = 'when';
        when.textContent = tvlWhen(d.at);
        const val = document.createElement('div');
        val.textContent = tvl.market
          ? [['Liquidez', d.row.liquidez], ['Vol. 24 h', d.row.volumen_24h], ['Int. abierto', d.row.interes_abierto], ['Cap.', d.row.capitalizacion]]
            .filter(([, v]) => v != null).map(([k, v]) => `${k} ${tvlFmt(v)}`).join(' · ')
          : `${fmtM(d.v)} depositado${d.vol ? ` · volumen del día ${fmtM(d.vol)}` : ''}`;
        tip.replaceChildren(when, val);
        tip.hidden = false;
        const bw = wrap.clientWidth;
        tip.style.left = Math.min(Math.max(0, (x(d.at) / width) * bw - 80), bw - 240) + 'px';
        tip.style.top = Math.max(0, (y(d.v) / height) * wrap.clientHeight - 56) + 'px';
      })
      .on('pointerleave', () => { tip.hidden = true; rule.attr('visibility', 'hidden'); hover.attr('visibility', 'hidden'); });
    wrap.append(svg.node(), tip);
    return wrap;
  }
  function tvlOverview() {
    const pts = tvl.pts, color = dash.colors[2];
    const width = Math.max(260, tvlBox.clientWidth), height = 64, left = 58, right = 14, top = 4, bottom = 18;
    const x = d3.scaleUtc(d3.extent(pts, (d) => d.at), [left, width - right]);
    const y = d3.scaleLinear([0, d3.max(pts, (d) => d.v)], [height - bottom, top]);
    const svg = d3.create('svg').attr('width', '100%').attr('viewBox', `0 0 ${width} ${height}`)
      .attr('aria-label', 'Toda la serie: arrastra para elegir el rango');
    svg.append('rect').attr('x', left).attr('y', top).attr('width', width - left - right).attr('height', height - top - bottom)
      .attr('rx', 4).style('fill', 'color-mix(in srgb, var(--color-fg) 4%, transparent)');
    svg.append('path').datum(pts).attr('fill', 'none').attr('stroke', 'var(--color-fg-muted)').attr('stroke-width', 1.25)
      .attr('d', d3.line().x((d) => x(d.at)).y((d) => y(d.v)));
    svg.append('g').selectAll('text').data(x.ticks(Math.max(2, Math.floor((width - left - right) / 110)))).join('text')
      .attr('x', (t) => x(t)).attr('y', height - 4).attr('text-anchor', 'middle').attr('font-size', 10).attr('fill', 'var(--color-fg-muted)')
      .text((t) => t.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }));
    const brush = d3.brushX().extent([[left, top], [width - right, height - bottom]])
      .on('brush end', (event) => {
        if (!event.sourceEvent) return;
        if (!event.selection) {
          if (event.type === 'end') { tvl.range = null; tvl.months = 0; tvlUpdate(); }
          return;
        }
        tvl.range = event.selection.map((px) => x.invert(px));
        tvl.months = null;
        tvlUpdate();
      });
    const g = svg.append('g').call(brush);
    g.select('.selection').attr('fill', color).attr('fill-opacity', 0.18).attr('stroke', color).attr('stroke-width', 1).attr('rx', 3);
    const xc = x.copy().clamp(true);
    if (tvl.range) g.call(brush.move, tvl.range.map((d) => xc(d)));
    return svg.node();
  }
  function tvlUpdate() {
    tvlControls();
    const top = tvlBox.querySelector('.cp-tvl-top');
    if (!top) return;
    const pts = tvlVisible();
    top.replaceChildren(...(pts.length >= 2 ? [tvlStats(pts), tvlMain(pts)]
      : [Object.assign(document.createElement('p'), { className: 'cp-note', textContent: 'Elige un rango de al menos dos días.' })]));
  }
  function tvlDraw() {
    const top = document.createElement('div');
    top.className = 'cp-tvl-top';
    tvlBox.replaceChildren(top, tvlOverview());
    tvlUpdate();
  }
  tvlPresets.forEach((b) => b.addEventListener('click', () => {
    if (!tvl.pts.length) return;
    const months = Number(b.dataset.months);
    const end = tvl.pts[tvl.pts.length - 1].at;
    tvl.range = months ? [d3.utcMonth.offset(end, -months), end] : null;
    tvl.months = months;
    tvlDraw();
  }));
  for (const el of [tvlFrom, tvlTo]) {
    el.addEventListener('change', () => {
      if (!el.value || !el.validity.valid || !tvl.pts.length) return;
      const [lo, hi] = tvl.range ?? d3.extent(tvl.pts, (d) => d.at);
      const picked = new Date(el.value + 'T12:00:00Z');
      const range = el === tvlFrom ? [picked, hi] : [lo, picked];
      if (range[0] >= range[1]) return;
      tvl.range = range;
      tvl.months = null;
      tvlDraw();
    });
    el.addEventListener('blur', tvlControls);
  }
  function tvlPick() {
    const name = tvl.market && tvl.rows.find((d) => d.token === tvl.market)?.mercado;
    tvlTitle.textContent = name ? `${METRICS[tvl.metric]} · ${name}` : ALL_TITLE;
    tvlNote.textContent = name ? MARKET_NOTE : ALL_NOTE;
    tvlMetrics.style.display = name ? '' : 'none';
    tvlMetrics.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.metric === tvl.metric)));
    tvl.pts = !name ? tvl.all : tvl.rows
      .filter((d) => d.token === tvl.market && d[tvl.metric] != null)
      .map((d) => ({ at: new Date(d.fecha), v: Number(d[tvl.metric]), row: d }))
      .sort((a, b) => a.at - b.at);
    tvl.range = null;
    tvl.months = 0;
    if (tvl.pts.length < 2) {
      tvl.pts = [];
      tvlControls();
      empty(tvlBox, name ? 'Aún no hay dos fotos de esta cifra: se irá dibujando cada hora.' : 'Aún sin datos de liquidez.');
      return;
    }
    tvlDraw();
  }
  tvlMarket.addEventListener('change', () => { tvl.market = tvlMarket.value; tvlPick(); });
  tvlMetrics.addEventListener('click', (event) => {
    const b = event.target.closest('button[data-metric]');
    if (!b) return;
    tvl.metric = b.dataset.metric;
    tvlPick();
  });
  on(() => {
    const r = dash.data('liquidez');
    const m = dash.data('mercados');
    if (!ready(tvlBox, r)) { tvl.pts = []; tvlControls(); return; }
    tvl.all = r.data.filter((d) => d.dia && d.dia !== 'ninguno' && Number(d.tvl) > 0)
      .map((d) => ({ at: new Date(d.dia + 'T12:00:00Z'), v: Number(d.tvl), vol: Number(d.volumen) || null }))
      .sort((a, b) => a.at - b.at);
    tvl.rows = m.status === 'ok' ? m.data.filter((d) => d.id !== 'ninguno' && d.token) : [];
    const markets = [...new Map(tvl.rows.map((d) => [d.token, d.mercado])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'es'));
    if (tvl.market && !markets.some(([t]) => t === tvl.market)) tvl.market = '';
    const first = tvlMarket.options[0];
    tvlMarket.replaceChildren(first, ...markets.map(([token, name]) => Object.assign(document.createElement('option'), { value: token, textContent: name })));
    tvlMarket.value = tvl.market;
    tvlPick();
  });
})();
(() => {

  const { fmtUsd, fmtSignedUsd, fmtPct, fmtPrice, fmtShares, fmtWhen, tone, failedLine, celda, hace, day } = window.cp;
  const posTable = document.querySelector('.js-pos');
  posTable.querySelectorAll('th[data-field]').forEach((th) => th.setAttribute('aria-sort', 'none'));
  const masCols = document.querySelector('.js-pos-mas');
  masCols.addEventListener('click', () => { const si = posTable.classList.toggle('todo'); masCols.setAttribute('aria-pressed', String(si)); masCols.textContent = si ? 'Ver menos columnas' : 'Ver todas las columnas'; });
  posTable.querySelector('thead').addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-sort]');
    if (!btn) return;
    const key = btn.dataset.sort;
    cp.sort = { key, dir: cp.sort.key === key ? -cp.sort.dir : (key === 'mercado' || key === 'opcion' || key === 'libera_t' ? 1 : -1) };
    drawPositions();
  });
  const usd0 = (v) => (v == null ? '—' : cp.int(Number(v)) + ' $');
  function cell(text, className) {
    const td = document.createElement('td');
    if (className) td.className = className;
    td.textContent = text;
    return td;
  }
  function trackSvg(entrada, ahora, prob, w = 150, h = 18) {
    const clamp = (v) => Math.min(1, Math.max(0, Number(v) || 0)), e = clamp(entrada), n = clamp(ahora), o = prob == null ? null : clamp(prob);
    const X = cp.lin(0, 1, 6, w - 6), col = `var(--${n >= e ? 'up' : 'down'})`, y = h / 2, dice = (v) => cp.dec(v, 2);
    const texto = `Entrada ${dice(e)} · ahora ${dice(n)}` + (o == null ? '' : ` · Opus ${dice(o)}`);
    return `<svg class="viz" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${texto}"><title>${texto}</title>` +
      `<line x1="6" x2="${w - 6}" y1="${y}" y2="${y}" style="stroke:var(--grid)" stroke-width="3" stroke-linecap="round"/>` +
      `<line x1="${X(e)}" x2="${X(n)}" y1="${y}" y2="${y}" style="stroke:${col}" stroke-width="3" stroke-linecap="round" opacity=".55"/>` +
      (o == null ? '' : `<path d="M${X(o)},${y - 6}l5,6l-5,6l-5,-6Z" style="fill:var(--bg);stroke:var(--ink)" stroke-width="1.3"/>`) +
      `<circle cx="${X(e)}" cy="${y}" r="4" style="fill:var(--bg);stroke:var(--ink2)" stroke-width="1.5"/>` +
      `<circle cx="${X(n)}" cy="${y}" r="5" style="fill:${col};stroke:var(--bg)" stroke-width="1.5"/></svg>`;
  }
  const LEJOS = 8.64e15;
  const diaLocal = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const fecha = (x) => { if (!x) return null; const t = Date.parse(/T/.test(x) ? x : x + 'T12:00:00'); return Number.isFinite(t) ? t : null; };
  function libera(r, vidas) {
    const nums = String(r.num ?? '').split('·').map((x) => Number(x.trim())).filter((n) => Number.isFinite(n) && n > 0), hoy = diaLocal(Date.now());
    const ventas = vidas.filter((x) => nums.includes(x.id) && x.vender && !x.salida).map((x) => fecha(x.vender)).filter((t) => t != null);
    const opus = fecha(r.fecha_opus), venta = ventas.length ? Math.min(...ventas) : null, fin = opus ?? fecha(r.cierre_mercado);
    const bot = venta != null && (fin == null || venta <= fin), t = bot ? venta : fin, valor = Number(r.valor) || 0;
    const dias = t == null ? null : Math.max(bot ? 0 : -Infinity, Math.round((diaLocal(t) - hoy) / 864e5));
    const cobro = r.cobrable === true, atrasada = !cobro && dias != null && dias < 0;
    return { t: cobro ? 0 : t ?? LEJOS, bot, venta, dias, cobro, atrasada, deOpus: !bot && opus != null, antes: !bot && (r.tipo_plazo === 'CUALQUIER_DIA' || r.tipo_plazo === 'SE_DECIDE_CON_EL_EVENTO'), fija: r.tipo_plazo === 'FECHA_FIJA', porque: r.fecha_opus_porque || '', cierre: fecha(r.cierre_mercado), opusT: opus, max: cobro || bot ? valor : Number(r.acciones) || 0, valor };
  }
  const enDias = (n) => (n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} d`);
  const diaLargo = (t, n) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(n > 180 ? { year: 'numeric' } : {}) });
  function celdaLibera(L) {
    if (L.cobro) { const c = celda('Pendiente de cobro', `ya resuelta · ${cp.int(L.valor)} $`, 'num cp-lib'); c.title = 'El mercado ya se resolvió: falta cobrarla.'; return c; }
    if (L.dias == null) return cell('—', 'num');
    const c = L.atrasada ? celda('Sin resolver', `su fecha era el ${day(L.t)} · ${L.venta != null ? 'la vende el bot el ' + day(L.venta) : 'hasta ' + cp.int(L.max) + ' $'}`, 'num cp-lib cp-pend')
      : celda(diaLargo(L.t, L.dias), L.bot ? `${enDias(L.dias)} · la vende el bot` : `${enDias(L.dias)}${L.antes ? ' o antes' : ''} · hasta ${cp.int(L.max)} $`, 'num cp-lib');
    c.title = L.bot ? `Ese día la vende el bot si antes no se ha resuelto: cobra lo que valga entonces (hoy, ${cp.int(L.valor)} $).`
      : L.atrasada ? 'Pasó la fecha prevista y el mercado sigue abierto: paga cuando se resuelva.' : `Si sale bien cobras ${cp.int(L.max)} $; si sale mal, 0.${L.fija ? '' : ' Puede pagar antes de esta fecha.'}`;
    if (L.deOpus) c.title = `Fecha que estima Opus${L.porque ? ': ' + L.porque : '.'}${L.cierre != null ? ` (el mercado termina el ${day(L.cierre)}.)` : ''}\n${c.title}`;
    if (!L.atrasada) {
      const hoy = diaLocal(Date.now()), d = (t) => diaLargo(t, Math.round((diaLocal(t) - hoy) / 864e5)), f = document.createElement('small');
      f.className = 'cp-fuente';
      f.textContent = L.opusT != null && L.cierre != null ? (diaLocal(L.opusT) === diaLocal(L.cierre) ? `Opus y oficial: ${d(L.cierre)}` : `Opus ${d(L.opusT)} · oficial ${d(L.cierre)}`)
        : L.cierre != null ? `oficial ${d(L.cierre)} · Opus no dio fecha` : L.opusT != null ? `Opus ${d(L.opusT)}` : '';
      if (f.textContent) c.append(f);
    }
    return c;
  }
  const resumenLibera = document.querySelector('.js-libera');
  function pintaResumen(ls) {
    const suma = (f) => ls.filter(f).reduce((s, L) => [s[0] + L.max, s[1] + L.valor], [0, 0]), aTiempo = (L, n) => !L.cobro && !L.atrasada && L.dias != null && L.dias <= n;
    const [s7] = suma((L) => aTiempo(L, 7)), [s30, v30] = suma((L) => aTiempo(L, 30)), [sc] = suma((L) => L.cobro), [sa] = suma((L) => L.atrasada);
    const b = (t) => { const x = document.createElement('b'); x.textContent = t; return x; };
    const partes = [];
    if (sc > 0) partes.push(['pendiente de cobro, ', b(cp.int(sc) + ' $')]);
    partes.push(['en 7 días, hasta ', b(cp.int(s7) + ' $')], ['en 30 días, hasta ', b(cp.int(s30) + ' $'), ` (hoy valen ${cp.int(v30)} $)`]);
    if (sa > 0) partes.push(['con la fecha pasada y sin resolver, hasta ', b(cp.int(sa) + ' $')]);
    resumenLibera.replaceChildren('Dinero que puede volver: ', ...partes.flatMap((x, i) => (i ? [' · ', ...x] : x)), '.');
    resumenLibera.hidden = false;
  }
  const DIA = 864e5;
  function caminoDe(r, vidas) {
    const nums = String(r.num ?? '').split('·').map((x) => Number(x.trim())).filter((n) => Number.isFinite(n) && n > 0);
    const v = vidas.filter((x) => nums.includes(x.id) && x.camino?.length).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
    if (!v) return null;
    const t0 = Date.parse(v.fecha);
    return v.camino.map(([m, p]) => ({ t: t0 + m * 6e4, v: p })).filter((q) => Number.isFinite(q.t) && Number.isFinite(q.v));
  }
  const precioVivo = (r) => (r.precio_actual == null || r.precio_actual === '' ? NaN : Number(r.precio_actual));
  const otraMedida = (r) => String(r.precio_de ?? '').startsWith('último precio negociado');
  const VIEJO = DIA + 2 * 36e5;
  function en24h(r, pts) {
    const ahora = precioVivo(r), t = Date.now(), corte = t - DIA;
    if (!Number.isFinite(ahora) || otraMedida(r)) return null;
    if (pts?.length && pts[0].t > t - 3 * DIA) { const e = Number(r.precio_entrada); return Number.isFinite(e) ? { d: ahora - e, desde: 'desde la compra' } : null; }
    const antes = pts?.filter((q) => q.t <= corte).pop();
    return antes && t - antes.t <= VIEJO ? { d: ahora - antes.v, desde: 'en 24 h' } : null;
  }
  function sparkSvg(r, pts, w = 150, h = 30) {
    const ahora = Date.now(), vivo = precioVivo(r), e = Number(r.precio_entrada), mucho = otraMedida(r), o = r.prob_opus == null ? null : Number(r.prob_opus);
    const todos = [...pts.map((q) => q.v), vivo, e].filter(Number.isFinite);
    let lo = Math.min(...todos), hi = Math.max(...todos);
    if (hi - lo < 0.04) { const m = (hi + lo) / 2; lo = m - 0.02; hi = m + 0.02; }
    const pad = (hi - lo) * 0.12; lo = Math.max(0, lo - pad); hi = Math.min(1, hi + pad);
    const corte = ahora - DIA, x0 = 3, x1 = w - 12, xc = x0 + (x1 - x0) * 0.6, largo = pts[0].t < corte;
    const X = !largo ? cp.lin(pts[0].t, ahora, x0, x1) : (t) => (t <= corte ? cp.lin(pts[0].t, corte, x0, xc)(t) : cp.lin(corte, ahora, xc, x1)(t));
    const Y = cp.lin(lo, hi, h - 3, 3), xy = (q) => X(q.t).toFixed(1) + ',' + Y(q.v).toFixed(1);
    const viejos = pts.filter((q) => q.t <= corte), nuevos = pts.filter((q) => q.t > corte);
    if (viejos.length && nuevos.length) (ahora - viejos[viejos.length - 1].t <= VIEJO ? nuevos.unshift(viejos[viejos.length - 1]) : viejos.push(nuevos[0]));
    const linea = (qs) => (qs.length > 1 ? 'M' + qs.map(xy).join('L') : '');
    const col = `var(--${vivo >= e ? 'up' : 'down'})`, ult = pts[pts.length - 1], fin = { t: ahora, v: vivo };
    const dice = (v) => cp.dec(v, 3), cambio = en24h(r, pts);
    const texto = `Compraste a ${dice(e)} el ${day(pts[0].t)} · ahora ${Number.isFinite(vivo) ? dice(vivo) : '—'}` + (cambio ? ` · ${cambio.desde}: ${cambio.d >= 0 ? '+' : '−'}${dice(Math.abs(cambio.d))}` : '') + (o == null ? '' : ` · Opus ${dice(o)}`) +
      (mucho ? ` · Aquí hay pocos compradores y vendedores. «Ahora» (${Number.isFinite(vivo) ? dice(vivo) : '—'}) es el último precio al que se negoció, sin bajar de lo que ofrecen los compradores ni pasar de lo que piden los vendedores. La línea es el punto medio entre lo que ofrecen y lo que piden, y por eso no se unen.` : '');
    let opus = '';
    if (o != null) {
      const ox = w - 5;
      opus = o > hi ? `<path d="M${ox - 4},7l4,-5l4,5Z" style="fill:var(--ink)"/>` : o < lo ? `<path d="M${ox - 4},${h - 7}l4,5l4,-5Z" style="fill:var(--ink)"/>`
        : `<path d="M${ox},${Y(o) - 5}l4,5l-4,5l-4,-5Z" style="fill:var(--bg);stroke:var(--ink)" stroke-width="1.2"/>`;
    }
    return `<svg class="viz" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${texto}"><title>${texto}</title>` +
      (Number.isFinite(e) && e >= lo && e <= hi ? `<line x1="3" x2="${w - 12}" y1="${Y(e)}" y2="${Y(e)}" style="stroke:var(--ink2)" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>` : '') +
      (largo ? `<line x1="${xc}" x2="${xc}" y1="2" y2="${h - 2}" style="stroke:var(--grid)" stroke-width="1"/>` : '') +
      `<path d="${linea(viejos.length > 1 ? viejos : [])}" fill="none" style="stroke:var(--ink2)" stroke-width="1.5" stroke-linejoin="round" opacity=".55"/>` +
      `<path d="${linea(nuevos)}" fill="none" style="stroke:${col}" stroke-width="2" stroke-linejoin="round"/>` +
      (Number.isFinite(vivo) ? (mucho ? '' : `<path d="M${xy(ult)}L${xy(fin)}" fill="none" style="stroke:${col}" stroke-width="1.5" stroke-dasharray="2 2"/>`) +
        `<circle cx="${X(ahora)}" cy="${Y(vivo)}" r="3" style="fill:${col}"/>` : '') + opus + '</svg>';
  }
  let vistos = new Map();
  function drawPositions() {
    const p = dash.data('posiciones'), dv = dash.data('vidas'), vidas = dv.status === 'ok' ? dv.data : [];
    const body = posTable.querySelector('tbody');
    posTable.querySelectorAll('th[data-field]').forEach((th) => {
      const k = th.dataset.field;
      th.setAttribute('aria-sort', k === cp.sort.key ? (cp.sort.dir > 0 ? 'ascending' : 'descending') : 'none');
    });
    if (p.status === 'error') {
      const tr = document.createElement('tr'); const td = document.createElement('td');
      td.colSpan = 16; failedLine(td); tr.append(td); body.replaceChildren(tr); return;
    }
    if (p.status !== 'ok') {
      const tr = document.createElement('tr'); const td = document.createElement('td');
      td.colSpan = 16; td.className = 'dash-skeleton'; td.textContent = '—'; tr.append(td); body.replaceChildren(tr); return;
    }
    const compra = (r) => (Number(r.acciones) > 0 && Number(r.invertido) > 0 ? Number(r.invertido) / Number(r.acciones) : r.precio_entrada);
    const positions = p.data.filter((r) => r.id !== 'ninguna').map((r) => { const L = libera(r, vidas); return { ...r, precio_entrada: compra(r), libera: L, libera_t: L.t }; });
    if (positions.length) pintaResumen(positions.map((r) => r.libera)); else resumenLibera.hidden = true;
    if (!positions.length) {
      const tr = document.createElement('tr'); const td = document.createElement('td');
      td.colSpan = 16; td.className = 'cp-empty'; td.textContent = 'No tienes posiciones abiertas ahora mismo.'; tr.append(td); body.replaceChildren(tr); return;
    }
    const { key, dir } = cp.sort;
    const rows = [...positions].sort((a, b) => {
      const va = key === 'num' ? parseInt(a.num, 10) : a[key], vb = key === 'num' ? parseInt(b.num, 10) : b[key];
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va ?? '').localeCompare(String(vb ?? ''), 'es') * dir;
    });
    const antes = vistos; vistos = new Map(positions.map((r) => [r.id, r.precio_actual]));
    body.replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr');
      tr.dataset.key = r.id;
      const t = tone(r.beneficio), color = t === 'flat' ? '' : ' ' + t;
      const market = celda(cp.abre(r.mercado), '-', 'cp-market'), chip = document.createElement('span'), op = String(r.opcion).toLowerCase();
      chip.className = 'cp-chip ' + (op === 'yes' ? 'yes' : op === 'no' ? 'no' : ''); chip.textContent = r.opcion;
      market.querySelector('small').replaceChildren(chip, `${r.num ? ' · #' + r.num : ''}${r.entrada ? ' · desde el ' + fmtWhen(r.entrada) : ''}`);
      const now = celda(fmtPrice(r.precio_actual), ' ', 'num' + color), cuando = now.querySelector('small');
      const pts = caminoDe(r, vidas), cambio = en24h(r, pts);
      if (cambio) {
        const c24 = document.createElement('small'), igual = Math.abs(cambio.d) < 0.0005;
        c24.className = 'cp-24' + (igual ? '' : cambio.d > 0 ? ' up' : ' down');
        c24.textContent = igual ? `igual ${cambio.desde}` : `${cambio.d > 0 ? '+' : '−'}${cp.dec(Math.abs(cambio.d), 3)} ${cambio.desde}`;
        cuando.before(c24);
      }
      cuando.dataset.hace = r.cambio_hora || ''; cuando.textContent = r.cambio_hora ? hace(r.cambio_hora) : '';
      const pnl = celda(fmtSignedUsd(r.beneficio), fmtPct(r.beneficio_pct), 'num cp-gano' + color);
      pnl.querySelector('small').className = color.trim();
      const pista = document.createElement('td'); pista.className = 'ancho-col';
      pista.innerHTML = pts?.length ? sparkSvg(r, pts) : trackSvg(r.precio_entrada, r.precio_actual, r.prob_opus);
      const valor = cell(fmtUsd(r.valor), 'num opt-col');
      const previo = antes.get(r.id);
      if (previo != null && previo !== r.precio_actual) for (const c of [now, valor, pnl]) c.classList.add(r.precio_actual > previo ? 'cp-sube' : 'cp-baja');
      tr.append(
        market,
        cell(fmtWhen(r.entrada), 'cp-when mas-col'),
        cell(fmtShares(r.acciones), 'num mas-col'),
        cell(fmtPrice(r.precio_entrada), 'num opt-col'),
        now, pista,
        cell(fmtUsd(r.invertido), 'num opt-col'),
        valor, pnl, celdaLibera(r.libera),
        ...['liquidez', 'volumen_6h', 'volumen_12h', 'volumen_24h', 'interes_abierto', 'capitalizacion'].map((k) => cell(usd0(r[k]), 'num mas-col')),
      );
      return tr;
    }));
  }
  dash.onData(drawPositions);
  setInterval(() => posTable.querySelectorAll('[data-hace]').forEach((x) => { if (x.dataset.hace) x.textContent = hace(Number(x.dataset.hace)); }), 1000);
})();
(() => {

  const { fmtUsd, fmtSignedUsd, fmtPct, fmtPrice, fmtWhen, failedLine, filas, celda } = window.cp;
  dash.calc('total_paso_a_paso', {
    inputs: ['operaciones', 'posiciones', 'resumen', 'senales'],
    title: 'Total ganado, operación a operación',
    description: 'Cada operación cerrada, con lo ganado a precio medio de compra y el total ganado justo después. Las ventas seguidas de un mismo mercado (menos de un día entre ellas) van juntas.',
    fn: (operaciones, posiciones, resumen, senales) => {
      const clave = (x) => x.mercado + '|' + x.opcion, abiertas = new Set(posiciones.map(clave)), ahora = Date.parse(resumen[0]?.actualizado);
      const cartera = new Map(), filas = [];
      for (const o of operaciones.filter((o) => o.id !== 'ninguna' && o.mercado).sort((a, b) => a.fecha.localeCompare(b.fecha))) {
        const k = clave(o), m = cartera.get(k) ?? { mercado: o.mercado, acciones: 0, coste: 0, ultima: null, fila: null };
        cartera.set(k, m);
        const n = Number(o.acciones) || 0, usd = Number(o.importe) || 0;
        if (o.tipo === 'Compra') { m.acciones += n; m.coste += usd; m.ultima = o.fecha; m.fila = null; continue; }
        const sale = Math.min(n, m.acciones), coste = m.acciones > 0 ? (m.coste * sale) / m.acciones : 0;
        m.acciones -= sale; m.coste -= coste;
        if (!m.fila || Date.parse(o.fecha) - Date.parse(m.fila.fecha) > 864e5) filas.push(m.fila = { id: k + '|' + o.fecha, mercado: o.mercado, acciones: 0, pagado: 0, cobrado: 0, formas: [] });
        const f = m.fila, forma = o.tipo === 'Cobro' ? 'Cobrada' : o.origen === 'Manual' ? 'Vendida a mano' : 'Vendida por el bot';
        f.fecha = o.fecha; f.acciones += sale; f.pagado += coste; f.cobrado += usd; f.queda = m.acciones > 0.05;
        if (!f.formas.includes(forma)) f.formas.push(forma);
      }
      for (const [k, m] of cartera) {
        if (!(m.acciones > 0.05) || abiertas.has(k) || !(ahora - Date.parse(m.ultima) > 6 * 36e5)) continue;
        const cierre = senales.filter((x) => x.mercado === m.mercado && x.cierre && x.cierre > m.ultima && Date.parse(x.cierre) <= ahora).map((x) => x.cierre).sort().pop();
        filas.push({ id: k + '|perdida', mercado: m.mercado, fecha: cierre ?? m.ultima, acciones: m.acciones, pagado: m.coste, cobrado: 0, formas: ['Perdida al resolverse'] });
      }
      filas.sort((a, b) => b.fecha.localeCompare(a.fecha));
      let total = Number(resumen[0]?.ganancia_realizada) || 0;
      return filas.map((f) => {
        const resultado = f.cobrado - f.pagado, fila = { id: f.id, fecha: f.fecha, mercado: f.mercado, como: f.formas.join(' + ') + (f.queda ? ' (una parte)' : ''), precio_compra: f.acciones ? f.pagado / f.acciones : null, precio_salida: f.acciones ? f.cobrado / f.acciones : null, pagado: f.pagado, cobrado: f.cobrado, resultado, resultado_pct: f.pagado ? resultado / f.pagado : null, total };
        total -= resultado;
        return fila;
      });
    },
  });
  dash.onData(() => {
    const r = dash.data('total_paso_a_paso'), g = dash.data('resumen');
    const body = document.querySelector('.js-total tbody');
    const single = (fill) => { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 4; fill(td); tr.append(td); filas(body, [tr]); };
    if (r.status === 'error') { single(failedLine); return; }
    if (r.status !== 'ok') { single((td) => { td.className = 'dash-skeleton'; td.textContent = '—'; }); return; }
    const td = (text, cls) => { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = text; return c; };
    const tono = (v) => 'num' + (v > 0.004 ? ' up' : v < -0.004 ? ' down' : '');
    const rows = r.data.filter((x) => cp.desdeCorte(x.fecha)).map((x) => {
      const tr = document.createElement('tr');
      tr.dataset.key = x.id;
      const m = celda(cp.abre(x.mercado, { fecha: x.fecha }), `${x.como} · ${fmtPrice(x.precio_compra)} → ${fmtPrice(x.precio_salida)} · ${fmtUsd(x.pagado)} → ${fmtUsd(x.cobrado)}`, 'cp-market');
      m.lastElementChild.prepend(Object.assign(document.createElement('span'), { className: 'solo-movil', textContent: fmtWhen(x.fecha) + ' · ' }));
      tr.append(
        td(fmtWhen(x.fecha), 'cp-when opt-col'),
        m,
        celda(fmtSignedUsd(x.resultado), x.resultado_pct == null ? '' : fmtPct(x.resultado_pct), tono(x.resultado) + ' cp-gano'),
        td(fmtSignedUsd(x.total), tono(x.total)),
      );
      return tr;
    });
    const a = g.status === 'ok' ? g.data[0] : null;
    if (a?.posiciones) {
      const tr = document.createElement('tr');
      tr.dataset.key = 'abiertas';
      tr.append(td('Ahora', 'cp-when opt-col'), celda(`${a.posiciones} ${a.posiciones === 1 ? 'posición abierta' : 'posiciones abiertas'}`, `sin cerrar · ${fmtUsd(a.invertido)} invertidos`, 'cp-market'),
        celda(fmtSignedUsd(a.ganancia_abierta), fmtPct(a.beneficio_pct), tono(a.ganancia_abierta) + ' cp-gano'), td(fmtSignedUsd(a.ganancia_total), tono(a.ganancia_total)));
      rows.unshift(tr);
    }
    if (!rows.length) { single((c) => { c.className = 'cp-empty'; c.textContent = `Ninguna operación ${cp.corteAhora().texto}.`; }); return; }
    filas(body, rows);
  });
})();
(() => {

  const { fmtUsd, fmtPct, fmtPrice, fmtWhen, failedLine, filas } = window.cp;
  const STATES = { filled: 'Completa', partial: 'Parcial', unfilled: 'Sin ejecutar', pending: 'En espera', error: 'Error' };
  dash.onData(() => {
    const x = dash.data('ejecuciones');
    const body = document.querySelector('.js-exe tbody');
    const single = (fill) => { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 10; fill(td); tr.append(td); filas(body, [tr]); };
    if (x.status === 'error') { single(failedLine); return; }
    if (x.status !== 'ok') { single((td) => { td.className = 'dash-skeleton'; td.textContent = '—'; }); return; }
    const rows = x.data.filter((r) => r.estado !== 'ninguna' && cp.desdeCorte(r.fecha));
    if (!rows.length) {
      single((td) => { td.className = 'cp-empty'; td.textContent = `El bot no ha comprado ni vendido nada ${cp.corteAhora().texto}.`; });
      return;
    }
    filas(body, rows.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).map((r) => {
      const tr = document.createElement('tr');
      tr.dataset.key = r.id;
      const td = (text, cls) => { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = text; return c; };
      const type = document.createElement('td');
      const chip = document.createElement('span');
      chip.className = 'cp-chip ' + (r.tipo === 'Compra' ? 'yes' : r.tipo === 'Venta' ? 'no' : '');
      chip.textContent = r.tipo;
      type.append(chip);
      const slip = r.slippage_pct;
      const same = slip == null || Math.abs(slip) < 0.0005;
      const done = r.completado_pct;
      const state = td(STATES[r.estado] ?? r.estado, 'opt-col');
      if (r.motivo) state.title = r.motivo;
      tr.append(
        td(fmtWhen(r.fecha), 'cp-when'),
        type,
        td(r.mercado, 'cp-market'),
        td(r.presupuesto == null ? '—' : fmtUsd(r.presupuesto), 'num'),
        td(fmtUsd(r.importe), 'num'),
        td(done == null ? '—' : d3.format('.0%')(done), 'num' + (done == null ? '' : done >= 0.995 ? ' up' : ' down')),
        td(fmtPrice(r.precio_objetivo), 'num'),
        td(fmtPrice(r.precio_medio), 'num'),
        td(slip == null ? '—' : same ? 'igual' : fmtPct(slip), 'num opt-col' + (same ? '' : slip > 0 ? ' down' : ' up')),
        state,
      );
      return tr;
    }));
  });
})();
(() => {

  const { fmtUsd, fmtSignedUsd, fmtWhen, failedLine, filas, celda } = window.cp;
  const ORDEN_DINERO = ['con_dinero', 'vendida_a_mano', 'real_sin_dinero', 'no_se_sabe'];
  const AHORA = { tiene: 'la tienes', vendida: 'la vendió el bot', cobrada: 'cobrada al resolverse', resto: 'queda un resto', 'perdida al resolver': 'perdida al resolverse' };
  dash.calc('reales_resumen', {
    inputs: ['reales', 'epocas', 'resumen'],
    title: 'REAL por estado del dinero',
    description: 'Cuántas REAL de la tabla «Qué hizo bot-real con cada REAL» hay en cada estado del dinero.',
    fn: (reales, epocas, resumen) => ORDEN_DINERO
      .map((estado) => {
        const { desde } = cp.corte(dash.params(), epocas, resumen);
        const de = reales.filter((r) => r.dinero === estado && r.id !== 'ninguna' && (!desde || Date.parse(r.fecha) >= desde));
        return { dinero: estado, n: de.length, texto: de.length ? de[0].dinero_texto : '' };
      })
      .filter((x) => x.n > 0),
  });
  dash.onData(() => {
    const s = dash.data('reales_resumen');
    const box = document.querySelector('.js-reales-sum');
    if (s.status !== 'ok' || !Array.isArray(s.data)) return;
    box.textContent = s.data.map((x) => `${x.n} ${x.texto}`).join(' · ');
  });
  dash.onData(() => {
    const x = dash.data('reales');
    const body = document.querySelector('.js-reales tbody');
    const single = (fill) => { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 4; fill(td); tr.append(td); filas(body, [tr]); };
    if (x.status === 'error') { single(failedLine); return; }
    if (x.status !== 'ok') { single((td) => { td.className = 'dash-skeleton'; td.textContent = '—'; }); return; }
    const rows = x.data.filter((r) => r.id !== 'ninguna' && cp.desdeCorte(r.fecha)).sort((a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
    if (!rows.length) { single((td) => { td.className = 'cp-empty'; td.textContent = cp.corteAhora().desde ? `Ninguna REAL ${cp.corteAhora().texto}.` : 'Aún no hay REAL desde el 23/10.'; }); return; }
    filas(body, rows.map((r) => {
      const tr = document.createElement('tr');
      tr.dataset.key = String(r.id);
      const td = (text, cls) => { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = text; return c; };
      const g = r.ganancia_usd;
      const cls = 'num' + (g == null ? '' : g > 0.004 ? ' up' : g < -0.004 ? ' down' : '');
      tr.append(
        celda(r.entro_usd == null ? r.mercado ?? '' : cp.abre(r.mercado, { id: r.id }), [`#${r.id}`, fmtWhen(r.fecha), r.tipo_texto ?? r.tipo, r.confianza_texto].filter(Boolean).join(' · '), 'cp-market'),
        celda(r.dinero_texto ?? '❔', r.dinero === 'con_dinero' ? AHORA[r.ahora] : r.motivo),
        celda(r.entro_usd == null ? '—' : fmtUsd(r.entro_usd), r.previsto_usd == null ? '' : `tocaba ${fmtUsd(r.previsto_usd)}`, 'num opt-col'),
        td(g == null ? '—' : fmtSignedUsd(g), cls + ' cp-gano'),
      );
      return tr;
    }));
  });
})();
(() => {

  const { S, svgFor, lin, linePath, showTip, hideTip, fmtUsd, fmtSignedUsd, fmtPct, fmtPrice, fmtShares, fmtWhen, tone, int, dec, day } = window.cp;
  const hoja = document.getElementById('historia'), globo = document.getElementById('tip');
  const el = (tag, cls, ...hijos) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...hijos.filter((h) => h != null && h !== '')); return e; };
  const puntos100 = (v) => int(100 * v) + ' %';
  let abierta = null, porqueAbierto = false, encima = false, pendiente = false;
  function junta({ mercado, id, fecha }) {
    const lee = (n) => { const d = dash.data(n); return d.status === 'ok' ? d.data : []; };
    const suyas = lee('vidas').filter((v) => v.mercado === mercado).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const entradas = [];
    for (const o of lee('operaciones').filter((o) => o.mercado === mercado).sort((a, b) => a.fecha.localeCompare(b.fecha))) {
      const n = Number(o.acciones) || 0, usd = Number(o.importe) || 0;
      let e = entradas[entradas.length - 1];
      if (!e || (o.tipo === 'Compra' && e.compradas - e.vendidas < Math.max(0.5, 0.005 * e.compradas))) entradas.push(e = { compradas: 0, vendidas: 0, pagado: 0, cobrado: 0, pasos: [] });
      if (o.tipo === 'Compra') { e.compradas += n; e.pagado += usd; } else { e.vendidas += n; e.cobrado += usd; }
      const u = e.pasos[e.pasos.length - 1];
      if (u && u.tipo === o.tipo && u.origen === o.origen && Date.parse(o.fecha) - Date.parse(u.fin) < 36e5) { u.acciones += n; u.usd += usd; u.fin = o.fecha; }
      else e.pasos.push({ tipo: o.tipo, origen: o.origen, fecha: o.fecha, fin: o.fecha, acciones: n, usd });
    }
    const cerca = (v, e) => Math.abs(Date.parse(v.fecha) - Date.parse(e.pasos[0].fecha)) < 10 * 60e3;
    let vida = suyas.find((v) => v.id === Number(id)) ?? null, e;
    if (vida) e = entradas.find((x) => cerca(vida, x));
    else {
      e = entradas.filter((x) => !fecha || x.pasos[0].fecha <= fecha).pop();
      vida = e ? suyas.find((v) => cerca(v, e)) ?? null : suyas.filter((v) => !fecha || v.fecha <= fecha).pop() ?? null;
    }
    const pos = !e || e === entradas[entradas.length - 1] ? lee('posiciones').find((p) => p.mercado === mercado) ?? null : null;
    if (!e) return { mercado, vida, pasos: [], pos, pagado: vida?.entro_usd ?? 0, cobrado: 0, compradas: 0, vendidas: 0, resultado: vida?.ganancia_usd ?? null, entrada: vida?.precio ?? null };
    return { mercado, vida, pos, ...e, resultado: e.cobrado + (pos ? pos.valor : 0) - e.pagado, entrada: e.compradas ? e.pagado / e.compradas : null };
  }
  function tramo(h) {
    const t0 = Date.parse(h.vida.fecha), ultima = h.pos ? null : h.pasos.filter((x) => x.tipo !== 'Compra').pop(), fin = ultima ? Date.parse(ultima.fin) : Infinity;
    return h.vida.camino.map(([m, v]) => ({ t: t0 + m * 6e4, v })).filter((q) => q.t < fin);
  }
  function grafica(caja, h) {
    const t0 = Date.parse(h.vida.fecha), pts = tramo(h), salidas = h.pasos.filter((x) => x.tipo !== 'Compra' && x.acciones > 0);
    const ultima = salidas[salidas.length - 1];
    if (h.pos?.precio_actual != null) pts.push({ t: Math.max(Date.now(), (pts[pts.length - 1]?.t ?? t0) + 1), v: h.pos.precio_actual, ahora: true });
    else if (ultima) pts.push({ t: Date.parse(ultima.fin), v: ultima.usd / ultima.acciones });
    if (pts.length < 2) { caja.remove(); return; }
    const alto = 200, estrecha = hoja.clientWidth < 560, { s, w } = svgFor(caja, alto, 'Precio desde la compra', Math.max(260, hoja.clientWidth - (estrecha ? 32 : 64)));
    const refs = [['Compra', h.entrada], ['Opus', h.vida.prob]].filter(([, v]) => v != null), vs = [...pts.map((p) => p.v), ...refs.map(([, v]) => v)];
    const lo = Math.min(...vs), hi = Math.max(...vs), aire = Math.max((hi - lo) * 0.1, 0.01), pie = alto - 22, D = 82;
    const X = lin(pts[0].t, pts[pts.length - 1].t, 6, w - D), Y = lin(Math.max(0, lo - aire), Math.min(1, hi + aire), pie, 10), fin = pts[pts.length - 1];
    const color = fin.v >= (h.entrada ?? fin.v) ? 'var(--up)' : 'var(--down)';
    const rot = [...refs.map(([n, v]) => ({ y: Y(v), texto: `${n} ${dec(v, 2)}`, gris: true })), { y: Y(fin.v), texto: `${fin.ahora ? 'Ahora' : 'Salida'} ${dec(fin.v, 2)}` }].sort((a, b) => a.y - b.y);
    rot.forEach((q, i) => { q.ty = Math.max(q.y + 4, i ? rot[i - 1].ty + 15 : 10); });
    for (let i = rot.length - 1, tope = pie + 4; i >= 0; i--) { rot[i].ty = Math.min(rot[i].ty, tope); tope = rot[i].ty - 15; }
    for (const [n, v] of refs) S('line', { x1: 6, x2: w - D + 4, y1: Y(v), y2: Y(v), stroke: n === 'Opus' ? 'var(--c1)' : 'var(--axis)', 'stroke-dasharray': n === 'Opus' ? '2 4' : '6 4' }, s);
    S('path', { d: linePath(pts.map((p) => [X(p.t), Y(p.v)])), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, s);
    for (const q of rot) S('text', { x: w - D + 12, y: q.ty, class: q.gris ? 'num' : 'lb num', text: q.texto }, s);
    if (h.entrada != null) S('circle', { cx: X(pts[0].t), cy: Y(h.entrada), r: 4, fill: 'var(--bg)', stroke: 'var(--ink)', 'stroke-width': 1.5 }, s);
    S('circle', { cx: X(fin.t), cy: Y(fin.v), r: 5, fill: color, stroke: 'var(--bg)', 'stroke-width': 1.5 }, s);
    const corto = fin.t - pts[0].t < 36e5 * 30, pon = (t) => (corto ? fmtWhen(t) : day(t));
    S('text', { x: 0, y: alto - 4, class: 'num', text: pon(pts[0].t) }, s);
    S('text', { x: w - D + 6, y: alto - 4, 'text-anchor': 'end', class: 'num', text: fin.ahora ? 'ahora' : pon(fin.t) }, s);
    const punto = S('circle', { r: 4, fill: color, stroke: 'var(--bg)', 'stroke-width': 2, visibility: 'hidden' }, s), zona = S('rect', { x: 0, y: 0, width: w, height: alto, fill: 'transparent' }, s);
    s.style.touchAction = 'pan-y';
    const mueve = (e) => {
      const t = lin(6, w - D, pts[0].t, fin.t)(e.clientX - s.getBoundingClientRect().left), p = pts.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
      punto.setAttribute('cx', X(p.t)); punto.setAttribute('cy', Y(p.v)); punto.setAttribute('visibility', 'visible');
      showTip(e, fmtPrice(p.v), p.ahora ? 'ahora' : fmtWhen(p.t), h.entrada ? `${fmtPct(p.v / h.entrada - 1)} desde la compra` : null);
      encima = true;
    };
    const deja = () => { hideTip(); encima = false; punto.setAttribute('visibility', 'hidden'); if (pendiente) { pendiente = false; pinta(); } };
    for (const ev of ['pointerenter', 'pointermove', 'pointerdown']) zona.addEventListener(ev, mueve);
    for (const ev of ['pointerleave', 'pointercancel']) zona.addEventListener(ev, deja);
  }
  const paso = (cuando, que, color, ...resto) => { const li = el('li', '', el('span', 'cuando', cuando), el('span', 'que', que), ...resto); if (color) li.style.setProperty('--punto', color); return li; };
  const p = (texto, cls) => el('p', cls, texto);
  const queFue = (x) => (x.tipo === 'Cobro' ? 'Cobrada al resolverse el mercado' : x.origen === 'Manual' ? 'La vendiste tú' : 'La vendió el bot');
  function pinta() {
    if (!abierta || !hoja.open) return;
    if (encima) { pendiente = true; return; }
    const h = junta(abierta), v = h.vida, pasos = [], opcion = h.pos?.opcion;
    if (v) {
      const t = Date.parse(v.fecha), cita = v.titular ? el('blockquote', '', v.titular) : null;
      if (cita) cita.dir = 'auto';
      pasos.push(paso(`${fmtWhen(t - (v.tardo_s ?? 0) * 1000)}${v.canal ? ' · @' + v.canal : ''}`, 'La noticia', null, cita, v.novedad ? p(`Lo nuevo, según Opus: ${v.novedad}`, 'tenue') : null));
      const ventaja = v.prob != null && v.precio != null ? Math.round(100 * (v.prob - v.precio)) : null, det = v.porque ? el('details', 'cp-ayuda', el('summary', '', 'Por qué lo pensó'), p(v.porque)) : null;
      if (det) { det.open = porqueAbierto; det.addEventListener('toggle', () => { porqueAbierto = det.open; }); }
      pasos.push(paso(`${fmtWhen(v.fecha)}${v.tardo_s ? ` · ${v.tardo_s} s después` : ''}`, 'Opus la analizó', 'var(--c1)',
        v.prob == null ? null : p(`Le dio un ${puntos100(v.prob)}${v.precio == null ? '' : ` y se vendía al ${puntos100(v.precio)}`}${ventaja > 0 ? `: ${ventaja} puntos de ventaja` : ''}. Confianza ${v.confianza}\u00a0de\u00a010.`), det));
    }
    const compras = h.pasos.filter((x) => x.tipo === 'Compra'), salidas = h.pasos.filter((x) => x.tipo !== 'Compra');
    const precio = (x) => (x.acciones ? x.usd / x.acciones : null);
    for (const x of compras) pasos.push(paso(fmtWhen(x.fecha), x.origen === 'Manual' ? 'Compraste tú' : 'Compró el bot', null, p(`${fmtUsd(x.usd)} a ${fmtPrice(precio(x))}`), p(`${fmtShares(x.acciones)} acciones: si sale, se cobran ${fmtUsd(x.acciones)}`, 'tenue')));
    if (!compras.length && v?.entro_usd) pasos.push(paso(fmtWhen(v.fecha), 'Compró el bot', null, p(`${fmtUsd(v.entro_usd)}${v.precio ? `, a ${fmtPrice(v.precio)} más o menos` : ''}`)));
    const cam = v ? tramo(h) : [];
    if (cam.length > 2) {
      const alto = cam.reduce((a, b) => (b.v > a.v ? b : a)), bajo = cam.reduce((a, b) => (b.v < a.v ? b : a));
      pasos.push(paso(h.pos ? 'desde entonces' : 'mientras la tuviste', 'Cómo se movió', 'var(--axis)', p(`Lo más alto, ${fmtPrice(alto.v)} (${fmtWhen(alto.t)}). Lo más bajo, ${fmtPrice(bajo.v)} (${fmtWhen(bajo.t)}).`)));
    }
    const tono = h.resultado > 0 ? 'var(--up)' : 'var(--down)';
    salidas.forEach((x, i) => {
      const bot = x.tipo === 'Venta' && x.origen !== 'Manual', cuando = Date.parse(x.fecha);
      const motivo = !bot || !v ? null : v.motivo && Math.abs(cuando - Date.parse(v.salida)) < 2 * 36e5 ? v.motivo : v.vender && cuando >= Date.parse(v.vender) - 6e4 ? 'Era su día de venta: no se había resuelto a tiempo.' : null;
      pasos.push(paso(fmtWhen(x.fecha), queFue(x), i === salidas.length - 1 ? tono : null, p(`${fmtUsd(x.usd)}${x.tipo === 'Venta' ? ` a ${fmtPrice(precio(x))}` : ''}`), motivo ? p(motivo, 'tenue') : null));
    });
    if (!compras.length && !h.pos && v?.salida && v.ganancia_usd != null) pasos.push(paso(fmtWhen(v.salida), 'La vendió el bot', tono, p(fmtUsd(v.entro_usd + v.ganancia_usd)), v.motivo ? p(v.motivo, 'tenue') : null));
    const quedan = h.compradas - h.vendidas > 0.05, resuelta = v?.acabo != null;
    if (!h.pos && quedan && (resuelta ? v.acabo === 0 : !salidas.length)) pasos.push(paso(v?.salida ? fmtWhen(v.salida) : '', 'Se resolvió en contra', 'var(--down)', p('Lo que quedaba vale 0 $.')));
    if (salidas.some((x) => x.tipo === 'Venta') && resuelta && !h.pos && !salidas.some((x) => x.tipo === 'Cobro') && !quedan) {
      pasos.push(paso('después', v.acabo ? 'Al final salió' : 'Al final no salió', 'var(--axis)', p(v.acabo ? `Aguantando habrían sido ${fmtUsd(v.acabo * h.compradas)}, en vez de ${fmtUsd(h.cobrado)}.` : `Aguantando no se habría cobrado nada: la venta salvó ${fmtUsd(h.cobrado)}.`)));
    }
    if (h.pos) {
      const cierre = h.pos.cierre_mercado ? new Date(h.pos.cierre_mercado + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : null;
      pasos.push(paso('ahora', h.pos.cobrable ? 'Resuelta: falta cobrarla' : 'La tienes', tono, p(`Vale ${fmtUsd(h.pos.valor)}, a ${fmtPrice(h.pos.precio_actual)}.`),
        v?.vender ? p(`Se vende el ${day(v.vender)} si antes no se ha resuelto.`, 'tenue') : cierre ? p(`El mercado termina el ${cierre}.`, 'tenue') : null));
    }
    const cerrar = el('button', 'cp-cerrar', '×'); cerrar.type = 'button'; cerrar.setAttribute('aria-label', 'Cerrar'); cerrar.addEventListener('click', () => hoja.close());
    const titulo = el('h2', '', h.mercado); titulo.id = 'historia-titulo';
    const n = el('b', tone(h.resultado), h.resultado == null ? '—' : fmtSignedUsd(h.resultado));
    const cabeza = el('div', 'cp-hoja-n', n, el('span', 'cp-sub', [h.pagado && h.resultado != null ? fmtPct(h.resultado / h.pagado) : null, h.pos ? 'abierta' : 'cerrada', opcion ? `opción ${opcion}` : null, v ? `#${v.id}` : null].filter(Boolean).join(' · ')));
    const caja = el('div', 'cp-viz'), nota = p(v ? 'El precio es lo que pagaba el comprador en cada momento.' : dash.data('vidas').status === 'ok' ? 'De esta no hay noticia ni análisis guardados: solo las compras y las ventas.' : 'La noticia y el análisis aún no han llegado.', 'cp-note');
    const dentro = el('div', 'cp-hoja-in', el('div', 'cp-hoja-head', titulo, cerrar), cabeza, caja, el('ol', 'cp-pasos', ...pasos), nota);
    if (/^https:\/\//.test(h.pos?.enlace ?? '')) { const a = el('a', 'cp-note', 'Ver en Polymarket ↗'); a.href = h.pos.enlace; a.target = '_blank'; a.rel = 'noopener'; dentro.append(a); }
    const foco = hoja.contains(document.activeElement);
    hoja.replaceChildren(dentro, globo);
    if (v) grafica(caja, h); else caja.remove();
    if (foco) cerrar.focus();
  }
  window.cp.historia = (mercado, cual = {}) => {
    abierta = { mercado, ...cual }; porqueAbierto = false; encima = false;
    if (!hoja.open) { hideTip(); hoja.showModal(); try { history.pushState({ historia: 1 }, ''); } catch {  } }
    pinta(); hoja.scrollTop = 0;
  };
  hoja.addEventListener('close', () => { abierta = null; encima = false; hideTip(); document.querySelector('.cp').append(globo); if (history.state?.historia) history.back(); });
  addEventListener('popstate', () => { if (hoja.open) hoja.close(); });
  hoja.addEventListener('click', (e) => { if (e.target === hoja && e.clientX < hoja.getBoundingClientRect().left) hoja.close(); });
  dash.onData(() => { for (const n of ['vidas', 'operaciones', 'posiciones']) dash.data(n); pinta(); });
})();
(() => {

  const { fmtUsd, fmtSignedUsd, fmtPct, fmtPrice, tone, hace, abre } = window.cp;
  const caja = document.getElementById('visita'), RATO = 30 * 60e3, VER = innerWidth < 640 ? 3 : 5;
  const lee = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, guarda = (k, v) => { try { localStorage.setItem(k, v); } catch {  } };
  let visita = { desde: Date.now() - 864e5, primera: true }, todas = false;
  function entra() {
    const visto = Number(lee('visto')), ahora = Date.now();
    if (visto && ahora - visto > RATO) { guarda('visita', JSON.stringify({ desde: visto })); todas = false; }
    else if (!visto) guarda('visita', JSON.stringify(visita));
    try { const v = JSON.parse(lee('visita')); if (v?.desde > 0) visita = v; } catch {  }
    guarda('visto', ahora);
  }
  entra();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { entra(); pinta(); } else guarda('visto', Date.now()); });
  setInterval(() => { if (document.visibilityState === 'visible') { entra(); pinta(); } }, 60e3);
  const el = (tag, cls, ...hijos) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...hijos); return e; };
  const DIA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }), HORA = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
  const diaDe = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  function cuando(fecha) {
    const d = new Date(Date.parse(fecha));
    if (!Number.isFinite(d.getTime())) return '';
    const dias = Math.round((diaDe(new Date()) - diaDe(d)) / 864e5);
    return `${dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : DIA.format(d).replace('.', '')}, ${HORA.format(d)}`;
  }
  function pinta() {
    const ops = dash.data('operaciones'), fin = dash.data('total_paso_a_paso'), hist = dash.data('historial'), r = dash.data('resumen');
    if ([ops, fin, hist, r].some((d) => d.status !== 'ok') || visita.cerrada) { caja.hidden = true; return; }
    const { desde } = visita, compras = new Map();
    for (const o of ops.data) {
      if (o.tipo !== 'Compra' || !o.mercado || !(Date.parse(o.fecha) > desde)) continue;
      const c = compras.get(o.mercado) ?? { fecha: o.fecha, usd: 0, acciones: 0 };
      c.usd += Number(o.importe) || 0; c.acciones += Number(o.acciones) || 0; if (o.fecha > c.fecha) c.fecha = o.fecha;
      compras.set(o.mercado, c);
    }
    const que = (como) => (como.startsWith('Cobrada') ? 'Cobrada' : como.startsWith('Perdida') ? 'Perdida' : 'Vendida');
    const lineas = [
      ...[...compras].map(([mercado, c]) => ({ fecha: c.fecha, que: 'Comprada', mercado, n: fmtUsd(c.usd), debajo: `a ${fmtPrice(c.usd / c.acciones)}` })),
      ...fin.data.filter((x) => Date.parse(x.fecha) > desde).map((x) => ({ fecha: x.fecha, que: que(x.como), mercado: x.mercado, n: fmtSignedUsd(x.resultado), tono: tone(x.resultado), debajo: x.resultado_pct == null ? '' : fmtPct(x.resultado_pct) })),
    ].sort((a, b) => b.fecha.localeCompare(a.fecha));
    const antes = hist.data.filter((x) => Date.parse(x.fecha) <= desde).pop(), va = antes ? r.data[0].ganancia_total - Number(antes.ganancia) : null;
    const cab = el('div', 'cp-visita-head', el('h2', '', visita.primera ? 'En las últimas 24 horas' : `Desde tu última visita, ${hace(desde)}`));
    if (Number.isFinite(va)) cab.append(el('b', tone(va), fmtSignedUsd(va)), el('span', 'cp-sub', 'en total, con las abiertas'));
    const x = el('button', 'cp-cerrar', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Quitar este resumen');
    x.addEventListener('click', () => { visita = { ...visita, cerrada: true }; guarda('visita', JSON.stringify(visita)); pinta(); });
    cab.append(x);
    const ul = el('ul', '', ...(todas ? lineas : lineas.slice(0, VER)).map((l) => el('li', '', el('span', '', l.que, el('small', 'cp-cuando', cuando(l.fecha))), el('span', '', abre(l.mercado, { fecha: l.fecha })), el('span', '', el('b', l.tono ?? '', l.n), el('small', '', l.debajo)))));
    caja.replaceChildren(cab, lineas.length ? ul : el('p', '', 'Ni compras ni ventas.'));
    if (lineas.length > VER) { const m = el('button', 'cp-mas', todas ? 'Ver menos' : `Ver las ${lineas.length}`); m.type = 'button'; m.style.padding = '0'; m.addEventListener('click', () => { todas = !todas; pinta(); }); caja.append(m); }
    caja.hidden = false;
  }
  dash.onData(pinta);
})();
(() => {

  const { fmtUsd, fmtPrice } = window.cp;
  const caja = document.querySelector('.js-recien');
  const QUE = { Compra: 'Recién comprada', Venta: 'Recién vendida', Cobro: 'Recién cobrada' };
  const el = (tag, ...hijos) => { const e = document.createElement(tag); e.append(...hijos); return e; };
  dash.onData(() => {
    const d = dash.data('recientes'), filas = d.status === 'ok' ? [...d.data].sort((a, b) => b.t - a.t) : [];
    caja.hidden = !filas.length;
    caja.replaceChildren(...filas.map((m) => el('div',
      el('span', el('b', QUE[m.tipo] ?? m.tipo), ` · ${m.mercado}`),
      el('b', fmtUsd(m.usd)),
      el('small', [m.opcion, m.precio == null ? null : `a ${fmtPrice(m.precio)}`, `a las ${new Date(m.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`, 'por confirmar'].filter(Boolean).join(' · ')))),
    ...(filas.length ? [el('small', 'Los totales y la tabla se ponen al día solos en cuanto Polymarket lo confirme.')] : []));
  });
})();
(() => {

  const { day, int } = window.cp;
  const caja = document.getElementById('pruebas'), VER = 3, abiertos = new Set(); let todas = false;
  const el = (tag, cls, ...hijos) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...hijos.filter((h) => h != null)); return e; };
  const junto = (t) => String(t ?? '').replace(/ (?=[%$])/g, '\u00a0');
  const recuerda = (d, id) => { d.open = abiertos.has(id); d.addEventListener('toggle', () => { if (d.open) abiertos.add(id); else abiertos.delete(id); }); return d; };
  const ORDEN = { mal: 0, ojo: 1, ok: 2 }, GRUPOS = [['dinero', 'Con dinero'], ['papel', 'En papel, sin dinero']];
  function falta(t) {
    const n = Math.round((new Date(t).setHours(12, 0, 0, 0) - new Date().setHours(12, 0, 0, 0)) / 864e5);
    return n < 0 ? 'ya ha pasado' : n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`;
  }
  function barra({ va, meta, texto }) {
    const b = el('span', 'cp-avance'), i = el('i'); i.style.width = `${meta ? Math.min(100, (100 * va) / meta) : 0}%`; b.append(i);
    return el('span', 'cp-avance-f', b, el('small', '', `${int(va)} de ${int(meta)} ${texto}`));
  }
  function fila(p) {
    const cuando = p.decide ? `se decide el ${day(p.decide)}` : null;
    return recuerda(el('details', 'cp-tema cp-prueba',
      el('summary', '',
        el('span', '', el('span', `cp-punto ${p.estado.tono}`), el('b', '', junto(p.nombre)), el('small', '', [p.estado.texto, cuando].filter(Boolean).join(' · ')), p.progreso && barra(p.progreso)),
        el('span', '', el('b', p.valor_tono ?? '', junto(p.valor)), el('small', '', junto(p.valor_sub)))),
      el('p', '', `${p.que}${p.desde ? ` (desde el ${day(p.desde)})` : ''}.`),
      p.hechos.length ? el('ul', '', ...p.hechos.map(([que, dato, tono]) => el('li', '', el('span', '', que), el('span', tono ?? '', junto(dato))))) : null,
      el('p', '', el('b', '', 'Qué lo decide: '), `${p.criterio}.`)), p.id);
  }
  dash.onData(() => {
    const d = dash.data('pruebas'), filas = d.status === 'ok' ? d.data.filter((f) => f.id !== 'fechas') : [];
    caja.hidden = !filas.length;
    if (caja.hidden) return;
    const fechas = d.data.find((f) => f.id === 'fechas')?.fechas ?? [], mirar = filas.filter((f) => f.estado.tono !== 'ok').length;
    const mas = fechas.length > VER ? el('button', 'cp-mas', todas ? 'Ver menos' : `Ver las ${fechas.length} fechas`) : null;
    if (mas) { mas.type = 'button'; mas.addEventListener('click', () => { todas = !todas; caja.pinta(); }); }
    caja.pinta = () => pinta(filas, fechas, mirar); caja.pinta();
    function pinta() {
      if (mas) mas.textContent = todas ? 'Ver menos' : `Ver las ${fechas.length} fechas`;
      caja.replaceChildren(
        el('div', 'cp-fila', el('h2', 'cp-card-title', 'Pruebas en marcha'), el('span', 'cp-sub', `${int(filas.length)} pruebas${mirar ? ` · ${int(mirar)} para mirar` : ''}`)),
        ...(fechas.length ? [el('div', '', el('span', 'cp-label', 'Lo próximo'), el('ul', 'cp-fechas', ...(todas ? fechas : fechas.slice(0, VER)).map((f) => el('li', '', el('b', '', day(f.fecha)), el('span', '', f.que), el('small', '', falta(f.fecha))))), mas)] : []),
        ...GRUPOS.flatMap(([g, nombre]) => { const v = filas.filter((f) => f.grupo === g).sort((a, b) => ORDEN[a.estado.tono] - ORDEN[b.estado.tono]); return v.length ? [el('div', '', el('span', 'cp-label', nombre), ...v.map(fila))] : []; }),
        recuerda(el('details', 'cp-ayuda', el('summary', '', 'Cómo se lee'), el('p', '', 'Toca una prueba para ver sus casos y qué la decide. El punto verde es que va como debe; el naranja, que hay algo que mirar o toca decidir; el rojo, que ha llegado a su límite o se ha parado. Las que hay que mirar salen primero. La barra es lo que le falta para poder decidir. En las de dinero, la cifra es lo ganado de verdad, con lo que ganan hoy las abiertas; donde pone «a 100 $», es la cuenta en papel, como si cada compra fuera de 100 $. Esta sección no cambia con el periodo de arriba: cada prueba cuenta desde que empezó.')), '?'),
      );
    }
  });
})();
(() => {

  const { fmtWhen, fmtPrice, day, int } = window.cp;
  const caja = document.getElementById('temas'), VER = 6, DIA = 864e5;
  const el = (tag, cls, ...hijos) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...hijos.filter((h) => h != null)); return e; };
  const son = (n, uno, varios) => `${int(n)} ${n === 1 ? uno : varios}`;
  const mediodia = (d) => Date.parse(d + 'T12:00:00'), antesDe = (d) => new Date(mediodia(d) - DIA).toLocaleDateString('sv-SE');
  function dura(dias, inicio) {
    const con = new Set(dias.map((d) => d.dia)); let d = dias.at(-1).dia, n = 1;
    while (con.has(antesDe(d))) { d = antesDe(d); n++; }
    if (d === inicio) return n === 1 ? `desde el ${day(mediodia(d))} o antes` : `al menos ${n} días seguidos`;
    if (n > 1) return `${n} días seguidos`;
    const semana = dias.filter((x) => mediodia(d) - mediodia(x.dia) < 7 * DIA).length;
    return semana > 1 ? `${semana} de los últimos 7 días` : 'empieza hoy';
  }
  const abiertos = new Set(); let todos = false;
  function pinta() {
    const d = dash.data('temas'), filas = d.status === 'ok' ? d.data.filter((f) => f.id !== 'ninguno') : [];
    caja.hidden = d.status !== 'ok';
    if (caja.hidden) return;
    const visto = d.data[0].visto, viejo = Date.now() - Date.parse(visto) > 3 * 36e5, inicio = filas.map((f) => f.dias[0].dia).sort()[0];
    const suben = filas.filter((f) => f.mercados.length), frios = filas.filter((f) => !f.mercados.length && Date.now() - mediodia(f.dias.at(-1).dia) < 14 * DIA).sort((a, b) => (a.dias.at(-1).dia < b.dias.at(-1).dia ? 1 : -1));
    const lineas = suben.map((f) => {
      const nuestro = f.titulares ? `${son(f.titulares, 'titular nuestro', 'titulares nuestros')}` : el('span', 'falta', 'ningún titular nuestro');
      const det = el('details', 'cp-tema',
        el('summary', '', el('span', '', el('b', '', f.tema), el('small', '', `${son(f.mercados.length, 'mercado', 'mercados')} · ${dura(f.dias, inicio)} · `, nuestro)), el('span', '', el('b', 'up', `+${f.mercados[0].sube}`), el('small', '', 'puntos'))),
        el('ul', '', ...f.mercados.map((m) => el('li', '', el('span', '', m.mercado), el('span', '', `${fmtPrice(m.de)} → ${fmtPrice(m.a)}`)))),
        el('p', '', f.titulares ? `En 24 h, ${son(f.titulares, 'titular', 'titulares')} del tema; Opus miró ${int(f.miro)} y dijo que sí a ${int(f.buenas)}. ${f.canales.map(([c, n]) => `@${c} ${int(n)}`).join(', ')}.` : 'En 24 h no nos ha llegado ningún titular que nombre este tema.'));
      det.open = abiertos.has(f.id); det.addEventListener('toggle', () => { if (det.open) abiertos.add(f.id); else abiertos.delete(f.id); });
      return det;
    });
    const mas = lineas.length > VER ? el('button', 'cp-mas', todos ? 'Ver menos' : `Ver los ${lineas.length}`) : null;
    if (mas) { mas.type = 'button'; mas.addEventListener('click', () => { todos = !todos; pinta(); }); }
    caja.replaceChildren(
      el('div', 'cp-fila', el('h2', 'cp-card-title', 'Temas calientes'), el('span', 'cp-sub' + (viejo ? ' down' : ''), `${viejo ? 'sin actualizar desde el ' : 'a las '}${viejo ? fmtWhen(visto) : new Date(visto).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`)),
      lineas.length ? el('div', '', ...(todos ? lineas : lineas.slice(0, VER))) : el('p', 'cp-empty', 'Ahora mismo no sube con fuerza ningún tema de noticias.'),
      ...[mas, frios.length ? el('p', 'cp-note', `Ya no están en la lista, porque dejaron de subir o se salieron de 0,05–0,85: ${frios.slice(0, 6).map((f) => `${f.tema} (${son(f.dias.length, 'día', 'días')}, hasta el ${day(mediodia(f.dias.at(-1).dia))})`).join(', ')}.`) : null].filter(Boolean),
      el('details', 'cp-ayuda', el('summary', '', 'Cómo se lee'), el('p', '', 'De qué van los mercados de noticias que más han subido en las últimas 24 horas: al menos 8 puntos (de 0,30 a 0,38, por ejemplo) y 10.000 $ negociados. Solo se miran precios entre 0,05 y 0,85: si uno se sale, desaparece de aquí aunque siga subiendo. No cuentan deporte, cine, clima ni el precio de una cripto o una acción. Los titulares son los de todos nuestros canales en 24 horas que nombran el tema, no solo ese mercado; «ningún titular nuestro» avisa de que algo se mueve y no nos está llegando. Los días se apuntan desde el 17 de diciembre. Toca un tema para ver sus mercados.')),
    );
    caja.lastChild.open = abiertos.has('?'); caja.lastChild.addEventListener('toggle', (e) => { if (e.target.open) abiertos.add('?'); else abiertos.delete('?'); });
  }
  dash.onData(pinta);
})();
(() => {

  const { fmtWhen, day } = window.cp;
  const caja = document.getElementById('normativa');
  const el = (tag, cls, ...hijos) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...hijos.filter((h) => h != null)); return e; };
  const TONO = { mal: 'mal', rojo: 'mal', ojo: 'ojo', ambar: 'ojo' };
  const punto = (estado) => { const t = TONO[estado] ?? '', i = el('i', 'cp-punto ' + t); i.setAttribute('role', 'img'); i.setAttribute('aria-label', t || 'bien'); return i; };
  let verMas = false;
  dash.onData(() => {
    const d = dash.data('normativa'), n = d.status === 'ok' ? d.data[0] : null;
    caja.hidden = !n?.indicadores;
    if (caja.hidden) return;
    const viejo = Date.now() - Date.parse(n.revisado) > 36 * 36e5, cambios = [...(n.historial ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha)), hoy = Date.now() - 2 * 864e5;
    const largo = (f) => new Date(f + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
    const lista = (titulo, filas) => (filas?.length ? [el('h3', '', titulo), el('ul', '', ...filas.map((f) => el('li', '', f)))] : []);
    const fuentes = (n.fuentes ?? []).filter((f) => /^https:\/\//.test(f.url)).map((f) => { const a = el('a', '', f.titulo); a.href = f.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; });
    const mas = el('details', 'cp-ayuda', el('summary', '', 'Qué se vigila, cambios y fuentes'),
      ...lista('Si cambiara', n.si_bloquean), ...lista('Fechas', (n.fechas ?? []).map((f) => `${largo(f.fecha)}: ${f.texto}`)), ...lista('Se vigila', n.vigilar),
      ...lista('Cambios', cambios.slice(0, 8).map((x) => `${day(x.fecha)}: ${x.cambio}`)), ...lista('Fuentes', fuentes));
    mas.open = verMas; mas.addEventListener('toggle', () => { verMas = mas.open; });
    caja.replaceChildren(
      el('div', 'cp-fila', el('h2', 'cp-card-title', `Polymarket en ${n.pais}`), el('span', 'cp-sub' + (viejo ? ' down' : ''), `${viejo ? 'sin revisar desde el ' : 'revisado el '}${fmtWhen(n.revisado)}`)),
      el('p', 'cp-ans', punto(n.nivel), el('b', '', n.etiqueta), `. ${n.titular}`),
      ...cambios.filter((x) => Date.parse(x.fecha + 'T12:00:00') > hoy).map((x) => el('p', 'cp-note', `Nuevo (${day(x.fecha)}): ${x.cambio}`)),
      el('div', 'cp-kpis', ...n.indicadores.map((x) => el('div', '', el('span', 'cp-label', x.titulo), el('span', '', punto(x.estado), el('b', '', x.valor)), el('span', 'cp-sub', x.detalle)))),
      mas,
    );
  });
})();
(() => {

  const { failedLine } = window.cp;
  const LEY = [
    ['.js-ley-dinero', 'dinero', ['icono', 'nombre', 'cuando']],
    ['.js-ley-real', 'real', ['icono', 'nombre', 'cuando', 'salida']],
    ['.js-ley-sombra', 'sombra', ['icono', 'nombre', 'cuando']],
    ['.js-ley-motivo', 'motivo', ['nombre', 'cuando']],
    ['.js-ley-lectura', 'lectura', ['icono', 'nombre', 'cuando']],
  ];
  const CLS = { icono: 'cp-ico', nombre: 'cp-name' };
  dash.onData(() => {
    const x = dash.data('leyenda');
    for (const [sel, grupo, cols] of LEY) {
      const body = document.querySelector(sel + ' tbody');
      if (!body) continue;
      if (x.status === 'error') { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = cols.length; failedLine(td); tr.append(td); body.replaceChildren(tr); continue; }
      if (x.status !== 'ok') continue;
      const rows = x.data.filter((r) => r.grupo === grupo).sort((a, b) => Number(a.orden) - Number(b.orden));
      body.replaceChildren(...rows.map((r) => {
        const tr = document.createElement('tr');
        tr.dataset.key = String(r.id);
        for (const c of cols) { const td = document.createElement('td'); if (CLS[c]) td.className = CLS[c]; td.textContent = r[c] ?? ''; tr.append(td); }
        return tr;
      }));
    }
  });
})();
