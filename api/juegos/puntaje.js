import { sql, json, error, cuidar } from '../../lib/db.js';
import { reglas, UUID } from '../../lib/juegos.js';

// Pone nombre a una partida ya cerrada. Los puntos salen de la base, no del pedido.
export const POST = cuidar(async req => {
  const c = await req.json().catch(() => null);
  if (!reglas(c?.juego) || !UUID.test(c.id)) return error('Partida inválida.');
  const nombre = typeof c.nombre === 'string' ? c.nombre.replace(/[\p{C}\s]+/gu, ' ').trim() : '';
  if (!nombre || nombre.length > 14) return error('El nombre tiene que tener entre 1 y 14 letras.');

  // Cada partida se anota una sola vez.
  const [p] = await sql(`UPDATE juegos_partidas SET datos = datos || '{"anotada":true}'
    WHERE id = $1 AND juego = $2 AND datos IS NOT NULL AND NOT datos ? 'anotada'
    RETURNING (datos->>'puntos')::int AS puntos, (datos->>'segundos')::real AS segundos`, [c.id, c.juego]);
  if (!p) return error('Esa partida ya se guardó o venció.', 409);

  const clave = nombre.toLowerCase();
  await sql(`INSERT INTO juegos_puntajes (juego, clave, nombre, puntos, segundos) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (juego, clave) DO UPDATE SET nombre = excluded.nombre, puntos = excluded.puntos, segundos = excluded.segundos, fecha = now()
    WHERE (excluded.puntos, -excluded.segundos) > (juegos_puntajes.puntos, -juegos_puntajes.segundos)`, [c.juego, clave, nombre, p.puntos, p.segundos]);
  const [{ puesto }] = await sql(`SELECT count(*)::int + 1 AS puesto FROM juegos_puntajes o, juegos_puntajes yo
    WHERE yo.juego = $1 AND yo.clave = $2 AND o.juego = yo.juego
      AND (o.puntos, -o.segundos, yo.fecha) > (yo.puntos, -yo.segundos, o.fecha)`, [c.juego, clave]);
  return json({ puesto });
});
