'use strict';
(function (raiz) {
  const r2 = (x) => Math.round(x * 100) / 100, r4 = (x) => Math.round(x * 1e4) / 1e4;
  const corto = (id) => String(id).slice(-12);
  function ponerPrecios(posiciones, resumen, precioDe) {
    const pos = posiciones.map((p) => {
      const n = p.acciones > 0 ? precioDe(p) : null;
      if (!n || !Number.isFinite(n.precio)) return p;
      const valor = p.acciones * n.precio;
      return { ...p, precio_actual: r4(n.precio), valor: r2(valor), beneficio: r2(valor - p.invertido), beneficio_pct: p.invertido > 0 ? r4((valor - p.invertido) / p.invertido) : 0, ...(n.hora ? { precio_hora: n.hora } : {}) };
    });
    const r = resumen[0], suma = (a) => a.reduce((s, p) => s + (Number(p.valor) || 0), 0);
    const cambia = suma(pos) - suma(posiciones), valor = r.valor_posiciones + cambia, abierta = r.ganancia_abierta + cambia, ganado = r.ganancia_total + cambia;
    return { posiciones: pos, resumen: [{ ...r, total: r2(r.total + cambia), valor_posiciones: r2(valor), beneficio: r2(abierta), beneficio_pct: r.invertido > 0 ? r4(abierta / r.invertido) : 0, ganancia_abierta: r2(abierta), ganancia_total: r2(ganado), ganancia_total_pct: r.coste_cerradas + r.invertido > 0 ? r4(ganado / (r.coste_cerradas + r.invertido)) : 0 }] };
  }
  const api = { corto, ponerPrecios };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.cuentas = api;
})(globalThis);
