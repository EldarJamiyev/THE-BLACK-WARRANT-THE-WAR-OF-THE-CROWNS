import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { evaluatePeaceSettlement } from '../game/territorial-engine.js';
import { selectPoliticalSituation } from '../game/selectors/world-intelligence.js';
import { renderPeaceConferenceModalHTML } from '../game/ui-modals.js';

test('Phase 4: Demand Feudal Vassalage enforces >= +65% warscore gate and ratifies real vassalage across selectors & save round-trip', () => {
  const sim = new GameSimulation();
  const s = sim.state;

  const warRes = sim.declareWar('valedorn', 'border_claim', ['blackfen']);
  assert.equal(warRes.ok, true);
  const war = s.livingRealm.activeWars.find(w => w.id === warRes.war.id);
  assert.ok(war);

  // At low warscore (0%), demanding feudal vassalage must be rejected by evaluation
  const lowEval = evaluatePeaceSettlement(s, war.id, {
    proposerPolityId: 'garamov_domain',
    peaceType: 'negotiated',
    demandVassalage: true
  });
  assert.equal(lowEval.ok, true);
  assert.equal(lowEval.demandVassalage, true);
  assert.equal(lowEval.willAccept, false);
  assert.match(lowEval.summary, /65%/);

  // Peace Conference modal must render the Demand Feudal Vassalage toggle
  const html = renderPeaceConferenceModalHTML(sim, war.id, { peaceType: 'negotiated', demandVassalage: true });
  assert.match(html, /btn-toggle-peace-vassalage/);
  assert.match(html, /Demand Feudal Vassalage/);

  // Ratify with decisive victory + forceAccept -> Valedorn becomes vassal of Garamov Domain
  war.warScore = 88;
  const peaceRes = sim.proposePeaceSettlement(war.id, {
    peaceType: 'negotiated',
    demandVassalage: true,
    releaseCaptives: true,
    forceAccept: true
  });
  assert.equal(peaceRes.ok, true);

  const valPol = selectPoliticalSituation(sim).polities.find(p => p.id === 'valedorn');
  assert.equal(valPol.liegePolityId, 'garamov_domain');

  // Verify persistence across snapshot save/load round-trip
  const snap = sim.exportSnapshot();
  const sim2 = new GameSimulation();
  sim2.importSnapshot(snap);
  assert.equal(selectPoliticalSituation(sim2).polities.find(p => p.id === 'valedorn').liegePolityId, 'garamov_domain');
});

test('Phase 4: Reaffirming House Garamov Regency Writ and sponsoring a foreign claimant mutate political ledger cleanly with cooldown & cost', () => {
  const sim = new GameSimulation();
  const s = sim.state;
  const domBefore = s.livingRealm.polityPolitics.garamov_domain.legitimacy;

  const reg1 = sim.applySuccessionOrVassalage('garamov_domain', {
    heirId: 'aliya_jamiyeva',
    reaffirmRegency: true
  });
  assert.equal(reg1.ok, true);
  assert.ok(s.livingRealm.polityPolitics.garamov_domain.legitimacy > domBefore);
  assert.equal(s.livingRealm.polityPolitics.garamov_domain.heirId, 'aliya_jamiyeva');

  // Immediate repeat must be blocked by 30-day cooldown
  const reg2 = sim.applySuccessionOrVassalage('garamov_domain', {
    heirId: 'aliya_jamiyeva',
    reaffirmRegency: true
  });
  assert.equal(reg2.ok, false);
  assert.match(reg2.message, /30d|available in/i);

  // Sponsoring a claimant in Valedorn deducts 600 SM and updates ruler in selector
  const treasuryBefore = s.economy.treasurySM;
  const sponsor = sim.applySuccessionOrVassalage('valedorn', {
    rulerId: 'edric_aldricson',
    rulerName: 'Prince Edric Aldricson',
    sponsorCostSM: 600,
    reason: 'Garamov-Brokered Lawful Succession Settlement'
  });
  assert.equal(sponsor.ok, true);
  assert.equal(s.economy.treasurySM, treasuryBefore - 600);
  const valAfter = selectPoliticalSituation(sim).polities.find(p => p.id === 'valedorn');
  assert.equal(valAfter.rulerId, 'edric_aldricson');
  assert.equal(valAfter.rulerName, 'Prince Edric Aldricson');
});
