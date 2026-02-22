# SOC-Invaders

SOC-Invaders is a cyber-themed, Space-Invaders-inspired browser game built with **TypeScript + Phaser 3 + Vite**.

You pick a defence department (`Security`, `Network`, or `IT`), each with different abilities, super powers, and ultimate effects.  
The game includes multiple difficulty modes, boss waves, powerups, cheat CLI mode, mobile support, and server-side leaderboard support.

## Highlights

- Department-based gameplay with different strengths
- Progressive levels and boss fights every 5 levels
- Cyber attack events:
  - `Incoming Attack`
  - `Phishing Attack`
  - `DDOS Attack`
  - `XSS Attack` (diagonal enemy fire with enemy labels)
- Super and Ultimate powers with dedicated audio feedback
- In-game SOC-style CLI console (`§`) with public cheat commands
- Leaderboard API support (PHP + MySQL)
- Desktop and mobile controls

## Departments

### Security (SOC / Pentest)
- Strong offense and control
- Key abilities include SIEM Sweep, Pentest Burst, EDR Quarantine

### Network (Routing / Switching)
- Defensive control and traffic management
- Key abilities include Link Aggregation, Firewall Active, Low Latency Mode

### IT (Server / Client)
- Stability and sustain style
- Key abilities include Windows Firewall, Patch Rollout, Maintenance Window

## Controls (Desktop)

- Move: `A/D`, `Left/Right`, or `I/P`
- Shoot: `Space` or hold `O`
- Abilities: `Q`, `W`, `E`
- Audio: `M`
- Help: `H`
- Give up / lose: `L`
- Cheat console: `§` (key next to `1`)

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Leaderboard Backend (optional)

API files are in:

- `public/api/submit-score.php`
- `public/api/leaderboard.php`
- `public/api/migrate.sql`

Copy `public/api/config.example.php` to `public/api/config.php` and set your DB credentials on your server.

## Screenshots

### Main Menu
![Main Menu](docs/screenshots/01-menu.jpg)

### HUD & Gameplay
![HUD & Gameplay](docs/screenshots/02-hud-gameplay.jpg)

### In-Game Console
![In-Game Console](docs/screenshots/03-console.jpg)

### Incident Report / Game Over
![Game Over](docs/screenshots/04-gameover.jpg)

### DevShell Easter Eggs
![DevShell Easter Egg 1](docs/screenshots/05-devshell-easter-egg-1.jpg)
![DevShell Easter Egg 2](docs/screenshots/06-devshell-easter-egg-2.jpg)

## Notes

- `dbcred` is intentionally excluded from version control.
- Cheats disable leaderboard eligibility.
