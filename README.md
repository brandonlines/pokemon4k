# Project Kiger: Fracture Wilds

A dependency-free top-down exploration and creature-catching game. Guide Kiger across a fractured future, find ten roaming entities, weaken their signals, and catch them with capture cores.

Live site after the first push: https://brandonlines.github.io/pokemon4k/

## Progression

- Captures award XP based on the entity's level and threat.
- Each level grants `+3 Power` and `+8 Integrity`.
- Kiger awakens new forms at levels 4, 7, and 10.
- Higher levels improve capture synchronization; caught allies reduce incoming damage.
- A disrupted link still grants a small training XP reward.

Every entity has its own field silhouette and encounter portrait. Kiger's field sprite gains additional aura rings and form details as it awakens.

## Run locally

```bash
npm run serve
```

Open `http://localhost:4173`.

The game is static HTML/CSS/JS, so it can also be served by any basic file server.

## Controls

- `WASD` or arrow keys: Move
- `Shift`: Sprint
- `E` or `Space`: Engage a nearby wild entity
- `1`: Pulse Strike
- `2`: Throw Capture Core
- `3`: Phase Guard
- `4`: Retreat

Touch controls appear on smaller screens. Progress is stored automatically with `localStorage`.

## Verify

```bash
npm test
```

## Deploy

Push `main` to `brandonlines/pokemon4k` and set GitHub Pages to deploy from GitHub Actions. The workflow verifies the game, packages the static files, and publishes the Pages artifact.
