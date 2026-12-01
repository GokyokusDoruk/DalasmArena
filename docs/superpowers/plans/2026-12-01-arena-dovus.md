# Arena Dövüş Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline; user asked to start immediately). Steps use checkbox syntax.

**Goal:** Browser-testable 3D creature arena fighter with team, rarity, merge, shop and two upgradeable centers.

**Architecture:** Pure, DOM-free game rules (`src/core`) and pure battle simulation on a 2D plane (`src/battle`); Three.js only reads sim state (`src/render`); menus and HUD are DOM (`src/ui`).

**Tech Stack:** Vite, Three.js, Vitest, plain JavaScript ES modules, Capacitor config.

**Spec:** docs/superpowers/specs/2026-12-01-arena-dovus-design.md

## Global Constraints
- Original names, creatures, abilities only. Turkish UI. Landscape.
- Rarity weights (/1000): 300,250,160,100,75,50,35,20,8,2. Power: 1.0,1.08,1.17,1.26,1.36,1.47,1.59,1.71,1.85,2.0.
- Prices: 40,70,120,200,320,500,800,1300,2500,6000. Win 150, loss 50, start 200 gold. Upgrade cost 300·target level; max 10.
- Fighter level max 10, +4% per level. Merge 5 → 1. Heal %(50+2L).
- No network, no real money; save in localStorage.

## Review Focus
- Merge consumes a team member → team slot moves to the result.
- Corrupt or old localStorage → fresh game, no crash.
- Team contains a 0 HP fighter → cannot start battle with it.
- Both fighters die the same frame → one deterministic result (player loses).
- App backgrounded mid-fight → sim step is clamped, no teleport.

### Task 1: Scaffold + core rules
**Files:** `package.json`, `index.html`, `vite.config.js`, `src/core/{data.js,rules.js,save.js}`, `tests/rules.test.js`
**Interfaces (produces):**
- data: `RARITIES[{name,color,weight,power,price}]`, `SPECIES[{id,name,hp,atk,speed,color,color2,ability:{id,name,cd,desc}}]`
- rules (state mutating, `rng()` injected): `newGame(rng)`, `rarityWeights(centerLevel)`, `rollRarity(weights,rng)`, `rollFighter(state,rng,weights)`, `maxHp(f)`, `power(f)`, `mergeGroups(state)`, `merge(state,species,rarity)`, `buy(state,i)`, `refreshShop(state,rng)`, `upgrade(state,'fighter'|'physio')`, `teamReady(state)`, `finishMatch(state,{won,hp:{uid:hpFraction},played:[uid]},rng) -> {gold,xp,freeFighter}`
- fighter: `{uid,species,rarity,level,xp,hp}` (rarity 0..9, hp absolute). state: `{gold,fighters,team,shop,centers:{fighter,physio},nextUid,wins,losses}`
- save: `load(storage,rng)`, `save(storage,state)`
- [ ] Failing tests: weights sum 1000 at levels 0 and 10; level 10 junk=200, common=250, cosmic≈2.444; merge of 5 keeps max level, moves team slot, rejects 4 and Cosmic; heal 50%/70% capped; buy rejects poor/sold; upgrade cost and cap; corrupt save → new game.
- [ ] Implement, `npx vitest run` passes, commit.

### Task 2: Battle simulation + AI
**Files:** `src/battle/{sim.js,abilities.js,ai.js}`, `tests/sim.test.js`
**Interfaces:** `createBattle(teamA,teamB,rng)`; `step(b,dt,inputA,inputB)` with input `{x,y,dash,skill}`; `b.sides[i]={queue,active,index}`; `b.projectiles`, `b.zones`, `b.events` (drained by renderer), `b.over`, `b.winner`; `aiInput(b,side,dt,mem)`. `ABILITIES[id](b,caster,foe)`.
- [ ] Failing tests: dashing hits idle foe once per dash; miss → stagger; dash vs dash → no damage; cooldown blocks skill; each of 20 abilities damages a suitably placed idle foe (or, for shield, blocks damage); KO brings next fighter; simultaneous KO → winner 1; dt is clamped to 0.05; AI vs AI battle terminates.
- [ ] Implement, tests pass, commit.

### Task 3: 3D rendering + controls (playable fight, 3 species first)
**Files:** `src/render/{scene.js,models.js,fx.js}`, `src/ui/{controls.js,hud.js}`, `src/main.js`, `src/style.css`
- [ ] `buildModel(speciesId, rarity) -> THREE.Group` with `userData.parts` for animation; D-pad + keyboard; HUD bars, cooldowns, floating damage text.
- [ ] Verify in browser; commit.

### Task 4: Menu screens
**Files:** `src/ui/screens.js`, modify `src/main.js`
- [ ] Menu, Takım, Koleksiyon+birleştir, Mağaza, Merkezler, Sonuç. Verify flow in browser; commit.

### Task 5: Remaining 17 models and ability animations
- [ ] All 20 species have a distinct model and fx; verify with a gallery pass in browser; commit.

### Task 6: Browser verification, Capacitor config, README
- [ ] `npm run build` and `npx vitest run` pass; landscape phone viewport checked; commit.
