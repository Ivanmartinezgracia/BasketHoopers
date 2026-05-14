# BasketHoopers — AGENTS.md

## Run / verify
- **No build step.** Open `index.html` directly in a browser. No server, no dependencies, no node_modules.
- **No test framework.** All verification is manual — edit, reload, play.

## Codebase shape
- **Single file, no modules:** all game logic in `game.js` (~990 lines). No imports, no TS, no classes beyond what's in that file.
- **UI in Spanish** — messages, HUD labels, overlay text.

## Key constants (game.js top)
| Name | Value | Meaning |
|------|-------|---------|
| `W, H` | `900, 550` | Canvas logical size |
| `GROUND_Y` | `470` | Floor y-coord |
| `RIM_Y` | `200` | Rim height |
| `LEFT_HOOP_X` | `180` | Bot's basket (attacks) |
| `RIGHT_HOOP_X` | `720` | Player's basket (attacks) |
| `WIN_SCORE` | `5` | Points to win |
| `GRAVITY` | `0.35` | Per-frame gravity |

## Quirks & gotchas
- **`ballInAir`** uses `< 0.5` threshold (not `=== 0`) — floating point never hits zero exactly.
- **Bot chase stop** is `30px` (but pickup range is `45px`) — intentionally smaller so bot can reach loose balls.
- **Bot steal:** `dist < 55px`, `2%` chance/frame, `60` frame cooldown.
- **Movement clamp:** players clamp to `[20, W-20]` (full court).
- **Ball passes through rim center** — only the two cap circles at rim ends and the connector to backboard have collision.
- **Debug button** `#recoverBtn` in HUD gives ball back to player.

## Architecture notes
- `Game` class owns everything: two `Player`, one `Ball`, two `Hoop` (left/right).
- `update()` / `draw()` loop via `requestAnimationFrame` — no delta-time scaling (`dt=1`).
- Shooting uses mouse position: `click` → `shoot(player, mouseX, mouseY)`.
- Possession tracked by `game.possession` (`'player'` / `'bot'` / `null`).
- Bot has states: `defend`, `approach`, `aiming`, `shot`, `chase`, `blocking`.
