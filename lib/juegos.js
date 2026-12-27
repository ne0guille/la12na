// Reglas de cada juego que usa el ranking común. Para sumar un juego, agregá una línea.
//   segundos: rango posible del tiempo de una partida
//   maximo:   puntos posibles para un tiempo dado
export const JUEGOS = {
  boy: { segundos: [45, 82.2], maximo: 20000 },
};
export const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const reglas = j => (typeof j === 'string' && Object.hasOwn(JUEGOS, j) ? JUEGOS[j] : null);
