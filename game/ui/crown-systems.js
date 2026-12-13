/**
 * Crown Systems — actionable statecraft dashboard.
 * Every control issues an authoritative simulation command; this view has no local fake state.
 */
import { POLITIES, SEVEN_ELECTORS, CANON_SETTLEMENTS, CANON_CHARACTERS } from '../canon-data.js';
import {
  PROVINCIAL_INFRASTRUCTURE_CATALOG,
  STATE_DOCTRINES,
  POLITY_GOVERNMENT_RULES,
  crownSystemsSummary,
  ensureCrownSystems
} from '../crown-systems.js';
import { esc } from '../ui-chrome.js';

const option = (value, label, selected = false) =>
  `<option value="${esc(value)}" ${selected ? 'selected' : ''}>${esc(label)}</option>`;
const fmt = value => Number(value || 0).toLocaleString();

export function renderCrownSystemsDrawerHTML(sim) {
  const s = sim.state;
  const cs = ensureCrownSystems(s);
  const summary = crownSystemsSummary(s, sim.graph);
  const locationId = s.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const electors = (s.politics?.electors || SEVEN_ELECTORS).map(e => ({
    id: e.characterId || e.id, name: e.name || e.holder, leaning: e.leaning || 'undecided'
  }));
  const knownCouncil = ['aliya_jamiyeva','cedric_ravenshield','serella_garamov','odran_voss','cassian_garamov','lucien_veyne'];
  const favorHolders = [...new Map([...electors, ...knownCouncil.map(id=>({id,name:id.replace(/_/g,' ')}))].map(x=>[x.id,x])).values()];
  const motions = cs.council.motions.filter(m=>!['passed','rejected','withdrawn'].includes(m.status));
  const passedWarMotions = cs.council.motions.filter(m=>m.type==='war_declaration'&&m.status==='passed');
  const campaigns = cs.wars.filter(w=>w.status==='active');
  const pendingDrafts = cs.peaceDrafts.filter(d=>d.status==='pending_ratification');
  const networks = s.roguery?.spyNetworks || [];
  const sites = [
    ...CANON_SETTLEMENTS.map(x=>({id:x.id,name:x.name})),
    ...(s.worldExpansion?.generatedLocations||[]).map(x=>({id:x.id,name:x.name||x.id}))
  ];
  const uniqueSites = [...new Map(sites.map(x=>[x.id,x])).values()];
  const activeCells = summary.activeInsurgencies;
  const money = fmt(s.economy?.treasurySM);
  const grain = fmt(s.economy?.grainStoresT);
  const safe = (text)=>esc(text || '—');
  const section = (title,inner,desc='')=>`<section class="drawer-section" style="margin-bottom:14px"><h3>${title}</h3>${desc? `<p style="font-size:12px;color:var(--ink-muted);margin:0 0 9px">${desc}</p>`:''}${inner}</section>`;
  const selectSites = (id, selected = locationId) => `<select id="${id}" style="min-width:180px;max-width:100%">${uniqueSites.map(x=>option(x.id,x.name,x.id===selected)).join('')}</select>`;
  const selectPolity = (id, excludeDomain = true) => `<select id="${id}" style="min-width:180px;max-width:100%">${POLITIES.filter(p=>!excludeDomain||p.id!=='garamov_domain').map(p=>option(p.id,p.name)).join('')}</select>`;

  const councilHtml = section('Charter Ballots & Political Favors',`
    <div class="kv-row"><span>Open motions</span><strong>${motions.length}</strong></div>
    <div class="kv-row"><span>Unspent written favors</span><strong>${summary.favorCount}</strong></div>
    <label class="crown-field">Motion title<input id="crown-motion-title" maxlength="140" placeholder="e.g. Winter Grain Reserve Amendment"></label>
    <div class="action-row"><select id="crown-motion-type">
      ${['war_declaration','mobilization','domain_law','compact_amendment','succession','treaty_ratification','intelligence_authorization','infrastructure_charter','doctrine_reform'].map(x=>option(x,x.replace(/_/g,' '))).join('')}
    </select><select id="crown-motion-scope">${option('war_council','War Council')}${option('seven_electors','Seven Electors')}</select>
    <button type="button" data-action="crown-create-motion">Issue sealed motion</button></div>
    <div style="margin-top:10px"><strong>Open ballots</strong>${motions.length?motions.map(m=>`<div class="kv-row"><span>${safe(m.title)}<small style="display:block;color:var(--ink-muted)">${m.status} · ${m.votes.length}/${m.voterIds.length} delivered ballots</small></span><strong>${m.votes.filter(v=>v.vote==='yes').length} / ${m.quorumRequired} yes</strong></div>`).join(''):'<p class="empty-state">No open motions.</p>'}</div>
    <div class="action-row" style="margin-top:10px"><select id="crown-favor-holder">${favorHolders.map(x=>option(x.id,x.name)).join('')}</select><input id="crown-favor-silver" type="number" min="0" step="50" value="500" aria-label="Silver Marks"><input id="crown-favor-grain" type="number" min="0" step="5" value="0" aria-label="Grain tonnes"><select id="crown-favor-permit"><option value="">No transit concession</option>${POLITIES.filter(p=>p.id!=='garamov_domain').map(p=>option(p.id,`Entry permit: ${p.name}`)).join('')}</select><button type="button" data-action="crown-buy-favor">Buy written favor</button></div>
    <div style="margin-top:8px">${cs.council.favors.filter(f=>f.status==='owed').map(f=>`<div class="kv-row"><span>${safe(f.obligorId)} · ${f.consideration.paidSM} SM / ${f.consideration.grainT} t</span><button type="button" data-action="crown-call-favor" data-favor="${esc(f.id)}">Call on motion…</button></div>`).join('')||'<p class="empty-state">No favors are owed.</p>'}</div>
  `, 'Votes only count after the named voter receives the sealed ballot. The Seven Electors cannot convene before the Day 5 summons reach Blackthorne Keep.');

  const lawHtml = section('Domain Law & Compact Amendments',`
    <div class="kv-row"><span>Frontier tariff</span><strong>${cs.domainLaws.frontierTariffPct}%</strong></div>
    <div class="kv-row"><span>Reservist call-up ceiling</span><strong>${cs.domainLaws.reservistCallUpPct}% · ${fmt(s.logistics?.domainForces?.reservistCallUpMax ?? s.logistics?.domainForces?.reservistsMax)} reservists</strong></div>
    <div class="kv-row"><span>Regency authority</span><strong>${safe(cs.domainLaws.regencyAuthority)}</strong></div>
    <div class="action-row"><select id="crown-law-motion">${cs.council.motions.filter(m=>m.status==='passed'&&['domain_law','compact_amendment'].includes(m.type)).map(m=>option(m.id,`#${m.number} ${m.title}`)).join('')||option('','No passed law motion')}</select>
      <select id="crown-law-id">${option('frontierTariffPct','Frontier tariff (%)')}${option('reservistCallUpPct','Reservist call-up (%)')}${option('regencyAuthority','Regency authority')}${option('compactGrainReserve','Compact grain reserve')}</select>
      <input id="crown-law-value" placeholder="Value" value="3"><button type="button" data-action="crown-set-law">Ratify provision</button></div>
  `, 'Law changes require a passed, recorded motion. The Closed Frontier tariff remains within its canonical 2–4% band.');

  const spyHtml = section('Intelligence Operations & Diplomatic Dispatches',`
    <div class="action-row"><select id="crown-intel-target">${networks.map(n=>option(n.targetId,n.name||n.targetId)).join('')||option('','No mapped spy stations')}</select><select id="crown-intel-type">${option('counter_espionage','Counter-espionage')}${option('infiltrate_court','Court infiltration')}${option('intercept_couriers','Courier interception')}</select><button type="button" data-action="crown-start-intel">Fund operation</button></div>
    <div class="kv-row"><span>Active / reporting operations</span><strong>${summary.activeIntelligence.length}</strong></div>
    ${summary.activeIntelligence.map(op=>`<div class="kv-row"><span>${safe(op.operationType)} · ${safe(op.targetId)}</span><strong>${safe(op.status)}</strong></div>`).join('')}
    <div class="action-row" style="margin-top:10px">${selectPolity('crown-dispatch-polity')}<select id="crown-dispatch-type">${['non_aggression','grain_security','neutrality_guarantee','frontier_patrol','truce'].map(x=>option(x,x.replace(/_/g,' '))).join('')}</select><input id="crown-dispatch-message" maxlength="240" placeholder="Written terms"><button type="button" data-action="crown-send-dispatch">Dispatch by courier</button></div>
    ${cs.diplomaticDispatches.slice(0,6).map(d=>`<div class="kv-row"><span>${safe(d.targetPolityId)} · ${safe(d.dispatchType)}</span><strong>${safe(d.status)}</strong></div>`).join('')}
  `, 'Intelligence and diplomatic reports remain unknown until the Living Realm courier network physically delivers them.');

  const warHtml = section('Campaign Ledger, War Score & Peace Drafter',`
    <div class="action-row">${selectPolity('crown-war-target')}<select id="crown-war-motion">${passedWarMotions.map(m=>option(m.id,`#${m.number} ${m.title}`)).join('')||option('','No passed war motion')}</select><button type="button" data-action="crown-declare-campaign">Open campaign</button></div>
    ${campaigns.length?campaigns.map(w=>{const score=sim.state.politics.crownSystems.wars.find(x=>x.id===w.id)?.lastWarScore||0;return `<div class="kv-row"><span>${safe(w.defenderPolityId)}<small style="display:block;color:var(--ink-muted)">${w.id}</small></span><strong>${score}/100</strong></div>`;}).join(''):'<p class="empty-state">No active campaign ledger.</p>'}
    <div class="action-row" style="margin-top:8px"><select id="crown-peace-war">${campaigns.map(w=>option(w.id,w.defenderPolityId)).join('')||option('','No active campaign')}</select><select id="crown-peace-type">${option('truce','Time-limited truce')}${option('reparations','Reparations (SM)')}${option('cede_location','Cede occupied location')}${option('military_access','Military access')}${option('hostage_exchange','Hostage exchange')}${option('claim_recognition','Claim recognition')}</select><input id="crown-peace-ref" maxlength="96" placeholder="Location / route / person ID" aria-label="Peace term reference"><input id="crown-peace-value" type="number" min="1" value="30" aria-label="Truce days or reparations"><button type="button" data-action="crown-draft-peace">Draft peace term</button></div>
    ${pendingDrafts.map(d=>`<div class="kv-row"><span>${safe(d.targetPolityId)} · ${d.demands.map(x=>x.type).join(', ')}<small style="display:block;color:var(--ink-muted)">${d.leverageCost} leverage committed</small></span><button type="button" data-action="crown-seal-peace" data-draft="${esc(d.id)}">Seal treaty</button></div>`).join('')}
  `, 'War leverage is recalculated from verified battle outcomes, active siege works, recorded depot occupation and real route blockades. A cession requires physical occupation evidence.');

  const armyHtml = section('Black Banner Company Loadouts',`
    ${(s.logistics?.blackBanner?.companies||[]).map(company=>{
      const loadout=cs.companyLoadouts[company.id]||{};
      return `<div class="crown-loadout" data-company="${esc(company.id)}" style="border:1px solid var(--panel-border);padding:8px;border-radius:6px;margin:7px 0">
        <strong>${safe(company.name)} · ${company.strength} fit / 160 sworn</strong>
        <div class="action-row">
          ${[['shieldbearers','Shields'],['mountainScouts','Scouts'],['crossbowmen','Crossbows'],['sappers','Sappers']].map(([key,label])=>`<label style="font-size:11px">${label}<input type="number" min="0" max="100" data-loadout="${key}" value="${Number(loadout[key]||0)}" style="width:56px"></label>`).join('')}
          <button type="button" data-action="crown-set-loadout" data-company="${esc(company.id)}">Issue loadout</button>
        </div></div>`;
    }).join('')}
  `, 'Each allocation must total 100%. Procurement is charged at the current recorded iron, timber, leather and fodder market prices.');

  const worksHtml = section('Provincial Infrastructure & State Doctrine',`
    <div class="action-row">${selectSites('crown-work-site')}<select id="crown-work-type">${Object.values(PROVINCIAL_INFRASTRUCTURE_CATALOG).map(b=>option(b.id,`${b.label} · ${fmt(b.costSM)} SM · ${b.buildDays}d`)).join('')}</select><button type="button" data-action="crown-build">Queue works</button></div>
    ${summary.infrastructureProjects.map(p=>`<div class="kv-row"><span>${safe(p.buildingId)} · ${safe(p.locationId)}</span><strong>${p.daysRemaining}d remaining</strong></div>`).join('')||'<p class="empty-state">No provincial work orders are active.</p>'}
    <div class="action-row" style="margin-top:10px"><select id="crown-doctrine">${Object.values(STATE_DOCTRINES).map(d=>option(d.id,`${d.label} · ${fmt(d.costSM)} SM · ${d.days}d`)).join('')}</select><button type="button" data-action="crown-research">Fund institutional reform</button></div>
    ${summary.unlockedDoctrines.map(id=>`<div class="kv-row"><span>${safe(STATE_DOCTRINES[id]?.label||id)}</span><strong>Ratified</strong></div>`).join('')}
    ${summary.doctrineQueue.map(p=>`<div class="kv-row"><span>${safe(STATE_DOCTRINES[p.doctrineId]?.label||p.doctrineId)}</span><strong>${p.daysRemaining}d remaining</strong></div>`).join('')}
  `, 'Construction and research consume actual Treasury funds and progress on the deterministic daily clock. Granaries add buffer capacity, not free food.');

  const unrestHtml = section('Coalitions, Unrest & Insurgency',`
    <div class="kv-row"><span>Active coalitions</span><strong>${summary.activeCoalitions.length}</strong></div>
    ${summary.activeCoalitions.slice(0,10).map(c=>`<div class="kv-row"><span>${safe(c.name)} · ${safe(c.locationId)}<small style="display:block;color:var(--ink-muted)">${safe(c.status)} · ${fmt(c.recruitmentEstimate)} potential</small></span><strong>${Math.round(c.unrestMeter)}%</strong></div>`).join('')||'<p class="empty-state">No regional coalition is currently organizing.</p>'}
    <div class="action-row" style="margin-top:8px">${selectSites('crown-relief-site')}<input id="crown-relief-tonnes" type="number" min="10" max="200" value="40"><button type="button" data-action="crown-relief">Distribute grain</button><button type="button" data-action="crown-suppress" data-method="warden_patrol">Warden pacification</button><button type="button" data-action="crown-suppress" data-method="grain_pacification">Grain pacification</button></div>
    ${activeCells.map(c=>`<div class="kv-row"><span>${safe(c.locationId)} · ${fmt(c.estimatedStrength)} estimated</span><strong>${safe(c.status)}</strong></div>`).join('')||'<p class="empty-state">No active insurgent cells.</p>'}
  `, 'Coalitions emerge from live regional unrest, local manpower and scarcity. Ultimata and reports travel through actual courier delays.');

  const assetsHtml = section('Physical Assets & House Chronicles',`
    <div class="action-row"><select id="crown-asset-recipient">${CANON_CHARACTERS.map(c=>option(c.id,c.name)).join('')}</select></div>
    ${summary.physicalAssets.map(a=>`<div class="kv-row"><span>${safe(a.name)}<small style="display:block;color:var(--ink-muted)">${safe(a.currentLocationId||'Location unverified')} · ${safe(a.status)}</small></span>${a.currentLocationId===locationId&&a.status==='held'? `<button type="button" data-action="crown-present-asset" data-asset="${esc(a.id)}">Present original</button>`:''}</div>`).join('')}
    <div class="kv-row"><span>Dynastic renown</span><strong>${summary.dynasticRenown} / 100</strong></div>
    <div class="kv-row"><span>Verified House Chronicles</span><strong>${cs.houseChronicles.length}</strong></div>
    ${summary.latestChronicles.map(x=>`<div class="kv-row"><span>${safe(x.title)}</span><strong>Day ${x.verifiedDay}</strong></div>`).join('')}
  `, 'The archive refuses to guess the location of historical letters, survey copies or charter components. An unverified original cannot be presented.');

  const govHtml = section('Polity Government & Institutional Rules',`
    ${Object.entries(POLITY_GOVERNMENT_RULES).map(([id,r])=>`<div class="kv-row"><span><strong>${safe(POLITIES.find(p=>p.id===id)?.name||id)}</strong><small style="display:block;color:var(--ink-muted)">${safe(r.government)} · ${safe(r.institution)}</small></span><small style="max-width:52%;text-align:right">${safe(r.preferredWarfare)}</small></div>`).join('')}
    <div class="action-row"><button type="button" data-action="crown-avarran-council" data-consent="true">Record Avarran Council consent</button><button type="button" data-action="crown-avarran-council" data-consent="false">Withhold consent</button><input id="crown-avarran-minute" maxlength="240" placeholder="Council of Banner Lords minutes"></div>
    <div class="action-row"><button type="button" data-action="crown-kurultai" data-consent="true">Record Kurultai consent</button><button type="button" data-action="crown-kurultai" data-consent="false">Withhold consent</button><input id="crown-kurultai-minute" maxlength="240" placeholder="Assembly minutes / source record"></div>
  `, 'Asymmetric government constraints are evaluated from recorded institutions, trade routes, and neutrality/treaty conditions.');

  return `
    <div class="drawer-hero-banner" style="min-height:95px">
      <div class="drawer-hero-caption"><strong>Crown Systems — The Living Charter</strong><small>Political, military, economic and diplomatic operations · authoritative campaign state</small></div>
    </div>
    <div class="drawer-section">
      <div class="kv-row"><span>Current location</span><strong>${safe(locationId)}</strong></div>
      <div class="kv-row"><span>Treasury</span><strong>${money} SM</strong></div>
      <div class="kv-row"><span>Domain grain</span><strong>${grain} t</strong></div>
      <div class="kv-row"><span>Campaign day</span><strong>${(s.meta?.totalDaysElapsed||0)+1}</strong></div>
    </div>
    ${councilHtml}${lawHtml}${spyHtml}${warHtml}${armyHtml}${worksHtml}${unrestHtml}${assetsHtml}${govHtml}
  `;
}
