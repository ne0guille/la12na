import { sql, json, error, cuidar } from '../../lib/db.js';
import { reglas, UUID } from '../../lib/juegos.js';

// Cierra la partida: valida el resultado y lo guarda con sus estadísticas. El nombre va aparte, en /puntaje.
export const POST = cuidar(async req => {
  const c = await req.json().catch(() => null), r = reglas(c?.juego), d = c?.datos;
  if (!r || !UUID.test(c.id) || !d || typeof d !== 'object' || Array.isArray(d)) return error('Partida inválida.');
  const { puntos, segundos } = d;
  if (!Number.isInteger(puntos) || puntos < 0 || typeof segundos !== 'number') return error('Puntaje inválido.');
  if (puntos > r.maximo || !(segundos >= r.segundos[0] && segundos <= r.segundos[1])) return error('Ese puntaje no es posible.', 422);

  // Solo números, booleanos y textos cortos, para que nadie use la tabla de depósito.
  const limpio = Object.fromEntries(Object.entries(d).slice(0, 30).filter(([k, v]) =>
    k.length <= 20 && (Number.isFinite(v) || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 20))));
  // Se cierra una sola vez, y no antes de que haya pasado el tiempo que dice haber jugado.
  const f = await sql(`UPDATE juegos_partidas SET datos = $3
    WHERE id = $1 AND juego = $2 AND datos IS NULL AND extract(epoch FROM now() - inicio) >= $4::float8 - 3 RETURNING id`,
    [c.id, c.juego, JSON.stringify(limpio), segundos]);
  return f.length ? json({ ok: true }) : error('Esa partida ya se cerró o no es válida.', 409);
});
