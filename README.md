# BasketHoopers

Juego 1v1 de baloncesto en 2D (Jugador vs IA).

## Controles

| Tecla | Acción |
|-------|--------|
| A / ← | Moverse a la izquierda |
| D / → | Moverse a la derecha |
| W | Saltar |
| Mouse | Apuntar el tiro |
| Click | Lanzar el balón |

## Cómo jugar

- **Tu canasta**: la de la derecha (azul) — debes encestar ahí
- **Canasta del bot**: la de la izquierda (roja) — el bot intenta encestar ahí
- La posesión se muestra en el HUD
- Usa W para saltar y bloquear los tiros del bot
- La IA te roba el balón si te acercas demasiado

## Reglas

- Gana el primero en llegar a 5 puntos
- El aro tiene físicas: la pelota rebota en los extremos y en el conector con el tablero

## Archivos

- `index.html` — Estructura HTML
- `style.css` — Estilos visuales
- `game.js` — Lógica completa del juego (físicas, IA, colisiones, renderizado)
