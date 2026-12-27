import { sql, json, error, cuidar } from '../lib/db.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const POST = cuidar(async req => {
  const c = await req.json().catch(() => null);
  const nombre = typeof c?.nombre === 'string' ? c.nombre.replace(/[\p{C}\s]+/gu, ' ').trim() : '';
  if (!nombre || nombre.length > 14) return error('El nombre tiene que tener entre 1 y 14 letras.');
  if (!Number.isInteger(c.donas) || c.donas < 0 || !UUID.test(c.id)) return error('Puntaje inválido.');

  // Cada partido se usa una sola vez.
  const [p] = await sql('DELETE FROM partidas WHERE id = $1 RETURNING extract(epoch FROM now() - inicio)::float8 AS seg', [c.id]);
  if (!p) return error('Ese partido ya se guardó o venció.', 409);
  if (c.donas > 400 || c.donas > 40 + p.seg * 3) return error('Ese puntaje no es posible.', 422);

  const clave = nombre.toLowerCase();
  await sql(`INSERT INTO puntajes (clave, nombre, donas) VALUES ($1, $2, $3)
    ON CONFLICT (clave) DO UPDATE SET nombre = excluded.nombre, donas = excluded.donas, fecha = now()
    WHERE excluded.donas > puntajes.donas`, [clave, nombre, c.donas]);
  const [{ puesto }] = await sql(`SELECT count(*)::int + 1 AS puesto FROM puntajes o, puntajes yo
    WHERE yo.clave = $1 AND (o.donas > yo.donas OR (o.donas = yo.donas AND o.fecha < yo.fecha))`, [clave]);
  return json({ puesto });
});
