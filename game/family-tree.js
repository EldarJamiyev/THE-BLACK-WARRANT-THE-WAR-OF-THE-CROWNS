/**
 * Dedicated Pure-2D ES6 Module: Interactive Family Tree, Succession Line,
 * Marriage Pacts & Claim Legitimacy Computation
 *
 * Strictly obeys AGENTS.md, ELDAR_GARAMOV_CANON.md, game/dynasty-romance.js,
 * game/garamov-family-canon.js, and game/political-registry.js:
 *   - Eldar Garamov: absolute peak-human (100/100 honour & capabilities), lawful Sovereign Grand Duke.
 *   - Aliya Jamiyeva: established wife & Standing Civil Regent (14-day absence / medical incapacity).
 *   - Darian Garamov: age 13, openly acknowledged natural son by Lady Eveline Rosenthal; NO automatic
 *     succession claim under Domain High Court law; strictly minor-protected & non-romantic.
 *   - Serella Garamov (2nd in line · chairs 60-day Regency Council) & Cassian Garamov (3rd in line):
 *     kin-locked from romance per Garamov Dynastic Law.
 *   - Valedorn High Throne: 4-of-7 Elector quorum required for lawful recognition.
 */

import { ART_ASSETS, EXTENDED_ART_ASSETS, CANON_CHARACTERS } from './canon-data.js';
import { DYNASTIES_AND_HOUSES } from './political-registry.js';
import { COURTSHIP_CANDIDATES, ensureTwoHearthsState } from './dynasty-romance.js';
import { GARAMOV_FAMILY_CHARACTERS } from './garamov-family-canon.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

function resolveArt(id, fallback = null) {
  const char = CANON_CHARACTERS.find(c => c.id === id)
    || GARAMOV_FAMILY_CHARACTERS.find(c => c.id === id)
    || COURTSHIP_CANDIDATES.find(c => c.id === id);
  return char?.art || fallback || null;
}

/**
 * Compute explicit non-hue-only claim legitimacy label & tier for any claimant score.
 */
export function classifyClaimLegitimacy(score, legalStatus = 'eligible') {
  if (legalStatus === 'no_automatic_claim') {
    return {
      score: 0,
      tier: 'No Automatic Claim',
      code: 'barred',
      summary: 'Acknowledged natural lineage carries no automatic High Court succession claim.'
    };
  }
  if (legalStatus === 'regency_only') {
    return {
      score: clamp(Math.round(score), 0, 100),
      tier: 'Standing Civil Regency',
      code: 'regent',
      summary: 'Holds civil administrative custody by Standing Regency Writ rather than hereditary bloodline claim.'
    };
  }
  const s = clamp(Math.round(score), 0, 100);
  if (s >= 85) {
    return { score: s, tier: 'Constitutional · Strong', code: 'strong', summary: 'Confirmed by Compact precedent, sworn law, and standing institutional authority.' };
  }
  if (s >= 65) {
    return { score: s, tier: 'Verified · Standing', code: 'standing', summary: 'Recognized within the Dynastic Register and High Court legal framework.' };
  }
  if (s >= 40) {
    return { score: s, tier: 'Contested · Conditional', code: 'contested', summary: 'Requires formal High Court confirmation or Elector coalition support.' };
  }
  return { score: s, tier: 'Weak · Disputed', code: 'weak', summary: 'Unauthenticated or severely contested claim lacking legal quorum.' };
}

/**
 * Build the complete live Family Tree, Succession Line, Marriage Pacts, and
 * Valedorn High Throne Claim Legitimacy view model from authoritative campaign state.
 */
export function buildFamilyTreeModel(simOrState) {
  const state = simOrState?.state ? simOrState.state : (simOrState || {});
  const dyn = state.dynasty || {};
  const articles = ensureTwoHearthsState({
    ...dyn,
    articlesOfTwoHearths: dyn.articlesOfTwoHearths ? { ...dyn.articlesOfTwoHearths } : undefined
  }) || dyn.articlesOfTwoHearths || { status: 'proposed', consent: {}, stateNecessity: {}, highCourt: {}, churchRecognition: {} };

  const morality = state.morality || { honour: 100, legality: 85, dread: 35, mercy: 70 };
  const politics = state.politics || {};
  const electors = Array.isArray(politics.electors) ? politics.electors : [];
  const eldarElectors = electors.filter(e => e.leaning === 'eldar_garamov').length;
  const isoldeElectors = electors.filter(e => e.leaning === 'isolde_valemont').length;
  const edricElectors = electors.filter(e => e.leaning === 'edric_aldricson').length;
  const vaelElectors = electors.filter(e => e.leaning === 'kaelen_vael' || e.leaning === 'vael').length;
  const solmereElectors = electors.filter(e => e.leaning === 'maerwynn_solmere' || e.leaning === 'solmere').length;

  const dynLegitimacy = clamp(Number(dyn.dynasticLegitimacy ?? 84), 0, 100);
  const familyCohesion = clamp(Number(dyn.familyCohesion ?? 82), 0, 100);
  const aliyaBond = clamp(Number(politics.aliyaBond ?? dyn.aliyaBond ?? 86), 0, 100);
  const regency = dyn.regency || { inEffect: false, daysAwayFromDomain: 0, regentId: 'aliya_jamiyeva' };
  const spouseIds = Array.isArray(dyn.spouseIds) ? dyn.spouseIds : ['aliya_jamiyeva'];
  const mirelleSolemnized = spouseIds.includes('mirelle_ashcombe') || articles.status === 'solemnized';
  const contracts = Array.isArray(dyn.marriageContracts) ? dyn.marriageContracts : [];
  const lyraContract = contracts.find(c => c.candidateId === 'lyra_vayne' && c.status !== 'void') || null;
  const mirelleContract = contracts.find(c => c.candidateId === 'mirelle_ashcombe' && c.status !== 'void') || null;

  // Dynamic claim legitimacy scores grounded in live campaign numbers
  const eldarDomainScore = clamp(Math.round(82 + (morality.legality * 0.10) + (dynLegitimacy * 0.08)), 90, 100);
  const serellaScore = clamp(Math.round(74 + (dynLegitimacy * 0.12) + (familyCohesion * 0.06)), 68, 94);
  const cassianScore = clamp(Math.round(56 + (dynLegitimacy * 0.10) + (familyCohesion * 0.05)), 48, 82);
  const aliyaRegencyScore = clamp(Math.round(78 + (aliyaBond * 0.14) + (dyn.regencyWritActive !== false ? 8 : -20)), 50, 99);

  // House Garamov Interactive Genealogy Nodes (positioned on a 920×470 SVG/HTML coordinate canvas)
  const garamovNodes = [
    {
      id: 'roderan_garamov',
      name: 'Roderan Garamov',
      shortName: 'Roderan Garamov',
      title: 'The Frost Marshal · Late Lord Marshal of the Frost-Vanguard',
      generation: 0,
      x: 460,
      y: 66,
      alive: false,
      ageLabel: 'Deceased',
      roleTag: 'Father · Earned Frost-Vanguard Lord Marshal',
      art: resolveArt('roderan_garamov', ART_ASSETS.characters.roderan),
      monogram: 'RG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(0, 'no_automatic_claim'),
      successionRank: 'No Sovereign Office',
      guardrail: 'Common-Born Military Commander · No Hereditary Dukedom',
      dossierAvailable: true,
      historicalOnly: true,
      parleyAvailable: false,
      claimFactors: [
        { label: 'Military Service', value: 'Common-born officer who rose through service to Lord Marshal of the Frost-Vanguard' },
        { label: 'Public Duty', value: 'Defended unpaid veterans; opposed uncompensated requisition and punitive orders against compliant mountain households' },
        { label: 'Family', value: 'Husband of Elira; father of Serella, Eldar and Toğrul; Vane’s elder son and Halvar’s older brother' },
        { label: 'Death', value: 'Publicly executed at Frostgate Outer Hall under a violated truce flag by joint order of King Arveth II and Lord Marshal Bastian Harrow when Eldar was 15' }
      ],
      notes: 'Common-born career soldier whose Frost-Vanguard rank was earned, not inherited. His example joins practical command, protection of unpaid veterans and refusal of unlawful burdens. He was publicly executed at Frostgate Outer Hall under a violated truce flag by joint order of King Arveth II and Lord Marshal Bastian Harrow when Eldar was fifteen; he held no ducal or sovereign office.'
    },
    {
      id: 'vane_garamov',
      name: 'Vane Garamov',
      shortName: 'Vane Garamov',
      title: 'House Elder & Eldar’s Paternal Grandfather',
      generation: 0,
      x: 158,
      y: 66,
      alive: true,
      ageLabel: 'Elder',
      roleTag: 'House Elder',
      art: resolveArt('vane_garamov', EXTENDED_ART_ASSETS.vaneGaramov),
      monogram: 'VG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(42, 'eligible'),
      successionRank: 'Elder Counsel',
      guardrail: 'Non-Ruling Paternal Elder · Counsel Only',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Paternal Kinship', value: 'Confirmed · Father of Roderan; grandfather of Eldar' },
        { label: 'Governance Role', value: 'Advisory elder, never a second ruler' },
        { label: 'Earlier Genealogy', value: 'Descent from Maelor remains unproven' }
      ],
      notes: 'Living House Garamov elder, father of Roderan and paternal grandfather of Eldar. He mentored Eldar in lawful restraint and written Compact discipline without holding sovereign office.'
    },
    {
      id: 'halvar_garamov',
      name: 'Halvar Garamov',
      shortName: 'Halvar Garamov',
      title: 'The Ash-Reaver · Roderan’s Younger Brother',
      generation: 0,
      x: 52,
      y: 168,
      alive: true,
      ageLabel: 'Age 54 · Campaign Day 1',
      roleTag: 'Independent External Relative',
      art: ART_ASSETS.characters.halvarGaramov,
      monogram: 'HG',
      polityId: 'garam',
      claim: classifyClaimLegitimacy(0, 'no_automatic_claim'),
      successionRank: 'No Succession Claim',
      guardrail: 'Blood Relative Only · No Domain Office or Command',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Paternal Kinship', value: 'Confirmed · Vane’s younger son; Roderan’s younger brother' },
        { label: 'Location', value: 'Outer Garam · Wolfhaven / Rimegard roads; outside the surveyed Domain' },
        { label: 'Political Standing', value: 'Independent outlaw leader · No office, land or succession claim' }
      ],
      notes: 'Halvar is Eldar’s paternal uncle and leader of the fifteen-person Unpardoned. He remains outside the Domain and has no authority over Eldar or the Black Banner.'
    },
    {
      id: 'elira_garamov',
      name: 'Elira Garamov',
      shortName: 'Elira Garamov',
      title: 'The Keeper of the Field Names · Late Mother',
      generation: 0,
      x: 716,
      y: 66,
      alive: false,
      ageLabel: 'Deceased',
      roleTag: 'Mother · Field Medical and Records Worker · Captive Record-Keeper',
      art: resolveArt('elira_garamov', ART_ASSETS.characters.elira),
      monogram: 'EG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(0, 'no_automatic_claim'),
      successionRank: 'No Sovereign Office',
      guardrail: 'Common-Born Civilian · No Hereditary Title',
      dossierAvailable: true,
      historicalOnly: true,
      parleyAvailable: false,
      claimFactors: [
        { label: 'Work', value: 'Common-born field medical support, winter-supply accounting and casualty records' },
        { label: 'Record', value: 'Preserved names, last verified locations, custody transfers, missing soldiers, confiscated holdings and attached orders' },
        { label: 'Family', value: 'Roderan’s wife and mother of Serella, Eldar and Toğrul; never a Duchess or sovereign' },
        { label: 'Captivity', value: 'Seized as a hostage when Eldar was 15; killed by remaining Arveth loyalists during a Bitterglass transfer at Eldar 27' },
        { label: 'Evidence Boundary', value: 'Field Names Ledger survives in fragments requiring provenance review; Bitterglass is a custody network, not a settlement' }
      ],
      notes: 'A common-born field medical and supply-records worker whose professional care extended to preserving names and custody records. Her Field Names Ledger survives only in incomplete, fragmentary, provenance-sensitive leaves. She was killed during a Bitterglass transfer at Eldar’s age twenty-seven; no exact transfer date or site is established.'
    },
    {
      id: 'aliya_jamiyeva',
      name: 'Grand Duchess Aliya Jamiyeva',
      shortName: 'Aliya Jamiyeva',
      title: 'First Wife & Standing Civil Regent',
      generation: 1,
      x: 190,
      y: 222,
      alive: true,
      ageLabel: 'Age 27',
      roleTag: regency.inEffect ? 'ACTIVE CIVIL REGENT' : 'Standing Civil Regent',
      art: resolveArt('aliya_jamiyeva', ART_ASSETS.characters.aliya),
      monogram: 'AJ',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(aliyaRegencyScore, 'regency_only'),
      successionRank: 'Civil Regent',
      guardrail: 'Established Sovereign Wife · Bond ' + aliyaBond + '/100',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Standing Regency Writ', value: dyn.regencyWritActive !== false ? 'Active Charter (14d / Incapacity)' : 'Suspended' },
        { label: 'Marital Bond & Authority', value: `${aliyaBond}/100 · Civil Seals & Granaries` },
        { label: 'Current Regency State', value: regency.inEffect ? `Active since Day ${regency.activatedOnDay || 1}` : `Standby (${regency.daysAwayFromDomain || 0}/14d away)` }
      ],
      notes: 'Grand Duchess of House Garamov and Standing Civil Regent. Assumes full lawful civil stewardship whenever Eldar is abroad 14+ days or incapacitated.'
    },
    {
      id: 'eldar_garamov',
      name: 'Grand Duke Eldar Garamov',
      shortName: 'Eldar Garamov',
      title: 'Sovereign of the Garamov Domain · Black Banner',
      generation: 1,
      x: 460,
      y: 222,
      alive: true,
      ageLabel: 'Sovereign',
      roleTag: 'Sovereign Grand Duke',
      art: resolveArt('eldar_garamov', ART_ASSETS.characters.eldar),
      monogram: 'EG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(eldarDomainScore, 'eligible'),
      successionRank: 'Sovereign',
      guardrail: 'Absolute Peak-Human Canon · Honour 100/100',
      dossierAvailable: true,
      parleyAvailable: false,
      claimFactors: [
        { label: 'Second Garamov Compact', value: 'Formal recognition at age 25 after the Red Thaw' },
        { label: 'Honour & Compact Legality', value: `100/100 Peak-Human Honour · ${morality.legality}/100 Legality` },
        { label: 'High Throne Elector Quorum', value: `${eldarElectors} / 7 Electors (4 needed)` }
      ],
      notes: 'Sovereign Grand Duke of House Garamov and sole authority of the 1,000-strong Black Banner. Presides over the 18,240 km² surveyed Compact Domain.'
    },
    {
      id: 'serella_garamov',
      name: 'Lady Serella Garamov',
      shortName: 'Serella Garamov',
      title: 'Keeper of the Dynastic Register · 60-Day Regency Chair',
      generation: 1,
      x: 716,
      y: 222,
      alive: true,
      ageLabel: 'Age 36',
      roleTag: 'Presumptive Heir',
      art: resolveArt('serella_garamov', ART_ASSETS.characters.serella),
      monogram: 'SG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(serellaScore, 'eligible'),
      successionRank: '1st in Line (Adult)',
      guardrail: 'Kin-Locked (Non-Romantic · Garamov Law)',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Dynastic Register Standing', value: 'Confirmed · Chairs 60-Day Regency Council' },
        { label: 'Articles of Two Hearths Safeguard', value: 'Heir status legally protected' },
        { label: 'Family Cohesion Contribution', value: `${familyCohesion}% House Cohesion` }
      ],
      notes: 'Keeper of the Dynastic Register and presumptive adult heir after any legally eligible direct descendants. Chairs the 60-day Regency Council if the seat falls vacant.'
    },
    {
      id: 'eveline_rosenthal',
      name: 'Lady Eveline Rosenthal',
      shortName: 'Eveline Rosenthal',
      title: 'The Silver Envoy · Mother of Darian',
      generation: 1,
      x: 325,
      y: 378,
      alive: true,
      ageLabel: 'Age 31',
      roleTag: 'Co-Parent (Not a Wife)',
      art: resolveArt('eveline_rosenthal', EXTENDED_ART_ASSETS.evelineRosenthal),
      monogram: 'ER',
      polityId: 'veyrmark',
      claim: classifyClaimLegitimacy(0, 'no_automatic_claim'),
      successionRank: 'Non-Dynastic',
      guardrail: 'Enduring Adult Companion · Not a Wife',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Marital Standing', value: 'Not a current or prospective wife' },
        { label: 'Parentage Role', value: 'Acknowledged co-parent of Darian Garamov' }
      ],
      notes: 'The Silver Envoy and mother of Eldar’s acknowledged natural son Darian. Maintains mutual respect and co-parenting without dynastic marriage contract.'
    },
    {
      id: 'darian_garamov',
      name: 'Darian Garamov',
      shortName: 'Darian Garamov',
      title: 'Acknowledged Natural Son · Academy Student',
      generation: 2,
      x: 525,
      y: 378,
      alive: true,
      ageLabel: 'Age 13',
      roleTag: 'No Auto-Claim · Minor',
      art: resolveArt('darian_garamov', 'assets/art/extended/darian-garamov.svg'),
      monogram: 'DG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(0, 'no_automatic_claim'),
      successionRank: 'No Automatic Claim',
      guardrail: 'Minor Protected (Age 13) · Non-Romantic · No Command',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'High Court Succession Rule', value: 'Acknowledged natural children hold no automatic claim' },
        { label: 'Blackthorne Academy Status', value: 'Supervised student · Zero military headcount' },
        { label: 'Loyalty to Eldar', value: '100/100 Family-First Disposition' }
      ],
      notes: 'Openly acknowledged natural son of Eldar Garamov and Lady Eveline Rosenthal. Studies under adult supervision at Blackthorne Keep with no House office or automatic succession claim.'
    },
    {
      id: 'cassian_garamov',
      name: 'Cassian Garamov',
      shortName: 'Cassian Garamov',
      title: 'Collateral Cousin · Veiled Court Observer',
      generation: 1,
      x: 808,
      y: 378,
      alive: true,
      ageLabel: 'Age 28',
      roleTag: '2nd in Line (Collateral)',
      art: resolveArt('cassian_garamov', ART_ASSETS.characters.cassian),
      monogram: 'CG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(cassianScore, 'eligible'),
      successionRank: '2nd in Line',
      guardrail: 'Kin-Locked (Non-Romantic · Garamov Law)',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Succession Order', value: 'Follows Serella Garamov’s line' },
        { label: 'Intelligence Channel', value: 'Veiled Court observer · House Garamov bloodline' }
      ],
      notes: 'Collateral cousin of House Garamov and next in the Dynastic Register after Serella’s line.'
    },
    {
      id: 'togrul_garamov',
      name: 'Toğrul Garamov',
      shortName: 'Toğrul Garamov',
      title: 'The Black Thorn · Garamov Kinsman',
      generation: 1,
      x: 112,
      y: 378,
      alive: true,
      ageLabel: 'Adult Kinsman',
      roleTag: 'House Champion',
      art: resolveArt('togrul_garamov', EXTENDED_ART_ASSETS.togrulGaramov),
      monogram: 'TG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(52, 'eligible'),
      successionRank: 'Collateral Reserve',
      guardrail: 'Household Champion · Outside Banner and Domain Force Totals',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Dynastic Standing', value: 'High Court-confirmable collateral adult dynast' },
        { label: 'Field Role', value: 'Household Breach Champion & Sword-Brother to Kael · Not a sworn Bannerman' }
      ],
      notes: 'Household front-line champion and chosen sword-brother to Ser Kael Draven; he may fight alongside Banner operations by Eldar’s authority but is not a sworn Bannerman and adds no Banner or Domain headcount.'
    }
  ];

  // If Articles of the Two Hearths are active/solemnized or a pact is drafted, include Mirelle as a pact/spouse node
  const mirelleNode = {
    id: 'mirelle_ashcombe',
    name: 'Lady Mirelle Ashcombe',
    shortName: 'Mirelle Ashcombe',
    title: mirelleSolemnized ? 'Second Wife · Warden of Blackfen' : 'Warden of Blackfen · Articles of the Two Hearths',
    generation: 1,
    x: 716,
    y: 66,
    alive: true,
    ageLabel: 'Age 29',
    roleTag: mirelleSolemnized ? 'Second Wife (Blackfen)' : 'Prospective Pact',
    art: resolveArt('mirelle_ashcombe', EXTENDED_ART_ASSETS.mirelleAshcombe),
    monogram: 'MA',
    polityId: 'valedorn',
    claim: classifyClaimLegitimacy(mirelleSolemnized ? 68 : 35, 'regency_only'),
    successionRank: mirelleSolemnized ? 'Two Hearths Spouse' : 'Pact Candidate',
    guardrail: 'Independent Blackfen Jurisdiction · Separate Consent Required',
    dossierAvailable: true,
    parleyAvailable: true,
    claimFactors: [
      { label: 'Articles of the Two Hearths', value: String(articles.status || 'proposed').replace(/_/g, ' ').toUpperCase() },
      { label: 'Blackfen Jurisdiction', value: 'Remains strictly independent of Domain law' },
      { label: 'Church of First Light', value: String(articles.churchRecognition?.status || 'unresolved').replace(/_/g, ' ') }
    ],
    notes: 'Warden of Blackfen and subject of the constitutional Articles of the Two Hearths. Marriage cannot diminish Aliya’s Standing Regency Writ or Serella’s heir status.'
  };
  garamovNodes.push(mirelleNode);

  // Detached collateral node: confirmed cousin relationship, exact branch and parentage unresolved.
  const corvinNode = {
    id: 'corvin_garamov', name: 'Lord Corvin Garamov', shortName: 'Lord Corvin',
    title: 'Collateral Noble · External Rimegard Petitioner', generation: 1,
    x: 844, y: 438, alive: true, ageLabel: 'Age Undetermined', roleTag: 'Collateral Noble',
    art: resolveArt('corvin_garamov', ART_ASSETS.characters.corvinGaramov), monogram: 'CG', polityId: 'garam',
    claim: classifyClaimLegitimacy(0, 'no_automatic_claim'),
    successionRank: 'Not Ranked · Parentage Unresolved',
    guardrail: 'Collateral Kin · No Office, Command or Automatic Entry Right',
    dossierAvailable: true, parleyAvailable: true,
    claimFactors: [
      { label: 'Family Standing', value: 'Confirmed · Collateral cousin in the wider House Garamov family' },
      { label: 'Parentage', value: 'Exact branch and parents remain unresolved; no fabricated descent edge' },
      { label: 'Political Standing', value: 'External private petitioner at Rimegard · No Domain office or command' }
    ],
    notes: 'Lord Corvin is a collateral cousin whose age-twenty-two private crisis remains undisclosed. This detached node records confirmed collateral standing without inventing parents, siblings or a succession rank.'
  };
  garamovNodes.push(corvinNode);

  // Connecting edges in the House Garamov SVG tree (explicit non-overlapping label anchors)
  const garamovEdges = [
    { from: 'roderan_garamov', to: 'eldar_garamov', kind: 'descent', label: 'Father', lx: 460, ly: 146 },
    { from: 'roderan_garamov', to: 'serella_garamov', kind: 'descent', label: 'Father', lx: 642, ly: 162 },
    { from: 'roderan_garamov', to: 'togrul_garamov', kind: 'descent', label: 'Father', lx: 300, ly: 320 },
    { from: 'elira_garamov', to: 'eldar_garamov', kind: 'descent', label: 'Mother', lx: 640, ly: 146 },
    { from: 'elira_garamov', to: 'serella_garamov', kind: 'descent', label: 'Mother', lx: 820, ly: 146 },
    { from: 'vane_garamov', to: 'roderan_garamov', kind: 'kinship', label: 'Elder Son', lx: 309, ly: 54 },
    { from: 'vane_garamov', to: 'halvar_garamov', kind: 'kinship', label: 'Younger Son', lx: 120, ly: 124 },
    { from: 'aliya_jamiyeva', to: 'eldar_garamov', kind: 'marriage', label: 'Marriage', lx: 325, ly: 204 },
    { from: 'eldar_garamov', to: 'mirelle_ashcombe', kind: mirelleSolemnized ? 'marriage' : 'pact', label: mirelleSolemnized ? 'Two Hearths' : 'Two Hearths Pact', lx: 626, ly: 122 },
    { from: 'eldar_garamov', to: 'darian_garamov', kind: 'natural_child', label: 'Natural Son', lx: 496, ly: 302 },
    { from: 'eveline_rosenthal', to: 'darian_garamov', kind: 'natural_child', label: 'Co-Parent', lx: 425, ly: 424 },
    { from: 'serella_garamov', to: 'cassian_garamov', kind: 'succession_link', label: 'Collateral', lx: 786, ly: 302 },
    { from: 'elira_garamov', to: 'togrul_garamov', kind: 'descent', label: 'Mother', lx: 400, ly: 320 }
  ];

  // Ordered House Garamov Succession Line
  const garamovSuccessionLine = [
    {
      rank: 0,
      id: 'eldar_garamov',
      name: 'Grand Duke Eldar Garamov',
      status: 'Reigning Sovereign',
      basis: 'Chosen as Provisional Warden at age 20 by the restored mountain communities; recognized as Grand Duke by the Second Garamov Compact at age 25. Sole Black Banner authority.',
      claim: classifyClaimLegitimacy(eldarDomainScore, 'eligible')
    },
    {
      rank: 1,
      id: 'eligible_descendants',
      name: 'Legally Eligible Direct Descendants',
      status: 'Vacant (1st Priority Slot)',
      basis: 'Direct lawful issue under Compact & High Court confirmation. Darian Garamov (acknowledged natural son) holds no automatic claim.',
      claim: classifyClaimLegitimacy(95, 'eligible')
    },
    {
      rank: 2,
      id: 'serella_garamov',
      name: 'Lady Serella Garamov',
      status: 'Active Presumptive Heir',
      basis: 'Keeper of the Dynastic Register; chairs the 60-Day Regency Council on seat vacancy.',
      claim: classifyClaimLegitimacy(serellaScore, 'eligible')
    },
    {
      rank: 3,
      id: 'cassian_garamov',
      name: 'Cassian Garamov',
      status: '2nd Presumptive (Collateral)',
      basis: 'Garamov collateral branch registered in the Domain High Court rolls.',
      claim: classifyClaimLegitimacy(cassianScore, 'eligible')
    },
    {
      rank: 4,
      id: 'togrul_garamov',
      name: 'High Court-Confirmed Adult Dynast (e.g., Toğrul Garamov)',
      status: 'Constitutional Reserve',
      basis: 'Confirmed by Domain High Court assembly if senior registered lines fail.',
      claim: classifyClaimLegitimacy(52, 'eligible')
    }
  ];

  // Valedorn High Throne Succession & Claim Legitimacy Comparison (4-of-7 Elector Quorum)
  const eldarThroneScore = clamp(Math.round(32 + eldarElectors * 16 + (morality.legality >= 80 ? 8 : 0)), 18, 100);
  const isoldeThroneScore = clamp(Math.round(44 + isoldeElectors * 14), 25, 96);
  const edricThroneScore = clamp(Math.round(40 + edricElectors * 15), 25, 95);
  const vaelThroneScore = clamp(Math.round(28 + vaelElectors * 14), 18, 90);
  const solmereThroneScore = clamp(Math.round(34 + solmereElectors * 14), 20, 90);

  const valedornNodes = [
    {
      id: 'aldric_iii',
      name: 'King Aldric III (Deceased)',
      shortName: 'King Aldric III',
      title: 'Late Sovereign of the High Throne of Valedorn',
      generation: 0,
      x: 460,
      y: 66,
      alive: false,
      ageLabel: 'Deceased',
      roleTag: 'Late High King',
      art: resolveArt('aldric_iii', EXTENDED_ART_ASSETS.aldricIII),
      monogram: 'A3',
      polityId: 'valedorn',
      claim: classifyClaimLegitimacy(100, 'eligible'),
      successionRank: 'Vacant Throne',
      guardrail: 'Succession Crisis Trigger · 4 of 7 Electors Required',
      dossierAvailable: false,
      parleyAvailable: false,
      claimFactors: [
        { label: 'High Throne Quorum Law', value: '4 of 7 Electors required for lawful recognition' },
        { label: 'Last Testament Status', value: 'Unauthenticated — disputed across Valedorn' }
      ],
      notes: 'His passing left the High Throne vacant, triggering the War of the Crowns across seven rival realms and seven Electoral seats.'
    },
    {
      id: 'isolde_valemont',
      name: 'Queen-Regent Isolde Valemont',
      shortName: 'Isolde Valemont',
      title: 'Incumbent Palace Regent · House Valemont',
      generation: 1,
      x: 150,
      y: 235,
      alive: true,
      ageLabel: 'Regent',
      roleTag: `${isoldeElectors}/7 Electors`,
      art: resolveArt('isolde_valemont', ART_ASSETS.characters.isolde),
      monogram: 'IV',
      polityId: 'valedorn',
      claim: classifyClaimLegitimacy(isoldeThroneScore, 'eligible'),
      successionRank: 'Palace Incumbent',
      guardrail: 'Holds Lion Palace Seals · Lacks 4-Elector Quorum',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Electoral Quorum', value: `${isoldeElectors} / 7 Electors backing` },
        { label: 'Institutional Hold', value: 'Lion Palace seals & capital gates' }
      ],
      notes: 'Commands the capital treasury and Chamberlain seals through House Valemont’s marriage link to Aldric III, but still lacks the 4 Electors required by constitutional law.'
    },
    {
      id: 'edric_aldricson',
      name: 'Prince Edric Aldricson',
      shortName: 'Edric Aldricson',
      title: 'Direct Hereditary Claimant · Aldric Line',
      generation: 1,
      x: 356,
      y: 235,
      alive: true,
      ageLabel: 'Claimant',
      roleTag: `${edricElectors}/7 Electors`,
      art: resolveArt('edric_aldricson', EXTENDED_ART_ASSETS.edricAldricson),
      monogram: 'EA',
      polityId: 'valedorn',
      claim: classifyClaimLegitimacy(edricThroneScore, 'eligible'),
      successionRank: 'Direct Bloodline',
      guardrail: 'Invokes Unauthenticated Last Testament',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Electoral Quorum', value: `${edricElectors} / 7 Electors backing` },
        { label: 'Legal Basis', value: 'Patrilineal descent + Church-sheltered Last Testament' }
      ],
      notes: 'Direct hereditary claimant seeking High Justiciar Edwyn Marr and Pontiff-King Aurelian IX to authenticate Aldric III’s Last Testament.'
    },
    {
      id: 'eldar_throne_claim',
      name: 'Grand Duke Eldar Garamov',
      shortName: 'Eldar Garamov',
      title: 'Sovereign Compact Claimant · House Garamov',
      generation: 1,
      x: 564,
      y: 235,
      alive: true,
      ageLabel: 'Sovereign',
      roleTag: `${eldarElectors}/7 Electors`,
      art: resolveArt('eldar_garamov', ART_ASSETS.characters.eldar),
      monogram: 'EG',
      polityId: 'garamov_domain',
      claim: classifyClaimLegitimacy(eldarThroneScore, 'eligible'),
      successionRank: eldarElectors >= 4 ? 'QUORUM REACHED' : 'Electoral Contender',
      guardrail: 'Not Automatically at Valedorn · Requires 4 of 7 Electors',
      dossierAvailable: true,
      parleyAvailable: false,
      claimFactors: [
        { label: 'Electoral Quorum', value: `${eldarElectors} / 7 Electors (${Math.max(0, 4 - eldarElectors)} more needed)` },
        { label: 'Constitutional Standing', value: `100/100 Peak-Human Honour · ${morality.legality}/100 Legality` }
      ],
      notes: 'Grand Duke of the Compact Domain. Achieves undisputed High Throne recognition only by securing 4 of 7 Electors and formal ratification.'
    },
    {
      id: 'maerwynn_solmere',
      name: 'House Solmere & Ducal House Vael',
      shortName: 'Solmere / Vael',
      title: 'Elder Charter & Martial Claimants',
      generation: 1,
      x: 770,
      y: 235,
      alive: true,
      ageLabel: 'Rival Houses',
      roleTag: `${solmereElectors + vaelElectors}/7 Electors`,
      art: resolveArt('maerwynn_solmere', EXTENDED_ART_ASSETS.maerwynnSolmere),
      monogram: 'SV',
      polityId: 'valedorn',
      claim: classifyClaimLegitimacy(Math.max(solmereThroneScore, vaelThroneScore), 'eligible'),
      successionRank: 'Rival Factions',
      guardrail: 'Elder Charter (Solmere) & Pike Primacy (Vael)',
      dossierAvailable: true,
      parleyAvailable: true,
      claimFactors: [
        { label: 'Solmere Elder Charter', value: `${solmereElectors} / 7 Electors` },
        { label: 'Vael Martial Claim', value: `${vaelElectors} / 7 Electors` }
      ],
      notes: 'Rival Valedorn claimants contesting both Valemont regency and Aldric’s branch through elder charter law and hardline military primacy.'
    }
  ];

  const valedornEdges = [
    { from: 'aldric_iii', to: 'isolde_valemont', kind: 'marriage', label: 'Regency', lx: 196, ly: 150 },
    { from: 'aldric_iii', to: 'edric_aldricson', kind: 'descent', label: 'Bloodline', lx: 368, ly: 150 },
    { from: 'aldric_iii', to: 'eldar_throne_claim', kind: 'pact', label: '4/7 Quorum', lx: 552, ly: 150 },
    { from: 'aldric_iii', to: 'maerwynn_solmere', kind: 'succession_link', label: 'Elder Charter', lx: 734, ly: 150 }
  ];

  const valedornSuccessionLine = [
    {
      rank: 1,
      id: 'eldar_throne_claim',
      name: 'Grand Duke Eldar Garamov (House Garamov)',
      status: `${eldarElectors} / 7 Electors`,
      basis: 'Compact lawfulness, martial deterrence, and Electoral coalition.',
      claim: classifyClaimLegitimacy(eldarThroneScore, 'eligible')
    },
    {
      rank: 2,
      id: 'isolde_valemont',
      name: 'Queen-Regent Isolde Valemont (House Valemont)',
      status: `${isoldeElectors} / 7 Electors`,
      basis: 'Lion Palace seals and incumbent Valedorn administration.',
      claim: classifyClaimLegitimacy(isoldeThroneScore, 'eligible')
    },
    {
      rank: 3,
      id: 'edric_aldricson',
      name: 'Prince Edric Aldricson (Bloodline of Aldric III)',
      status: `${edricElectors} / 7 Electors`,
      basis: 'Patrilineal descent invoking Aldric III’s unauthenticated Last Testament.',
      claim: classifyClaimLegitimacy(edricThroneScore, 'eligible')
    },
    {
      rank: 4,
      id: 'maerwynn_solmere',
      name: 'House Solmere & Ducal House Vael',
      status: `${solmereElectors + vaelElectors} / 7 Electors`,
      basis: 'Pre-Aldric elder charter claim and hardline military primacy.',
      claim: classifyClaimLegitimacy(Math.max(solmereThroneScore, vaelThroneScore), 'eligible')
    }
  ].sort((a, b) => b.claim.score - a.claim.score).map((item, idx) => ({ ...item, rank: idx + 1 }));

  // Marriage Pacts & Dynastic Alliance Ledger (strictly obeying canon & consent guardrails)
  const marriagePacts = [
    {
      id: 'pact_aliya_jamiyeva',
      candidateId: 'aliya_jamiyeva',
      partnerName: 'Grand Duchess Aliya Jamiyeva',
      partnerHouse: 'House Jamiyeva',
      age: 27,
      status: 'confirmed',
      statusLabel: 'Confirmed Sovereign Marriage',
      legitimacyImpact: '+Standing Regency Writ · +100% Civil Continuity',
      terms: 'Established wife & Standing Civil Regent (14-day absence / medical incapacity trigger).',
      actionType: 'rose_garden',
      actionLabel: 'Rose Garden Counsel (-18 Stress)',
      blockedReason: null
    },
    {
      id: 'pact_lyra_vayne',
      candidateId: 'lyra_vayne',
      partnerName: 'Lady Lyra Vayne of High Crag',
      partnerHouse: 'House Vayne (High Crag)',
      age: 24,
      status: lyraContract ? lyraContract.status : 'available',
      statusLabel: lyraContract ? 'Ratified Dynastic Charter' : 'Consenting Adult Pact Available',
      legitimacyImpact: '+3,800 SM Dowry · +120 t Grain · +5 Legality',
      terms: lyraContract ? lyraContract.termsSummary : 'High Crag granite quarry rights & consenting-adult cadet alliance charter.',
      actionType: lyraContract ? 'none' : 'draft_contract',
      actionLabel: lyraContract ? 'Sealed on Dynastic Register' : 'Draft Alliance Contract',
      blockedReason: null
    },
    {
      id: 'pact_mirelle_ashcombe',
      candidateId: 'mirelle_ashcombe',
      partnerName: 'Lady Mirelle Ashcombe (Warden of Blackfen)',
      partnerHouse: 'Blackfen Wardenship',
      age: 29,
      status: mirelleSolemnized ? 'solemnized' : (mirelleContract ? mirelleContract.status : articles.status || 'proposed'),
      statusLabel: mirelleSolemnized
        ? 'Solemnized (Articles of the Two Hearths)'
        : `Articles of Two Hearths · ${String(articles.status || 'proposed').replace(/_/g, ' ').toUpperCase()}`,
      legitimacyImpact: 'Independent Blackfen Jurisdiction · Aliya Regency Preserved',
      terms: 'Requires public-necessity exhibit, separate private Parley consent from Aliya & Mirelle, High Court ruling, 3 signatures, and Church ruling.',
      actionType: articles.status === 'ratified' && !mirelleContract ? 'draft_contract' : 'open_dynasty_drawer',
      actionLabel: articles.status === 'ratified' && !mirelleContract ? 'Draft Three-Signature Contract' : 'Manage Articles in Dynasty Drawer',
      blockedReason: articles.status !== 'ratified' && !mirelleSolemnized ? 'Requires ratified Articles of the Two Hearths before drafting.' : null
    },
    {
      id: 'pact_eveline_rosenthal',
      candidateId: 'eveline_rosenthal',
      partnerName: 'Lady Eveline Rosenthal (The Silver Envoy)',
      partnerHouse: 'Veyrmark Envoy Line',
      age: 31,
      status: 'co_parent',
      statusLabel: 'Acknowledged Co-Parent (Not a Wife)',
      legitimacyImpact: 'Mother of Darian Garamov · Zero Dynastic Transfer',
      terms: 'Enduring adult companion & co-parent of Darian; no marriage contract permitted under canon.',
      actionType: 'parley',
      actionLabel: 'Parley with Eveline',
      blockedReason: 'Canon boundary: enduring co-parent, not a marital contract candidate.'
    },
    {
      id: 'pact_protected_kin',
      candidateId: 'serella_garamov',
      partnerName: 'Protected Kin & Minor Wards',
      partnerHouse: 'Garamov Law & Consent Guardrails',
      age: null,
      status: 'protected',
      statusLabel: 'Permanently Guardrailed (Non-Romantic)',
      legitimacyImpact: 'Serella & Cassian (Kin-Locked) · Darian (13) & Evelia (14) (Minors)',
      terms: 'Domain law and canonical consent guardrails permanently bar romantic or marital contracts with immediate Garamov kin and minors.',
      actionType: 'none',
      actionLabel: 'Protected by Canon Law',
      blockedReason: 'Hard Guardrail enforced across all treaties and court actions.'
    }
  ];

  // Continental Marriage Alliances from Political Registry
  const continentalAlliances = [];
  for (const house of DYNASTIES_AND_HOUSES) {
    if (!Array.isArray(house.marriageAlliances) || !house.marriageAlliances.length) continue;
    for (const ma of house.marriageAlliances) {
      continentalAlliances.push({
        houseName: house.name,
        partnerHouse: ma.partnerHouse,
        spouses: ma.spouses || [],
        status: ma.status || 'confirmed'
      });
    }
  }

  // Articles of the Two Hearths 5-stage progress tracker
  const twoHearthsSteps = [
    { label: '1. Public Necessity Exhibit', done: Boolean(articles.stateNecessity?.submitted), detail: articles.stateNecessity?.established ? 'Established by High Court' : (articles.stateNecessity?.submitted ? 'Submitted' : 'Not submitted') },
    { label: '2. Aliya Private Consent', done: articles.consent?.aliya_jamiyeva?.status === 'granted', detail: String(articles.consent?.aliya_jamiyeva?.status || 'pending') },
    { label: '3. Mirelle Private Consent', done: articles.consent?.mirelle_ashcombe?.status === 'granted', detail: String(articles.consent?.mirelle_ashcombe?.status || 'pending') },
    { label: '4. High Court Ratification', done: articles.highCourt?.status === 'ratified' || articles.status === 'ratified' || articles.status === 'solemnized', detail: String(articles.highCourt?.status || 'pending') },
    { label: '5. Church of First Light Ruling', done: ['recognized', 'not_recognized', 'no_jurisdiction'].includes(articles.churchRecognition?.status), detail: String(articles.churchRecognition?.status || 'unresolved').replace(/_/g, ' ') }
  ];

  return {
    day: Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1),
    dynasticLegitimacy: dynLegitimacy,
    familyCohesion,
    aliyaBond,
    eldarElectors,
    regency: {
      inEffect: Boolean(regency.inEffect),
      regentName: 'Grand Duchess Aliya Jamiyeva',
      daysAway: Number(regency.daysAwayFromDomain || 0),
      thresholdDays: Number(dyn.regencyTriggerDaysUnreachable || 14),
      writActive: dyn.regencyWritActive !== false,
      bannerCustodian: 'Marshal Cedric Ravenshield (60-Day Charter)'
    },
    lineages: {
      garamov: {
        id: 'garamov',
        label: 'House Garamov & Compact Succession',
        subtitle: 'Domain High Court Register · Standing Regency Writ · 18,240 km² Compact Enclave',
        nodes: garamovNodes,
        edges: garamovEdges,
        successionLine: garamovSuccessionLine
      },
      valedorn: {
        id: 'valedorn',
        label: 'Valedorn High Throne & Elector Claims',
        subtitle: 'War of the Crowns · 4 of 7 Electors Required for Lawful Recognition',
        nodes: valedornNodes,
        edges: valedornEdges,
        successionLine: valedornSuccessionLine
      }
    },
    marriagePacts,
    continentalAlliances,
    twoHearths: {
      status: String(articles.status || 'proposed'),
      steps: twoHearthsSteps
    }
  };
}
