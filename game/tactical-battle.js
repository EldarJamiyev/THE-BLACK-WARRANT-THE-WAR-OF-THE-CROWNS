/**
 * Module 4.3 & Stage 3: Pure-2D Top-Down Tactical War-Table (1600 × 1000 px)
 * Strictly 2D Canvas (zero 3D, zero WebGL). 1 pixel = 1 meter; 40 × 25 terrain tiles (40 px each).
 * Features:
 *   - Overland-matched battlefields: Blackfen Stone Bridge & Deep Mud, Frostgate Pass, Valedorn Field, Walled Siege
 *   - Pre-battle drag-and-drop deployment phase
 *   - Heraldic formation blocks (48×24 close, 80×16 shieldwall, loose, square) + 1-click 2D NATO military symbol toggle
 *   - Mount & Blade controls: Space pause, Backspace tactical radar, 0–4 divisions, F1–F9 orders
 *   - Rear Supply Wagon baggage chest for mid-battle arrow/bolt restock
 *   - Supply-line encirclement debuff math (800 elite Black Banner vs starved superior host)
 *   - Pooled zero-GC arrow/spark particle ring buffer + hitstop & trauma shake
 */

export const BATTLE_W = 1600;
export const BATTLE_H = 1000;
export const TILE_PX = 40;
export const GRID_COLS = 40;
export const GRID_ROWS = 25;

export const FORMATIONS = Object.freeze({
  close:      { id: 'close',      label: 'Close Order', w: 48, h: 24, speedMult: 1.0,  defenseMult: 1.1,  chargeMult: 1.15 },
  shieldwall: { id: 'shieldwall', label: 'Shieldwall',  w: 80, h: 16, speedMult: 0.58, defenseMult: 1.65, chargeMult: 0.7  },
  loose:      { id: 'loose',      label: 'Loose Order', w: 64, h: 32, speedMult: 1.12, defenseMult: 0.9,  rangedDodge: 0.45, chargeMult: 0.85 },
  square:     { id: 'square',     label: 'Square',      w: 34, h: 34, speedMult: 0.45, defenseMult: 1.55, antiCav: 1.85, chargeMult: 0.5 }
});

export const SCENARIOS = Object.freeze({
  blackfen_bridge: {
    id: 'blackfen_bridge',
    title: 'Blackfen Causeway & Stone Bridge',
    subtitle: 'Marsh bottleneck between Twin Basalt Watchtowers · Deep Mud flanks',
    terrainType: 'blackfen_bridge',
    enemyName: 'Contested Crown Vanguard (Encircled Supply)',
    enemyEncircled: true,
    enemyCountScale: 1.8
  },
  frostgate_pass: {
    id: 'frostgate_pass',
    title: 'Frostgate Pass — Closed-Frontier Defence',
    subtitle: 'Alpine cliff bottleneck below Frostgate Citadel · Snow-choked ridge',
    terrainType: 'frostgate_pass',
    enemyName: 'Unauthorized Frontier Incursion Column',
    enemyEncircled: false,
    enemyCountScale: 1.5
  },
  valedorn_field: {
    id: 'valedorn_field',
    title: 'Plains Before Valedorn',
    subtitle: 'Open Crownlands meadow · Cavalry flanking & shieldwall engagement',
    terrainType: 'valedorn_field',
    enemyName: 'Iron Duke Roderic Vael\'s Pike Host',
    enemyEncircled: false,
    enemyCountScale: 1.7
  },
  walled_siege: {
    id: 'walled_siege',
    title: 'Breach of the Outer Curtain Wall',
    subtitle: 'Stone rampart breach & sapping trench · High-attrition assault',
    terrainType: 'walled_siege',
    enemyName: 'Citadel Garrison & Rampart Crossbowmen',
    enemyEncircled: true,
    enemyCountScale: 1.4
  }
});

/**
 * Generate the 40 × 25 terrain tile grid for the chosen overland node.
 * Tile codes: 0=ground, 1=deep_mud (0.48× speed), 2=river/water (impassable), 3=stone_bridge, 4=cliff/wall (impassable), 5=forest/cover
 */
export function buildBattleTerrain(terrainType) {
  const grid = new Uint8Array(GRID_COLS * GRID_ROWS);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      let tile = 0;
      if (terrainType === 'blackfen_bridge') {
        // Horizontal river across center with stone causeway bridge in middle + deep mud banks
        if (c >= 18 && c <= 21) {
          tile = (r >= 10 && r <= 14) ? 3 : 2; // Stone Bridge at rows 10-14
        } else if ((c >= 15 && c <= 17) || (c >= 22 && c <= 24)) {
          tile = (r >= 9 && r <= 15) ? 0 : 1; // Deep marsh mud outside causeway
        } else if (r < 4 || r > 20) {
          tile = 1;
        }
      } else if (terrainType === 'frostgate_pass') {
        // Sheer alpine cliff walls narrowing the central pass
        if (r <= 4 || r >= 20) tile = 4;
        else if ((c >= 16 && c <= 23) && (r <= 7 || r >= 17)) tile = 4;
        else if (r === 5 || r === 19) tile = 1; // Deep snowdrifts
      } else if (terrainType === 'walled_siege') {
        // Curtain wall at col 24 with two breaches (rows 7-9 and 15-17)
        if (c === 24 && !(r >= 7 && r <= 9) && !(r >= 15 && r <= 17)) tile = 4;
        else if (c === 22 && r >= 5 && r <= 19) tile = 1; // Siege sap trench
      } else {
        // Valedorn open plains with two copses of trees
        if ((c >= 14 && c <= 17 && r >= 4 && r <= 7) || (c >= 22 && c <= 25 && r >= 17 && r <= 20)) tile = 5;
      }
      grid[r * GRID_COLS + c] = tile;
    }
  }
  return grid;
}

export class TacticalBattleEngine {
  constructor(options = {}) {
    this.scenario = SCENARIOS[options.scenarioId] || SCENARIOS.blackfen_bridge;
    this.playerStrength = Math.max(160, options.playerStrength || 420);
    this.enemyEncircled = options.enemyEncircled ?? this.scenario.enemyEncircled;
    this.terrain = buildBattleTerrain(this.scenario.terrainType);

    this.phase = 'deployment'; // deployment | active | victory | defeat
    this.paused = false;
    this.showRadar = false;
    this.useNatoSymbols = false;
    this.selectedDivision = 0; // 0 = All, 1..4 specific division
    this.elapsedSec = 0;
    this.hitstop = 0;
    this.shakeTrauma = 0;

    // Rear Supply Wagon baggage chest for bolt/arrow restocking
    this.supplyWagon = { x: 180, y: 500, stockLeft: 4800 };

    // Zero-GC pooled particle ring buffer (arrows, sparks, mud splashes)
    this.particlePool = Array.from({ length: 160 }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '#f1dfb2', kind: 'spark'
    }));
    this.particleHead = 0;

    this.units = this.spawnInitialForces();
    this.battleLog = [
      `Deployment Phase at ${this.scenario.title}. Drag friendly divisions on the west flank or press Start Battle.`,
      this.enemyEncircled
        ? 'Intelligence confirmed: enemy road line cut! Enemy host suffers -45% encircled starvation penalty & shaken morale.'
        : 'Enemy supply lines remain open. Hold terrain bottlenecks and preserve flank cohesion.'
    ];
    this.aftermath = null;
  }

  spawnInitialForces() {
    const s = this.playerStrength;
    const inf1 = Math.round(s * 0.30);
    const inf2 = Math.round(s * 0.28);
    const cav  = Math.round(s * 0.20);
    const arch = Math.max(20, s - inf1 - inf2 - cav);

    const playerUnits = [
      this.makeUnit({
        id: 'p_1', side: 'player', division: 1, name: '1st Ironwatch Shieldwall',
        type: 'infantry', men: inf1, x: 420, y: 430, facing: 0,
        formation: 'shieldwall', attack: 26, defense: 30, speed: 58, morale: 96, stamina: 100
      }),
      this.makeUnit({
        id: 'p_2', side: 'player', division: 2, name: '2nd Nightfall Breach',
        type: 'heavy_infantry', men: inf2, x: 420, y: 570, facing: 0,
        formation: 'close', attack: 32, defense: 26, speed: 56, morale: 96, stamina: 100
      }),
      this.makeUnit({
        id: 'p_3', side: 'player', division: 3, name: '3rd Ravenshield Lancers',
        type: 'cavalry', men: cav, x: 340, y: 310, facing: 0,
        formation: 'close', attack: 34, defense: 20, speed: 108, morale: 94, stamina: 100
      }),
      this.makeUnit({
        id: 'p_4', side: 'player', division: 4, name: '4th Frostbow Archers',
        type: 'archers', men: arch, x: 290, y: 500, facing: 0,
        formation: 'loose', attack: 24, defense: 12, speed: 62, morale: 92, stamina: 100, ammo: 24, maxAmmo: 24, fireAtWill: true
      })
    ];

    // Enemy host scaled by scenario; supply encirclement applies canon starvation debuff (-45% effectiveness, -35 morale)
    const enemyBase = Math.round(s * (this.scenario.enemyCountScale || 1.6));
    const supplyMult = this.enemyEncircled ? 0.55 : 1.0;
    const startMorale = this.enemyEncircled ? 56 : 84;

    const enemyUnits = [
      this.makeUnit({
        id: 'e_1', side: 'enemy', division: 1, name: 'Enemy Spear Frontline',
        type: 'infantry', policy: 'shield_front', men: Math.round(enemyBase * 0.34), x: 1120, y: 450, facing: Math.PI,
        formation: 'shieldwall', attack: Math.round(16 * supplyMult), defense: Math.round(18 * supplyMult), speed: 48, morale: startMorale, stamina: this.enemyEncircled ? 68 : 95
      }),
      this.makeUnit({
        id: 'e_2', side: 'enemy', division: 2, name: 'Enemy Assault Column',
        type: 'heavy_infantry', policy: 'charger', men: Math.round(enemyBase * 0.28), x: 1120, y: 565, facing: Math.PI,
        formation: 'close', attack: Math.round(19 * supplyMult), defense: Math.round(15 * supplyMult), speed: 50, morale: startMorale, stamina: this.enemyEncircled ? 66 : 95
      }),
      this.makeUnit({
        id: 'e_3', side: 'enemy', division: 3, name: 'Enemy Outrider Flankers',
        type: 'cavalry', policy: 'flanker', men: Math.round(enemyBase * 0.18), x: 1200, y: 290, facing: Math.PI,
        formation: 'close', attack: Math.round(20 * supplyMult), defense: Math.round(13 * supplyMult), speed: 94, morale: startMorale - 4, stamina: this.enemyEncircled ? 62 : 95
      }),
      this.makeUnit({
        id: 'e_4', side: 'enemy', division: 4, name: 'Enemy Crossbow Skirmishers',
        type: 'archers', policy: 'kiter', men: Math.round(enemyBase * 0.20), x: 1260, y: 505, facing: Math.PI,
        formation: 'loose', attack: Math.round(15 * supplyMult), defense: Math.round(9 * supplyMult), speed: 54, morale: startMorale - 6, stamina: this.enemyEncircled ? 65 : 95, ammo: 18, maxAmmo: 18, fireAtWill: true
      })
    ];

    return [...playerUnits, ...enemyUnits];
  }

  makeUnit(cfg) {
    return {
      ...cfg,
      maxMen: cfg.men,
      order: 'hold', // hold | follow | charge | retreat
      targetX: cfg.x,
      targetY: cfg.y,
      routed: false,
      koTimer: 0,
      hitFlash: 0,
      attackCooldown: 0,
      rangedCooldown: 0,
      fireAtWill: cfg.fireAtWill ?? false,
      ammo: cfg.ammo ?? 0,
      maxAmmo: cfg.maxAmmo ?? 0
    };
  }

  startBattle() {
    if (this.phase !== 'deployment') return;
    this.phase = 'active';
    this.paused = false;
    this.battleLog.unshift('War-horns sound! Battle engaged — use 0–4 to pick divisions and F1–F9 for orders.');
  }

  selectDivision(divNum) {
    this.selectedDivision = divNum;
  }

  issueOrder(orderKey) {
    const targets = this.units.filter(u => u.side === 'player' && !u.routed && u.men > 0 && (this.selectedDivision === 0 || u.division === this.selectedDivision));
    if (!targets.length) return null;

    let desc = '';
    for (const u of targets) {
      if (orderKey === 'F1') { u.order = 'hold'; u.targetX = u.x; u.targetY = u.y; desc = 'Hold Position'; }
      else if (orderKey === 'F2') { u.order = 'follow'; desc = 'Follow Commander (Advance Center)'; }
      else if (orderKey === 'F3') { u.order = 'charge'; desc = 'Charge!'; }
      else if (orderKey === 'F4') { u.order = 'retreat'; u.targetX = 180; u.targetY = u.y; desc = 'Tactical Fall Back to Supply Wagon'; }
      else if (orderKey === 'F5') { u.formation = 'shieldwall'; desc = 'Form Shieldwall (+65% Defence)'; }
      else if (orderKey === 'F6') { u.formation = 'loose'; desc = 'Spread to Loose Order (-45% Arrow Damage)'; }
      else if (orderKey === 'F7') { u.formation = 'square'; desc = 'Form Anti-Cavalry Square'; }
      else if (orderKey === 'F8') { u.fireAtWill = true; desc = 'Fire at Will'; }
      else if (orderKey === 'F9') { u.fireAtWill = false; desc = 'Hold Fire (Conserve Bolts)'; }
    }
    const divLabel = this.selectedDivision === 0 ? 'All Divisions' : `Division ${this.selectedDivision}`;
    const line = `${divLabel}: ${desc}`;
    this.battleLog.unshift(line);
    if (this.battleLog.length > 20) this.battleLog.length = 20;
    return line;
  }

  moveSelectedTo(worldX, worldY) {
    const clampedX = Math.max(60, Math.min(BATTLE_W - 60, worldX));
    const clampedY = Math.max(60, Math.min(BATTLE_H - 60, worldY));
    const targets = this.units.filter(u => u.side === 'player' && !u.routed && u.men > 0 && (this.selectedDivision === 0 || u.division === this.selectedDivision));
    targets.forEach((u, idx) => {
      const offsetY = (idx - (targets.length - 1) / 2) * 76;
      const ny = Math.max(60, Math.min(BATTLE_H - 60, clampedY + offsetY));
      if (this.phase === 'deployment') {
        u.x = Math.min(620, clampedX);
        u.y = ny;
        u.targetX = u.x;
        u.targetY = u.y;
      } else {
        u.order = 'hold';
        u.targetX = clampedX;
        u.targetY = ny;
      }
    });
  }

  getTileAt(x, y) {
    const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / TILE_PX)));
    const r = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / TILE_PX)));
    return this.terrain[r * GRID_COLS + c];
  }

  spawnParticle(x, y, vx, vy, color, maxLife = 0.45, kind = 'spark') {
    const p = this.particlePool[this.particleHead];
    this.particleHead = (this.particleHead + 1) % this.particlePool.length;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color = color;
    p.kind = kind;
  }

  /**
   * Deterministic simulation step (clamped dt <= 0.05s, hitstop-aware).
   */
  step(rawDt) {
    const dt = Math.min(0.05, Math.max(0, rawDt));

    // Visual effects always decay in real dt
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.2);
    for (const p of this.particlePool) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) p.active = false;
    }
    for (const u of this.units) {
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);
    }

    if (this.phase !== 'active' || this.paused) return;
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }

    this.elapsedSec += dt;

    // Update each unit
    for (const u of this.units) {
      if (u.men <= 0) continue;
      if (u.routed) {
        const fleeX = u.side === 'player' ? 40 : BATTLE_W - 40;
        const dx = fleeX - u.x;
        u.x += Math.sign(dx) * u.speed * 1.15 * dt;
        u.facing = u.side === 'player' ? Math.PI : 0;
        continue;
      }

      // Rear Supply Wagon automatic arrow/bolt restock within 130 m
      if (u.side === 'player' && u.maxAmmo > 0 && u.ammo < u.maxAmmo && this.supplyWagon.stockLeft > 0) {
        if (Math.hypot(u.x - this.supplyWagon.x, u.y - this.supplyWagon.y) < 130) {
          u.ammo = u.maxAmmo;
          this.supplyWagon.stockLeft = Math.max(0, this.supplyWagon.stockLeft - 400);
          this.battleLog.unshift(`${u.name} restocked arrows at the Rear Supply Wagon.`);
        }
      }

      const enemies = this.units.filter(o => o.side !== u.side && o.men > 0 && !o.routed);
      if (!enemies.length) continue;

      let nearest = enemies[0];
      let nearestDist = Math.hypot(nearest.x - u.x, nearest.y - u.y);
      for (let i = 1; i < enemies.length; i++) {
        const d = Math.hypot(enemies[i].x - u.x, enemies[i].y - u.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = enemies[i];
        }
      }

      // Distinct Enemy Behavior Policies (shield_front, charger, flanker, kiter)
      let goalX = u.targetX;
      let goalY = u.targetY;
      if (u.side === 'enemy') {
        if (u.policy === 'kiter') {
          if (nearestDist < 230) {
            goalX = Math.min(BATTLE_W - 80, u.x + 140);
            goalY = u.y;
          } else if (nearestDist > 380) {
            goalX = nearest.x + 280;
            goalY = nearest.y;
          } else {
            goalX = u.x;
            goalY = u.y;
          }
        } else if (u.policy === 'flanker') {
          const flankY = nearest.y < 500 ? Math.min(860, nearest.y + 180) : Math.max(140, nearest.y - 180);
          goalX = nearestDist > 210 ? nearest.x - 40 : nearest.x;
          goalY = nearestDist > 210 ? flankY : nearest.y;
        } else if (u.policy === 'shield_front') {
          // Hold bridge/center line unless enemy is close
          goalX = this.scenario.terrainType === 'blackfen_bridge' ? 860 : Math.max(660, nearest.x + 20);
          goalY = this.scenario.terrainType === 'blackfen_bridge' ? 480 : nearest.y;
        } else {
          goalX = nearest.x;
          goalY = nearest.y;
        }
      } else {
        // Player orders
        if (u.order === 'charge') {
          goalX = nearest.x;
          goalY = nearest.y;
        } else if (u.order === 'follow') {
          goalX = 790;
          goalY = 480 + (u.division - 2) * 58;
        }
      }

      // Movement respecting terrain (mud slows 0.48×, water/walls steer toward bridge/breach)
      const dx = goalX - u.x;
      const dy = goalY - u.y;
      const dist = Math.hypot(dx, dy);
      const form = FORMATIONS[u.formation] || FORMATIONS.close;
      const curTile = this.getTileAt(u.x, u.y);
      const terrainSpeedMult = curTile === 1 ? 0.48 : curTile === 5 ? 0.78 : 1.0;

      if (dist > 6) {
        const vx = (dx / dist) * u.speed * form.speedMult * terrainSpeedMult;
        const vy = (dy / dist) * u.speed * form.speedMult * terrainSpeedMult;
        const nextX = Math.max(40, Math.min(BATTLE_W - 40, u.x + vx * dt));
        const nextY = Math.max(40, Math.min(BATTLE_H - 40, u.y + vy * dt));
        const nextTile = this.getTileAt(nextX, nextY);
        if (nextTile !== 2 && nextTile !== 4) {
          u.x = nextX;
          u.y = nextY;
          u.facing = Math.atan2(vy, vx);
          u.stamina = Math.max(15, u.stamina - dt * 1.1);
        } else {
          // Steer smoothly toward the bridge / pass / breach center row
          const steerY = this.scenario.terrainType === 'walled_siege'
            ? (u.y < 500 ? 340 : 660)
            : 500;
          u.y += Math.sign(steerY - u.y) * u.speed * 0.7 * dt;
        }
      } else {
        u.facing = Math.atan2(nearest.y - u.y, nearest.x - u.x);
        u.stamina = Math.min(100, u.stamina + dt * 2.5);
      }

      // Ranged Volley
      if (u.rangedCooldown > 0) u.rangedCooldown -= dt;
      if (u.type === 'archers' && u.fireAtWill && u.ammo > 0 && nearestDist <= 420 && nearestDist > 55 && u.rangedCooldown <= 0) {
        u.rangedCooldown = 2.1;
        u.ammo = Math.max(0, u.ammo - 1);
        const targetForm = FORMATIONS[nearest.formation] || FORMATIONS.close;
        const dodge = targetForm.rangedDodge || 0;
        const rawKills = Math.max(1, Math.round((u.men * 0.045 * (u.attack / Math.max(8, nearest.defense))) * (1 - dodge)));
        this.applyCasualties(nearest, rawKills, u.side === 'player');
        for (let k = 0; k < 5; k++) {
          const ang = Math.atan2(nearest.y - u.y, nearest.x - u.x) + (k - 2) * 0.06;
          this.spawnParticle(u.x, u.y, Math.cos(ang) * 320, Math.sin(ang) * 320, '#f3e1b6', 0.42, 'arrow');
        }
      }

      // Melee Engagement
      if (u.attackCooldown > 0) u.attackCooldown -= dt;
      if (nearestDist <= 56 && u.attackCooldown <= 0) {
        u.attackCooldown = 0.85;
        const myForm = FORMATIONS[u.formation] || FORMATIONS.close;
        const enForm = FORMATIONS[nearest.formation] || FORMATIONS.close;
        const staminaMult = 0.65 + 0.35 * (u.stamina / 100);
        const antiCavBonus = (nearest.type === 'cavalry' && myForm.antiCav) ? myForm.antiCav : 1.0;
        const effectiveAtk = u.attack * myForm.chargeMult * staminaMult * antiCavBonus;
        const effectiveDef = Math.max(8, nearest.defense * enForm.defenseMult);
        const kills = Math.max(1, Math.round((u.men * 0.048) * (effectiveAtk / effectiveDef)));
        this.applyCasualties(nearest, kills, u.side === 'player');
        this.hitstop = 0.032;
        this.shakeTrauma = Math.min(0.65, this.shakeTrauma + 0.22);
        const mx = (u.x + nearest.x) * 0.5;
        const my = (u.y + nearest.y) * 0.5;
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2;
          this.spawnParticle(mx, my, Math.cos(a) * 95, Math.sin(a) * 95, '#e8c47a', 0.3, 'spark');
        }
      }
    }

    // Check battle resolution
    const activePlayers = this.units.filter(u => u.side === 'player' && u.men > 0 && !u.routed);
    const activeEnemies = this.units.filter(u => u.side === 'enemy' && u.men > 0 && !u.routed);
    if (activeEnemies.length === 0) {
      this.finishBattle('victory');
    } else if (activePlayers.length === 0) {
      this.finishBattle('defeat');
    }
  }

  applyCasualties(target, kills, byPlayer) {
    target.men = Math.max(0, target.men - kills);
    target.hitFlash = 0.11;
    const lossFrac = kills / Math.max(1, target.maxMen);
    target.morale = Math.max(0, target.morale - lossFrac * 95 - (byPlayer ? 2.4 : 1.4));
    if (target.morale <= 16 && !target.routed && target.men > 0) {
      target.routed = true;
      this.battleLog.unshift(`${target.name} broke formation and routed!`);
    }
  }

  finishBattle(outcome) {
    this.phase = outcome;
    const pRemaining = this.units.filter(u => u.side === 'player').reduce((s, u) => s + u.men, 0);
    const pStart = this.units.filter(u => u.side === 'player').reduce((s, u) => s + u.maxMen, 0);
    const eRemaining = this.units.filter(u => u.side === 'enemy').reduce((s, u) => s + u.men, 0);
    const eStart = this.units.filter(u => u.side === 'enemy').reduce((s, u) => s + u.maxMen, 0);
    const playerLosses = pStart - pRemaining;
    const enemyLosses = eStart - eRemaining;

    this.aftermath = {
      outcome,
      elapsedSec: Math.round(this.elapsedSec),
      playerRemaining: pRemaining,
      playerLosses,
      woundedRecoverable: Math.round(playerLosses * 0.65),
      enemyLosses,
      prisonersTaken: outcome === 'victory' ? Math.round(eRemaining * 0.35 + enemyLosses * 0.15) : 0,
      ransomValueSM: outcome === 'victory' ? Math.round((eRemaining * 0.35 + enemyLosses * 0.15) * 14) : 0
    };
  }

  /**
   * Pure-2D Canvas War-Table Renderer (zero 3D, zero WebGL).
   */
  render(ctx, viewW, viewH) {
    ctx.save();
    const scaleX = viewW / BATTLE_W;
    const scaleY = viewH / BATTLE_H;
    const scale = Math.min(scaleX, scaleY);
    const offX = (viewW - BATTLE_W * scale) * 0.5;
    const offY = (viewH - BATTLE_H * scale) * 0.5;

    ctx.fillStyle = '#0c0f14';
    ctx.fillRect(0, 0, viewW, viewH);

    // Camera trauma shake
    const shake = this.shakeTrauma * this.shakeTrauma * 8;
    const sx = shake > 0.1 ? (Math.sin(this.elapsedSec * 90) * shake) : 0;
    const sy = shake > 0.1 ? (Math.cos(this.elapsedSec * 75) * shake) : 0;

    ctx.translate(offX + sx, offY + sy);
    ctx.scale(scale, scale);

    // 1. Render 40 × 25 terrain tiles
    const tileColors = ['#293129', '#2b261f', '#1c323a', '#6d6658', '#3c3e45', '#1d3224'];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.terrain[r * GRID_COLS + c];
        const x = c * TILE_PX;
        const y = r * TILE_PX;
        ctx.fillStyle = tileColors[t] || tileColors[0];
        ctx.fillRect(x, y, TILE_PX, TILE_PX);

        // Tactical grid lines & texture details
        ctx.strokeStyle = 'rgba(212, 179, 110, 0.06)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, TILE_PX, TILE_PX);

        if (t === 1) { // Deep mud ripple
          ctx.fillStyle = 'rgba(18, 14, 10, 0.35)';
          ctx.fillRect(x + 6, y + 14, 24, 5);
        } else if (t === 3) { // Stone bridge parapet
          ctx.strokeStyle = '#a39982';
          ctx.lineWidth = 2;
          if (r === 10) { ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + TILE_PX, y + 2); ctx.stroke(); }
          if (r === 14) { ctx.beginPath(); ctx.moveTo(x, y + TILE_PX - 2); ctx.lineTo(x + TILE_PX, y + TILE_PX - 2); ctx.stroke(); }
        } else if (t === 4) { // Wall / Cliff battlements
          ctx.fillStyle = '#535863';
          ctx.fillRect(x + 4, y + 4, TILE_PX - 8, TILE_PX - 8);
        } else if (t === 5) { // Forest trees
          ctx.fillStyle = '#2d4b34';
          ctx.beginPath();
          ctx.arc(x + 20, y + 20, 13, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Deployment zone box during deployment
    if (this.phase === 'deployment') {
      ctx.fillStyle = 'rgba(212, 179, 110, 0.08)';
      ctx.strokeStyle = 'rgba(212, 179, 110, 0.48)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.fillRect(80, 120, 560, 760);
      ctx.strokeRect(80, 120, 560, 760);
      ctx.setLineDash([]);
      ctx.fillStyle = '#e7d29d';
      ctx.font = '600 18px Georgia, serif';
      ctx.fillText('BLACK BANNER DEPLOYMENT ZONE (Click to reposition)', 105, 152);
    }

    // 2. Rear Supply Wagon baggage chest
    ctx.save();
    ctx.translate(this.supplyWagon.x, this.supplyWagon.y);
    ctx.fillStyle = '#4e3b25';
    ctx.strokeStyle = '#d4b36e';
    ctx.lineWidth = 2;
    ctx.fillRect(-20, -13, 40, 26);
    ctx.strokeRect(-20, -13, 40, 26);
    ctx.fillStyle = '#f1dfb2';
    ctx.font = '600 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SUPPLY', 0, 4);
    ctx.fillText(`${this.supplyWagon.stockLeft} bolts`, 0, 26);
    ctx.restore();

    // 3. Formation blocks (Heraldic vs 2D NATO military symbols)
    for (const u of this.units) {
      if (u.men <= 0) continue;
      const form = FORMATIONS[u.formation] || FORMATIONS.close;
      const isSelected = u.side === 'player' && (this.selectedDivision === 0 || this.selectedDivision === u.division);

      // Order waypoint dashed line for player units
      if (u.side === 'player' && !u.routed && Math.hypot(u.targetX - u.x, u.targetY - u.y) > 12) {
        ctx.strokeStyle = 'rgba(212, 179, 110, 0.42)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.lineTo(u.targetX, u.targetY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.save();
      ctx.translate(u.x, u.y);

      // Selection halo
      if (isSelected) {
        ctx.strokeStyle = '#f1dfb2';
        ctx.lineWidth = 2;
        ctx.strokeRect(-form.w / 2 - 5, -form.h / 2 - 5, form.w + 10, form.h + 10);
      }

      ctx.save();
      ctx.rotate(u.facing);
      const fillBase = u.hitFlash > 0
        ? '#f5ead2'
        : u.routed
          ? '#4b4c52'
          : u.side === 'player' ? '#1c222e' : '#5c262a';
      const strokeBase = u.side === 'player' ? '#d4b36e' : '#df8c8f';

      ctx.fillStyle = fillBase;
      ctx.strokeStyle = strokeBase;
      ctx.lineWidth = 2.4;
      ctx.fillRect(-form.w / 2, -form.h / 2, form.w, form.h);
      ctx.strokeRect(-form.w / 2, -form.h / 2, form.w, form.h);

      // Directional facing chevron
      ctx.fillStyle = strokeBase;
      ctx.beginPath();
      ctx.moveTo(form.w / 2 + 8, 0);
      ctx.lineTo(form.w / 2 - 1, -6);
      ctx.lineTo(form.w / 2 - 1, 6);
      ctx.closePath();
      ctx.fill();

      // NATO 2D Military Symbol vs Heraldic Emblem inside counter
      ctx.strokeStyle = '#f2ead7';
      ctx.lineWidth = 1.8;
      if (this.useNatoSymbols) {
        if (u.type === 'infantry' || u.type === 'heavy_infantry') {
          ctx.beginPath();
          ctx.moveTo(-form.w / 2 + 4, -form.h / 2 + 3);
          ctx.lineTo(form.w / 2 - 4, form.h / 2 - 3);
          ctx.moveTo(form.w / 2 - 4, -form.h / 2 + 3);
          ctx.lineTo(-form.w / 2 + 4, form.h / 2 - 3);
          ctx.stroke();
        } else if (u.type === 'cavalry') {
          ctx.beginPath();
          ctx.moveTo(-form.w / 2 + 4, form.h / 2 - 3);
          ctx.lineTo(form.w / 2 - 4, -form.h / 2 + 3);
          ctx.stroke();
        } else if (u.type === 'archers') {
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(form.w, form.h) * 0.28, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Heraldic stripes & center sigil
        ctx.fillStyle = strokeBase;
        ctx.fillRect(-4, -form.h / 2 + 3, 8, form.h - 6);
      }
      ctx.restore();

      // Unit count, morale bar, stamina bar
      const barW = 54;
      ctx.fillStyle = '#0c0e12';
      ctx.fillRect(-barW / 2, -form.h / 2 - 14, barW, 5);
      ctx.fillStyle = u.morale > 40 ? '#57b278' : '#d65f5f';
      ctx.fillRect(-barW / 2, -form.h / 2 - 14, barW * (u.morale / 100), 5);

      ctx.fillStyle = '#ece5d5';
      ctx.font = '700 12px monospace';
      ctx.textAlign = 'center';
      const divTag = u.side === 'player' ? `[${u.division}] ` : '';
      ctx.fillText(`${divTag}${u.men}/${u.maxMen}`, 0, form.h / 2 + 16);
      if (u.routed) {
        ctx.fillStyle = '#f29c9c';
        ctx.fillText('ROUTED', 0, -form.h / 2 - 19);
      }
      ctx.restore();
    }

    // 4. Pooled particles (arrows & steel sparks)
    for (const p of this.particlePool) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;
      if (p.kind === 'arrow') {
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        ctx.stroke();
      } else {
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
    }
    ctx.globalAlpha = 1;

    // 5. Backspace Tactical Radar Overlay (Mount & Blade command map)
    if (this.showRadar) {
      const rw = 320;
      const rh = 200;
      const rx = BATTLE_W - rw - 24;
      const ry = 24;
      ctx.fillStyle = 'rgba(13, 16, 22, 0.92)';
      ctx.strokeStyle = '#d4b36e';
      ctx.lineWidth = 2;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.fillStyle = '#d4b36e';
      ctx.font = '700 12px monospace';
      ctx.fillText('TACTICAL RADAR [BACKSPACE]', rx + 10, ry + 18);

      for (const u of this.units) {
        if (u.men <= 0) continue;
        const ux = rx + (u.x / BATTLE_W) * rw;
        const uy = ry + (u.y / BATTLE_H) * rh;
        ctx.fillStyle = u.side === 'player' ? '#ebd294' : '#df6c6f';
        ctx.fillRect(ux - 4, uy - 4, 8, 8);
      }
    }

    ctx.restore();
  }
}
