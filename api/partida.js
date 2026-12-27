import { randomUUID } from 'node:crypto';
import { sql, json, cuidar } from '../lib/db.js';

export const POST = cuidar(async () => {
  const id = randomUUID();
  await sql("DELETE FROM partidas WHERE inicio < now() - interval '1 day'");
  await sql('INSERT INTO partidas (id) VALUES ($1)', [id]);
  return json({ id });
});
