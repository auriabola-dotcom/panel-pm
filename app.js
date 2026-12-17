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
    const box = root.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const x = e.clientX - box.left, y = e.clientY - box.top;
    tipEl.style.left = Math.max(0, Math.min(x + 12, box.width - w)) + 'px';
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
  function corte(params, epocas, resumen) {
    const ahora = Date.parse(resumen?.[0]?.actualizado) || Date.now();
    const ep = params?.epoca ? (epocas ?? []).find((e) => e.id === params.epoca) : null;
    if (ep) return { desde: Date.parse(ep.fecha), ahora, epoca: ep, texto: 'desde ese cambio' };
    const dias = Number(params?.periodo) || 0;
    if (dias) return { desde: Math.floor((ahora - dias * 864e5) / 36e5) * 36e5, ahora, epoca: null, dias, texto: `en los últimos ${dias} días` };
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
  window.cp = { fmtUsd, fmtSignedUsd, fmtPct, fmtPrice, fmtShares, fmtWhen, tone, failedLine, emptyLine, int, dec, usd, pct, share, day, lin, linePath, mean, median, bootInterval, resumenPct, S, svgFor, showTip, hideTip, tip, pick, corte, corteAhora, desdeCorte, modo, estado, on,
    sort: { key: 'entrada', dir: -1 } };
  root.style.setProperty('--cp-inv', dash.colors[0]);
  const TABS = ['resultados', 'optimizacion'];
  function abrir(id) {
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
  root.querySelector('.js-periodo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) dash.setParams({ periodo: b.dataset.v }); });
  root.querySelector('.js-modo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) dash.setParams({ modo: b.dataset.v }); });
  root.querySelector('.js-corte-quitar').addEventListener('click', () => dash.setParams({ epoca: '' }));
  dash.onData(() => {
    const c = corteAhora(), m = modo(), p = String(dash.params().periodo || 'todo');
    root.querySelectorAll('.js-periodo button').forEach((b) => { b.disabled = Boolean(c.epoca); b.setAttribute('aria-pressed', String(!c.epoca && b.dataset.v === p)); });
    root.querySelectorAll('.js-modo button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === m)));
    root.querySelector('.js-corte').hidden = !c.epoca && !c.dias;
    root.querySelector('.js-corte-quitar').hidden = !c.epoca;
    root.querySelector('.js-corte-texto').textContent = c.epoca ? `Desde el cambio ${c.epoca.numero} · ${day(c.epoca.fecha)} · ${c.epoca.texto}` : c.dias ? `Últimos ${c.dias} días` : '';
    root.querySelector('.js-ctl-nota').textContent = c.epoca
      ? `${c.epoca.detalle}. Cuenta solo lo que entró desde entonces.`
      : c.dias ? 'Cuenta solo lo que entró en esos días.' : 'Toca un número de la curva para contar solo desde ese cambio de reglas.';
  });
  let allocAnimated = false;
  dash.onData(() => {
    const r = dash.data('resumen');
    const row = r.status === 'ok' ? r.data[0] : null;
    document.querySelectorAll('[data-source="resumen"][data-field]').forEach((el) => {
      el.classList.toggle('dash-skeleton', r.status === 'loading');
      if (!row) { el.textContent = '—'; return; }
      const f = el.dataset.field;
      const v = row[f];
      el.textContent =
        f.startsWith('slippage') ? (v == null ? '—' : fmtPct(v))
        : f.endsWith('_pct') ? fmtPct(v)
        : f === 'beneficio' || f.startsWith('ganancia') ? fmtSignedUsd(v)
        : f === 'posiciones' ? String(v)
        : f === 'actualizado' ? fmtWhen(v)
        : fmtUsd(v);
      if (f.startsWith('slippage')) {
        el.classList.remove('up', 'down');
        if (v != null && Math.abs(v) >= 0.0005) el.classList.add(v > 0 ? 'down' : 'up');
      }
    });
    const alloc = document.getElementById('reparto');
    if (!row || !(row.total > 0)) { alloc.replaceChildren(); return; }
    if (!alloc.children.length) alloc.replaceChildren(...['seg-inv', 'seg-cash'].map((c) => { const t = document.createElement('span'); t.className = c; return t; }));
    alloc.children[0].style.width = (row.valor_posiciones / row.total) * 100 + '%';
    alloc.children[1].style.width = (row.efectivo / row.total) * 100 + '%';
    if (!allocAnimated) { alloc.classList.add('grow'); allocAnimated = true; }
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
  dash.onData(() => {
    const g = dash.data('ganancia');
    const row = g.status === 'ok' ? g.data[0] : null;
    document.querySelectorAll('[data-source="ganancia"][data-field]').forEach((el) => {
      el.classList.toggle('dash-skeleton', g.status === 'loading');
      const f = el.dataset.field, v = row ? row[f] : null;
      el.textContent = v == null ? '—' : f.endsWith('_pct') ? fmtPct(v) : /^(cerradas|ganadas|perdidas)$/.test(f) ? String(v) : fmtSignedUsd(v);
      if (el.classList.contains('js-tone')) { el.classList.remove('up', 'down'); if (v != null && tone(v) !== 'flat') el.classList.add(tone(v)); }
      const pill = el.parentElement;
      if (pill.classList.contains('cp-pill')) { pill.classList.remove('is-up', 'is-down', 'is-flat'); pill.classList.add('is-' + (v == null ? 'flat' : tone(v))); }
    });
  });
})();
(() => {

  const { fmtSignedUsd: fmtUsd, failedLine } = window.cp;
  window.cp.on(() => {
    const box = document.querySelector('.js-hist');
    const note = document.querySelector('.js-hist-note');
    const h = dash.data('historial');
    if (h.status === 'error') { failedLine(box); return; }
    if (h.status !== 'ok') { box.replaceChildren(); box.classList.add('dash-skeleton'); return; }
    box.classList.remove('dash-skeleton');
    const pts = h.data
      .map((d) => ({ at: new Date(d.fecha), total: Number(d.realizada) }))
      .filter((d) => !Number.isNaN(d.at.getTime()) && Number.isFinite(d.total) && d.at >= window.cp.corteAhora().desde)
      .sort((a, b) => a.at - b.at);
    const width = Math.max(260, box.clientWidth);
    const height = 220;
    const svg = d3.create('svg').attr('width', '100%').attr('viewBox', `0 0 ${width} ${height}`).attr('role', 'img')
      .attr('aria-label', 'Ganado vendido o cobrado a lo largo del tiempo');
    const color = dash.colors[0];
    note.textContent = pts.length < 2
      ? 'Solo lo ya vendido o cobrado: la línea se irá dibujando con las próximas horas.'
      : 'Solo lo ya vendido o cobrado: cambia cuando se cierra una posición. No cuenta las abiertas ni los depósitos o retiradas.';
    if (!pts.length) { box.replaceChildren(); return; }
    const lo = Math.min(0, d3.min(pts, (d) => d.total)), hi = Math.max(0, d3.max(pts, (d) => d.total));
    const pad = Math.max((hi - lo) * 0.15, 0.5);
    const y = d3.scaleLinear([lo - pad, hi + pad], [height - 26, 12]).nice();
    box.replaceChildren(svg.node());
    const measure = (text, size) => {
      const node = svg.append('text').attr('font-size', size).text(text).node();
      const w = node.getComputedTextLength();
      node.remove();
      return w;
    };
    const ticks = y.ticks(4);
    const left = Math.ceil(d3.max(ticks, (t) => measure(fmtUsd(t), 11)) || 40) + 10;
    const endLabel = fmtUsd(pts[pts.length - 1].total);
    const right = Math.ceil(measure(endLabel, 12)) + 16;
    const x = pts.length > 1
      ? d3.scaleUtc(d3.extent(pts, (d) => d.at), [left, width - right])
      : d3.scaleUtc([d3.utcHour.offset(pts[0].at, -1), d3.utcHour.offset(pts[0].at, 1)], [left, width - right]);
    svg.append('g').selectAll('line').data(ticks).join('line')
      .attr('x1', left).attr('x2', width - right).attr('y1', (t) => y(t)).attr('y2', (t) => y(t))
      .attr('stroke', 'var(--cds-chart-grid)').attr('stroke-width', 1);
    svg.append('g').selectAll('text').data(ticks).join('text')
      .attr('x', left - 8).attr('y', (t) => y(t)).attr('dy', '0.32em').attr('text-anchor', 'end')
      .attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((t) => fmtUsd(t));
    const xTicks = pts.length > 1 ? x.ticks(Math.max(2, Math.floor((width - left - right) / 110))) : [pts[0].at];
    svg.append('g').selectAll('text').data(xTicks).join('text')
      .attr('x', (t) => x(t)).attr('y', height - 6).attr('text-anchor', 'middle')
      .attr('font-size', 11).attr('fill', 'var(--color-fg-muted)')
      .text((t) => t.toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }));
    if (pts.length > 1) {
      const gid = 'cp-grad';
      const grad = svg.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
      [[0, .26], [.25, .16], [.5, .08], [.75, .03], [1, 0]].forEach(([o, a]) =>
        grad.append('stop').attr('offset', o).attr('style', `stop-color:${color};stop-opacity:${a}`));
      svg.append('path').datum(pts).attr('fill', `url(#${gid})`)
        .attr('d', d3.area().curve(d3.curveStepAfter).x((d) => x(d.at)).y0(y(0)).y1((d) => y(d.total)));
      svg.append('path').datum(pts).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2)
        .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round')
        .attr('d', d3.line().curve(d3.curveStepAfter).x((d) => x(d.at)).y((d) => y(d.total)));
    }
    const last = pts[pts.length - 1];
    svg.append('circle').attr('cx', x(last.at)).attr('cy', y(last.total)).attr('r', 4.5).attr('fill', color);
    svg.append('text').attr('x', x(last.at) + 9).attr('y', y(last.total)).attr('dy', '0.32em')
      .attr('font-size', 12).attr('fill', 'var(--color-fg)').text(endLabel);
    const tip = document.createElement('div');
    tip.className = 'cp-tip';
    tip.hidden = true;
    const hover = svg.append('circle').attr('r', 4).attr('fill', color).attr('visibility', 'hidden');
    const bisect = d3.bisector((d) => d.at).center;
    svg.append('rect').attr('x', left).attr('y', 0).attr('width', width - left - right).attr('height', height).attr('fill', 'transparent')
      .on('pointermove', (event) => {
        const [mx] = d3.pointer(event);
        const d = pts[bisect(pts, x.invert(mx))];
        hover.attr('cx', x(d.at)).attr('cy', y(d.total)).attr('visibility', 'visible');
        const when = document.createElement('div');
        when.className = 'when';
        when.textContent = d.at.toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
        const val = document.createElement('div');
        val.textContent = fmtUsd(d.total);
        tip.replaceChildren(when, val);
        tip.hidden = false;
        const bw = box.clientWidth;
        const px = (x(d.at) / width) * bw;
        tip.style.left = Math.min(Math.max(0, px - 50), bw - 110) + 'px';
        tip.style.top = Math.max(0, (y(d.total) / height) * box.clientHeight - 52) + 'px';
      })
      .on('pointerleave', () => { tip.hidden = true; hover.attr('visibility', 'hidden'); });
    box.append(tip);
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
    const flags = d.flags.filter((fl) => fl.t >= t0 && fl.t <= t1).map((fl) => {
      const x = X(fl.t);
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
    if (d.desde > t0) S('rect', { class: 'js-antes', x: L, y: top, width: Math.max(0, X(Math.min(d.desde, t1)) - L), height: h - top, fill: 'var(--bg)', 'fill-opacity': 0.62 }, s);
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
  on(() => {
    const m = modo(), src = dash.data(m === 'papel' ? 'senales' : 'historial'), ep = dash.data('epocas'), ops = dash.data('operaciones'), sen = dash.data('senales'), res = dash.data('reloj');
    const c = corteAhora();
    let points = [], nota = '';
    if (src.status === 'ok' && m === 'dinero') {
      points = src.data.map((h) => ({ t: Date.parse(h.fecha), v: Number(h.ganancia), cerr: Number(h.realizada) })).filter((p) => p.t && Number.isFinite(p.v)).sort((a, b) => a.t - b.t);
      const first = ops.status === 'ok' ? Math.min(...ops.data.filter((o) => o.fecha).map((o) => Date.parse(o.fecha))) : NaN;
      if (points.length && first < points[0].t) points.unshift({ t: first, v: 0, cerr: 0, inicio: true });
      nota = 'Hora a hora, en dólares: lo ganado en las cerradas más lo que van ganando las abiertas; los depósitos y las retiradas no cuentan.';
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
      nota = `En papel, no es tu dinero: lo que habría salido poniendo 100 $ en cada REAL de Python. De las ${closed.length} cerradas, ${g.length} ganan (${usd(suma(g.map((x) => x.p)))}) y ${q.length} pierden (${usd(suma(q.map((x) => x.p)))}): son los puntos verdes y rojos. El último escalón son las ${ab.length} que siguen abiertas, a su precio de hoy (${usd(hoy)}).`;
    }
    nota += ' Cada número es un cambio de reglas: tócalo y todo el dashboard cuenta desde ahí; tócalo otra vez para quitarlo.';
    if (c.desde) nota += ' Lo de antes sale atenuado; la línea de después también se mueve con lo que ya estaba abierto.';
    document.querySelectorAll('.js-curva-nota').forEach((n) => { n.textContent = nota; });
    document.querySelectorAll('.js-curva').forEach((box) => {
      box.classList.toggle('dash-skeleton', src.status === 'loading');
      if (src.status === 'error') { failedLine(box); return; }
      if (src.status !== 'ok') { box.replaceChildren(); return; }
      if (points.length < 2) { emptyLine(box, 'Aún no hay dos puntos para dibujar la curva.'); return; }
      drawEpochCurve(box, {
        points, desde: c.desde, active: c.epoca?.id, fmt: usd,
        label: m === 'papel' ? 'Lo que habría salido en papel con 100 $ en cada REAL, con los cambios de reglas marcados' : 'Total ganado en dólares con el tiempo, con los cambios de reglas marcados',
        flags: ep.status === 'ok' ? ep.data.map((e) => ({ id: e.id, n: e.numero, t: Date.parse(e.fecha), label: e.texto, donde: e.donde === 'los dos' ? 'los dos bots' : e.donde, aprobo: e.aprobo })) : [],
        tip: m === 'papel'
          ? (p) => [when(p.t), `En papel: ${usd(p.v)} con ${p.n} REAL cerradas${p.ab ? ` y ${p.ab} abiertas (${usd(p.hoy)})` : ''}`, p.r ? `#${p.r.num} ${p.r.mercado}: ${pct(p.r.papel_pct, 1)}` : '']
          : (p) => [when(p.t) + (p.inicio ? ' · primera operación' : ''), `Total ganado: ${fmtSignedUsd(p.v)}`, `Cerradas ${fmtSignedUsd(p.cerr)} · abiertas ${fmtSignedUsd(p.v - p.cerr)}`],
        onPick: (id) => dash.setParams({ epoca: id }),
      });
    });
  });
})();
(() => {

  const { S, svgFor, tip, pct, fmtSignedUsd, corteAhora, modo, estado, on, failedLine, emptyLine } = window.cp;
  const DINERO_REAL = '2026-10-21';
  const ORDEN = { gana: 0, pierde: 1, abierta: 2, sindato: 3, sin: 4 };
  const COLOR = { gana: 'var(--up)', pierde: 'var(--down)', abierta: 'var(--accent)', sindato: 'none', sin: 'var(--ghost)' };
  const DICE = { gana: 'gana', pierde: 'pierde', abierta: 'sigue abierta', sindato: 'cerrada, sin dato de lo ganado' };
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
        const hueco = it.st === 'sindato', o = hueco ? 0.5 : 0, lado = hueco ? c - 3 : c - 2;
        const q = S('rect', { x: x + o, y: base - (k + 1) * c + o, width: lado, height: lado, rx: 2, fill: COLOR[it.st], stroke: hueco ? 'var(--axis)' : 'none', 'pointer-events': 'all' }, s);
        tip(q, `${df.format(dt)} · #${it.r.num}`, it.r.mercado, d.dice(it));
      });
      if (pocos ? i === 0 || (i === d.days.length - 1 && i > 3) : dt.getUTCDay() === 1) S('text', { x, y: base + 14, class: 'num', text: df.format(dt) }, s);
      if (d.flag === dd.date) {
        S('line', { x1: x - 2, x2: x - 2, y1: 2, y2: base, stroke: 'var(--ink2)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, s);
        S('text', { x: x + 3, y: 10, class: 'lb halo', text: 'empieza el dinero real' }, s);
      }
    });
    const { s: k } = svgFor(key, 20, 'Leyenda: ' + d.key.map((q) => q[1]).join(', '));
    d.key.reduce((x, [st, t]) => {
      S('rect', { x: x + 0.5, y: 7.5, width: 8, height: 8, rx: 2, fill: COLOR[st], stroke: st === 'sindato' ? 'var(--axis)' : 'none' }, k);
      S('text', { x: x + 14, y: 15, text: t }, k);
      return x + 30 + t.length * 5.6;
    }, 2);
    pane.scrollLeft = d.scroll ?? pane.scrollWidth;
  }
  const local = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  on(() => {
    const src = dash.data('senales'), c = corteAhora(), m = modo(), dinero = m === 'dinero', ok = src.status === 'ok';
    const firma = m + c.desde;
    const reales = ok ? src.data.filter((r) => r.clase === 'real' && Date.parse(r.fecha) >= c.desde).map((r) => ({ r, st: estado(r, m) })) : [];
    const n = (st) => reales.filter((x) => x.st === st).length;
    const days = [];
    if (reales.length) {
      const ini = c.desde ? local(c.desde) : src.data.reduce((a, r) => (r.dia < a ? r.dia : a), '9999-12-31'), fin = local(c.ahora);
      const por = new Map();
      for (const x of reales) { if (!por.has(x.r.dia)) por.set(x.r.dia, []); por.get(x.r.dia).push(x); }
      for (let t = Date.parse(ini + 'T00:00:00Z'); t <= Date.parse(fin + 'T00:00:00Z'); t += 864e5) { const date = new Date(t).toISOString().slice(0, 10); days.push({ date, items: por.get(date) ?? [] }); }
    }
    document.querySelectorAll('.js-dias-nota').forEach((el) => {
      el.textContent = dinero
        ? 'Un cuadrado por cada REAL de Opus 5.5 (desde el 24/09): en color si bot-real puso dinero y en gris si no.'
        : 'Un cuadrado por cada REAL de Opus 5.5 (desde el 24/09), con su resultado en papel en el bot de Python, llevara dinero o no.';
    });
    document.querySelectorAll('.js-dias-frase').forEach((el) => {
      const de = c.desde ? c.texto : 'en total';
      el.textContent = !ok ? '' : !reales.length ? `Ninguna REAL ${c.texto}.`
        : dinero ? `${reales.length} REAL ${de}; ${reales.length - n('sin')} con dinero: ${n('gana')} ganan, ${n('pierde')} pierden y ${n('abierta')} siguen abiertas${n('sindato') ? ` (${n('sindato')} sin dato)` : ''}.`
        : `${reales.length} REAL ${de}, en papel: ${n('gana')} ganan, ${n('pierde')} pierden y ${n('abierta')} siguen abiertas.`;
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
        label: dinero ? 'REAL por día: con dinero y ganan, con dinero y pierden, abiertas y sin dinero' : 'REAL por día en papel: ganan, pierden y abiertas',
        key: [['gana', 'gana'], ['pierde', 'pierde'], ['abierta', 'abierta'], ...(n('sindato') ? [['sindato', 'sin dato']] : []), ...(dinero ? [['sin', 'sin dinero']] : [])],
        dice: ({ r, st }) => dinero
          ? (st === 'sin' ? (r.dinero === 'antes_bot_real' ? 'De antes de bot-real: sin dinero' : `Sin dinero: ${r.sin_dinero ?? 'no se sabe'}`) : `Con dinero, ${DICE[st]}${r.ganancia_usd == null ? '' : ': ' + fmtSignedUsd(r.ganancia_usd)}`)
          : `En papel, ${DICE[st]}${r.papel_pct == null ? '' : ': ' + pct(r.papel_pct, 1)}`,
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
    description: 'REAL al día, parte de las cerradas que gana y lo ganado al día, para la época o el periodo elegidos. En dinero, lo de bot-real; en papel, las REAL de Python en %.',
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
        ganan_nota: (cerradas >= 5 ? `${gan} de ${cerradas} ya cerradas` : cerradas ? 'Muy pocas cerradas para dar un %' : 'Ninguna cerrada todavía') + ` · ${n('abierta')} siguen abiertas, sin contar` + (n('sindato') ? ` · ${n('sindato')} sin dato` : ''),
        resultado_titulo: papel ? 'Rinde cada REAL cerrada (mediana)' : corto ? 'Ganado' : 'Ganado al día',
        capital_nota: `Capital usado ahora mismo: ${cp.int(r.invertido)} $ metidos en posiciones, que hoy valen el ${cp.share(r.valor_posiciones, r.total)} de los ${cp.int(r.total)} $ de la cartera.`,
      };
      if (papel) {
        const v = est.filter((x) => x.st === 'gana' || x.st === 'pierde').map((x) => x.s.papel_pct);
        const hay = v.length >= 5;
        return [{ ...out, resultado_texto: hay ? cp.pct(cp.median(v), 1) : '—', resultado_nota: hay ? cp.resumenPct(v) : `Van ${v.length} cerradas: hacen falta 5 para dar una mediana`, tono: hay ? cp.median(v) : 0 }];
      }
      const g = ganancia[0], t = g.ganancia_total;
      return [{ ...out, resultado_texto: cp.fmtSignedUsd(corto ? t : t / dias), resultado_nota: `${cp.fmtSignedUsd(t)} ${enDias}: ${cp.fmtSignedUsd(g.ganancia_realizada)} en cerradas y ${cp.fmtSignedUsd(g.ganancia_abierta)} en abiertas`, tono: t }];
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
      { key: 'dinero', name: 'Con dinero en bot-real', n: con.length, pass: null, parts: [fin('gana', 'Ganan', 'up'), fin('pierde', 'Pierden', 'down'), fin('abierta', 'Abiertas', 'open'), fin('sindato', 'Sin dato', 'none')] },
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

  const { S, svgFor, tip, hideTip, pct, dec, int, fmtSignedUsd, fmtPrice, fmtWhen, corteAhora, estado, sinTexto, on, failedLine, emptyLine } = window.cp;
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)');
  const VISTAS = [['opus', 'Qué dijo Opus'], ['python', 'Qué hizo Python'], ['bot', 'Qué hizo bot-real'], ['fin', 'Cómo acabó']];
  const TOPE = 400, MOTIVOS = 6, GAP = 10, RADIO = 4, HUECO = 62;
  const COL = { gana: 'var(--up)', pierde: 'var(--down)', abierta: 'var(--accent)' };
  let vista = 'python', elegido = null, antes = null;
  function ficha(s) {
    const dinero = s.clase === 'real' ? estado(s, 'dinero') : null, papel = s.papel_pct == null ? null : estado(s, 'papel');
    if (dinero && dinero !== 'sin') return { tier: 'dinero', st: dinero, fin: { gana: 'Gana', pierde: 'Pierde', abierta: 'Abierta', sindato: 'Sin dato' }[dinero] };
    if (dinero) return { tier: 'sin', st: papel, fin: 'REAL sin dinero' };
    return { tier: 'sombra', st: papel, fin: papel ? { gana: 'Habría ganado', pierde: 'Habría perdido', abierta: 'Sin resolver' }[papel] : 'Sin resultado' };
  }
  const FIN = ['Gana', 'Pierde', 'Abierta', 'Sin dato', 'REAL sin dinero', 'Habría ganado', 'Habría perdido', 'Sin resolver', 'Sin resultado'];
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

  const { fmtUsd, fmtSignedUsd, fmtPct, fmtPrice, fmtShares, fmtWhen, tone, failedLine } = window.cp;
  const posTable = document.querySelector('.js-pos');
  posTable.querySelectorAll('th').forEach((th) => th.setAttribute('aria-sort', 'none'));
  posTable.querySelector('thead').addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-sort]');
    if (!btn) return;
    const key = btn.dataset.sort;
    cp.sort = { key, dir: cp.sort.key === key ? -cp.sort.dir : (key === 'mercado' || key === 'opcion' ? 1 : -1) };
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
      `<line x1="6" x2="${w - 6}" y1="${y}" y2="${y}" style="stroke:var(--grid)" stroke-width="4" stroke-linecap="round"/>` +
      `<line x1="${X(e)}" x2="${X(n)}" y1="${y}" y2="${y}" style="stroke:${col}" stroke-width="4" stroke-linecap="round" opacity=".55"/>` +
      (o == null ? '' : `<path d="M${X(o)},${y - 6}l5,6l-5,6l-5,-6Z" style="fill:var(--bg);stroke:var(--ink)" stroke-width="1.3"/>`) +
      `<circle cx="${X(e)}" cy="${y}" r="4" style="fill:var(--bg);stroke:var(--ink2)" stroke-width="1.5"/>` +
      `<circle cx="${X(n)}" cy="${y}" r="5" style="fill:${col};stroke:var(--bg)" stroke-width="1.5"/></svg>`;
  }
  let vistos = new Map();
  function drawPositions() {
    const p = dash.data('posiciones');
    const body = posTable.querySelector('tbody');
    posTable.querySelectorAll('th').forEach((th) => {
      const k = th.dataset.field;
      th.setAttribute('aria-sort', k === cp.sort.key ? (cp.sort.dir > 0 ? 'ascending' : 'descending') : 'none');
    });
    if (p.status === 'error') {
      const tr = document.createElement('tr'); const td = document.createElement('td');
      td.colSpan = 17; failedLine(td); tr.append(td); body.replaceChildren(tr); return;
    }
    if (p.status !== 'ok') {
      const tr = document.createElement('tr'); const td = document.createElement('td');
      td.colSpan = 17; td.className = 'dash-skeleton'; td.textContent = '—'; tr.append(td); body.replaceChildren(tr); return;
    }
    const positions = p.data.filter((r) => r.id !== 'ninguna');
    if (!positions.length) {
      const tr = document.createElement('tr'); const td = document.createElement('td');
      td.colSpan = 17; td.className = 'cp-empty'; td.textContent = 'No tienes posiciones abiertas ahora mismo.'; tr.append(td); body.replaceChildren(tr); return;
    }
    const { key, dir } = cp.sort;
    const { desde } = cp.corteAhora();
    const rows = [...positions].sort((a, b) => {
      const va = key === 'num' ? parseInt(a.num, 10) : a[key], vb = key === 'num' ? parseInt(b.num, 10) : b[key];
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va ?? '').localeCompare(String(vb ?? ''), 'es') * dir;
    });
    const antes = vistos; vistos = new Map(positions.map((r) => [r.id, r.precio_actual]));
    body.replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr');
      tr.dataset.key = r.id;
      if (Date.parse(r.entrada) < desde) tr.className = 'cp-antes';
      const t = tone(r.beneficio);
      const market = document.createElement('td');
      market.className = 'cp-market';
      if (r.enlace) {
        const a = document.createElement('a');
        a.href = r.enlace; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = r.mercado;
        market.append(a);
      } else market.textContent = r.mercado;
      const opt = document.createElement('td');
      opt.className = 'opt-col';
      const chip = document.createElement('span');
      chip.className = 'cp-chip ' + (String(r.opcion).toLowerCase() === 'yes' ? 'yes' : String(r.opcion).toLowerCase() === 'no' ? 'no' : '');
      chip.textContent = r.opcion;
      opt.append(chip);
      const now = document.createElement('td');
      now.className = 'num';
      const wrap = document.createElement('div'); wrap.className = 'cp-price';
      const val = document.createElement('span'); val.className = 'cp-price-val ' + (t === 'flat' ? '' : t); val.textContent = fmtPrice(r.precio_actual);
      const track = document.createElement('span'); track.innerHTML = trackSvg(r.precio_entrada, r.precio_actual, r.prob_opus);
      wrap.append(val, track);
      now.append(wrap);
      const pnl = cell(fmtSignedUsd(r.beneficio), 'num ' + (t === 'flat' ? '' : t));
      const pct = document.createElement('td'); pct.className = 'num';
      const pill = document.createElement('span'); pill.className = 'cp-pill is-' + t; pill.textContent = fmtPct(r.beneficio_pct);
      pct.append(pill);
      const previo = antes.get(r.id);
      if (previo != null && previo !== r.precio_actual) for (const c of [now, pnl]) c.classList.add(r.precio_actual > previo ? 'cp-sube' : 'cp-baja');
      const when = cell(fmtWhen(r.entrada), 'cp-when');
      if (r.entrada) when.title = new Date(r.entrada).toLocaleString('es-ES');
      tr.append(
        cell(r.num ? '#' + r.num : '—', 'num'),
        market, opt, when,
        cell(fmtShares(r.acciones), 'num opt-col'),
        cell(fmtPrice(r.precio_entrada), 'num'),
        now,
        cell(fmtUsd(r.invertido), 'num opt-col'),
        cell(fmtUsd(r.valor), 'num'),
        pnl, pct,
        cell(usd0(r.liquidez), 'num opt-col'),
        cell(usd0(r.volumen_6h), 'num opt-col'),
        cell(usd0(r.volumen_12h), 'num opt-col'),
        cell(usd0(r.volumen_24h), 'num opt-col'),
        cell(usd0(r.interes_abierto), 'num opt-col'),
        cell(usd0(r.capitalizacion), 'num opt-col'),
      );
      return tr;
    }));
  }
  dash.onData(drawPositions);
})();
(() => {

  const { fmtUsd, fmtSignedUsd, fmtPct, fmtPrice, fmtWhen, failedLine } = window.cp;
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
    const single = (fill) => { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 10; fill(td); tr.append(td); body.replaceChildren(tr); };
    if (r.status === 'error') { single(failedLine); return; }
    if (r.status !== 'ok') { single((td) => { td.className = 'dash-skeleton'; td.textContent = '—'; }); return; }
    const td = (text, cls) => { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = text; return c; };
    const tono = (v) => 'num' + (v > 0.004 ? ' up' : v < -0.004 ? ' down' : '');
    const rows = r.data.filter((x) => cp.desdeCorte(x.fecha)).map((x) => {
      const tr = document.createElement('tr');
      tr.dataset.key = x.id;
      tr.append(
        td(fmtWhen(x.fecha), 'cp-when'),
        td(x.mercado, 'cp-market'),
        td(x.como, 'opt-col'),
        td(fmtPrice(x.precio_compra), 'num opt-col'),
        td(fmtPrice(x.precio_salida), 'num opt-col'),
        td(fmtUsd(x.pagado), 'num opt-col'),
        td(fmtUsd(x.cobrado), 'num opt-col'),
        td(x.resultado_pct == null ? '—' : fmtPct(x.resultado_pct), tono(x.resultado)),
        td(fmtSignedUsd(x.resultado), tono(x.resultado) + ' cp-gano'),
        td(fmtSignedUsd(x.total), tono(x.total) + ' cp-queda'),
      );
      return tr;
    });
    const a = g.status === 'ok' ? g.data[0] : null;
    if (a?.posiciones) {
      const tr = document.createElement('tr'), que = td(`${a.posiciones} ${a.posiciones === 1 ? 'posición abierta' : 'posiciones abiertas'}, sin cerrar`, 'cp-market');
      tr.className = 'cp-ahora'; tr.dataset.key = 'abiertas';
      tr.append(td('Ahora', 'cp-when'), que, td('Siguen abiertas', 'opt-col'), td('—', 'num opt-col'), td('—', 'num opt-col'), td(fmtUsd(a.invertido), 'num opt-col'), td('—', 'num opt-col'),
        td(fmtPct(a.beneficio_pct), tono(a.ganancia_abierta)), td(fmtSignedUsd(a.ganancia_abierta), tono(a.ganancia_abierta) + ' cp-gano'), td(fmtSignedUsd(a.ganancia_total), tono(a.ganancia_total) + ' cp-queda'));
      rows.unshift(tr);
    }
    if (!rows.length) { single((c) => { c.className = 'cp-empty'; c.textContent = `Ninguna operación ${cp.corteAhora().texto}.`; }); return; }
    body.replaceChildren(...rows);
  });
})();
(() => {

  const { fmtUsd, fmtPct, fmtPrice, fmtWhen, failedLine } = window.cp;
  const STATES = { filled: 'Completa', partial: 'Parcial', unfilled: 'Sin ejecutar', pending: 'En espera', error: 'Error' };
  dash.onData(() => {
    const x = dash.data('ejecuciones');
    const body = document.querySelector('.js-exe tbody');
    const single = (fill) => { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 16; fill(td); tr.append(td); body.replaceChildren(tr); };
    if (x.status === 'error') { single(failedLine); return; }
    if (x.status !== 'ok') { single((td) => { td.className = 'dash-skeleton'; td.textContent = '—'; }); return; }
    const rows = x.data.filter((r) => r.estado !== 'ninguna' && cp.desdeCorte(r.fecha));
    if (!rows.length) {
      single((td) => { td.className = 'cp-empty'; td.textContent = `El bot no ha comprado ni vendido nada ${cp.corteAhora().texto}.`; });
      return;
    }
    body.replaceChildren(...rows.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).map((r) => {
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

  const { fmtUsd, fmtSignedUsd, fmtWhen, failedLine } = window.cp;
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
    box.replaceChildren(...s.data.map((x) => {
      const pill = document.createElement('span');
      pill.className = 'cp-pill is-flat';
      const n = document.createElement('b');
      n.dataset.source = 'reales_resumen';
      n.dataset.where = 'dinero=' + encodeURIComponent(x.dinero);
      n.dataset.field = 'n';
      n.textContent = String(x.n);
      pill.append(n, document.createTextNode(' ' + x.texto));
      return pill;
    }));
  });
  dash.onData(() => {
    const x = dash.data('reales');
    const body = document.querySelector('.js-reales tbody');
    const single = (fill) => { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 10; fill(td); tr.append(td); body.replaceChildren(tr); };
    if (x.status === 'error') { single(failedLine); return; }
    if (x.status !== 'ok') { single((td) => { td.className = 'dash-skeleton'; td.textContent = '—'; }); return; }
    const rows = x.data.filter((r) => r.id !== 'ninguna' && cp.desdeCorte(r.fecha)).sort((a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
    if (!rows.length) { single((td) => { td.className = 'cp-empty'; td.textContent = cp.corteAhora().desde ? `Ninguna REAL ${cp.corteAhora().texto}.` : 'Aún no hay REAL desde el 23/10.'; }); return; }
    body.replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr');
      tr.dataset.key = String(r.id);
      const td = (text, cls) => { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = text; return c; };
      const g = r.ganancia_usd;
      const cls = 'num' + (g == null ? '' : g > 0.004 ? ' up' : g < -0.004 ? ' down' : '');
      tr.append(
        td(String(r.id), 'num'),
        td(fmtWhen(r.fecha), 'cp-when'),
        td((r.dinero_texto ?? '❔') + (r.dinero === 'con_dinero' && AHORA[r.ahora] ? ' · ' + AHORA[r.ahora] : '')),
        td(r.tipo_texto ?? r.tipo ?? '—'),
        td(r.confianza_texto ?? '—', 'num'),
        td(r.mercado ?? '', 'cp-market'),
        td(r.entro_usd == null ? '—' : fmtUsd(r.entro_usd), 'num'),
        td(r.previsto_usd == null ? '—' : fmtUsd(r.previsto_usd), 'num opt-col'),
        td(g == null ? '—' : fmtSignedUsd(g), cls),
        td(r.motivo ?? '', 'opt-col'),
      );
      return tr;
    }));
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
