import { randomUUID } from 'node:crypto';
import { sql, json, error, cuidar } from '../../lib/db.js';
import { reglas } from '../../lib/juegos.js';

export const POST = cuidar(async req => {
  const c = await req.json().catch(() => null);
  if (!reglas(c?.juego)) return error('Ese juego no existe.');
  const id = randomUUID();
  // Las partidas sin terminar se borran al día siguiente; las terminadas quedan con sus estadísticas.
  await sql("DELETE FROM juegos_partidas WHERE datos IS NULL AND inicio < now() - interval '1 day'");
  await sql('INSERT INTO juegos_partidas (id, juego) VALUES ($1, $2)', [id, c.juego]);
  return json({ id });
});
