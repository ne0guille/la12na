import { sql, json, error, cuidar } from '../lib/db.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
// Tope razonable de cada cuenta en un solo partido.
const TOPES = { lanzadas: 1500, embocadas: 400, piso: 1500, paloma: 100, atajadas: 300, gas: 1, panadero: 1, arquero: 1, viejos: 300, la12: 40, goles: 5, dolares: 9000 };
const CAMPOS = Object.keys(TOPES);

export const POST = cuidar(async req => {
  const c = await req.json().catch(() => null);
  if (!c || !UUID.test(c.id) || CAMPOS.some(k => !Number.isInteger(c[k]) || c[k] < 0 || c[k] > TOPES[k])) return error('Estadística inválida.');
  if (c.embocadas + c.piso + c.paloma + c.atajadas > c.lanzadas) return error('Las cuentas no cierran.', 422);

  // Cada partido se cuenta una sola vez.
  const filas = await sql(`WITH p AS (
      UPDATE partidas SET contada = true
      WHERE id = $1 AND NOT contada AND $2::int <= 30 + extract(epoch FROM now() - inicio) * 7
      RETURNING id)
    INSERT INTO estadisticas (id, ${CAMPOS.join(', ')})
    SELECT id, ${CAMPOS.map((_, i) => `$${i + 2}::int`).join(', ')} FROM p RETURNING id`, [c.id, ...CAMPOS.map(k => c[k])]);
  return filas.length ? json({ ok: true }) : error('Ese partido ya se contó o no es válido.', 409);
});
