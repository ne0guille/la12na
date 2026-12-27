// Recorre la API contra un Postgres en memoria: npm test
process.env.PORT = '3099'; await import('../dev.mjs');
import assert from 'node:assert/strict';
await new Promise(r => setTimeout(r, 500));
const api = async (ruta, cuerpo) => { const r = await fetch('http://localhost:3099/api/' + ruta, cuerpo && { method: 'POST', body: JSON.stringify(cuerpo) }); return { s: r.status, ...(await r.json()) }; };
const { sql } = await import('../lib/db.js');
const jugar = async (nombre, puntos, segundos, hace = 90) => {
  const { id } = await api('juegos/partida', { juego: 'boy' });
  await sql("UPDATE juegos_partidas SET inicio = now() - $2 * interval '1 second' WHERE id = $1", [id, hace]);
  const fin = await api('juegos/fin', { juego: 'boy', id, datos: { puntos, segundos, entregadas: 12, final: 'papel' } });
  return { id, fin, pts: await api('juegos/puntaje', { juego: 'boy', id, nombre }) };
};
assert.equal((await jugar('Tito', 9000, 70)).pts.puesto, 1);
assert.equal((await jugar('Chela', 9000, 65)).pts.puesto, 1, 'empate: gana el más rápido');
assert.equal((await jugar('Pocho', 5000, 60)).pts.puesto, 3);
assert.equal((await jugar('TITO', 100, 60)).pts.puesto, 2, 'un puntaje peor no pisa');
assert.equal((await jugar('Trucho', 9000, 70, 20)).fin.s, 409, 'no pasó el tiempo que dice');
assert.equal((await jugar('Trucho', 999999, 70)).fin.s, 422);
assert.equal((await jugar('Trucho', 9000, 5)).fin.s, 422);
const p = await jugar('Rita', 8000, 66); assert.equal(p.pts.puesto, 3);
assert.equal((await api('juegos/puntaje', { juego: 'boy', id: p.id, nombre: 'Otra' })).s, 409, 'cada partida se anota una vez');
assert.equal((await api('juegos/puntaje', { juego: 'boy', id: p.id, nombre: ' ' })).s, 400);
const { ranking } = await api('juegos/ranking?juego=boy');
assert.deepEqual(ranking.map(x => x.nombre), ['Chela', 'Tito', 'Rita', 'Pocho']);
// La 12...na sigue igual y separado
const { id } = await api('partida', {}); assert.equal((await api('puntaje', { id, nombre: 'Tito', donas: 30 })).puesto, 1);
assert.deepEqual((await api('ranking')).ranking, [{ nombre: 'Tito', donas: 30 }]);
console.log('Todo bien'); process.exit(0);
