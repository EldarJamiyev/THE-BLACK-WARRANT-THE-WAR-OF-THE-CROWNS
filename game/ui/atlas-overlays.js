/**
 * Priority 4 — Living World Atlas Layers & Clickable Location Dossier Panel (Sprint 5)
 *
 * Modular, toggleable map overlay controls and a crisp Location Dossier side panel
 * driven strictly by real Sprint 4 simulation state and surveyed canon geography.
 */

import { esc } from '../ui-chrome.js';
import { formatArtUrl } from '../canon-data.js';
import { renderHeraldicBannerHTML } from '../heraldry.js';
import { renderEntityChronicleHistoryHTML } from './chronicle-history.js';
import { MAP_LENS_LEGENDS } from '../map-renderer.js';
import {
  selectAtlasLayerState,
  selectLocationDossier,
  selectLocationsBrowser,
  selectWildernessCellInspection
} from '../selectors/world-intelligence.js';
import { isRebelOccupation } from '../territorial-engine.js';

export const DEFAULT_ATLAS_OVERLAYS = Object.freeze({
  settlements: true,
  frontiers: true,
  trade: true,
  flashpoints: true,
  watchLighting: true,
  characterPresence: false
});

export function renderAtlasOverlayControlsHTML(sim, overlays = DEFAULT_ATLAS_OVERLAYS) {
  const layerState = selectAtlasLayerState(sim);
  const c = layerState.available ? layerState.counts : {
    settlements: 0, fortifications: 0, activeTrade: 0, disruptedTrade: 0,
    couriers: 0, flashpoints: 0, disputedFrontiers: 0
  };
  const hr = sim?.state?.clock?.hour ?? 6;
  const watchLabel = (hr >= 5 && hr < 9) ? 'Dawn' : (hr >= 9 && hr < 17) ? 'High Watch' : (hr >= 17 && hr < 20) ? 'Dusk' : 'Night Watch';

  const items = [
    {
      id: 'settlements',
      label: 'Cities & Forts',
      meta: `${c.settlements} canon · 1,080 sites`
    },
    {
      id: 'frontiers',
      label: 'Disputed Frontiers',
      meta: `${c.disputedFrontiers} zones`
    },
    {
      id: 'trade',
      label: 'Trade Corridors',
      meta: `${c.activeTrade} open · ${c.disruptedTrade} disrupted`
    },
    {
      id: 'flashpoints',
      label: 'Active Flashpoints',
      meta: `${c.flashpoints} strained`
    },
    {
      id: 'watchLighting',
      label: 'Watch Lighting',
      meta: `${watchLabel} · 24h`
    },
    {
      id: 'characterPresence',
      label: 'Character Presence',
      meta: (() => {
        const lives = Object.values(sim?.state?.livingRealm?.characterLives || {});
        const strat = lives.filter(l => l.tier === 'strategic_actor').length;
        const moving = lives.filter(l => l.travelStatus === 'traveling').length;
        return `${strat} key · ${moving} traveling`;
      })()
    }
  ];

  return `
    <div class="atlas-overlay-list" role="group" aria-label="Living World Atlas Overlays">
      ${items.map(it => {
        const active = it.id === 'characterPresence' ? Boolean(overlays[it.id]) : overlays[it.id] !== false;
        return `
          <button type="button" class="atlas-overlay-toggle ${active ? 'active' : ''}" data-action="toggle-atlas-overlay" data-overlay="${it.id}" aria-pressed="${active ? 'true' : 'false'}">
            <span class="atlas-overlay-name">${esc(it.label)}</span>
            <span class="atlas-overlay-meta tabular">${esc(it.meta)}</span>
          </button>
        `;
      }).join('')}
      <button type="button" class="atlas-overlay-toggle atlas-overlay-toggle--debug ${sim?.state?.intelligence?.omniscientMapDebug ? 'active' : ''}" id="btnOmniscientObserver" data-action="toggle-omniscient-debug" aria-pressed="${sim?.state?.intelligence?.omniscientMapDebug ? 'true' : 'false'}" title="Debug override: reveal foreign armies beyond courier and watchtower sightlines">
        <span class="atlas-overlay-name">Omniscient Observer</span>
        <span class="atlas-overlay-meta tabular">${sim?.state?.intelligence?.omniscientMapDebug ? 'ON (ALL)' : 'FOG ACTIVE'}</span>
      </button>
    </div>
  `;
}

export function renderMapLegendHTML(lensId = 'political', compact = false, opts = {}) {
  const leg = MAP_LENS_LEGENDS[lensId] || MAP_LENS_LEGENDS.political;
  if (!leg) return '';
  const focalName = lensId === 'diplomacy' && opts?.focalPolityName ? opts.focalPolityName : '';
  const titleText = focalName ? `Diplomatic Standing: ${focalName}` : leg.title;
  const subText = focalName
    ? (opts.focalPolityId && opts.focalPolityId !== 'garamov_domain'
      ? `Showing allies, wars, vassals & rivalries of ${focalName} (click Domain to reset)`
      : 'Click any foreign realm on the map to inspect its diplomatic web')
    : (leg.subtitle || '');
  return `
    <div class="map-legend-card ${compact ? 'is-compact' : ''}" data-testid="map-legend-card" data-lens="${esc(lensId)}"${opts?.focalPolityId ? ` data-focal-polity="${esc(opts.focalPolityId)}"` : ''}>
      <div class="map-legend-head">
        <strong>${esc(titleText)}</strong>
        ${compact ? (focalName ? `<small>${esc(subText)}</small>` : '') : `<small>${esc(subText)}</small>`}
      </div>
      <div class="map-legend-items">
        ${(leg.items || []).map(it => `
          <div class="map-legend-row">
            <span class="map-legend-swatch pattern-${esc(it.pattern || 'solid')}" style="--swatch:${esc(it.color)}"></span>
            <span>${esc(it.label)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}


function renderLocationNarrative(loc) {
  const paragraphs = [];
  const region = loc.countyName ? loc.countyName + ', ' + (loc.regionName || loc.region) : (loc.regionName || loc.region || loc.polityName);
  const title = loc.subtitle ? ' (' + loc.subtitle + ')' : '';
  const role = loc.roleEmphasis?.summary || 'Its place is defined by its surveyed geography, population and connections.';
  paragraphs.push(loc.name + title + ' is recorded as a ' + String(loc.kind || loc.tier || 'settlement').toLowerCase()
    + ' in ' + region + ', within ' + loc.polityName + '. ' + role);
  const population = loc.population > 0 ? loc.population.toLocaleString() + ' residents' : 'no population figure in the active settlement record';
  const garrison = loc.garrison > 0 ? loc.garrison.toLocaleString() + ' garrisoned troops' : 'no separate garrison figure recorded';
  paragraphs.push('The current register records ' + population + ' and ' + garrison + '. The site stands on ' + String(loc.terrain || 'unclassified terrain').replace(/_/g, ' ')
    + ' at approximately ' + (loc.elevationM != null ? loc.elevationM : 'unrecorded') + ' metres. These figures describe the present survey and campaign state, not a claim about its entire past.');
  if (loc.infrastructure || loc.resources?.length || loc.economicRole) {
    const works = [loc.infrastructure, loc.economicRole].filter(Boolean).join('; ');
    const resources = loc.resources?.length ? 'Recorded resources include ' + loc.resources.join(', ') + '.' : '';
    paragraphs.push([works ? 'Its recorded works and civic or military infrastructure are ' + works + '.' : '', resources].filter(Boolean).join(' '));
  }
  paragraphs.push('The current authority register names ' + (loc.rulerName || loc.polityName) + ' as the recorded ruler or sovereign authority. Legal owner: ' + loc.polityName + '; current controller: ' + (loc.controllerPolityName || loc.polityName) + '. The distinction matters wherever command, occupation or local jurisdiction differs.');
  paragraphs.push('Regional access indicators show market access at ' + loc.marketAccessPct + '%, regional stability at ' + loc.regionalStabilityPct + '% and supply connection ' + (loc.supplyConnected ? 'available' : 'interrupted') + '. These are live strategic measures, not permanent properties of the place.');
  const corridors = (loc.tradeCorridors || []).map(item => item.name + ' (' + String(item.status || 'open') + ')');
  const networks = (loc.routeNetworks || []).map(item => item.name);
  const roads = (loc.connections || []).map(item => item.name + ' (' + item.distanceKm + ' km' + (item.sealed ? ', sealed' : '') + ')');
  const movement = [];
  if (roads.length) movement.push('surveyed connections to ' + roads.join(', '));
  if (corridors.length) movement.push('trade corridors ' + corridors.join(', '));
  if (networks.length) movement.push('named transport systems ' + networks.join(', '));
  if (movement.length) paragraphs.push('The site’s wider role is shaped by ' + movement.join('; ') + '. These links indicate recorded connections, not guaranteed safe passage or unlimited carrying capacity.');
  else paragraphs.push('No connected road, named route network or active trade corridor is presently attached to this site in the selected survey.');
  if (loc.isOccupied) paragraphs.push('The location is currently occupied by ' + (loc.occupierPolityName || 'a recorded occupying authority') + ', while its legal owner remains ' + loc.polityName + '. Occupation is distinct from ratified annexation.');
  const houses = (loc.seatedHouses || []).map(house => house.name + (house.headName ? ' under ' + house.headName : ''));
  const institutions = (loc.localInstitutions || []).map(item => item.name + ' (' + item.role + ')');
  const people = (loc.presentCharacters || []).map(person => person.name + (person.title ? ', ' + person.title : ''));
  const groups = (loc.socialGroups || []).map(group => group.name);
  if (houses.length || institutions.length || people.length || groups.length) {
    const localSociety = [];
    if (houses.length) localSociety.push('seated houses ' + houses.join(', '));
    if (institutions.length) localSociety.push('institutions ' + institutions.join(', '));
    if (people.length) localSociety.push('figures currently recorded here ' + people.join(', '));
    if (groups.length) localSociety.push('community circles ' + groups.join(', '));
    paragraphs.push('The local human order is represented in the register by ' + localSociety.join('; ')
      + '. Presence, office and residence are distinct: a person being recorded at a site does not by itself grant jurisdiction or authority.');
  }
  const conditions = loc.conditions?.available === false ? null : loc.conditions;
  if (conditions && conditions.unrest != null) {
    paragraphs.push('The living conditions ledger records unrest at ' + conditions.unrest + '%, scarcity at ' + conditions.scarcityLevel
      + '%, garrison readiness at ' + conditions.garrisonReadiness + '% and trade integrity at ' + conditions.tradeIntegrity
      + '%. The food balance is ' + conditions.foodBalanceT + ' tonnes' + (conditions.underSiege ? ', and the site is under siege' : '')
      + '. These are live campaign conditions and can change as the simulation advances.');
  }
  if (loc.governance) {
    const gov = loc.governance;
    const authority = gov.authority?.title || gov.authority?.governorName || '';
    const civic = [];
    if (authority) civic.push('local authority ' + authority);
    if (gov.authority?.governorName) civic.push('steward ' + gov.authority.governorName);
    if (gov.authority?.compliancePct != null) civic.push('compliance ' + gov.authority.compliancePct + '%');
    if (gov.localEconomy?.outputEfficiencyPct != null) civic.push('output efficiency ' + gov.localEconomy.outputEfficiencyPct + '%');
    if (civic.length) paragraphs.push('The civic administration record identifies ' + civic.join(', ') + '. Its institutions and active pressures are shown in the governance register below.');
    if (gov.activeCrises?.length) paragraphs.push('The current civic ledger lists ' + gov.activeCrises.length + ' active crisis record(s): ' + gov.activeCrises.map(crisis => crisis.title).join('; ') + '.');
  }
  if (loc.locationFeatures?.length) {
    paragraphs.push('The gazetteer attaches ' + loc.locationFeatures.length + ' separately named interior or special feature(s) to this site. Their specific uses, restrictions and access rules are recorded below; they inherit the parent settlement and are not separate map settlements.');
  }
  if (loc.linkedEvents?.length) {
    paragraphs.push('The campaign chronicle currently links ' + loc.linkedEvents.length + ' event record(s) to this place, including: '
      + loc.linkedEvents.map(event => event.title).filter(Boolean).join('; ') + '. Their dated accounts appear in the chronicle section.');
  }

  if (loc.matchedCards?.length) paragraphs.push('The archive holds ' + loc.matchedCards.length + ' verified Story Card record(s) directly linked to this place; the full entries are reproduced in the historical record below.');
  else if (!loc.isCanonical) paragraphs.push('This is a generated regional holding rather than a separate canonical seat. Its descriptive account is compiled from the current survey and simulation records; no independent founding chronicle is asserted.');
  else paragraphs.push('No separately linked Story Card currently supplies a longer founding or dynastic chronicle for this seat. The dossier preserves that gap rather than inventing founders, dates or events.');
  return '<div class="loc-dossier-narrative" data-testid="loc-full-narrative">'
    + paragraphs.map(item => '<p>' + esc(item) + '</p>').join('')
    + '<p class="loc-dossier-record-boundary">Archive distinction: surveyed facts, current campaign conditions, authored Story Cards and unrecorded history are kept separate.</p>'
    + '</div>';
}

function renderLocationFeatureArchive(loc) {
  const features = loc.locationFeatures || [];
  if (!features.length) return '';
  return '<section data-testid="loc-feature-archive">'
    + '<div class="intel-subhead" data-loc-section="interiors">Named Interiors, Works &amp; Special Features (' + features.length + ')</div>'
    + features.map(feature => '<article class="loc-dossier-feature">'
      + '<strong>' + esc(feature.name) + '</strong>'
      + '<small class="loc-dossier-detail-label">' + esc(String(feature.featureKind || 'surveyed feature').replace(/_/g, ' ')) + '</small>'
      + '<p>' + esc(feature.description || 'No separate descriptive entry is recorded.') + '</p>'
      + (feature.accessRule ? '<p><strong>Access &amp; custody:</strong> ' + esc(feature.accessRule) + '</p>' : '')
      + (feature.relatedLocationIds?.length ? '<details><summary>Related surveyed locations (' + feature.relatedLocationIds.length + ')</summary><p>' + esc(feature.relatedLocationIds.join(', ')) + '</p></details>' : '')
      + '</article>').join('')
    + '</section>';
}

function renderLocationRouteArchive(loc) {
  const networks = loc.routeNetworks || [];
  if (!networks.length) return '';
  return '<section data-testid="loc-route-network-archive">'
    + '<div class="intel-subhead" data-loc-section="route-networks">Named Route Networks (' + networks.length + ')</div>'
    + networks.map(network => '<article class="loc-dossier-network">'
      + '<strong>' + esc(network.name) + '</strong>'
      + '<small class="loc-dossier-detail-label">' + esc([network.networkKind, network.routeHierarchy, network.corridorType, network.commodity].filter(Boolean).join(' · ').replace(/_/g, ' ')) + '</small>'
      + (network.topologyNote ? '<p>' + esc(network.topologyNote) + '</p>' : '')
      + (network.accessAndUse ? '<p><strong>Use &amp; access:</strong> ' + esc(network.accessAndUse) + '</p>' : '')
      + (network.operationalLimits ? '<p><strong>Operational limits:</strong> ' + esc(network.operationalLimits) + '</p>' : '')
      + (network.routeKinds?.length ? '<p><strong>Recorded route types:</strong> ' + esc(network.routeKinds.join(', ')) + '</p>' : '')
      + (network.anchorLocationIds?.length ? '<p><strong>Network anchors:</strong> ' + esc(network.anchorLocationIds.join(', ')) + '</p>' : '')
      + (network.routeIds?.length ? '<details><summary>Exact route register (' + network.routeIds.length + ' links)</summary><p>' + esc(network.routeIds.join(', ')) + '</p></details>' : '')
      + '</article>').join('')
    + '</section>';
}

function renderLocationSocialGroups(loc) {
  const groups = loc.socialGroups || [];
  if (!groups.length) return '';
  return '<section data-testid="loc-social-groups">'
    + '<div class="intel-subhead" data-loc-section="social-groups">Local Social Circles &amp; Community Groups (' + groups.length + ')</div>'
    + groups.map(group => '<article class="loc-dossier-social-group"><strong>' + esc(group.name) + '</strong>'
      + '<small class="loc-dossier-detail-label">' + esc(String(group.kind || 'community group').replace(/_/g, ' ')) + '</small>'
      + '<p>' + esc(group.description || 'No separate group description is recorded.') + '</p>'
      + (group.memberIds?.length ? '<div class="loc-dossier-member-links">'
        + group.memberIds.map(id => { const person = (loc.presentCharacters || []).find(entry => entry.id === id); const name = person?.name || id.replace(/_/g, ' '); return '<button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="' + esc(id) + '">' + esc(name) + '</button>'; }).join('')
        + '</div>' : '')
      + '</article>').join('')
    + '</section>';
}

function renderOfficialNoticesArchive(notices = []) {
  if (!Array.isArray(notices) || !notices.length) return '';
  return '<section data-testid="loc-official-documents">'
    + '<div class="intel-subhead" data-loc-section="official-documents">Official Documents &amp; Courier Notices</div>'
    + notices.map(notice => {
      if (notice.deliveryProhibited) {
        return '<article class="loc-dossier-feature" data-testid="sealed-route-delivery-prohibition">'
          + '<div class="intel-row-title"><strong>Official document delivery prohibited by sealed route</strong><span class="intel-rel-tag">NO ENTRY</span></div>'
          + '<p>' + esc(notice.deliveryReason || 'The mapped approach is permanently sealed; no courier is permitted to enter this location.') + '</p>'
          + (notice.approachLocationName
            ? '<small class="loc-dossier-detail-label">Lawful external custody point: ' + esc(notice.approachLocationName) + '</small>'
            : '')
          + '</article>';
      }
      if (!notice.playerCanRead) {
        return '<article class="loc-dossier-feature" data-testid="sealed-local-courier-notice">'
          + '<strong>Sealed official correspondence</strong>'
          + '<p>A public notice from Valedorn is in circulation. Its contents and local receipt are not confirmed at your present location. The register will be available here only after an authorized courier completes delivery.</p>'
          + '</article>';
      }
      const rankingRows = '<table class="official-register-table"><thead><tr><th>Rank</th><th>Duelist</th><th>Affiliation</th></tr></thead><tbody>'
        + notice.ranking.map(item => '<tr><td>' + item.rank + '</td><td><strong>' + esc(item.name) + '</strong>' + (item.epithet ? '<small> · ' + esc(item.epithet) + '</small>' : '') + '</td><td>' + esc(item.affiliation) + '</td></tr>').join('')
        + '</tbody></table>';
      return '<article class="loc-dossier-feature" data-document-id="' + esc(notice.documentId) + '">'
        + '<div class="intel-row-title"><strong>' + esc(notice.title) + '</strong>'
        + '<span class="intel-rel-tag intel-rel-confirmed">Delivered · Campaign Day ' + (notice.arrivalDay || 1) + '</span></div>'
        + '<small class="loc-dossier-detail-label">' + esc(notice.institution) + ' · Issued at ' + esc(notice.publicationLocationName) + '</small>'
        + '<p>The sealed first edition has been entered in the public documents at this location.</p>'
        + '<div class="intel-entity-strip">'
        + '<button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="' + esc(notice.registrarId) + '">' + esc(notice.registrarName) + ' · Registrar</button>'
        + '<button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="' + esc(notice.legalConfirmerId) + '">' + esc(notice.legalConfirmerName) + ' · High Law</button>'
        + '</div>'
        + '<details class="chronicle-full-record"><summary>Read the official document, ranking and signatures (' + notice.ranking.length + ' names)</summary><div class="chronicle-full-record-body">' + rankingRows
        + '<p><strong>Registrar declaration:</strong> ' + esc(notice.registrarDeclaration || '') + '</p>'
        + '<p><strong>High Law confirmation:</strong> ' + esc(notice.highLawConfirmation?.authorityName || 'High Justiciar Edwyn Marr') + ' — ' + esc(notice.highLawConfirmation?.scope || '') + '</p>'
        + '<p><strong>Technical review:</strong> ' + esc(notice.technicalDeclaration || '') + '</p>'
        + '<p><strong>Assessment limits:</strong> ' + esc(notice.assessment?.limitation || '') + '</p>'
        + '</div></details>'
        + '</article>';
    }).join('')
    + '</section>';
}

export function renderLocationDossierPanelHTML(sim, locationId) {
  const loc = selectLocationDossier(sim, locationId);
  if (!loc.available) {
    return `<div class="intel-empty">${esc(loc.reason)}</div>`;
  }

  const cond = loc.conditions?.available !== false ? loc.conditions : null;
  const artSrc = loc.art ? formatArtUrl(loc.art) : '';
  const statusBadge = loc.isCanonical
    ? '<span class="loc-status-badge canon-badge" data-testid="loc-canon-badge">Canonical Seat</span>'
    : '<span class="loc-status-badge generated-badge" data-testid="loc-generated-badge">Generated Survey Site</span>';

  return `
    <div class="location-dossier-card" data-testid="location-dossier-panel" data-entity-category="${esc(loc.entityCategory)}">
      ${artSrc ? `
        <div class="loc-dossier-plate">
          <img src="${esc(artSrc)}" alt="${esc(loc.name)}" referrerPolicy="no-referrer" decoding="async">
          <div class="loc-dossier-plate-cap">
            <span>${esc(loc.regionName || loc.polityName)}</span>
            ${loc.hasIllustratedPlate ? '<span class="loc-plate-tag">Illustrated Seat</span>' : ''}
          </div>
        </div>
      ` : ''}
      <div class="loc-dossier-head">
        <div class="loc-dossier-head-main">
          ${renderHeraldicBannerHTML(loc.polityId, { size: 'sm', className: 'loc-dossier-banner' })}
          <div style="min-width:0;flex:1">
            <div class="intel-meta-line">
              <button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(loc.polityId)}">${esc(loc.polityName)}</button>
              ${loc.rulerName ? `<span style="color:var(--ink-muted);font-size:10.5px"> · ${esc(loc.rulerName)}</span>` : ''}
            </div>
            <div style="font-size:10.5px;color:var(--ink-muted);margin-top:2px">${esc(loc.kind)}</div>
            <h4 class="loc-dossier-title">${esc(loc.name)}</h4>
            <div class="admin-breadcrumb">
              ${statusBadge}
              <span>${esc(loc.regionName || loc.region)}${loc.countyName ? ` › ${esc(loc.countyName)}` : ''}</span>
            </div>
            ${loc.subtitle ? `<small class="loc-dossier-sub">${esc(loc.subtitle)}</small>` : ''}
          </div>
        </div>
      </div>
      ${loc.isOccupied ? `
        <div class="intel-row-item" data-testid="loc-occupation-banner" style="margin-bottom:8px;border-left:3px solid var(--crimson);background:rgba(130,36,36,0.22);padding:7px 9px;border-radius:4px">
          <div class="intel-row-title">
            <strong style="color:#f4b098">⚔ Temporarily Occupied by ${esc(loc.occupierPolityName)}</strong>
            <span class="intel-meta-inline">Not Annexed</span>
          </div>
          <div class="intel-row-sub">Legal Owner remains <strong>${esc(loc.polityName)}</strong> (Day ${loc.occupation?.startedDay || 1}). Permanent ownership transfers only upon ratified Peace Settlement.</div>
        </div>
      ` : ''}

      <div class="intel-section-actions" style="margin-bottom:8px;flex-wrap:wrap">
        ${loc.isCanonical
          ? `<button type="button" class="cmd-btn gold" data-action="open-settlement-hub" data-id="${esc(loc.id)}">Enter Seat</button>`
          : ''}
        ${sim?.state?.logistics?.playerParty?.locationId !== loc.id
          ? `<button type="button" class="cmd-btn" data-action="march-to-settlement" data-id="${esc(loc.id)}">March Party Here</button>`
          : '<span class="intel-meta-inline" style="align-self:center;color:var(--gold-bright)">◆ Eldar Stationed Here</span>'}
        ${loc.activeSiege
          ? `<button type="button" class="cmd-btn danger" data-action="open-siege-modal" data-id="${esc(loc.id)}">Manage Siege</button>`
          : (loc.controllerPolityId && loc.controllerPolityId !== 'garamov_domain'
              ? `<button type="button" class="cmd-btn ${loc.siegeEligibility?.ok ? 'danger' : ''}" data-action="start-siege" data-location="${esc(loc.id)}" ${loc.siegeEligibility?.ok ? '' : 'disabled'} title="${esc(loc.siegeEligibility?.ok ? 'Initiate overland siege lines around this fortress' : (loc.siegeEligibility?.reason || 'Siege preconditions not met'))}">Initiate Siege</button>`
              : '')}
        ${loc.activeWarId
          ? `<button type="button" class="cmd-btn gold" data-action="open-peace-conference" data-war-id="${esc(loc.activeWarId)}">Peace Conference</button>`
          : (loc.controllerPolityId && loc.controllerPolityId !== 'garamov_domain' && loc.controllerPolityId !== 'hollow_crown'
              ? `<button type="button" class="cmd-btn danger" data-action="declare-war" data-polity="${esc(loc.controllerPolityId)}" ${loc.warDeclarationEligibility?.ok ? '' : 'disabled'} title="${esc(loc.warDeclarationEligibility?.ok ? 'Declare formal war with written Casus Belli' : (loc.warDeclarationEligibility?.reason || 'Cannot declare war'))}">Declare War</button>`
              : '')}
        ${(loc.ownerPolityId || loc.polityId) !== 'garamov_domain' && !(loc.claims || []).includes('garamov_domain')
          ? `<button type="button" class="cmd-btn" data-action="register-claim" data-location="${esc(loc.id)}" title="Spend 350 SM to register a formal Chancery claim on ${esc(loc.name)}">Register Claim (350 SM)</button>`
          : ''}
        ${(loc.isOccupied && isRebelOccupation(loc.occupation || loc)) || (cond && cond.unrest >= 45 && (loc.ownerPolityId || loc.polityId) === 'garamov_domain')
          ? `<button type="button" class="cmd-btn danger" data-action="suppress-rebellion" data-location="${esc(loc.id)}" title="Dispatch suppression force (260 SM) to clear insurgents and restore order">Suppress Rebels (260 SM)</button>`
          : ''}
        ${loc.parentCanonId && !loc.isCanonical
          ? `<button type="button" class="cmd-btn" data-action="focus-location" data-id="${esc(loc.parentCanonId)}">Parent Seat →</button>`
          : ''}
        ${loc.tradeCorridors.length
          ? `<button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="trade">Trade Ledger →</button>`
          : ''}
      </div>
      ${!loc.isCanonical && loc.unavailableActions?.length ? `
        <div class="intel-empty" data-testid="loc-generated-scope-note" style="margin-bottom:8px;font-size:11px">
          <strong>Regional Holding Scope:</strong> March, supply inspection, and road routing are supported here. ${esc(loc.unavailableActions[0].reason)}
        </div>
      ` : ''}

      <div class="intel-subhead" data-loc-section="overview">1. Overview</div>
      ${loc.roleEmphasis ? `
        <div class="intel-row-item" data-testid="loc-role-emphasis" data-role-profile="${esc(loc.roleEmphasis.profile)}" style="margin-bottom:8px">
          <div class="intel-row-title">
            <strong>${esc(loc.roleEmphasis.label)}</strong>
          </div>
          <div class="intel-row-sub">${esc(loc.roleEmphasis.summary)}</div>
        </div>
      ` : ''}
      ${loc.description ? `<p class="loc-dossier-desc">${esc(loc.description)}</p>` : ''}
      ${renderLocationNarrative(loc)}
      <div class="loc-kv-grid tabular">
        ${loc.roleEmphasis?.priorityHighlights?.length
          ? loc.roleEmphasis.priorityHighlights.map(h => `<div><small>${esc(h.label)}</small><strong>${esc(h.value)}</strong></div>`).join('')
          : `
            <div><small>Population</small><strong>${loc.population > 0 ? loc.population.toLocaleString() : 'Unrecorded'}</strong></div>
            <div><small>Fortification</small><strong>Tier ${loc.fortLevel} / 5</strong></div>
            <div><small>Garrison</small><strong>${loc.garrison > 0 ? loc.garrison.toLocaleString() : 'Unrecorded'}</strong></div>
            <div><small>Supply / Market</small><strong>${loc.supplyConnected ? 'Linked' : 'Cut Off'} · ${loc.marketAccessPct}%</strong></div>
          `}
      </div>

      <div class="intel-subhead" data-loc-section="history" data-testid="loc-history-section">2. Full History, Origins &amp; Canonical Records</div>
      ${loc.storySections?.history?.canonSummary ? '<p class="loc-dossier-desc" data-testid="loc-canon-summary">' + esc(loc.storySections.history.canonSummary) + '</p>' : ''}
      ${renderEntityChronicleHistoryHTML({
        entityName: loc.isCanonical ? loc.name : '',
        aliases: loc.isCanonical ? [loc.plateTitle, loc.subtitle].filter(Boolean) : [],
        cards: loc.storySections?.history?.matchedCards || [],
        emptyMessage: loc.storySections?.history?.emptyMessage || (loc.isCanonical ? 'No archived Story Cards are linked directly to this canonical site yet.' : 'No separate historical chronicle or noble dynasty is recorded for this regional holding.'),
        emptyTestId: 'loc-history-empty',
        expandRecords: true
      })}

      <div class="intel-subhead" data-loc-section="architecture">3. Architecture &amp; Defences</div>
      ${loc.infrastructure ? `<div class="loc-dossier-infra"><strong>Key Works:</strong> ${esc(loc.infrastructure)}</div>` : ''}
      ${loc.resources?.length ? `<div class="kv-row"><span>Local Resources</span><strong>${esc(loc.resources.join(', '))}</strong></div>` : ''}
      <div class="kv-row"><span>Terrain &amp; Elevation</span><strong class="tabular">${esc(loc.terrain)} · ${loc.elevationM} m</strong></div>
      <div class="kv-row"><span>Depot Capacity / Frontier</span><strong class="tabular">${loc.depotCapacityT} t · ${loc.closedFrontier ? 'Closed Writ' : (loc.isPort ? 'Port / Open' : 'Open Road')}</strong></div>
      <div class="kv-row"><span>Survey / Visit Status</span><strong>${loc.visited ? 'Visited by Black Banner' : 'Surveyed Only'}</strong></div>
      ${cond ? `
        <div class="kv-row"><span>Unrest / Scarcity</span><strong class="tabular" style="color:${cond.unrest >= 42 || cond.scarcityLevel >= 40 ? 'var(--crimson)' : 'var(--ink)'}">${cond.unrest}% · ${cond.scarcityLevel}%</strong></div>
        <div class="kv-row"><span>Readiness / Trade Integrity</span><strong class="tabular">${cond.garrisonReadiness}% · ${cond.tradeIntegrity}%</strong></div>
        ${cond.underSiege ? `<div class="kv-row"><span>Siege Status</span><strong style="color:var(--crimson)">UNDER SIEGE</strong></div>` : ''}
      ` : `<div class="intel-empty">${esc(loc.conditions.reason)}</div>`}

      ${renderOfficialNoticesArchive(loc.officialNotices)}
      ${renderLocationFeatureArchive(loc)}
      ${renderLocationRouteArchive(loc)}

      <div class="intel-subhead" data-loc-section="people">4. People &amp; Institutions</div>
      ${loc.forces.map(f => `
        <div class="kv-row">
          <span>${esc(f.label)}</span>
          <strong class="tabular">${esc(f.strength)}</strong>
        </div>
      `).join('')}
      ${loc.seatedHouses?.length ? loc.seatedHouses.map(h => `
        <div class="kv-row">
          <span>House: ${esc(h.name)}</span>
          <strong>${esc(h.headName || h.category)}</strong>
        </div>
      `).join('') : ''}
      ${loc.localInstitutions?.length ? loc.localInstitutions.map(inst => `
        <div class="kv-row">
          <span>Institution: ${esc(inst.name)}</span>
          <strong>${esc(inst.role)}</strong>
        </div>
      `).join('') : ''}
      ${loc.presentCharacters.length ? `
        <div class="intel-entity-strip" style="margin-top:6px">
          ${loc.presentCharacters.map(ch => `
            <button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="${esc(ch.id)}">${esc(ch.name)}</button>
          `).join('')}
        </div>
      ` : '<div class="intel-empty">No named court figures stationed here.</div>'}

      ${renderLocationSocialGroups(loc)}

      ${loc.governance ? (() => {
        const gov = loc.governance;
        return `
          <div data-testid="loc-governance-panel">
            <div class="intel-subhead" data-loc-section="governance">4B. Civic Governance, Institutions &amp; Works</div>
            <div class="kv-row"><span>Local Authority</span><strong>${esc(gov.authority.title)}</strong></div>
            <div class="kv-row"><span>Steward / Governor</span><strong>${gov.authority.governorId ? `<button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(gov.authority.governorId)}">${esc(gov.authority.governorName)}</button>` : esc(gov.authority.governorName)} (${gov.authority.governorStatus === 'deputized' ? `Deputized: ${esc(gov.authority.actingDeputy)}` : 'On Station'})</strong></div>
            <div class="kv-row"><span>Compliance &amp; Efficiency</span><strong class="tabular">${gov.authority.compliancePct}% compliance · ${gov.localEconomy.outputEfficiencyPct}% output</strong></div>
            <div class="loc-kv-grid tabular" style="margin:6px 0">
              <div><small>Roads</small><strong>${Math.round(gov.infrastructure.roadRepairPct)}%</strong></div>
              <div><small>Granaries</small><strong>${Math.round(gov.infrastructure.granaryConditionPct)}%</strong></div>
              <div><small>Walls</small><strong>${Math.round(gov.infrastructure.wallConditionPct)}%</strong></div>
              <div><small>Price Index</small><strong>${gov.localEconomy.localPriceIndexPct}%</strong></div>
            </div>
            ${gov.institutions.map(inst => `
              <div class="kv-row">
                <span>${esc(inst.name)}</span>
                <strong class="tabular" style="color:${inst.pressureState === 'steady' ? 'var(--emerald)' : inst.pressureState === 'strained' ? 'var(--gold)' : 'var(--crimson)'}">${inst.healthPct}% (${esc(inst.pressureState.toUpperCase())})</strong>
              </div>
            `).join('')}
            ${gov.activeCrises.length ? `
              <div data-testid="loc-active-crises" style="margin-top:6px">
                ${gov.activeCrises.map(cr => `
                  <div class="intel-row-item" style="border-left:2px solid var(--crimson);padding-left:8px;margin-bottom:4px">
                    <div class="intel-row-title">
                      <strong style="color:var(--crimson)">${esc(cr.title)}</strong>
                      <span class="intel-meta-inline tabular">Sev ${cr.severity}% · ${cr.daysActive}d</span>
                    </div>
                    <div class="intel-row-sub">${esc(cr.source)}</div>
                  </div>
                `).join('')}
              </div>
            ` : '<div class="intel-empty" style="margin:4px 0">No active civic crises reported here today.</div>'}
            <div class="intel-section-actions" style="margin-top:6px;flex-wrap:wrap">
              ${gov.actions.map(act => {
                const costBits = [`${act.costSM} SM`];
                if (act.grainCostT > 0) costBits.push(`${act.grainCostT}t grain`);
                if (act.ironCostT > 0) costBits.push(`${act.ironCostT}t iron`);
                return `<button type="button" class="cmd-btn ${act.available && act.id === 'resolve_local_crisis' ? 'gold' : ''}" data-action="govern-settlement-action" data-id="${esc(loc.id)}" data-gov-action="${esc(act.id)}" ${act.available ? '' : 'disabled'} title="${esc(act.available ? act.summary : act.blockedReason)}">${esc(act.label)} (${esc(costBits.join(' + '))})</button>`;
              }).join('')}
            </div>
            ${gov.recentCivicActions.length ? `
              <div style="margin-top:6px">
                ${gov.recentCivicActions.map(lg => `
                  <div class="intel-row-sub">Day ${lg.day} · <strong>${esc(lg.actorName)}</strong>: ${esc(lg.summary)}</div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        `;
      })() : ''}

      <div class="intel-subhead" data-loc-section="chronicle">5. Chronicle &amp; Current Events</div>
      ${loc.linkedEvents.length ? loc.linkedEvents.map(ev => `
        <article class="chronicle-history-event">
          <div class="intel-row-title">
            <strong><button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(ev.id)}">${esc(ev.title)}</button></strong>
            <span class="intel-meta-inline tabular">${esc(ev.dateLabel || `Day ${ev.day}`)} · ${esc(ev.category || "Event")}</span>
          </div>
          ${ev.text || ev.summary ? `<p>${esc(ev.text || ev.summary)}</p>` : ""}
          ${ev.rootCauses?.length ? `<div class="chronicle-event-causes">Causal record: ${esc(ev.rootCauses.join(" → "))}</div>` : ""}
        </article>
      `).join("") : '<div class="intel-empty">No live campaign chronicle events recorded for this location yet.</div>'}
      <div class="intel-subhead" data-loc-section="connections">6. Connections &amp; Trade (${loc.connections.length})</div>
      ${loc.connections.length ? `
        <div class="intel-entity-strip">
          ${loc.connections.map(cn => `
            <button type="button" class="intel-entity-btn" data-action="focus-location" data-id="${esc(cn.nodeId)}" title="${esc(cn.tier)} · ${cn.distanceKm} km${cn.sealed ? ' · Sealed' : ''}${cn.isCanonical ? '' : ' · Generated'}">
              ${esc(cn.name)} (${cn.distanceKm} km)${cn.sealed ? ' · Sealed' : ''}
            </button>
          `).join('')}
        </div>
      ` : '<div class="intel-empty">No surveyed road connections recorded.</div>'}
      ${loc.tradeCorridors.length ? loc.tradeCorridors.map(tc => `
        <div class="kv-row" style="margin-top:4px">
          <span>${esc(tc.name)}</span>
          <strong class="tabular" style="color:${tc.status === 'open' ? 'var(--emerald)' : 'var(--crimson)'}">${esc(tc.status.toUpperCase())} · ${tc.flowPct}%</strong>
        </div>
      `).join('') : ''}
    </div>
  `;
}

/**
 * Inspection-Only Wilderness Cell Panel (Non-Navigable Survey Tile)
 * Clearly separates non-navigable terrain cells from canonical & generated destinations.
 */
export function renderWildernessCellPanelHTML(world, locId, sim = null) {
  const cell = selectWildernessCellInspection(world, locId, sim);
  if (!cell.available) {
    return `<div class="intel-empty">${esc(cell.reason)}</div>`;
  }

  return `
    <div class="location-dossier-card wilderness-dossier-card" data-testid="wilderness-inspection-panel" data-entity-category="wilderness_cell">
      <div class="loc-dossier-head">
        <div class="loc-dossier-head-main">
          ${renderHeraldicBannerHTML(cell.polityId, { size: 'sm', className: 'loc-dossier-banner' })}
          <div style="min-width:0">
            <div class="intel-meta-line">
              <button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(cell.polityId)}">${esc(cell.polityName)}</button>
              <span aria-hidden="true">·</span>
              <span>Survey Cell #${cell.locId}</span>
            </div>
            <h4 class="loc-dossier-title">${esc(cell.name)}</h4>
            <div class="admin-breadcrumb">
              <span class="loc-status-badge wilderness-badge" data-testid="loc-wilderness-badge">Inspection-Only Wilderness</span>
              <span>${esc(cell.regionName)}${cell.countyName ? ` › ${esc(cell.countyName)}` : ''}</span>
            </div>
          </div>
        </div>
      </div>

      ${cell.isOccupied ? `
        <div class="intel-row-item" data-testid="wilderness-occupation-banner" style="margin-bottom:8px;border-left:3px solid var(--crimson);background:rgba(130,36,36,0.22);padding:7px 9px;border-radius:4px">
          <div class="intel-row-title">
            <strong style="color:#f4b098">⚔ Sector Occupied by ${esc(cell.occupierPolityName || cell.controllerPolityName || 'Hostile Force')}</strong>
            <span class="intel-meta-inline">Not Annexed</span>
          </div>
          <div class="intel-row-sub">Legal sovereignty remains with <strong>${esc(cell.polityName)}</strong> pending ratified Peace Settlement.</div>
        </div>
      ` : ''}

      <p class="loc-dossier-desc">
        Unfortified ${esc(String(cell.terrain || 'terrain').toLowerCase())} survey sector within ${esc(cell.countyName || cell.regionName)}.
        This wilderness tile is inspection-only and not a direct march destination; route forces through nearby surveyed roads and holdings.
      </p>

      <div class="loc-kv-grid tabular">
        <div><small>Terrain</small><strong>${esc(cell.terrain)}</strong></div>
        <div><small>Elevation</small><strong>${cell.elevationM} m</strong></div>
        <div><small>Navigable</small><strong>Inspection Only</strong></div>
        <div><small>Local Est.</small><strong>${cell.population.toLocaleString()}</strong></div>
      </div>

      ${cell.marketAccessPct !== null || cell.regionalStabilityPct !== null ? `
        <div class="kv-row"><span>Regional Market Access</span><strong class="tabular">${cell.marketAccessPct ?? '—'}%</strong></div>
        <div class="kv-row"><span>Regional Stability</span><strong class="tabular">${cell.regionalStabilityPct ?? '—'}%</strong></div>
      ` : ''}
      ${cell.countyGovernance ? `
        <div class="kv-row"><span>County Infrastructure / Output</span><strong class="tabular">${cell.countyGovernance.infrastructurePct}% · ${cell.countyGovernance.economicOutputPct}%</strong></div>
        <div class="kv-row"><span>County Civic Strain</span><strong style="color:${cell.countyGovernance.activeCrisisType ? 'var(--crimson)' : 'var(--emerald)'}">${esc(cell.countyGovernance.activeCrisisType ? cell.countyGovernance.activeCrisisType.replace(/_/g, ' ') : 'Steady')}</strong></div>
      ` : ''}

      ${cell.nearestNavigableId ? `
        <div class="intel-section-actions" style="margin-top:8px">
          <button type="button" class="cmd-btn gold" data-action="focus-location" data-id="${esc(cell.nearestNavigableId)}">
            Focus Nearest Site: ${esc(cell.nearestNavigableName || cell.nearestNavigableId)} →
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

export function renderLocationBrowserPanelHTML(sim, filters = {}, selectedId = null) {
  const scope = filters.scope || (filters.illustratedOnly === false ? 'canonical' : 'illustrated');
  const polityId = filters.polityId || 'all';
  const query = filters.query || '';
  const data = selectLocationsBrowser(sim, { query, polityId, scope });
  if (!data.available) return '';

  const totalLabel = scope === 'illustrated'
    ? data.illustratedCount
    : scope === 'canonical'
      ? data.totalCanonCount
      : scope === 'generated'
        ? data.generatedCount
        : data.totalNavigableCount;
  const scopeBtnLabel = scope === 'illustrated'
    ? `${data.illustratedCount} Plates`
    : scope === 'canonical'
      ? `${data.totalCanonCount} Canon`
      : scope === 'generated'
        ? `${data.generatedCount} Generated`
        : `${data.totalNavigableCount} All Sites`;
  const visibleRows = data.locations.slice(0, scope === 'all_navigable' ? 160 : 120);

  return `
    <div class="location-browser-box" data-testid="location-browser-panel" data-scope="${esc(scope)}">
      <div class="loc-browser-head">
        <span class="title-field-label" style="margin:0">Locations (${data.matchedCount} / ${totalLabel})</span>
        <button type="button" class="cmd-btn ${scope !== 'canonical' ? 'gold' : ''}" style="padding:2px 7px;font-size:10px" data-action="toggle-location-browser-scope" title="Cycle 119 Plates → 120 Canon → 960 Generated → 1,080 All Sites">
          ${esc(scopeBtnLabel)}
        </button>
      </div>
      <div class="loc-browser-controls">
        <input id="locationBrowserSearch" type="search" value="${esc(query)}" placeholder="Filter city, fort, region, outpost…" aria-label="Filter navigable locations">
        <select id="locationBrowserPolity" aria-label="Filter locations by empire">
          <option value="all" ${polityId === 'all' ? 'selected' : ''}>All Empires &amp; Realms</option>
          ${data.polities.map(p => `<option value="${esc(p.id)}" ${polityId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="loc-browser-list">
        ${visibleRows.length ? visibleRows.map(loc => {
          const isSel = selectedId === loc.id;
          const thumbSrc = loc.art ? formatArtUrl(loc.art) : '';
          return `
            <div class="loc-browser-row ${isSel ? 'selected' : ''}">
              <button type="button" class="loc-browser-pick" data-action="focus-location" data-id="${esc(loc.id)}" title="${esc(loc.plateTitle || loc.subtitle || loc.name)}">
                ${thumbSrc ? `<img class="loc-browser-thumb" src="${esc(thumbSrc)}" alt="${esc(loc.name)}" referrerPolicy="no-referrer" loading="lazy">` : '<span class="loc-browser-gen-pip" aria-hidden="true">◇</span>'}
                <div class="loc-browser-meta">
                  <strong>${esc(loc.name)}${loc.isCanonical ? '' : ' <em class="loc-gen-tag">Gen</em>'}</strong>
                  <small>${esc(loc.polityShortName)} · ${esc(loc.kind)}</small>
                </div>
              </button>
              ${loc.isCanonical
                ? `<button type="button" class="cmd-btn" style="padding:3px 6px;font-size:10px;flex-shrink:0" data-action="open-settlement-hub" data-id="${esc(loc.id)}" aria-label="Open ${esc(loc.name)}">Enter</button>`
                : `<button type="button" class="cmd-btn" style="padding:3px 6px;font-size:10px;flex-shrink:0" data-action="march-to-settlement" data-id="${esc(loc.id)}" aria-label="March to ${esc(loc.name)}">March</button>`}
            </div>
          `;
        }).join('') : '<div class="intel-empty">No locations match this filter.</div>'}
        ${data.locations.length > visibleRows.length
          ? `<div class="intel-empty">Showing first ${visibleRows.length} of ${data.locations.length} matches — narrow with search or realm filter.</div>`
          : ''}
      </div>
    </div>
  `;
}


