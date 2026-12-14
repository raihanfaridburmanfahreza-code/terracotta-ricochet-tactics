# TERRACOTTA RICOCHET — Bank Shots, Mirror Pillars, Friendly-Fire Shoves & Crossfire

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/raihanfaridburmanfahreza-code/terracotta-ricochet-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/raihanfaridburmanfahreza-code/terracotta-ricochet-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Built for the [make.fun Turn-Based Tactics Game Bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

**Core Hook:** Bounce **Bank Shots** off fluted marble pillars and custom deployable **Mirror Pillars** around enemy cover, **Shield Shove** enemies directly into another foe's telegraphed sniper lane for **Redirected Friendly Fire** (or explosive Oil Amphorae and Cobalt Canals), chain **Cobalt Arc** lightning across soaked enemies and Brass Pylons, and trigger synchronized ally **Crossfire** across a **12-chapter, 3-region Mediterranean campaign with 6 playable classes, 12 Armory Relics, 3 Phased Bosses, and 4 Game Modes** — 100% offline in desktop Chrome with zero external libraries or network requests.

## Championship Edition Highlights
- **12 Handcrafted Campaign Chapters Across 3 Regions & 3 Phased Bosses:** Act I *Sunlit Aqueducts* (Ch.1–4, Boss *Aqueduct Warden*), Act II *Volcanic Kilns* (Ch.5–8, Boss *Kiln Forgemaster*), and Act III *Archon Citadel* (Ch.9–12, 2-Phase Final Boss *Crimson Architect* with `ARCHON NOVA` 3×3 telegraphs) across **4 Modes** (*Campaign*, *Skirmish*, *Boss Rush*, *Ironman*).
- **6 Playable Cobalt Guild Classes (18 Active Skills + 6 Passives, 4-of-6 Squad Loadout):**
  - *Cael (Vanguard)* — Shield Shove, Bulwark Pin, Phalanx Brace + *Phalanx Aura*
  - *Mireia (Slinger)* — Bank Shot, Overwatch Arc, Piercing Bolt + *Ricochet Mastery*
  - *Tarek (Volt-Artificer)* — Cobalt Arc, Tidal Amphora, Brass Pylon + *Arc Resonance*
  - *Nadia (Vaulter)* — Flank Lunge, Grapple Swap, Vault Roll + *Acrobatics*
  - *Lyra (Mirror Oracle)* — Prism Beam, **Deployable Mirror Pillar**, Refract Ward + *Prism Sight*
  - *Dorian (Siege Sapper)* — Shockwave Ram, **Lob Oil Amphora**, Ember Canister + *Powder Mastery*
- **12-Relic Armory, Squad Battle Reports & Transparent Combat Math:** Spend Sun-Gold from Bonus Contracts on 12 build-defining relics with live stat previews, review per-unit Kills/Damage/Combos/XP/Level-Up/`MVP` reports + 3-Card Promotion Drafts, and see itemized `WHY THESE NUMBERS` forecasts & `WHY THE SHOT MISSED` roll audits (`MISS! Rolled 56 > 36% · Pillar Cover -40%`).
- **2.5D Illustrated Canvas Diorama:** Layered filled-polygon armored miniatures with sunlit directional cast shadows, cohesive warm Mediterranean bronze-gold HUD, and zero external dependencies.

## Run Locally
```bash
node serve.ts
# Open http://127.0.0.1:8095 in desktop Chrome
```

## Build Dossier
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```
