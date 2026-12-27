# la12na.xyz

Un sitio con varios juegos: la portada para elegir, cada juego en su carpeta y una sola base para los rankings.

```
public/
  index.html        portada
  boy/index.html    12na Boy       → /boy
  dona/index.html   La 12...na     → /dona
api/
  *.js              ranking y estadísticas de La 12...na
  juegos/*.js       ranking y estadísticas comunes a los juegos nuevos
lib/
  db.js             conexión y tablas (se crean solas)
  juegos.js         reglas de puntaje de cada juego
```

## Probar en tu compu

```
npm install
npm run dev     # http://localhost:3000, con una base en memoria
npm test        # recorre la API
```

Con `DATABASE_URL` definida usa esa base en lugar de la de memoria.

## Sumar un juego

1. Poné el juego en `public/<nombre>/index.html`. Queda en `/<nombre>`.
2. Agregá su línea en `lib/juegos.js` con el puntaje máximo y la duración posible.
3. Sumá su panel en `public/index.html`.

El juego habla con la API en tres pasos: `POST /api/juegos/partida` al empezar, `POST /api/juegos/fin` al
terminar y `POST /api/juegos/puntaje` cuando la persona pone su nombre. `GET /api/juegos/ranking?juego=<nombre>`
devuelve los diez primeros.
