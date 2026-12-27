import { sql, json, cuidar } from '../lib/db.js';

export const GET = cuidar(async () =>
  json({ ranking: await sql('SELECT nombre, donas FROM puntajes ORDER BY donas DESC, fecha LIMIT 10') }));
