# SOC-Invaders

Space-Invaders-inspiriertes Browser-Game fuer Selution AG (Cyber Security / Netzwerk / IT).

## Start

```bash
npm install
npm run dev
```

## Controls

- `←` `→` oder `A` `D`: bewegen
- `Space`: schiessen
- `Q` `E` `R`: Department-Powers (Cooldown)
- `M`: Mute
- `P`: Pause
- `Esc`: zurueck ins Menu (wird im Code als "soft reset" behandelt)

## Erweiterungspunkte (wichtig)

- Departments: `src/selinvadors/shared/departments.ts`
- Abilities: `src/selinvadors/game/abilities/*`
- Gegner/Events: `src/selinvadors/game/enemies/*` und `src/selinvadors/game/waves/*`
- On-Hit Meldungen: `src/selinvadors/game/ui/EventFeed.ts`
