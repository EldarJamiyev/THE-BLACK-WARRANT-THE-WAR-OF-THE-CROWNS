/**
 * Module 3 & Stage 1: Discrete Atomic Tick Simulation Core & Immutable Command Queue
 * Visual rendering (60 FPS) is strictly decoupled from simulation logic.
 * Every player action pushes an immutable Command Object resolved cleanly on tick boundaries.
 * Supports:
 *   - Hourly Pulse (24 ticks/day, 4 six-hour watches)
 *   - Daily Midnight Pulse (00:00)
 *   - Weekly Pulse
 *   - Monthly & Yearly Pulses
 */

import { CANON_ANCHORS, CANON_SETTLEMENTS, SEVEN_ELECTORS, POLITIES, CANON_CHARACTERS } from './canon-data.js';
import { createSeededRng } from './world-scale-manifest.js';
import { ProvinceGraph } from './province-graph.js';
import {
  createInitialLogisticsState,
  orderBlackBannerMuster,
  computeMarchSpeedKmDay,
  tickLogisticsHourly,
  tickLogisticsDaily,
  switchOutfit,
  repairEquipment
} from './logistics.js';
import {
  createInitialEconomyState,
  queueBuilding,
  orderGrainImport,
  tickEconomyDaily,
  tickEconomyMonthly
} from './economy.js';
import {
  createInitialAutonomousParties,
  tickPartiesHourly,
  tickDailyFactionAI,
  tickUtilityAIWeekly,
  interceptCourierParty
} from './ai-director.js';
import {
  createInitialDynastyState,
  conductMaritalScene,
  draftMarriageContract,
  hostRoyalWeddingEvent,
  setMunicipalOrdinance
} from './dynasty-romance.js';
import { MASTERY_MATRIX_1000 } from './skill-matrix.js';

export const WATCH_NAMES = ['Nightwatch', 'Dawn Watch', 'Midday Watch', 'Dusk Watch'];

export class GameSimulation {
  constructor(options = {}) {
    this.seed = options.seed || 8420914;
    this.rng = createSeededRng(this.seed);
    this.graph = options.graph || new ProvinceGraph();
    this.commandQueue = [];
    this.listeners = new Set();

    this.state = this.createInitialState(options);
  }

  createInitialState(options = {}) {
    const startCharId = options.startCharacterId || 'eldar_garamov';
    const toneMode = options.toneMode || 'canon_grounded'; // canon_grounded | unscripted_court | total_sandbox
    const startChar = CANON_CHARACTERS.find(c => c.id === startCharId) || CANON_CHARACTERS[0];
    const startNode = this.graph.getNode(startChar.locationId) || this.graph.getNode('blackthorne_keep');

    const logistics = createInitialLogisticsState();
    logistics.playerParty.locationId = startNode.id;
    logistics.playerParty.x = startNode.x;
    logistics.playerParty.y = startNode.y;

    const economy = createInitialEconomyState();
    const parties = createInitialAutonomousParties(this.graph);

    return {
      meta: {
        version: '1.0.0',
        seed: this.seed,
        toneMode,
        playerCharacterId: startChar.id,
        playerPolityId: startChar.polityId,
        totalHoursElapsed: 0,
        totalDaysElapsed: 0,
        paused: true,
        speed: 1 // 1, 2, 3
      },
      clock: { ...CANON_ANCHORS.openingDate },
      weather: {
        season: 'Late Autumn',
        isWinter: false,
        northSnowFront: 0.42, // 0..1 intensity
        activeAlert: 'Early frosts forming on Night\'s Crown (5,460 m). Frostgate Pass remains open.'
      },
      logistics,
      economy,
      parties,
      politics: {
        electors: SEVEN_ELECTORS.map(e => ({ ...e })),
        domainPermits: [], // polity IDs granted temporary lawful entry
        activeTreaties: [
          { id: 'garamov_compact', name: 'Ancient Garamov Compact', partner: 'Garam Empire', status: 'Active & Binding' },
          { id: 'continental_compact', name: 'Continental Compact of Crowns', partner: 'High Throne of Valedorn', status: 'Active (Disputed Succession)' }
        ],
        highCourtCases: [
          {
            id: 'case_salt_toll',
            title: 'Frostgate Exchange Yard Salt Weighbridge Dispute',
            summary: 'Ordel river factors allege Frostgate customs over-assessed 40 tonnes of rock salt; Wardens cite the Great Survey tariff roll.',
            resolved: false,
            choices: [
              { id: 'uphold_register', label: 'Uphold Great Survey Register (+6 Legality, +450 SM)', legality: 6, honour: 2, dread: 0, mercy: -2, treasury: 450 },
              { id: 'rebate_merchants', label: 'Grant Fair Rebate (+5 Mercy, +8 Trade Trust, -300 SM)', legality: 2, honour: 4, dread: -2, mercy: 5, treasury: -300 }
            ]
          },
          {
            id: 'case_widows_smugglers',
            title: "Smugglers Caught Near Condemned Widow's Notch",
            summary: 'Warden patrols seized four pack-mules carrying contraband iron and unsealed southern letters along the condemned 19 km track.',
            resolved: false,
            choices: [
              { id: 'strict_seizure', label: 'Enforce Strict Frontier Seizure (+8 Legality, +6 Dread, +600 SM)', legality: 8, honour: 0, dread: 6, mercy: -6, treasury: 600 },
              { id: 'interrogate_parole', label: 'Confiscate Letters & Parole Drivers (+4 Honour, +1 Intel Hook)', legality: 4, honour: 4, dread: -2, mercy: 4, treasury: 150 }
            ]
          }
        ],
        ordinances: {
          regulatedDistricts: 'regulated', // regulated | prohibition
          frontierStrictness: 'strict_compact' // strict_compact | open_trade_yard
        },
        regencyWritActive: true,
        aliyaBond: 86,
        successionOrder: ['Eligible Descendants', 'Serella Garamov', 'Cassian Garamov', 'High Court-Confirmed Dynast']
      },
      dynasty: createInitialDynastyState(),
      morality: {
        honour: 42,    // -100..+100
        legality: 56,  // -100..+100
        dread: 18,     // -100..+100
        mercy: 22,     // -100..+100
        stress: 12     // 0..100
      },
      skills: {
        // 10 Disciplines × 10 Branches × 10 Ranks = 1,000-node Mastery Matrix
        skillPoints: 6,
        unlockedNodes: ['black_banner__oath_cohesion__r1', 'compact_law__closed_frontier__r1', 'personal_arms__nightfall_blade__r1'],
        disciplines: [
          { id: 'black_banner', name: 'Black Banner Doctrine', rank: 42, max: 100, xp: 420 },
          { id: 'tactical_cmd', name: 'Tactical Command', rank: 38, max: 100, xp: 380 },
          { id: 'logistics', name: 'Campaign Logistics', rank: 34, max: 100, xp: 340 },
          { id: 'stewardship', name: 'Stewardship & Minting', rank: 31, max: 100, xp: 310 },
          { id: 'compact_law', name: 'Compact & High Law', rank: 46, max: 100, xp: 460 },
          { id: 'diplomacy', name: 'High Throne Diplomacy', rank: 28, max: 100, xp: 280 },
          { id: 'espionage', name: 'Espionage & Ciphers', rank: 22, max: 100, xp: 220 },
          { id: 'archive', name: 'Archive Scholarship', rank: 36, max: 100, xp: 360 },
          { id: 'medicine', name: 'Field Medicine', rank: 25, max: 100, xp: 250 },
          { id: 'personal_arms', name: 'Personal Arms (Nightfall)', rank: 54, max: 100, xp: 540 }
        ],
        earnedTraits: [
          { id: 'keeper_of_compact', name: 'Keeper of the Compact', rank: 'II', effect: '+10 Legal Standing in parleys' },
          { id: 'winter_disciplined', name: 'Winter-Hardened Sovereign', rank: 'II', effect: '-15% Alpine march fatigue' },
          { id: 'honour_without_vanity', name: 'Honour Without Vanity', rank: 'III', effect: '+8 Black Banner morale' }
        ]
      },
      roguery: {
        spyNetworks: [
          { targetId: 'valedorn_city', name: 'Valedorn Royal Archives Ring', strength: 34, active: true },
          { targetId: 'blackfen', name: 'Blackfen Causeway Watchers', strength: 22, active: false },
          { targetId: 'hollow_crown_citadel', name: 'Eastern Wastes Scouts', strength: 15, active: false }
        ],
        hooks: [
          { id: 'hook_cassian', target: 'Cassian Garamov', strength: 'Weak', detail: 'Unlogged correspondence with Veiled Court intermediaries.' }
        ]
      },
      quests: [
        { id: 'q_opening_couriers', title: 'Await Corroborated News from Valedorn', status: 'active', summary: 'King Aldric III is reported dead. Hold Blackthorne Keep until physical couriers reach Frostgate Outer Hall—never march on rumour alone.' },
        { id: 'q_winter_granaries', title: 'Secure Winter Grain Beyond 1,900 Tonnes', status: 'active', summary: 'Domain valleys endure 7–8 months of snow. Maintain grain imports from Goldmere via Frostgate Exchange Yard.' },
        { id: 'q_elector_majority', title: 'Weigh the Lion Crown (4 of 7 Electors)', status: 'active', summary: 'Four of Seven Elector votes confer formal Recognition—or use your leverage to enforce the Continental Compact from the mountains.' }
      ],
      alerts: [],
      chronicleLog: [
        {
          day: 1,
          watch: 'Dawn Watch',
          category: 'Canon Opening',
          text: 'Day 1 at Blackthorne Keep. News of King Aldric III\'s death travels north by courier; the 565.0 km Garamov frontier stands closed under the ancient Compact.'
        }
      ],
      tutorialStep: 0, // 0, 1, 2, or -1 (dismissed)
      npcMemories: {},
      resolvedTopics: {}
    };
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(eventType, payload) {
    for (const fn of this.listeners) fn(eventType, payload, this.state);
  }

  enqueueCommand(cmd) {
    this.commandQueue.push({ ...cmd, queuedAt: this.state.meta.totalHoursElapsed });
    // Immediate resolution when paused so UI orders feel instant and crisp
    if (this.state.meta.paused) {
      this.flushCommandQueue();
    }
  }

  flushCommandQueue() {
    while (this.commandQueue.length > 0) {
      const cmd = this.commandQueue.shift();
      this.executeCommand(cmd);
    }
  }

  logChronicle(category, text) {
    const watch = WATCH_NAMES[Math.floor(this.state.clock.hour / 6) % 4];
    this.state.chronicleLog.unshift({
      day: this.state.meta.totalDaysElapsed + 1,
      watch,
      category,
      text
    });
    if (this.state.chronicleLog.length > 140) {
      this.state.chronicleLog.length = 140;
    }
  }

  executeCommand(cmd) {
    const s = this.state;
    let feedback = null;

    switch (cmd.type) {
      case 'MARCH_TO': {
        const current = s.logistics.playerParty.locationId || 'blackthorne_keep';
        const plan = this.graph.findPath(current, cmd.targetNodeId, {
          polityId: s.meta.playerPolityId,
          hasDomainPermit: true,
          isWinter: s.weather.isWinter
        });
        if (plan && plan.path.length > 1) {
          s.logistics.playerParty.route = plan.path;
          s.logistics.playerParty.routeIndex = 0;
          s.logistics.playerParty.edgeProgressKm = 0;
          s.logistics.playerParty.targetNodeId = cmd.targetNodeId;
          s.logistics.playerParty.isEncamped = false;
          const dest = this.graph.getNode(cmd.targetNodeId);
          feedback = `March ordered to ${dest.name} (${plan.totalKm} km along ${plan.path.length - 1} road leg${plan.path.length > 2 ? 's' : ''}).`;
          this.logChronicle('March', feedback);
        } else if (current === cmd.targetNodeId) {
          feedback = `Eldar's company is already stationed at ${this.graph.getNode(current)?.name}.`;
        } else {
          feedback = 'No lawful open route available to that destination.';
        }
        break;
      }

      case 'MUSTER_BANNER': {
        const res = orderBlackBannerMuster(s.logistics, cmd.tier);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Black Banner', res.message);
          this.awardSkillXp('black_banner', 12);
        }
        break;
      }

      case 'CALL_RESERVISTS': {
        const target = Math.max(0, Math.min(s.logistics.domainForces.reservistsMax, cmd.count));
        s.logistics.domainForces.reservistsCalled = target;
        feedback = target > 0
          ? `Domain emergency reservists mobilized: ${target.toLocaleString()} militia (economic disruption begins after 30 days).`
          : 'Domain emergency reservists dismissed back to farms and mines.';
        this.logChronicle('Domain Defence', feedback);
        break;
      }

      case 'SWITCH_OUTFIT': {
        const res = switchOutfit(s.logistics, cmd.outfitId);
        feedback = res.message;
        break;
      }

      case 'REPAIR_EQUIPMENT': {
        const res = repairEquipment(s.logistics, s.economy);
        feedback = res.message;
        if (res.ok) this.logChronicle('Armoury', res.message);
        break;
      }

      case 'QUEUE_BUILDING': {
        const res = queueBuilding(s.economy, cmd.buildingId);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Construction', res.message);
          this.awardSkillXp('stewardship', 14);
        }
        break;
      }

      case 'IMPORT_GRAIN': {
        const res = orderGrainImport(s.economy, cmd.tonnes || 350);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Granary', res.message);
          this.awardSkillXp('logistics', 10);
        }
        break;
      }

      case 'SET_TAX_RATE': {
        s.economy.taxRatePct = Math.max(6, Math.min(16, Number(cmd.rate) || 10));
        feedback = `Domain hearth & land assessment set to ${s.economy.taxRatePct}%.`;
        break;
      }

      case 'TOGGLE_DELEGATION': {
        if (cmd.key === 'aliyaAutoGrain') {
          s.economy.delegations.aliyaAutoGrain = !s.economy.delegations.aliyaAutoGrain;
          feedback = `Grand Duchess Aliya auto-grain contracts ${s.economy.delegations.aliyaAutoGrain ? 'enabled' : 'paused'}.`;
        } else if (cmd.key === 'cedricAutoPatrol') {
          s.economy.delegations.cedricAutoPatrol = !s.economy.delegations.cedricAutoPatrol;
          feedback = `Cedric Ravenshield auto-frontier patrols ${s.economy.delegations.cedricAutoPatrol ? 'enabled' : 'paused'}.`;
        }
        break;
      }

      case 'TOGGLE_DOMAIN_PERMIT': {
        const idx = s.politics.domainPermits.indexOf(cmd.polityId);
        const pol = POLITIES.find(p => p.id === cmd.polityId);
        if (idx >= 0) {
          s.politics.domainPermits.splice(idx, 1);
          feedback = `Revoked Closed-Frontier entry permit for ${pol?.name || cmd.polityId}.`;
        } else {
          s.politics.domainPermits.push(cmd.polityId);
          feedback = `Issued signed Entry Warrant for ${pol?.name || cmd.polityId} at Frostgate Pass.`;
        }
        this.logChronicle('Compact Law', feedback);
        this.awardSkillXp('compact_law', 10);
        break;
      }

      case 'COURT_ELECTOR': {
        const elector = s.politics.electors.find(e => e.id === cmd.electorId);
        if (elector) {
          const costSM = 1200;
          if (s.economy.treasurySM < costSM) {
            feedback = `Dispatching a formal Electoral Embassy requires ${costSM.toLocaleString()} SM.`;
            break;
          }
          s.economy.treasurySM -= costSM;
          const regaliaBonus = s.logistics.equipment.activeOutfit === 'court_regalia' ? 6 : 0;
          const gain = 10 + regaliaBonus;
          elector.eldarSupport = Math.min(100, elector.eldarSupport + gain);
          if (elector.eldarSupport >= 70) {
            elector.leaning = 'eldar_garamov';
          }
          this.awardSkillXp('diplomacy', 16);
          feedback = `Embassy dispatched to ${elector.name} (+${gain} Support${regaliaBonus ? ', incl. Court Regalia bonus' : ''}).`;
          this.logChronicle('High Throne', feedback);
        }
        break;
      }

      case 'RESOLVE_COURT_CASE': {
        const kase = s.politics.highCourtCases.find(c => c.id === cmd.caseId);
        if (kase && !kase.resolved) {
          const ch = kase.choices.find(x => x.id === cmd.choiceId);
          if (ch) {
            kase.resolved = true;
            kase.ruling = ch.label;
            s.morality.legality = Math.max(-100, Math.min(100, s.morality.legality + (ch.legality || 0)));
            s.morality.honour = Math.max(-100, Math.min(100, s.morality.honour + (ch.honour || 0)));
            s.morality.dread = Math.max(-100, Math.min(100, s.morality.dread + (ch.dread || 0)));
            s.morality.mercy = Math.max(-100, Math.min(100, s.morality.mercy + (ch.mercy || 0)));
            s.economy.treasurySM = Math.max(0, s.economy.treasurySM + (ch.treasury || 0));
            this.awardSkillXp('compact_law', 18);
            feedback = `High Court ruling sealed on "${kase.title}".`;
            this.logChronicle('High Court', `${kase.title}: ${ch.label}`);
          }
        }
        break;
      }

      case 'SPY_OPERATION': {
        const net = s.roguery.spyNetworks.find(n => n.targetId === cmd.targetId);
        if (net) {
          const costSM = 800;
          if (s.economy.treasurySM < costSM) {
            feedback = `Funding cipher agents requires ${costSM} SM.`;
            break;
          }
          s.economy.treasurySM -= costSM;
          net.active = true;
          net.strength = Math.min(100, net.strength + 18);
          s.morality.dread = Math.min(100, s.morality.dread + 4);
          this.awardSkillXp('espionage', 16);
          feedback = `Intelligence network expanded in ${net.name} (Strength: ${net.strength}%).`;
          this.logChronicle('Intelligence', feedback);
        }
        break;
      }

      case 'FREE_TEXT_DECREE': {
        feedback = this.parseAndExecuteDecree(cmd.text || '');
        break;
      }

      case 'INTERCEPT_COURIER': {
        const doc = interceptCourierParty(s, cmd.partyId);
        if (doc) {
          s.morality.legality = Math.max(-100, s.morality.legality - 3);
          s.morality.dread = Math.min(100, s.morality.dread + 4);
          this.awardSkillXp('espionage', 14);
          feedback = `Odran Voss intercepted ${doc.partyName}.`;
          this.logChronicle('Intelligence', `${feedback} "${doc.summary}"`);
        }
        break;
      }

      case 'MAKE_CAMP': {
        s.logistics.playerParty.isEncamped = !s.logistics.playerParty.isEncamped;
        if (s.logistics.playerParty.isEncamped) {
          s.logistics.playerParty.route = [];
          s.morality.stress = Math.max(0, s.morality.stress - 8);
          feedback = 'Camp pitched. Men rest, horses graze, and campaign stress eased (-8 Stress).';
        } else {
          feedback = 'Camp struck. The Black Banner stands ready to march.';
        }
        this.logChronicle('Camp', feedback);
        break;
      }

      case 'VISIT_ROSE_GARDEN': {
        const res = conductMaritalScene(s, cmd.kind || 'rose_garden');
        feedback = res.message;
        if (res.ok) this.logChronicle('House Garamov', feedback);
        break;
      }

      case 'DRAFT_MARRIAGE_CONTRACT': {
        const res = draftMarriageContract(s, cmd.candidateId, cmd.terms || {});
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Dynastic Contract', feedback);
          this.awardSkillXp('diplomacy', 16);
        }
        break;
      }

      case 'HOST_ROYAL_WEDDING': {
        const res = hostRoyalWeddingEvent(s, cmd.tier || 'standard');
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Royal Wedding', feedback);
          this.awardSkillXp('diplomacy', 22);
        }
        break;
      }

      case 'SET_ORDINANCE': {
        const res = setMunicipalOrdinance(s, cmd.policy);
        feedback = res.message;
        if (res.ok) this.logChronicle('Municipal Law', feedback);
        break;
      }

      case 'UNLOCK_SKILL_NODE': {
        const node = MASTERY_MATRIX_1000.find(n => n.id === cmd.nodeId);
        if (!node) {
          feedback = 'Unknown Mastery Matrix node.';
          break;
        }
        if (!Array.isArray(s.skills.unlockedNodes)) s.skills.unlockedNodes = [];
        if (s.skills.unlockedNodes.includes(node.id)) {
          feedback = `${node.title} is already mastered.`;
          break;
        }
        if ((s.skills.skillPoints || 0) <= 0) {
          feedback = 'Earn more Mastery Points through campaign deeds, parleys, and battles.';
          break;
        }
        s.skills.skillPoints -= 1;
        s.skills.unlockedNodes.push(node.id);
        this.awardSkillXp(node.disciplineId, 15);
        feedback = `Mastered ${node.title} (${node.effectLabel}).`;
        this.logChronicle('Mastery Matrix', feedback);
        break;
      }
    }

    if (feedback) {
      this.emit('feedback', { message: feedback, cmd });
    }
    this.emit('stateChanged', this.state);
  }

  /**
   * Offline Free-Text Intent & Decree Parser (Module 5.3):
   * Parses natural-language orders from the player directly onto live simulation state.
   */
  parseAndExecuteDecree(raw) {
    const text = String(raw || '').trim();
    const low = text.toLowerCase();
    if (!text) return 'Enter a sovereign decree or field order.';

    if (low.includes('muster') || low.includes('banner') || low.includes('mobilize')) {
      const tier = low.includes('800') || low.includes('full') || low.includes('7d') ? '7d'
        : low.includes('650') || low.includes('72') ? '72h' : '24h';
      const res = orderBlackBannerMuster(this.state.logistics, tier);
      this.logChronicle('Sovereign Decree', `"${text}" — ${res.message}`);
      return res.message;
    }
    if (low.includes('grain') || low.includes('food') || low.includes('goldmere')) {
      const res = orderGrainImport(this.state.economy, 400);
      this.logChronicle('Sovereign Decree', `"${text}" — ${res.message}`);
      return res.message;
    }
    if (low.includes('seal') || low.includes('close') || low.includes('border') || low.includes('frontier')) {
      this.state.politics.domainPermits = [];
      this.state.morality.legality = Math.min(100, this.state.morality.legality + 4);
      const msg = 'All external entry warrants suspended; the 565.0 km frontier stands strictly sealed under the Compact.';
      this.logChronicle('Sovereign Decree', `"${text}" — ${msg}`);
      return msg;
    }
    // Check if decree names any canonical settlement to march toward
    for (const st of CANON_SETTLEMENTS) {
      if (low.includes(st.name.toLowerCase().split(' ')[0])) {
        this.executeCommand({ type: 'MARCH_TO', targetNodeId: st.id });
        return `Decree executed: marching toward ${st.name}.`;
      }
    }
    // Generic recorded decree
    this.state.morality.legality = Math.min(100, this.state.morality.legality + 2);
    const msg = `Recorded in Blackthorne Chancery: "${text}" (+2 Compact Legality).`;
    this.logChronicle('Sovereign Decree', msg);
    return msg;
  }

  awardSkillXp(disciplineId, amount) {
    const d = this.state.skills.disciplines.find(x => x.id === disciplineId);
    if (!d) return;
    d.xp += amount;
    d.rank = Math.min(d.max, Math.floor(d.xp / 10));
  }

  /**
   * Advance the simulation by exactly 1 discrete hour (1 atomic tick).
   */
  stepHour() {
    this.flushCommandQueue();
    const s = this.state;

    // 1. Advance clock
    s.meta.totalHoursElapsed++;
    s.clock.hour++;
    let newDay = false;
    let newMonth = false;
    if (s.clock.hour >= 24) {
      s.clock.hour = 0;
      s.clock.day++;
      s.meta.totalDaysElapsed++;
      newDay = true;
      if (s.clock.day > 30) {
        s.clock.day = 1;
        s.clock.month++;
        newMonth = true;
        if (s.clock.month > 12) {
          s.clock.month = 1;
          s.clock.year++;
        }
      }
    }

    // 2. Player party overland travel step
    this.stepPlayerMovementHourly();

    // 3. Logistics hourly pulse (muster countdown & fatigue)
    const logEvents = tickLogisticsHourly(s.logistics);
    for (const ev of logEvents) this.logChronicle('Logistics', ev);

    // 4. Autonomous AI parties & physical couriers hourly pulse
    const partyNotes = tickPartiesHourly(s.parties, this.graph, s.weather.isWinter, s);
    for (const note of partyNotes) {
      s.alerts.unshift({ ...note, id: `${note.id || 'alert'}_${s.meta.totalHoursElapsed}`, read: false });
      if (s.alerts.length > 24) s.alerts.length = 24;
      this.logChronicle(note.kind === 'courier' ? 'Courier Dispatch' : 'Frontier Alert', note.title);
      if (note.id === 'great_gathering_summons') {
        const q = s.quests.find(x => x.id === 'q_opening_couriers');
        if (q) q.status = 'completed';
      }
      this.emit('alert', note);
    }

    // 5. Daily Midnight Pulse (00:00)
    if (newDay) {
      this.updateSeasonAndWeather();
      const loc = this.graph.getNode(s.logistics.playerParty.locationId);
      const isMountain = loc ? ['mountain_keep', 'mountain_pass', 'glacier_peak', 'cliff_pass'].includes(loc.terrain) : true;
      const logDaily = tickLogisticsDaily(s.logistics, s.economy, s.weather.isWinter, isMountain);
      for (const ev of logDaily.events) this.logChronicle('Supply', ev);

      const ecoEvents = tickEconomyDaily(s.economy, s.logistics, s.weather.isWinter, this.rng);
      for (const ev of ecoEvents) this.logChronicle('Economy', ev);

      const factionEvents = tickDailyFactionAI(s, this.graph, this.rng);
      for (const ev of factionEvents) this.logChronicle('Geopolitics', ev);

      // 6. Weekly Pulse
      if (s.meta.totalDaysElapsed % 7 === 0) {
        const aiEvents = tickUtilityAIWeekly(s, this.graph, this.rng);
        for (const ev of aiEvents) this.logChronicle('Intelligence', ev);
      }

      // 7. Monthly Pulse
      if (newMonth) {
        const ledgerMsg = tickEconomyMonthly(s.economy, s.logistics);
        this.logChronicle('Treasury', ledgerMsg);
      }
    }

    this.emit('tick', s);
  }

  stepPlayerMovementHourly() {
    const pp = this.state.logistics.playerParty;
    if (!pp.route || pp.route.length < 2 || pp.routeIndex >= pp.route.length - 1) return;

    const fromId = pp.route[pp.routeIndex];
    const toId = pp.route[pp.routeIndex + 1];
    const fromNode = this.graph.getNode(fromId);
    const toNode = this.graph.getNode(toId);
    const edge = this.graph.getNeighbors(fromId).find(e => e.target === toId);
    if (!fromNode || !toNode || !edge) return;

    const isMountain = ['mountain_keep', 'mountain_pass', 'glacier_peak', 'cliff_pass'].includes(toNode.terrain);
    const kmPerDay = computeMarchSpeedKmDay(this.state.logistics, this.state.weather.isWinter, isMountain);
    pp.edgeProgressKm += kmPerDay / 24;

    if (pp.edgeProgressKm >= edge.distanceKm) {
      pp.routeIndex++;
      pp.edgeProgressKm = 0;
      pp.locationId = toId;
      pp.x = toNode.x;
      pp.y = toNode.y;
      this.awardSkillXp('logistics', 4);
      if (pp.routeIndex >= pp.route.length - 1) {
        pp.route = [];
        pp.targetNodeId = null;
        this.logChronicle('Arrival', `Grand Duke Eldar's company arrived at ${toNode.name}.`);
        this.emit('arrived', toNode);
      }
    } else {
      const t = Math.min(1, pp.edgeProgressKm / Math.max(1, edge.distanceKm));
      pp.x = fromNode.x + (toNode.x - fromNode.x) * t;
      pp.y = fromNode.y + (toNode.y - fromNode.y) * t;
    }
  }

  updateSeasonAndWeather() {
    const m = this.state.clock.month;
    const w = this.state.weather;
    // Domain upper valleys endure 7–8 month winters (Months 10, 11, 12, 1, 2, 3, 4)
    w.isWinter = m >= 10 || m <= 4;
    if (m >= 10 || m <= 2) {
      w.season = 'Deep Winter';
      w.northSnowFront = Math.min(1, 0.72 + this.rng() * 0.25);
      w.activeAlert = 'Heavy blizzards across Night\'s Crown & Garam passes (0.45× march speed).';
    } else if (m <= 4) {
      w.season = 'Late Winter';
      w.northSnowFront = 0.52 + this.rng() * 0.2;
      w.activeAlert = 'Icebreak mud on Blackfen Causeway; Frostgate snow crews clearing Rimegate Road.';
    } else if (m <= 7) {
      w.season = 'High Summer';
      w.northSnowFront = 0.12 + this.rng() * 0.1;
      w.activeAlert = 'Open-season roads (100–150 carts/day). Peak grain convoy window from Goldmere.';
    } else {
      w.season = 'Late Autumn';
      w.northSnowFront = 0.35 + this.rng() * 0.18;
      w.activeAlert = 'Early frosts on upper passes. Stockpile winter grain & fodder before Month 10.';
    }
  }

  getFormattedDate() {
    const { hour } = this.state.clock;
    const totalDay = (this.state.meta.totalDaysElapsed || 0) + 1;
    const campaignYear = Math.floor((totalDay - 1) / 360) + 1;
    const dayInYear = ((totalDay - 1) % 360) + 1;
    const watch = WATCH_NAMES[Math.floor(hour / 6) % 4];
    const season = this.state.weather?.season || 'Late Autumn';
    const hh = String(hour).padStart(2, '0');
    if (campaignYear === 1) {
      return `Campaign Day ${dayInYear} · ${season} · ${hh}:00 (${watch})`;
    }
    return `Campaign Year ${campaignYear} · Day ${dayInYear} · ${season} · ${hh}:00 (${watch})`;
  }

  getPublicEpithet() {
    const { honour, legality, dread, mercy } = this.state.morality;
    if (dread >= 55 && mercy < 0) return 'The Iron Warrant';
    if (legality >= 60 && honour >= 50) return 'Sovereign of the Compact';
    if (honour >= 65 && mercy >= 35) return 'The Unbent Shield';
    if (dread >= 40) return 'Warden of the Black Pass';
    return 'The Black Warrant';
  }

  getElectorSupportCount() {
    return this.state.politics.electors.filter(e => e.leaning === 'eldar_garamov').length;
  }

  exportSnapshot() {
    return JSON.stringify(this.state);
  }

  importSnapshot(jsonStr) {
    const parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    if (!parsed || !parsed.meta || !parsed.logistics || !parsed.economy) {
      throw new Error('Invalid Black Warrant save archive.');
    }
    this.state = parsed;
    this.emit('stateChanged', this.state);
  }
}
