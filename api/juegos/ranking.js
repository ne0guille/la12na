import { sql, json, error, cuidar } from '../../lib/db.js';
import { reglas } from '../../lib/juegos.js';

export const GET = cuidar(async req => {
  const juego = new URL(req.url, 'http://x').searchParams.get('juego');
  if (!reglas(juego)) return error('Ese juego no existe.');
  return json({ ranking: await sql(`SELECT nombre, puntos, round(segundos::numeric, 1)::float8 AS segundos
    FROM juegos_puntajes WHERE juego = $1 ORDER BY puntos DESC, segundos, fecha LIMIT 10`, [juego]) });
});
