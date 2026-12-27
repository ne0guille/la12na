import pg from 'pg';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const pool = url && new pg.Pool({ connectionString: url, max: +process.env.PG_MAX || 3, idleTimeoutMillis: 5000 });

// Crea las tablas la primera vez. El lock evita choques si llegan dos pedidos juntos.
const TABLAS = `
  SELECT pg_advisory_xact_lock(1212);

  -- La 12...na (tablas originales)
  CREATE TABLE IF NOT EXISTS puntajes (
    clave  TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    donas  INTEGER NOT NULL,
    fecha  TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS idx_donas ON puntajes (donas DESC, fecha);
  CREATE TABLE IF NOT EXISTS partidas (
    id     UUID PRIMARY KEY,
    inicio TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  ALTER TABLE partidas ADD COLUMN IF NOT EXISTS contada BOOLEAN NOT NULL DEFAULT false;
  -- Un renglón por partido terminado, sin nombre.
  CREATE TABLE IF NOT EXISTS estadisticas (
    id        UUID PRIMARY KEY,
    fecha     TIMESTAMPTZ NOT NULL DEFAULT now(),
    lanzadas  INTEGER NOT NULL, embocadas INTEGER NOT NULL, piso     INTEGER NOT NULL,
    paloma    INTEGER NOT NULL, atajadas  INTEGER NOT NULL, gas      INTEGER NOT NULL,
    panadero  INTEGER NOT NULL, arquero   INTEGER NOT NULL, viejos   INTEGER NOT NULL,
    la12      INTEGER NOT NULL, goles     INTEGER NOT NULL, dolares  INTEGER NOT NULL
  );

  -- Comunes a los juegos nuevos: cada fila dice de qué juego es.
  CREATE TABLE IF NOT EXISTS juegos_puntajes (
    juego    TEXT NOT NULL,
    clave    TEXT NOT NULL,
    nombre   TEXT NOT NULL,
    puntos   INTEGER NOT NULL,
    segundos REAL NOT NULL,
    fecha    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (juego, clave)
  );
  CREATE INDEX IF NOT EXISTS idx_juegos_puntos ON juegos_puntajes (juego, puntos DESC, segundos, fecha);
  CREATE TABLE IF NOT EXISTS juegos_partidas (
    id     UUID PRIMARY KEY,
    juego  TEXT NOT NULL,
    inicio TIMESTAMPTZ NOT NULL DEFAULT now(),
    datos  JSONB               -- estadísticas de la partida, sin nombre
  );`;
let listas;

export async function sql(texto, valores) {
  if (!pool) throw new Error('Falta DATABASE_URL: conectá la base al proyecto y volvé a desplegar.');
  listas ??= pool.query(TABLAS).catch(e => { listas = null; throw e; });
  await listas;
  return (await pool.query(texto, valores)).rows;
}

export const json = (datos, status = 200) => Response.json(datos, { status, headers: { 'cache-control': 'no-store' } });
export const error = (mensaje, status = 400) => json({ error: mensaje }, status);
export const cuidar = fn => async req => {
  try { return await fn(req); }
  catch (e) { console.error(e); return error('El ranking no está disponible ahora. Probá en un rato.', 500); }
};
