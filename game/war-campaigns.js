/**
 * Campaign-scale wars and named theatres for The Black Warrant.
 *
 * The register records authored campaign structure; it does not predetermine
 * player victories, casualties, occupations, annexations, or peace treaties.
 * Formal state wars use the existing territorial war engine. Irregular and
 * economic conflicts remain named campaign conflicts, not false declarations
 * against an entire sovereign polity.
 */

export const WAR_CAMPAIGN_CATALOG = Object.freeze({
  war_black_stair: Object.freeze({
    id: 'war_black_stair',
    name: 'The War of the Black Stair',
    kind: 'formal_imperial_war',
    openingDay: 35,
    theatre: 'Ashen Stair · Frostgate · Greybridge',
    belligerents: ['Garamov Domain', 'Ashen Empire'],
    leaders: ['Grand Duke Eldar Garamov', 'Emperor Darius Varkhan', 'Marshal Severan Korr', 'Mahir Qadren', 'Prince Nadir Varkhan'],
    opposingForce: '18,600-person Ashen Northern Expeditionary Host: the 8,000-strong First Cinder Legion; the 3,600-strong Black Anvil Assault Cohort under Mahir Qadren; the 2,400-strong Sable Spur Cavalry Wing; the 2,000-strong Aurevannis Quill Batteries and engineering train; and the 2,600-strong Red Furnace Siege and Supply Column.',
    cause: 'Emperor Darius Varkhan demands a permanent Ashen inspection garrison, a three-year military road charter, and access to the authenticated 565-kilometre Garamov frontier survey. Marshal Severan Korr delivers the ultimatum under imperial seal. Eldar refuses the demand because the First Garamov Compact does not permit unilateral foreign garrison or inspection rights.',
    objective: 'Keep the Compact frontier closed to foreign military occupation, preserve Frostgate and Greybridge, and force the Ashen Empire to withdraw its expeditionary host.',
    stages: Object.freeze([
      Object.freeze({
        number: 1, day: 35, kind: 'opening',
        title: 'The Black Stair Ultimatum',
        locationId: 'frostgate',
        summary: 'Marshal Severan Korr delivers Emperor Darius Varkhan’s sealed demand at Frostgate Outer Hall. The ultimatum requires a permanent Ashen inspection garrison, a three-year military road charter, and access to the Domain’s authenticated frontier survey.'
      }),
      Object.freeze({
        number: 2, day: 41, kind: 'battle',
        title: 'First Blood at the Ashen Stair',
        summary: 'At the Ashen Stair below Frostgate, Marshal Severan Korr commits the First Cinder Legion and Mahir Qadren’s Black Anvil vanguard against the Domain’s defended pass. The campaign records the engagement; its result remains for play to determine.',
        formalWar: Object.freeze({
          id: 'war_black_stair_ashen_vs_garamov',
          name: 'The War of the Black Stair',
          attackerPolityId: 'ashen',
          defenderPolityId: 'garamov_domain',
          casusBelli: 'frontier_violation',
          warGoals: Object.freeze(['blackthorne_keep'])
        }),
        battle: Object.freeze({
          battleId: 'campaign_war_black_stair_battle_01',
          campaignId: 'war_black_stair',
          campaignStage: 2,
          scenarioId: 'frostgate_pass',
          locationId: 'frostgate',
          enemyPolityId: 'ashen',
          enemyName: 'Ashen Imperial Northern Expeditionary Host',
          enemyCommanderName: 'Marshal Severan Korr',
          enemyComposition: Object.freeze({ infantry: 0.42, heavyInfantry: 0.24, cavalry: 0.12, archers: 0.22 }),
          battleTitle: 'First Blood at the Ashen Stair',
          battleSubtitle: 'Campaign Day 41 · Marshal Severan Korr directs the 18,600-person imperial expedition; Mahir Qadren leads the assault vanguard.',
          enemyCountScale: 2.2,
          captureOnDefeat: true
        })
      }),
      Object.freeze({
        number: 3, day: 48, kind: 'battle',
        title: 'The Siege Lines Below Greybridge',
        summary: 'Korr brings the Ashen siege train against Greybridge Bastion and its western supply crossing. The recorded wall, granary and siege-work conditions establish the opening state, not a predetermined capture.',
        battle: Object.freeze({
          battleId: 'campaign_war_black_stair_battle_02',
          campaignId: 'war_black_stair',
          campaignStage: 3,
          scenarioId: 'walled_siege',
          locationId: 'greybridge',
          enemyPolityId: 'ashen',
          enemyName: 'Ashen Imperial Siege Cohort of the Northern Expedition',
          enemyCommanderName: 'Marshal Severan Korr',
          enemyComposition: Object.freeze({ infantry: 0.42, heavyInfantry: 0.24, cavalry: 0.12, archers: 0.22 }),
          battleTitle: 'The Siege Lines Below Greybridge',
          battleSubtitle: 'Campaign Day 48 · Korr commits the Ashen siege train against Greybridge Bastion and its western supply crossing.',
          enemyCountScale: 2.35,
          siegeContext: Object.freeze({
            wallIntegrityPct: 68,
            defenderGranaryDays: 18,
            timberSiegeWorksPct: 58,
            defenderMoralePct: 76,
            daysElapsed: 6
          }),
          captureOnDefeat: true,
          requiresActiveWar: true
        })
      })
    ])
  }),

  war_crown_compact: Object.freeze({
    id: 'war_crown_compact',
    name: 'The War of the Crown and the Compact',
    kind: 'claimant_host_conflict',
    openingDay: 58,
    theatre: 'Valedorn Crownlands · Blackfen · Frostgate Outer Hall',
    belligerents: ['Garamov Domain', 'Ducal House Vael and its claimant host'],
    leaders: ['Grand Duke Eldar Garamov', 'Duke Roderic Vael', 'Queen Isolde Valemont', 'Prince Edric Aldricson', 'Lady Maerwynn Solmere'],
    opposingForce: 'House Vael’s 5,500-veteran host: the 3,200-strong Iron Pike Square, the 1,400-strong Black Stave Crossbows and the 900-strong Red Mantle Household Reserve. The earlier 10,000-person hostile coalition at Frostgate Outer Hall remains a separate recorded standoff; this campaign does not silently assign the other 4,500 to House Vael.',
    cause: 'Following King Aldric III’s death, Duke Roderic Vael turns his central-command claim into armed coercion. He demands compulsory military passage through the Garamov Domain and authority to overrule the First Garamov Compact in the name of continental unity.',
    objective: 'Defend the Compact without declaring the whole Valedorn Crownlands an enemy, expose the legal limits of Roderic’s authority, and prevent the claimant crisis from consuming Frostgate.',
    stages: Object.freeze([
      Object.freeze({
        number: 1, day: 58, kind: 'opening',
        title: 'The Vael Articles Against the Compact',
        locationId: 'frostgate',
        summary: 'Duke Roderic Vael presents his compulsory passage articles at Frostgate Outer Hall and names House Vael’s 5,500-veteran pike-and-crossbow corps as their enforcement arm.'
      }),
      Object.freeze({
        number: 2, day: 64, kind: 'battle',
        title: 'The Pike Wall at Frostgate',
        summary: 'Duke Roderic Vael commits House Vael’s 5,500-veteran pike-and-crossbow host against the Compact gate. The claimant host’s battlefield conduct and the Domain’s response remain unresolved until the player acts.',
        battle: Object.freeze({
          battleId: 'campaign_war_crown_compact_battle_01',
          campaignId: 'war_crown_compact',
          campaignStage: 2,
          scenarioId: 'frostgate_pass',
          locationId: 'frostgate',
          enemyPolityId: 'valedorn',
          enemyName: 'Ducal House Vael · 5,500 Veteran Pike-and-Crossbow Host',
          enemyCommanderName: 'Duke Roderic Vael',
          enemyComposition: Object.freeze({ infantry: 0.55, heavyInfantry: 0.12, cavalry: 0.08, archers: 0.25 }),
          battleTitle: 'The Pike Wall at Frostgate',
          battleSubtitle: 'Campaign Day 64 · Roderic Vael commits the House Vael veteran core against the Compact gate.',
          enemyCountScale: 2.15
        })
      }),
      Object.freeze({
        number: 3, day: 71, kind: 'reckoning',
        title: 'The Seven-Hundred-Step Parley',
        locationId: 'frostgate',
        summary: 'Duke Roderic Vael and Eldar Garamov meet under sealed safe-conduct at the Frostgate Outer Hall threshold. The parley decides whether Vael’s host disarms, withdraws, or continues its claim by force.'
      })
    ])
  }),

  war_four_ledgers: Object.freeze({
    id: 'war_four_ledgers',
    name: 'The War of the Four Ledgers',
    kind: 'economic_and_maritime_conflict',
    openingDay: 82,
    theatre: 'Goldmere · Tiravel · Kraken’s Reach · Frostgate Exchange Yard',
    belligerents: ['Garamov Domain as a protected grain customer and convoy partner', 'Ordel river interests', 'Skeld maritime command'],
    leaders: ['Grand Duke Eldar Garamov', 'Empress Talia Ordel', 'Sea-Empress Ysra Hald', 'Jorin Vass', 'High Admiral Hakon Strom', 'Guildmistress Verena Bargewell', 'Mina Pell', 'Countess Elsbeth of Goldmere'],
    opposingForce: 'High Admiral Hakon Strom’s Iron-Boom Fleet, the 420-marine Chain Guard and the 280-marine Greywake Boarding Company; the Ordel counterparty is commanded by River Marshal Jorin Vass. This is a convoy and blockade conflict, not a formal Garamov–Skeld war. The eleven-barge convoy carries 640 tonnes: Ashen Bell (60t, Captain Hareth Venn), Measure’s Due (58t, Captain Selka Oris), Winter’s Hearth (58t, Captain Bren Tal), Silver Reed (58t, Captain Mero Cask), Gold Thread (58t, Captain Dalen Quist), Blue Oar (58t, Captain Ressa Pell), Northbound Oath (58t, Captain Varlan Tern), Red Mill (58t, Captain Ilyra Fen), Last Granary (58t, Captain Odrin Mare), Frostward (58t, Captain Sella Thorn) and The Warrant (58t, Captain Jorren Vale).',
    cause: 'Sea-Empress Ysra Hald uses the Kraken’s Reach Iron Boom to delay the eleven-barge winter grain convoy insured through Guildmistress Verena Bargewell. Empress Talia Ordel orders River Marshal Jorin Vass to hold the counter-ledger and refuses the Skeld toll demand. Mina Pell carries the disputed manifests; Countess Elsbeth of Goldmere controls the grain release warrant.',
    objective: 'Keep the winter grain corridor open, verify all four competing ledgers, and avoid allowing a commercial blockade to become a false legal war against either entire empire.',
    stages: Object.freeze([
      Object.freeze({
        number: 1, day: 82, kind: 'opening',
        title: 'Four Ledgers, One Winter Granary',
        locationId: 'frostgate',
        summary: 'Empress Talia Ordel, Sea-Empress Ysra Hald, Guildmistress Verena Bargewell, Mina Pell, and Countess Elsbeth dispute the same eleven-barge grain manifest and the protection fees attached to it.'
      }),
      Object.freeze({
        number: 2, day: 88, kind: 'battle',
        title: 'The Iron Boom Convoy Engagement',
        summary: 'High Admiral Hakon Strom’s Iron-Boom Fleet and marines intercept the eleven-barge winter grain convoy at Kraken’s Reach. The encounter concerns passage, cargo and convoy protection; it does not itself declare a war on all of Skeld or Ordel.',
        battle: Object.freeze({
          battleId: 'campaign_war_four_ledgers_battle_01',
          campaignId: 'war_four_ledgers',
          campaignStage: 2,
          scenarioId: 'skeld_coastal_harbour',
          locationId: 'krakens_reach',
          enemyPolityId: 'skeld',
          enemyName: 'High Admiral Hakon Strom’s Iron-Boom Fleet and Skeld Marines',
          enemyCommanderName: 'High Admiral Hakon Strom',
          enemyComposition: Object.freeze({ infantry: 0.32, heavyInfantry: 0.30, cavalry: 0.05, archers: 0.33 }),
          battleTitle: 'The Iron Boom Convoy Engagement',
          battleSubtitle: 'Campaign Day 88 · Eleven grain barges and their escort are caught at Kraken’s Reach.',
          enemyCountScale: 1.95
        })
      }),
      Object.freeze({
        number: 3, day: 95, kind: 'reckoning',
        title: 'The Four Signatures at Frostgate Exchange',
        locationId: 'frostgate',
        summary: 'Talia Ordel, Ysra Hald, Verena Bargewell, and Elsbeth of Goldmere must reconcile the river toll, Iron Boom passage fee, convoy insurance, and the Domain’s grain reserve entry before the eleven-barge cargo is released.'
      })
    ])
  }),

  war_northern_pastures: Object.freeze({
    id: 'war_northern_pastures',
    name: 'The War of the Northern Pastures',
    kind: 'formal_steppe_border_war',
    openingDay: 107,
    theatre: 'Eastwind Ridge · Eastwind Beacon · Ordu-Tengir approaches',
    belligerents: ['Garamov Domain', 'Eastern Steppe Empire'],
    leaders: ['Grand Duke Eldar Garamov', 'Great Khan Arslan Temur', 'Khasar Tegin', 'Saran Temur', 'Tumar Bek'],
    opposingForce: 'An 8,400-rider Steppe expeditionary host assembled under Great Khan Arslan Temur: the 2,100-rider Eastwind Tumen, the 1,900-rider Red Grass Tumen, the 1,600-rider Horsewind Tumen, the 1,400-rider Saltpan Tumen and the 1,400-rider Sun-Track Remount Guard. Khasar Tegin commands the forward tumens; Tumar Bek enforces the pasture compact.',
    cause: 'Great Khan Arslan Temur demands permanent access to Red Grass Reach, Horsewind Plain and Saltpan Run, and four water rights at Eastwind Spring, Greyglass Well, Tumar’s Ford and Saran’s Cistern. Khasar Tegin’s 8,400-rider expedition has already crossed the surveyed frontier and raised Steppe standards at all four wells. Its forward relay and supply command remains at Eastwind Ridge. Tumar Bek refuses to certify the occupation as a lawful shared-use compact.',
    objective: 'Break Khasar Tegin’s forward relay at Eastwind Ridge, deny the Steppe Empire unilateral control of Red Grass Reach, Horsewind Plain and Saltpan Run, and force a lawful shared-use water compact without attempting to conquer the Steppe Empire.',
    stages: Object.freeze([
      Object.freeze({
        number: 1, day: 107, kind: 'opening',
        title: 'The Four Wells Oath',
        formalWar: Object.freeze({
          id: 'war_northern_pastures_steppe_vs_garamov',
          name: 'The War of the Northern Pastures',
          attackerPolityId: 'steppe',
          defenderPolityId: 'garamov_domain',
          casusBelli: 'frontier_violation',
          warGoals: Object.freeze(['eastwind_beacon'])
        }),
        locationId: 'blackthorne_keep',
        summary: 'Great Khan Arslan Temur sends Saran Temur and Tumar Bek with his written demand for Red Grass Reach, Horsewind Plain and Saltpan Run, plus Eastwind Spring, Greyglass Well, Tumar’s Ford and Saran’s Cistern. Khasar Tegin’s riders have already crossed the surveyed frontier and raised Steppe standards at the four wells. Eldar rejects the unilateral claim under the frontier Compact; the Eastern Steppe Empire declares its formal campaign against the Domain.'
      }),
      Object.freeze({
        number: 2, day: 114, kind: 'battle',
        title: 'The Red Grass Field Clash at Eastwind Ridge',
        summary: 'Khasar Tegin’s forward tumens meet the Black Banner near Eastwind Beacon as the Domain contests the Steppe relay and the four occupied wells. Victory, defeat and the fate of the fort are determined through the live battle.',
        battle: Object.freeze({
          battleId: 'campaign_war_northern_pastures_battle_01',
          campaignId: 'war_northern_pastures',
          campaignStage: 2,
          scenarioId: 'steppe_open_plains',
          locationId: 'eastwind_beacon',
          enemyPolityId: 'steppe',
          enemyName: 'Khasar Tegin’s Steppe Expeditionary Tumens',
          enemyCommanderName: 'Khasar Tegin',
          enemyComposition: Object.freeze({ infantry: 0.08, heavyInfantry: 0.06, cavalry: 0.56, archers: 0.30 }),
          battleTitle: 'The Red Grass Field Clash at Eastwind Ridge',
          battleSubtitle: 'Campaign Day 114 · The Black Banner counterstrikes the Steppe relay fort; Khasar Tegin leads Arslan Temur’s 8,400-rider expedition.',
          enemyCountScale: 2.25,
          captureOnVictory: true,
          captureOnDefeat: true,
          requiresActiveWar: true
        })
      }),
      Object.freeze({
        number: 3, day: 121, kind: 'battle',
        title: 'The Second Spear at Eastwind',
        summary: 'Great Khan Arslan Temur commits a second field column to the Eastwind Beacon road. The engagement follows the first battle’s recorded losses and territorial state rather than resetting the campaign.',
        battle: Object.freeze({
          battleId: 'campaign_war_northern_pastures_battle_02',
          campaignId: 'war_northern_pastures',
          campaignStage: 3,
          scenarioId: 'steppe_open_plains',
          locationId: 'eastwind_beacon',
          enemyPolityId: 'steppe',
          enemyName: 'Great Khan Arslan Temur’s Second Steppe Tumen',
          enemyCommanderName: 'Great Khan Arslan Temur',
          enemyComposition: Object.freeze({ infantry: 0.08, heavyInfantry: 0.06, cavalry: 0.56, archers: 0.30 }),
          battleTitle: 'The Second Spear at Eastwind',
          battleSubtitle: 'Campaign Day 121 · Arslan Temur commits the second field column to the Eastwind Beacon road.',
          enemyCountScale: 2.35,
          captureOnVictory: true,
          captureOnDefeat: true,
          requiresActiveWar: true
        })
      })
    ])
  })
});

/**
 * Completed pre-campaign conflicts are archival history, not live campaign
 * declarations. They must never be inserted into WAR_CAMPAIGN_CATALOG or
 * passed to the active territorial-war engine.
 */
export const HISTORICAL_CAMPAIGN_REGISTER = Object.freeze([
  Object.freeze({
    id: 'historical_red_thaw_frostgate',
    name: 'The Red Thaw of Frostgate — The War of the Broken Compact',
    status: 'completed_pre_campaign',
    era: 'Eldar age 25 · Late winter · Seven years before Campaign Day 1',
    theatre: 'Frostgate Watershed · Frostgate Citadel · Whitebarrow · Gatewatch',
    belligerents: Object.freeze(['Garamov Domain', '14,000-person coalition led by King Arveth II (deposed former King of Garam)']),
    leaders: Object.freeze([
      'Eldar Garamov',
      'King Arveth II (deposed former King of Garam)',
      'King Rovan III (Garam; defensive containment outside the Domain)',
      'Cedric Ravenshield',
      'Ser Kael Draven',
      'Toğrul Garamov (household champion)',
      'Torren Reed',
      'Harlan Wycliffe',
      'Korvin Varga'
    ]),
    cause: 'Deposed King Arveth II of Garam led a 14,000-person coalition of allied Lesser Crown contingents and contracted formations against the restored Garamov Domain under a disputed mineral-survey claim. Arveth had ordered Roderan’s public execution when Eldar was fifteen; he was deposed before Eldar’s age-twenty meeting with King Rovan III. Rovan was already reigning by that meeting and did not order the execution or the invasion. The coalition violated the closed frontier and committed atrocities at Whitebarrow and Gatewatch. The First Compact was breached by de facto Crown occupation, not lawfully repealed; the Second Garamov Compact restored formal recognition.',
    opposingForce: '14,000-person foreign coalition: 4,500 vanguard; 5,500 supporting host; 4,000 rear and logistics formation. This force is not Garam’s Imperial Army.',
    domainForce: '650 mobilized sworn Black Banner members drawn from the existing 1,000-sworn establishment, plus 400 mobilized existing Domain defenders: 270 Wardens/boundary personnel and 130 fort-garrison personnel drawn from the existing 700-person security establishment. Toğrul is outside both totals.',
    domainDefenderComposition: Object.freeze({ total: 400, wardensAndBoundaryPatrols: 270, fortGarrison: 130 }),
    commandAndSupport: 'Eldar retained supreme command; Cedric remained second-in-command; Kael led the assault; Torren supplied reconnaissance; Harlan managed stores and movement; Korvin Varga commanded the external Deep Reach Frost-Ledger Closure operation, using verified external intelligence and denying only confirmed supply passages. The Deep Reach had no registered entrance inside the surveyed Domain, no complete map, and supplied no troops.',
    deepReachOperation: Object.freeze({ name: 'Frost-Ledger Closure', commander: 'Korvin Varga', scope: 'External Deep Reach passages and transfer points beyond the closed surveyed Domain frontier only', limits: 'Verified passages only; no registered entrance inside the Domain; no complete underworks map; no troops or command authority over Banner and Domain forces.' }),
    casualtyAccounting: Object.freeze({ status: 'provisional_estimate', note: 'Provisional theatre return pending named-roll and custody-roll reconciliation. Arithmetic remainders are not proof that the unlisted personnel were unwounded or fully fit for duty.' }),
    outcome: Object.freeze({
      enemyInitialStrength: 14000,
      enemyKilled: 5200,
      enemySurrendered: 8800,
      blackBannerMobilized: 650,
      blackBannerKilled: 34,
      blackBannerWounded: 71,
      blackBannerNoKilledOrWoundedEntry: 545,
      domainDefendersMobilized: 400,
      domainDefendersKilled: 48,
      domainDefendersNotRecordedKilled: 352,
      domainWounded: null,
      civilianCasualties: null,
      invaderAccountingReconciles: true,
      blackBannerDeploymentReconciles: true,
      domainDefenderDeploymentReconciles: true
    }),
    politicalSettlement: 'The three-day northern storm, restricted approaches and limited road capacity prevented the coalition from concentrating its full force. Arveth II died while armed and actively resisting after refusing the opportunity to surrender. Rovan III was already King of Garam, did not order Roderan’s execution or the invasion, and contained the foreign threat on the Garam side of the frontier. After the defeat, Rovan, Eldar and the Seven Hearths sealed the Second Garamov Compact, renewing the First Compact’s reciprocal principles and restoring formal recognition of the Domain and Eldar’s Grand Dukedom. No Garam Imperial Army formation entered the Domain without Eldar’s express permission. Whitebarrow/Gatewatch restitution was to be assessed against the surviving administrations of the participating allied Lesser Crown contingents, separately from Domain taxation and mineral revenue and not paid by Rovan’s Garam treasury.',
    continuity: Object.freeze([
      'Separate from Frostgate Relief at Eldar age 18.',
      'Separate from Widow’s Notch at age 24 and its fixed 11 dead, 22 wounded, 14 Wardens rescued and right-shoulder-lames wound.',
      'Precedes the age-26 winter-crossing error, Elira’s death in custody at age 27 and the age-28 Greybridge operation.',
      'Separate from the pre-Banner Siege of Frostwall and Shaft Nine.',
      'Rovan III remains the King of Garam on Campaign Day 1.',
      'Does not add to the 1,000-sworn Banner, 700 permanent Domain-security personnel or mapped-polity counts.'
    ]),
    sourcePath: 'manuscript/eldar-garamov/red-thaw-of-frostgate.md'
  })
]);

export function getHistoricalCampaignRecord(campaignId) {
  return HISTORICAL_CAMPAIGN_REGISTER.find(record => record.id === campaignId) || null;
}

export function getWarCampaignStageSpec(campaignId, stageNumber) {
  const campaign = WAR_CAMPAIGN_CATALOG[campaignId];
  if (!campaign) return null;
  return campaign.stages.find(stage => stage.number === Number(stageNumber)) || null;
}

export function applyWarCampaignStageAction(state, action, currentDay, declareWar) {
  if (!state?.politics || !action?.campaignId) {
    return { ok: false, reason: 'War campaign state or action is missing.' };
  }
  const campaign = WAR_CAMPAIGN_CATALOG[action.campaignId];
  const stage = getWarCampaignStageSpec(action.campaignId, action.stage);
  if (!campaign || !stage) {
    return { ok: false, reason: `Unknown war campaign stage: ${action.campaignId} / ${action.stage}.` };
  }
  if (!Array.isArray(state.politics.warCampaigns)) state.politics.warCampaigns = [];
  let record = state.politics.warCampaigns.find(item => item.id === campaign.id);
  if (!record) {
    record = {
      id: campaign.id,
      name: campaign.name,
      kind: campaign.kind,
      theatre: campaign.theatre,
      belligerents: [...campaign.belligerents],
      leaders: [...campaign.leaders],
      opposingForce: campaign.opposingForce,
      cause: campaign.cause,
      objective: campaign.objective,
      status: 'active',
      openingDay: currentDay,
      formalWarId: null,
      stageHistory: [],
      battles: [],
      totalDomainFatalities: 0,
      totalDomainWounded: 0,
      totalEnemyLosses: 0
    };
    state.politics.warCampaigns.unshift(record);
  }
  if (record.stageHistory.some(item => item.stage === stage.number)) {
    return { ok: false, duplicate: true, reason: `${campaign.name} stage ${stage.number} has already been recorded.` };
  }

  if (stage.formalWar) {
    const activeWar = state.livingRealm?.activeWars?.find(item => item.id === stage.formalWar.id && item.status === 'active');
    const concludedWar = state.livingRealm?.concludedWars?.find(item => item.id === stage.formalWar.id);
    if (!activeWar && !concludedWar) {
      if (typeof declareWar !== 'function') {
        return { ok: false, reason: `The formal war declaration callback is unavailable for ${campaign.name}.` };
      }
      const declared = declareWar(stage.formalWar);
      if (!declared?.ok) return { ok: false, reason: declared?.message || `The formal declaration for ${campaign.name} failed.` };
      record.formalWarId = stage.formalWar.id;
    } else if (activeWar) {
      record.formalWarId = activeWar.id;
    } else if (concludedWar) {
      record.formalWarId = concludedWar.id;
    }
  }

  const choiceIndex = Math.max(0, Math.min(2, Number(action.choiceIndex) || 0));
  record.stageHistory.push({
    stage: stage.number,
    day: currentDay,
    title: stage.title,
    choiceIndex,
    choiceLabel: String(action.choiceLabel || `Choice ${choiceIndex + 1}`)
  });
  record.lastStageDay = currentDay;

  let battle = stage.battle ? { ...stage.battle } : null;
  if (battle?.requiresActiveWar) {
    const active = state.livingRealm?.activeWars?.some(item => item.id === record.formalWarId && item.status === 'active');
    if (!active) battle = null;
  }
  if (stage.kind === 'reckoning') {
    record.resolutionChoice = String(action.choiceLabel || `Choice ${choiceIndex + 1}`);
    record.chapterStatus = 'reckoning_recorded';
    if (campaign.id === 'war_crown_compact') {
      record.outcomePath = [
        'vael_articles_referred_to_high_court',
        'monitored_house_vael_withdrawal',
        'armed_claim_continues'
      ][choiceIndex];
    } else if (campaign.id === 'war_four_ledgers') {
      record.outcomePath = [
        'neutral_four_party_convoy_charter',
        'verified_fees_paid_and_cargo_released',
        'skeld_convoy_privileges_suspended'
      ][choiceIndex];
    }
  }

  if (battle) {
    state.politics.pendingCampaignBattle = {
      campaignId: campaign.id,
      stage: stage.number,
      battleId: battle.battleId,
      locationId: battle.locationId,
      enemyPolityId: battle.enemyPolityId,
      title: battle.battleTitle,
      status: 'ready'
    };
  }
  return {
    ok: true,
    record,
    battle,
    message: `${campaign.name} · Campaign Day ${currentDay}: ${stage.title} recorded.`
  };
}

export function recordWarCampaignBattle(state, aftermath, currentDay) {
  const campaignId = aftermath?.campaignId;
  if (!campaignId || !state?.politics?.warCampaigns) return null;
  const record = state.politics.warCampaigns.find(item => item.id === campaignId);
  if (!record) return null;
  const battleId = String(aftermath.battleId || '');
  if (!battleId || record.battles.some(item => item.battleId === battleId)) return record;
  const battle = {
    battleId,
    day: currentDay,
    stage: Number(aftermath.campaignStage || 0),
    title: aftermath.title || aftermath.battleTitle || battleId,
    locationId: aftermath.locationId || null,
    enemyPolityId: aftermath.enemyPolityId || null,
    enemyName: aftermath.enemyName || null,
    enemyCommanderName: aftermath.enemyCommanderName || null,
    outcome: aftermath.outcome,
    playerLosses: Math.max(0, Number(aftermath.playerLosses || 0)),
    fatalities: Math.max(0, Number(aftermath.fatalities || 0)),
    wounded: Math.max(0, Number(aftermath.woundedRecoverable || 0)),
    enemyLosses: Math.max(0, Number(aftermath.enemyLosses || 0)),
    prisonersCaptured: Math.max(0, Number(aftermath.prisonersCaptured || 0))
  };
  record.battles.push(battle);
  record.totalDomainFatalities += battle.fatalities;
  record.totalDomainWounded += battle.wounded;
  record.totalEnemyLosses += battle.enemyLosses;
  record.lastBattleDay = currentDay;
  record.lastBattleOutcome = battle.outcome;
  state.politics.pendingCampaignBattle = null;
  return record;
}
