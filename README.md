# TERRACOTTA RICOCHET — Bank Shots, Friendly-Fire Shoves & Crossfire Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/raihanfaridburmanfahreza-code/terracotta-ricochet-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/raihanfaridburmanfahreza-code/terracotta-ricochet-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Built for the [make.fun Turn-Based Tactics Game Bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

**Core Hook:** Bounce **Bank Shots** off fluted marble pillars around enemy cover, **Shield Shove** enemies directly into another foe's telegraphed sniper lane for **Redirected Friendly Fire** (or explosive Oil Amphorae and Cobalt Canals), chain **Cobalt Arc** lightning across soaked enemies and Brass Pylons, and trigger synchronized ally **Crossfire** across a 6-chapter Mediterranean campaign spanning three sunlit, sunset, and twilight biomes — 100% offline in desktop Chrome with zero external libraries or network requests.

## Gameplay Highlights
- **6 Handcrafted Campaign Chapters Across 3 Lighting Biomes:** Act I Daylight Azure (*Sunlit Aqueduct*, *Marble Cistern*), Act II Golden Sunset (*Sunset Kiln*, *Olive Terrace*), and Act III Twilight Marble (*Twilight Belvedere*, *Archon Citadel* 2-Phase Boss finale vs. *The Crimson Architect*) with varied mission objectives and a **3-Card Permanent Squad Promotion Draft** after each victory.
- **4 Cobalt Guild Classes (3 Active Skills + Class Passive Each) vs. 5 Crimson Archetypes:** Vanguard (*Shield Shove / Bulwark Pin / Phalanx Brace* + *Phalanx Aura*), Slinger (*Bank Shot / Overwatch Arc / Piercing Bolt* + *Ricochet Mastery*), Volt-Artificer (*Cobalt Arc / Tidal Amphora / Brass Pylon* + *Arc Resonance*), and Vaulter (*Flank Lunge / Grapple Swap / Vault Roll* + *Acrobatics*).
- **Telegraphed Enemy Intents, Directional Cover Shields & Transparent Roll Audits:** On-grid crimson Enemy Intent lanes + `[T]` Threat Zone toggle, XCOM-style directional Half/Full Cover shields, itemized damage forecasts with striped `KO!` previews, move undo (`[Z]`), and explicit roll-audit explanations (`MISS! Rolled 88 > 36% · Pillar Cover -40%`) whenever cover or elevation deflects a shot.

## Run Locally
```bash
node serve.ts
# Open http://127.0.0.1:8095 in desktop Chrome
```

## Build Dossier
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```
