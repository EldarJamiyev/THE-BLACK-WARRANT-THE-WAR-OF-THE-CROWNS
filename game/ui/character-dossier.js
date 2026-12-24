/**
 * Sovereign Archive — Redesigned Tabbed Character Dossier Modal (game/ui/character-dossier.js)
 *
 * Production Obsidian, Antique Gold & Warm Parchment layout:
 *  - Slim 60px top header bar with single crimson-bordered Close [Esc] button
 *  - Fixed ~28% Obsidian Left Identity Sidebar (gold-framed portrait, role badge,
 *    status pills, 2-col metadata grid, clickable kinship, companions, core virtues)
 *  - Wide ~72% Right Workspace with 6 horizontal ARIA tabs + count badges + live filter
 *    over a modular 2-column Warm Parchment card grid (no book-fold cramping!)
 *  - Slim 44px bottom archival export footer
 *  - 100% live canonical data binding across all 139 cognitive NPCs + supplemental figures
 */

import { CANON_CHARACTERS, COMPANION_ANIMALS, formatArtUrl, getCharacterPortraitMarkup } from '../canon-data.js';
import { esc } from '../ui-chrome.js';
import { selectCharacterDossier } from '../selectors/world-intelligence.js';
import { getCharacterOrganizationBanner, renderHeraldicBannerHTML } from '../heraldry.js';
import { renderEntityChronicleHistoryHTML } from './chronicle-history.js';
import { getVisibleProvenanceLedger } from '../persistent-npc-memory.js';
import { SUPPLEMENTAL_COGNITIVE_NPCS } from '../npc-dossiers.js';

const CHAR_LOOKUP = new Map([...CANON_CHARACTERS, ...SUPPLEMENTAL_COGNITIVE_NPCS].map(c => [c.id, c]));

const TITLE_PREFIXES = new Set([
  'king', 'queen', 'emperor', 'empress', 'sea-empress', 'prince', 'princess',
  'grand', 'duke', 'duchess', 'marshal', 'lord', 'lady', 'ser', 'sir',
  'brother', 'sister', 'mistress', 'master', 'warden', 'high', 'arch-prelate',
  'archduke', 'chancellor', 'captain', 'commander', 'general', 'admiral', 'khan'
]);

const WATCH_LABELS = Object.freeze({
  dawn: '06:00 Dawn Watch',
  midday: '12:00 Noon Watch',
  dusk: '18:00 Dusk Watch',
  night: '22:00 Night Watch'
});

function shortGivenName(fullName = '') {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] || '';
  for (const p of parts) {
    if (!TITLE_PREFIXES.has(p.toLowerCase())) return p;
  }
  return parts[parts.length - 1];
}

function formatDossierFieldLabel(value = '') {
  return String(value || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/^./, char => char.toUpperCase());
}

function renderDossierProfileList(label, values, testId = '') {
  if (!Array.isArray(values) || !values.length) return '';
  return '<section class="dossier-expanded-reading"' + (testId ? ' data-testid="' + esc(testId) + '"' : '') + '>'
    + '<div class="intel-subhead">' + esc(label) + '</div>'
    + '<ul class="dossier-literary-list">' + values.map(item => '<li>' + esc(item) + '</li>').join('') + '</ul>'
    + '</section>';
}

function collectDossierManuscriptSources(journey) {
  if (!journey) return [];
  const sources = [];
  const seen = new Set();
  const add = (label, path, note = '') => {
    const value = String(path || '').replace(/^\.\//, '');
    if (!(value.startsWith('manuscript/') || value.startsWith('docs/')) || !value.endsWith('.md') || value.split('/').some(part => !part || part === '.' || part === '..') || seen.has(value)) return;
    seen.add(value);
    sources.push({ label, path: value, note });
  };
  add('Individual character journey', journey.document, journey.dossierSummary);
  add('Character foundation and early-life reference', journey.foundationDocument, 'Foundational character and cast reference.');
  add('Dedicated biographical chapter', journey.biographicalManuscriptDocument, 'Long-form biographical chapter.');
  add('Character-specific campaign arc', journey.campaignDocument, 'Campaign context and consequential story threads.');
  add('Relationship and memory cycle', journey.relationshipDocument, 'Relationship development and memory consequences.');
  add('Character story cycle', journey.storyCycleDocument, 'Authored scenes and long-form story-cycle material.');
  add('Main connected story cycle', journey.mainStoryCycleDocument, 'The wider connected campaign story.');
  (journey.supplementalStoryCycleDocuments || []).forEach(path => add('Supplementary story-cycle account', path, 'Additional scenes or connected character accounts.'));
  (journey.supplementalHistoryDocuments || []).forEach(path => add('Supplementary character history', path, 'Additional historical or viewpoint material.'));
  if (journey.characterId === 'eldar_garamov') {
    add('Eldar Garamov — Historical Biography', 'docs/ELDAR_GARAMOV_HISTORICAL_BIOGRAPHY.md', 'The source-aware lifetime biography and its established 22-movement architecture.');
    add('Eldar Garamov — Biographical Epic Register', 'docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md', 'The structured biographical record and source-status distinctions.');
    add('Eldar Garamov — Biography Canon Ledger', 'docs/ELDAR_GARAMOV_BIOGRAPHY_CANON_LEDGER.md', 'Open questions, chronology limits and evidence boundaries.');
    add('Eldar Garamov — Historical Testimony Provenance', 'docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_CHRONOLOGY_PROVENANCE_MATRIX.md', 'Speaker, chronology and provenance controls for historical testimony.');
  }
  return sources;
}

function renderDossierManuscriptSources(profile) {
  const sources = collectDossierManuscriptSources(profile?.expandedJourney);
  if (!sources.length) return '';
  return '<section class="dossier-manuscript-index" data-testid="dossier-manuscript-index">'
    + '<div class="intel-subhead">Read the Complete Manuscript Archive (' + sources.length + ')</div>'
    + '<p class="intel-note">These authored source chapters open inside the game. They are archive material for the reader, not automatic knowledge held by the character.</p>'
    + '<div class="dossier-manuscript-link-list">'
    + sources.map(source => '<div class="dossier-manuscript-link-row"><div><strong>' + esc(source.label) + '</strong>'
      + (source.note ? '<small>' + esc(source.note) + '</small>' : '')
      + '<small class="dossier-manuscript-path">' + esc(source.path) + '</small></div>'
      + '<button type="button" class="cmd-btn gold" data-action="read-dossier-manuscript" data-path="' + esc(source.path) + '" data-title="' + esc(source.label) + '">Read →</button></div>').join('')
    + '</div></section>';
}

function renderDossierNarrativeBiography(profile) {
  if (!profile) return '';
  const paragraphs = [];
  const add = (lead, values, tail = '') => {
    if (!Array.isArray(values) || !values.length) return;
    paragraphs.push(lead + values.join(' ') + tail);
  };
  if (profile.narrativeFunction) {
    paragraphs.push('The narrative centre of this life is established as follows: ' + profile.narrativeFunction
      + ' This describes the character’s place in the wider human and political story; it does not prescribe a final choice or outcome.');
  }
  add('The biography rests on these established life, identity and continuity anchors: ', profile.establishedAnchors,
    ' Together they form the record that later scenes must respect.');
  add('The defining pressures in this character’s public and private life are: ', profile.centralTensions,
    ' These pressures can change through play, but they are not interchangeable or resolved by assumption.');
  add('The character’s independent aims are: ', profile.independentAims,
    ' These goals belong to the character and should not be reduced to automatic obedience or a single political function.');
  add('The relationships that shape this life are understood through: ', profile.relationshipLenses,
    ' Each bond retains its own history, limits and direction; one relationship does not determine another.');
  add('The personal voice and convictions beneath the public role are recorded in these terms: ', profile.privateVoiceLines,
    ' They provide interior texture without granting the character knowledge they have not earned.');
  add('In conversation, the character’s established manner is governed by: ', profile.dialogueRules,
    ' Speech should remain consistent with that temperament, vocabulary and authority.');
  add('The long-form arc is arranged around these stages of pressure and change: ', profile.arcStages,
    ' The stages describe a possible structure for development, not a forced campaign result.');
  add('The story leaves these dramatic questions open: ', profile.dramaticQuestions,
    ' Their answers must emerge from the manuscript, canon and player-driven events rather than being assumed in advance.');
  add('The record supports further scenes built around: ', profile.sceneSeeds,
    ' These are prompts for meaningful development, not events that have already happened.');
  add('Finally, continuity is protected by these explicit boundaries: ', profile.canonBoundaries,
    ' They preserve the difference between recorded fact, character belief, authorial design and unresolved possibility.');
  return '<section class="dossier-biography-narrative" data-testid="dossier-biographical-narrative">'
    + '<div class="intel-subhead">Expanded Biographical Narrative</div>'
    + '<p class="intel-note">A continuous reading synthesized from this character’s established canon, literary profile and personal arc. It expands the presentation without inventing a new fixed past.</p>'
    + paragraphs.map(paragraph => '<p>' + esc(paragraph) + '</p>').join('')
    + '</section>';
}

function renderDossierLiteraryExpansion(profile) {
  if (!profile) return '';
  const sections = [
    renderDossierProfileList('Established Biography, Canon & Personal Anchors', profile.establishedAnchors, 'dossier-established-anchors'),
    renderDossierProfileList('Deep Character Tensions', profile.centralTensions, 'dossier-central-tensions-full'),
    renderDossierProfileList('Independent Goals and Long-Term Aims', profile.independentAims, 'dossier-independent-aims-full'),
    renderDossierProfileList('Defining Questions', profile.dramaticQuestions, 'dossier-dramatic-questions-full'),
    renderDossierProfileList('Private Voice and Personal Convictions', profile.privateVoiceLines, 'dossier-private-voice-lines'),
    renderDossierProfileList('Dialogue, Temperament and Speech Rules', profile.dialogueRules, 'dossier-dialogue-rules'),
    renderDossierProfileList('Relationship Lenses and Important Bonds', profile.relationshipLenses, 'dossier-relationship-lenses'),
    renderDossierProfileList('Long-Form Character Arc', profile.arcStages, 'dossier-arc-stages'),
    renderDossierProfileList('Scene and Story Seeds', profile.sceneSeeds, 'dossier-scene-seeds'),
    renderDossierProfileList('Canon, Continuity and Knowledge Boundaries', profile.canonBoundaries, 'dossier-canon-boundaries')
  ].filter(Boolean).join('');
  const journey = profile.expandedJourney;
  const journeySummary = journey?.dossierSummary
    ? '<p class="intel-note dossier-journey-summary">' + esc(journey.dossierSummary) + '</p>'
    : '';
  const journeyGuidance = journey?.runtimeGuidance
    ? '<details class="dossier-journey-guidance"><summary>Additional narrative and continuity guidance</summary><p>' + esc(journey.runtimeGuidance) + '</p></details>'
    : '';
  return '<div class="dossier-expanded-literary-record" data-testid="dossier-expanded-literary-record">'
    + '<div class="intel-subhead">Complete Character Story &amp; Canonical Chronicles</div>'
    + renderDossierNarrativeBiography(profile)
    + '<div data-testid="dossier-literary-profile">'
    + sections + journeySummary + journeyGuidance
    + '</div>'
    + '</div>';
}

function renderDossierBiographicalRecord(biography, lifeChronology) {
  const record = biography && typeof biography === 'object' ? biography : null;
  const sections = [];
  if (record) {
    for (const [key, value] of Object.entries(record)) {
      if (['summary', 'chronology'].includes(key) || value == null || value === '') continue;
      const label = formatDossierFieldLabel(key);
      if (Array.isArray(value)) {
        if (!value.length) continue;
        sections.push(renderDossierProfileList(label, value.map(item => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object') return Object.entries(item).map(([k, v]) => formatDossierFieldLabel(k) + ': ' + String(v ?? '')).join(' · ');
          return String(item);
        })));
      } else if (typeof value === 'string' || typeof value === 'number') {
        sections.push('<div class="intel-row-item"><div class="intel-row-title"><strong>' + esc(label) + '</strong></div><div class="intel-row-sub">' + esc(value) + '</div></div>');
      }
    }
  } else if (typeof biography === 'string' && biography.trim()) {
    sections.push('<p class="dossier-prose">' + esc(biography) + '</p>');
  }
  const chronology = Array.isArray(lifeChronology) ? lifeChronology : (Array.isArray(record?.chronology) ? record.chronology : []);
  if (chronology.length) {
    sections.push('<div class="intel-subhead">Age-Anchored Life Chronology</div>'
      + '<p class="intel-note">Chronology preserves the age markers and ordering present in the source record. It does not infer calendar birth dates, exact years or undated events, and it does not create new canon.</p>'
      + '<div class="dossier-life-chronology">'
      + chronology.map(item => '<article class="intel-row-item" data-timeline-age="' + esc(item.age ?? '') + '">'
        + '<div class="intel-row-title"><strong>' + esc(item.age != null ? 'Age ' + item.age : 'Undated') + ' · ' + esc(item.title || item.label || 'Life event') + '</strong></div>'
        + '<div class="intel-row-sub">' + esc(item.record || item.summary || item.description || '') + '</div></article>').join('')
      + '</div>');
  }
  if (!sections.length) return '';
  return '<div class="dossier-biographical-record" data-testid="dossier-full-biographical-record">'
    + '<div class="intel-subhead">Biographical Detail and Life Chronology</div>'
    + sections.join('') + '</div>';
}

function renderDirectionMiniRow(label, edge) {
  if (!edge || edge.available === false) {
    return `<div class="dossier-dir-row"><span class="dossier-dir-lbl">${esc(label)}</span><span class="intel-empty-inline">No Verified Reports</span></div>`;
  }
  const trustTone = edge.trust >= 70 ? 'Trusted' : (edge.trust >= 45 ? 'Cautious' : 'Guarded');
  const loyaltyTone = edge.loyalty >= 70 ? 'Strong' : (edge.loyalty >= 45 ? 'Conditional' : 'Wary');
  const rivalryTone = edge.rivalry >= 50 ? 'High Rivalry' : 'Low Rivalry';
  return `
    <div class="dossier-dir-row">
      <span class="dossier-dir-lbl">${esc(label)}</span>
      <span class="dossier-dir-metrics tabular">
        <em class="sd-dir-tone">${trustTone} · ${loyaltyTone} · ${rivalryTone}</em>
        (Trust <strong>${edge.trust}</strong> · Loyalty <strong>${edge.loyalty}</strong> · Respect <strong>${edge.respect}</strong> · Rivalry <strong class="${edge.rivalry >= 50 ? 'sd-rivalry-high' : ''}">${edge.rivalry}</strong>)
      </span>
    </div>
  `;
}

function resolveCoreVirtues(dossier) {
  if (dossier.id === 'eldar_garamov') {
    const attrs = dossier.character?.attributes || {};
    return [
      { label: 'Honour', value: attrs.honour ?? 100 },
      { label: 'Courage', value: attrs.courage ?? 100 },
      { label: 'Discipline', value: attrs.discipline ?? 100 },
      { label: 'Loyalty', value: attrs.loyalty ?? 100 }
    ];
  }
  const pers = dossier.character?.personality || {};
  const traitMap = new Map((Array.isArray(dossier.traits) ? dossier.traits : []).map(t => [String(t.key).toLowerCase(), t.value]));
  const pick = (k, fallback) => {
    const v = pers[k] ?? traitMap.get(k);
    return Number.isFinite(Number(v)) ? Math.round(Number(v)) : fallback;
  };
  return [
    { label: 'Honour', value: pick('honour', 60) },
    { label: 'Mercy', value: pick('mercy', 55) },
    { label: 'Ambition', value: pick('ambition', 50) },
    { label: 'Loyalty', value: pick('compactLoyalty', pick('loyalty', 60)) }
  ];
}

function resolveStatusTags(dossier) {
  if (dossier.id === 'eldar_garamov') {
    return [
      { icon: '★', label: 'Active Player' },
      { icon: '⚔', label: 'Peak-Human 100/100' },
      { icon: '🛡', label: 'Resolute' }
    ];
  }
  const life = dossier.characterLife;
  const tierLabel = life?.tier === 'historical_record'
    ? 'Historical'
    : life?.tier === 'strategic_actor'
      ? 'Strategic Actor'
      : 'Court Figure';
  const roleLabel = formatDossierFieldLabel(dossier.character?.role || 'Noble').slice(0, 20);
  const availLabel = ({
    available: 'Available',
    busy_council: 'In Council',
    busy_duty: 'On Duty',
    unavailable_travel: 'In Transit',
    unavailable_war: 'On Campaign',
    deceased_historical: 'Archived'
  }[life?.availability]) || 'Active';
  return [
    { icon: '★', label: tierLabel },
    { icon: '⚔', label: roleLabel },
    { icon: '🛡', label: availLabel }
  ];
}

function resolveKeyKinshipCards(dossier) {
  const kin = Array.isArray(dossier.politicalStanding?.kinLinks) ? dossier.politicalStanding.kinLinks : [];
  if (kin.length) {
    return kin.slice(0, 4).map(link => {
      const targetChar = CHAR_LOOKUP.get(link.targetId) || { id: link.targetId, name: link.targetName };
      const ageTag = targetChar?.age != null && targetChar.age < 18 ? ` · Age ${targetChar.age}` : '';
      return {
        id: link.targetId,
        name: link.targetName,
        sub: `${link.relation}${ageTag}`,
        character: targetChar
      };
    });
  }
  // Fallback for figures without explicit kinLinks: surface top 4 tracked relationship contacts
  return (dossier.relationships || []).slice(0, 4).map(rel => {
    const targetChar = CHAR_LOOKUP.get(rel.otherId) || { id: rel.otherId, name: rel.otherName };
    return {
      id: rel.otherId,
      name: rel.otherName,
      sub: rel.otherPolityName || 'Tracked Contact',
      character: targetChar
    };
  });
}

function renderHistoricalParentDossierHTML(dossier, navMeta = {}) {
  const record = dossier.legacyProfile || {};
  const profile = dossier.literaryProfile || {};
  const chronology = Array.isArray(record.chronology) ? record.chronology : [];
  return `
    <div class="dossier-modal artisan-book-dossier artisan-oak-frame" role="dialog" aria-label="Historical Character Dossier: ${esc(dossier.name)}" data-testid="character-dossier-modal" data-historical-only="true" data-character-id="${esc(dossier.id)}">
      <div class="artisan-book-topbar">
        <div class="artisan-book-topbar-brand">
          <div class="artisan-book-topbar-title">
            <strong>HOUSE GARAMOV · HISTORICAL FAMILY ARCHIVE · ${esc(dossier.name.toUpperCase())}</strong>
            <small>${esc(record.statusLabel || 'Deceased · Historical Archive')} · Read-only record · No Campaign Day 1 presence</small>
          </div>
        </div>
        <div class="dossier-header-actions">
          ${navMeta.canGoBack ? '<button type="button" class="cmd-btn" data-action="nav-back">← Back</button>' : ''}
          <button type="button" class="cmd-btn" data-action="open-chronicle-character" data-id="${esc(dossier.id)}">Chronicle Mentions</button>
          <button type="button" class="cmd-btn danger" data-action="close-modal" aria-label="Close historical dossier">Close Dossier [Esc]</button>
        </div>
      </div>
      <div class="artisan-book-cover">
        <div class="dossier-grid artisan-book-spread">
          <section class="dossier-col artisan-book-page-left artisan-vellum-sheet">
            <div class="dossier-section" data-testid="historical-parent-identity">
              <h3 class="artisan-book-ribbon">Historical Identity</h3>
              ${dossier.portrait ? `<figure class="historical-parent-portrait" style="margin:0 auto 1rem;max-width:320px;text-align:center"><img src="${esc(formatArtUrl(dossier.portrait))}" alt="${esc(dossier.name)} official portrait" loading="lazy" style="display:block;width:100%;aspect-ratio:3/4;object-fit:cover;border:1px solid rgba(170,137,79,.55);border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.28)"><figcaption class="intel-note">Official character portrait · Historical archive</figcaption></figure>` : ''}
              <h2 class="dossier-name">${esc(dossier.name.toUpperCase())}</h2>
              <div class="dossier-title">${esc(dossier.title)}</div>
              <p class="dossier-prose artisan-dropcap">${esc(dossier.summary)}</p>
              <p class="intel-note">${esc(record.archiveNotice || 'This is a historical archive entry, not an active campaign character.')}</p>
              <p class="intel-note">${esc(record.profileNotice || 'Interpretive character-development guidance is separated from established biographical anchors.')}</p>
            </div>
            <div class="dossier-section" data-testid="historical-parent-chronology">
              <h3 class="artisan-book-ribbon">Established Life Chronology</h3>
              <div class="dossier-life-chronology">
                ${chronology.map(item => `
                  <article class="intel-row-item" data-timeline-age="${esc(item.ageLabel || item.age || '')}">
                    <div class="intel-row-title"><strong>${esc(item.ageLabel || (item.age != null ? 'Age ' + item.age : 'Undated'))} · ${esc(item.title || 'Life event')}</strong></div>
                    <div class="intel-row-sub">${esc(item.record || '')}</div>
                  </article>
                `).join('')}
              </div>
            </div>
            ${renderDossierProfileList('Professional Principles and Personal Doctrine', record.corePrinciples, 'historical-parent-core-principles')}
            ${renderDossierProfileList('Lessons Passed to the Children', record.familyTeachings, 'historical-parent-family-teachings')}
            ${renderDossierProfileList('Family Relationships and Inheritance', record.familyLegacy, 'historical-parent-family-legacy')}
            ${renderDossierProfileList('Household Practices and Private Life', record.householdPractices, 'historical-parent-household-practices')}
            <div class="dossier-section" data-testid="historical-parent-literary-profile">
              <h3 class="artisan-book-ribbon">Character, Voice and Narrative Depth</h3>
              ${renderDossierLiteraryExpansion(profile)}
            </div>
            <div class="dossier-section" data-testid="historical-parent-manuscript">
              <h3 class="artisan-book-ribbon">Read the Companion Story</h3>
              <p class="intel-note">The family scene is an undated pre-age-fifteen companion account. It expands ordinary life without changing the established execution, captivity or death chronology.</p>
              <div class="dossier-manuscript-link-row">
                <div><strong>${esc(record.manuscriptTitle || 'The Work That Outlasts Winter')}</strong><small>${esc(record.manuscriptPath || '')}</small></div>
                <button type="button" class="cmd-btn gold" data-action="read-dossier-manuscript" data-path="${esc(record.manuscriptPath || '')}" data-title="${esc(record.manuscriptTitle || 'Companion Story')}">Read →</button>
              </div>
            </div>
            <div class="intel-note" data-testid="historical-parent-gameplay-boundary">Archive access is read-only. Opening this record does not create a living NPC, change family or relationship values, add a unit, alter succession, or reveal unverified evidence.</div>
          </section>
        </div>
      </div>
    </div>
  `;
}


export function renderCharacterDossierModalHTML(sim, characterId, navMeta = {}) {
  const dossier = selectCharacterDossier(sim, characterId);
  if (!dossier.available) {
    return `
      <div class="dossier-modal sd-dossier-modal bw-obsidian-shell" role="dialog" aria-modal="true" aria-label="Character Dossier Unavailable">
        <div class="sd-topbar">
          <div class="sd-topbar-left">
            <div class="sd-topbar-titles">
              <strong>SOVEREIGN ARCHIVE · CHARACTER DOSSIER</strong>
              <small>Record Unavailable</small>
            </div>
          </div>
          <div class="sd-topbar-actions">
            <button type="button" class="bw-btn-close-crimson" data-action="close-modal">✕ Close (Esc)</button>
          </div>
        </div>
        <div class="sd-unavailable-body">
          <div class="intel-empty">${esc(dossier.reason)}</div>
        </div>
      </div>
    `;
  }

  if (dossier.historicalOnly) return renderHistoricalParentDossierHTML(dossier, navMeta);

  const isEldar = dossier.id === 'eldar_garamov';
  const canGoBack = Boolean(navMeta.canGoBack);
  const orgBanner = getCharacterOrganizationBanner(dossier.id);
  const campaignDay = (sim?.state?.meta?.totalDaysElapsed || 0) + 1;
  const watchBlock = dossier.characterLife?.currentTimeBlock || 'dawn';
  const watchLabel = WATCH_LABELS[watchBlock] || `${String(sim?.state?.clock?.hour ?? 6).padStart(2, '0')}:00 Watch`;

  const bb = sim?.state?.logistics?.blackBanner || {};
  const eco = sim?.state?.economy || {};
  const monthlyNetSM = Math.round(((eco.annualReceiptsSM || 137000) - (eco.annualSpendingSM || 132000)) / 12);

  const ageVal = dossier.character?.age
    ?? dossier.character?.biography?.ageAtCampaignStart
    ?? (isEldar ? 32 : null);

  const roleBadgeText = isEldar
    ? 'PLAYER SOVEREIGN'
    : (dossier.characterLife?.tier === 'historical_record'
      ? 'HISTORICAL RECORD'
      : dossier.characterLife?.tier === 'strategic_actor'
        ? 'STRATEGIC ACTOR'
        : 'CANONICAL FIGURE');

  const statusTags = resolveStatusTags(dossier);
  const kinshipCards = resolveKeyKinshipCards(dossier);
  const virtues = resolveCoreVirtues(dossier);
  const manuscriptSources = collectDossierManuscriptSources(dossier.literaryProfile?.expandedJourney);

  const factsArr = Array.isArray(dossier.epistemic?.establishedFacts) ? dossier.epistemic.establishedFacts : [];
  const beliefsArr = Array.isArray(dossier.epistemic?.characterBeliefs) ? dossier.epistemic.characterBeliefs : [];
  const rumorsArr = Array.isArray(dossier.epistemic?.rumors) ? dossier.epistemic.rumors : [];
  const provLedger = getVisibleProvenanceLedger(sim?.state, dossier.id);

  const scarsCount = Array.isArray(dossier.traumasAndScars) ? dossier.traumasAndScars.length : 0;
  const featsCount = Array.isArray(dossier.featsAndMilestones) ? dossier.featsAndMilestones.length : 0;
  const chronoArr = Array.isArray(dossier.lifeChronology)
    ? dossier.lifeChronology
    : (Array.isArray(dossier.biography?.chronology) ? dossier.biography.chronology : []);
  const chronologyBadgeCount = scarsCount + featsCount + chronoArr.length;
  const intelBadgeCount = factsArr.length + beliefsArr.length + rumorsArr.length;
  const relCount = Array.isArray(dossier.relationships) ? dossier.relationships.length : 0;
  const cardsCount = Array.isArray(dossier.matchedCards) ? dossier.matchedCards.length : 0;

  const topRelSummary = (dossier.relationships || []).slice(0, 3)
    .map(r => `${shortGivenName(r.otherName)} ${r.outgoing?.trust ?? r.incoming?.trust ?? 50}`)
    .join(', ');

  const memoryPlates = [
    { img: 'assets/art/locations/blackthorne-keep.jpg', caption: 'Blackthorne Keep · Night’s Crown' },
    { img: 'assets/art/locations/rimegard.jpg', caption: 'Rimegard Citadel · Northern Pass' },
    { img: 'assets/art/factions/black-banner.jpg', caption: 'The Black Banner Sworn Cadre' },
    { img: 'assets/art/locations/garamov-domain.jpg', caption: '565 km Surveyed Frontier' }
  ];

  const primaryBioSummary = dossier.storySections?.biography?.summary
    || dossier.summary
    || 'No extended biographical entry is archived for this figure yet.';
  const personalityMeasures = Object.entries(dossier.character?.personality || {})
    .filter(([, value]) => Number.isFinite(Number(value)))
    .map(([key, value]) => `${formatDossierFieldLabel(key)} ${Math.round(Number(value))}/100`)
    .join(' · ');
  const personalitySnapshot = [
    ...(dossier.literaryProfile?.centralTensions || []).slice(0, 2),
    ...(dossier.literaryProfile?.independentAims || []).slice(0, 1),
    ...(dossier.literaryProfile?.dialogueRules || []).slice(0, 1)
  ].filter(value => typeof value === 'string' && value.trim()).join(' ')
    || [
      dossier.literaryProfile?.narrativeFunction,
      dossier.character?.publicStance,
      personalityMeasures ? `Recorded temperament measures: ${personalityMeasures}.` : ''
    ].filter(value => typeof value === 'string' && value.trim()).join(' ');

  const prestigeText = isEldar
    ? 'Peak-Human Standard (100/100)'
    : (dossier.leverageScore != null ? `Political Leverage ${dossier.leverageScore}%` : (dossier.politicalStanding?.house?.category || 'Realm Figure'));
  const alignmentText = dossier.politicalStanding?.house?.name
    || (isEldar ? 'Second Garamov Compact' : dossier.polityName);

  const cog = dossier.cognitiveIdentity || null;
  const archetypeTitle = cog?.archetype
    ? formatDossierFieldLabel(cog.archetype)
    : (isEldar ? 'Sovereign Compact Protocol' : 'Court Protocol');
  const coreConflictText = cog?.conflictingObligations
    || (isEldar ? 'Balancing Garamov Domain survival against winter scarcity and High Throne succession pressure.' : 'Balancing personal honour, institutional duty, and realm stability.');
  const redLineText = (Array.isArray(cog?.moralBoundaries) && cog.moralBoundaries[0])
    || (isEldar ? 'Never betrays a sworn oath, targets civilians, or surrenders Black Banner independence.' : 'Bound by established house law and personal oath.');
  const persuasionHooks = Array.isArray(cog?.persuasionHooks) && cog.persuasionHooks.length
    ? cog.persuasionHooks
    : ['compact_legality', 'dynastic_dignity', 'open_oath_accountability'];

  const activeRoutineTitle = `Current Routine (${formatDossierFieldLabel(watchBlock)})`;
  const activeRoutineSummary = dossier.characterLife?.currentActivity
    || (isEldar ? 'Inspect 200-man Black Banner central cadre & 31 watch-station logs.' : 'Attending court and realm duties.');
  const orgBannerId = typeof orgBanner === 'string' ? orgBanner : orgBanner?.entityId || (isEldar ? 'black_banner' : null);
  const commitments = dossier.commitments || {};
  const activePromises = Array.isArray(commitments.activePromises) ? commitments.activePromises : [];
  const keptPromises = Array.isArray(commitments.keptPromises) ? commitments.keptPromises : [];
  const breachedPromises = Array.isArray(commitments.breachedPromises) ? commitments.breachedPromises : [];

  return `
    <div class="dossier-modal sd-dossier-modal artisan-book-dossier bw-obsidian-shell" role="dialog" aria-modal="true" aria-label="Character Dossier: ${esc(dossier.name)}" data-testid="character-dossier-modal" data-character-id="${esc(dossier.id)}">
      <!-- SLIM 60px TOP HEADER BAR (Single Close Button) -->
      <header class="sd-topbar">
        <div class="sd-topbar-left">
          ${renderHeraldicBannerHTML(dossier.polityId || 'garamov_domain', { size: 'sm', className: 'sd-topbar-banner' })}
          ${orgBannerId && orgBannerId !== (dossier.polityId || 'garamov_domain') ? renderHeraldicBannerHTML(orgBannerId, { size: 'sm', className: 'sd-topbar-banner' }) : ''}
          <div class="sd-topbar-titles">
            <strong>SOVEREIGN ARCHIVE · CHARACTER DOSSIER</strong>
            <small>${esc(dossier.polityName)} · ${esc(dossier.locationName)} · Campaign Day ${campaignDay} · ${esc(watchLabel)}</small>
          </div>
        </div>
        <div class="sd-topbar-center" aria-hidden="true">THE BLACK WARRANT: THE WAR OF THE CROWNS</div>
        <div class="sd-topbar-actions">
          ${canGoBack ? '<button type="button" class="cmd-btn sd-top-btn" data-action="nav-back">← Back</button>' : ''}
          ${!isEldar ? `<button type="button" class="cmd-btn gold sd-top-btn" data-action="open-parley" data-id="${esc(dossier.id)}">Open Parley</button>` : ''}
          ${!isEldar ? `<button type="button" class="cmd-btn sd-top-btn" data-action="open-writ-drafter">Draft Writ</button>` : ''}
          ${!isEldar ? `<button type="button" class="cmd-btn sd-top-btn" data-action="open-drawer" data-drawer="intrigue">👁 Intrigue Watch</button>` : ''}
          ${dossier.locationId ? `<button type="button" class="cmd-btn sd-top-btn" data-action="focus-location" data-id="${esc(dossier.locationId)}">🗺 Locate on Atlas</button>` : ''}
          <button type="button" class="cmd-btn sd-top-btn" data-action="open-chronicle-character" data-id="${esc(dossier.id)}">📜 Chronicle Mentions</button>
          <button type="button" class="bw-btn-close-crimson" data-action="close-modal" aria-label="Close dossier">✕ Close (Esc)</button>
        </div>
      </header>

      <!-- MAIN 2-COLUMN WORKSPACE: FIXED LEFT OBSIDIAN SIDEBAR (28%) + RIGHT TABBED WORKSPACE (72%) -->
      <div class="sd-main-grid artisan-book-spread">
        <!-- FIXED LEFT IDENTITY SIDEBAR -->
        <aside class="sd-sidebar" aria-label="Character Identity Summary">
          <div class="sd-portrait-frame artisan-book-portrait">
            <span class="sd-role-badge">${esc(roleBadgeText)}</span>
            ${getCharacterPortraitMarkup(dossier.character, 'dossier-portrait-img')}
          </div>

          <div class="sd-identity-header">
            <h1 class="sd-name">${esc(dossier.name.toUpperCase())}</h1>
            <p class="sd-subtitle">${esc(dossier.title)}</p>
            <div class="sd-status-tags">
              ${statusTags.map(tag => `<span class="bw-pill"><span aria-hidden="true">${tag.icon}</span> ${esc(tag.label)}</span>`).join('')}
            </div>
          </div>

          <dl class="sd-meta-grid tabular">
            <div><dt>Age</dt><dd>${esc(ageVal != null ? String(ageVal) : 'Unrecorded')}</dd></div>
            <div><dt>Seat</dt><dd title="${esc(dossier.locationName)}">${dossier.locationId ? `<button type="button" class="sd-meta-link" data-action="focus-location" data-id="${esc(dossier.locationId)}">${esc(dossier.locationName.replace(/\s+Keep$/i, ' Keep'))}</button>` : esc(dossier.locationName)}</dd></div>
            <div><dt>Polity</dt><dd title="${esc(dossier.polityName)}"><button type="button" class="sd-meta-link" data-action="focus-polity" data-id="${esc(dossier.polityId || 'garamov_domain')}">${esc(dossier.polityName.replace(/\s+Domain$/i, ''))}</button></dd></div>
            <div><dt>${isEldar ? 'Banner' : 'Standing'}</dt><dd>${isEldar ? `${bb.mobilizedStrength ?? 200} / ${(bb.totalSworn ?? 1000).toLocaleString()}` : esc(dossier.leverageScore != null ? `${dossier.leverageScore}%` : 'Sworn Roll')}</dd></div>
            <div><dt>Status</dt><dd>${esc(dossier.characterLife?.availability === 'deceased_historical' ? 'Historical' : (dossier.characterLife?.travelStatus === 'traveling' ? 'In Transit' : 'Healthy'))}</dd></div>
            <div><dt>${isEldar ? 'Treasury' : 'Home'}</dt><dd>${isEldar ? `${monthlyNetSM >= 0 ? '+' : ''}${monthlyNetSM.toLocaleString()} SM/Mo` : esc(dossier.characterLife?.homeLocationName || dossier.locationName)}</dd></div>
          </dl>

          <div class="sd-side-block">
            <div class="sd-side-block-title">${Array.isArray(dossier.politicalStanding?.kinLinks) && dossier.politicalStanding.kinLinks.length ? 'Key Kinship &amp; Household' : 'Key Contacts &amp; Ties'}</div>
            ${kinshipCards.length ? `
              <div class="sd-kin-grid">
                ${kinshipCards.map(k => `
                  <button type="button" class="sd-kin-chip" data-action="open-dossier" data-id="${esc(k.id)}">
                    <span class="sd-kin-avatar">${getCharacterPortraitMarkup(k.character, 'sd-kin-avatar-thumb')}</span>
                    <span class="sd-kin-copy">
                      <strong>${esc(k.name)}</strong>
                      <small>${esc(k.sub)}</small>
                    </span>
                  </button>
                `).join('')}
              </div>
            ` : '<p class="sd-side-empty">No household kinship links recorded.</p>'}
          </div>

          ${isEldar ? `
            <div class="sd-side-block">
              <div class="sd-side-block-title">Sworn Companions</div>
              <div class="sd-companions-row">
                ${COMPANION_ANIMALS.map(comp => `
                  <button type="button" class="sd-companion-pill" data-action="dossier-tab" data-tab="matrix" title="${esc(comp.summary)}">
                    <span aria-hidden="true">${comp.id.includes('mortuus') ? '🐴' : '🐺'}</span>
                    <span>${esc(comp.name)} · ${esc(comp.species)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : (orgBanner ? `
            <div class="sd-side-block">
              <div class="sd-side-block-title">Heraldic Standing</div>
              <div class="sd-heraldry-strip">
                ${renderHeraldicBannerHTML(dossier.polityId || 'garamov_domain', { size: 'sm' })}
                ${renderHeraldicBannerHTML(orgBanner.id, { size: 'sm' })}
              </div>
            </div>
          ` : '')}

          <div class="sd-side-block">
            <div class="sd-side-block-title">Core Virtues</div>
            <div class="sd-virtues-row tabular">
              ${virtues.map(v => `<span class="sd-virtue-pill"><span>${esc(v.label)}:</span> <strong>${esc(v.value)}</strong></span>`).join('')}
            </div>
          </div>
        </aside>

        <!-- WIDE RIGHT TABBED WORKSPACE -->
        <section class="sd-workspace" aria-label="Dossier Sections">
          <div class="sd-tabbar-row">
            <div class="sd-tablist" role="tablist" aria-label="Character Dossier Tabs">
              <button type="button" id="sd-tab-overview" class="sd-tab active" role="tab" aria-selected="true" data-action="dossier-tab" data-tab="overview">
                <span aria-hidden="true">★</span> I. Overview
              </button>
              <button type="button" id="sd-tab-chronology" class="sd-tab" role="tab" aria-selected="false" data-action="dossier-tab" data-tab="chronology">
                <span aria-hidden="true">⚡</span> II. Chronology
                ${chronologyBadgeCount > 0 ? `<span class="sd-tab-badge tabular">${chronologyBadgeCount}</span>` : ''}
              </button>
              <button type="button" id="sd-tab-intel" class="sd-tab" role="tab" aria-selected="false" data-action="dossier-tab" data-tab="intel">
                <span aria-hidden="true">👁</span> III. Intel
                ${intelBadgeCount > 0 ? `<span class="sd-tab-badge tabular">${intelBadgeCount}</span>` : ''}
              </button>
              <button type="button" id="sd-tab-relationships" class="sd-tab" role="tab" aria-selected="false" data-action="dossier-tab" data-tab="relationships">
                <span aria-hidden="true">🤝</span> IV. Relations
                ${relCount > 0 ? `<span class="sd-tab-badge tabular">${relCount}</span>` : ''}
              </button>
              <button type="button" id="sd-tab-chronicle" class="sd-tab" role="tab" aria-selected="false" data-action="dossier-tab" data-tab="chronicle">
                <span aria-hidden="true">📜</span> V. Chronicle
                ${cardsCount > 0 ? `<span class="sd-tab-badge tabular">${cardsCount}</span>` : ''}
              </button>
              <button type="button" id="sd-tab-matrix" class="sd-tab" role="tab" aria-selected="false" data-action="dossier-tab" data-tab="matrix">
                <span aria-hidden="true">⚔</span> VI. Matrix
              </button>
            </div>
            <div class="sd-filter-wrap">
              <span class="sd-filter-icon" aria-hidden="true">🔍</span>
              <input type="search" id="sdDossierFilterInput" class="sd-filter-input" data-dossier-filter="true" placeholder="Filter dossier…" aria-label="Filter character dossier content">
            </div>
          </div>

          <div id="sdFilterBanner" class="sd-filter-banner" hidden aria-live="polite"></div>

          <div class="sd-workspace-body bw-scroll">
            <!-- TAB I: OVERVIEW & BIO (EXACT MODULAR 2-COLUMN WARM PARCHMENT CARD GRID) -->
            <div class="sd-tabpanel" role="tabpanel" aria-labelledby="sd-tab-overview" data-dossier-panel="overview" tabindex="0">
              <div class="sd-overview-grid">
                <!-- FULL-WIDTH TOP CARD: BIOGRAPHY & PERSONALITY -->
                <article class="bw-parchment-card sd-card-full" data-dossier-section="biography-personality" data-sd-filterable="true">
                  <h2 class="sd-card-heading">I. Biography &amp; Personality</h2>
                  <div class="sd-bio-split">
                    <div class="sd-bio-prose is-expanded">
                      <p class="dossier-prose artisan-dropcap">${esc(primaryBioSummary)}</p>
                      ${personalitySnapshot ? `<p class="sd-personality-snapshot" data-testid="dossier-personality-snapshot"><strong>Personality, pressures and independent aims:</strong> ${esc(personalitySnapshot)}</p>` : ''}
                      ${dossier.voiceProfile && dossier.voiceProfile.available !== false ? `
                        <div class="sd-voice-strip">
                          <span><strong>Register:</strong> ${esc(dossier.voiceProfile.register || 'Court')}</span>
                          ${dossier.voiceProfile.cadence ? `<span aria-hidden="true">·</span><span>${esc(String(dossier.voiceProfile.cadence).slice(0, 140))}</span>` : ''}
                        </div>
                      ` : ''}
                    </div>
                    <div class="sd-bio-aside">
                      <div class="sd-standing-kv"><span>Prestige:</span> <strong>${esc(prestigeText)}</strong></div>
                      <div class="sd-standing-kv"><span>Alignment:</span> <strong>${esc(alignmentText)}</strong></div>
                      <div class="sd-bio-actions">
                        <button type="button" class="sd-parchment-btn" data-action="dossier-tab" data-tab="chronicle">Read the Complete Manuscript Archive (${manuscriptSources.length}) →</button>
                        <button type="button" class="sd-parchment-btn" data-action="dossier-toggle-narrative" aria-expanded="true">Collapse Full Narrative ▴</button>
                      </div>
                    </div>
                  </div>
                  <div id="sdExpandedNarrativeHost" class="sd-expanded-narrative-host">
                    ${renderDossierLiteraryExpansion(dossier.literaryProfile)}
                    ${renderDossierBiographicalRecord(dossier.biography, dossier.lifeChronology)}
                    <div class="sd-expanded-traits">
                      <div class="intel-subhead">Established Trait Vector</div>
                      ${Array.isArray(dossier.traits) ? `
                        <div class="sd-trait-grid tabular">
                          ${dossier.traits.map(t => `<div class="sd-trait-pill"><span>${esc(formatDossierFieldLabel(t.key))}</span><strong>${t.value != null ? t.value : 'Canon'}</strong></div>`).join('')}
                        </div>
                      ` : `<p class="sd-muted-empty">${esc(dossier.traits?.reason || 'No trait vector tracked.')}</p>`}
                    </div>
                  </div>
                </article>

                <!-- MIDDLE LEFT CARD: SECRETS & INTELLIGENCE (EPISTEMIC SEPARATION) -->
                <article class="bw-parchment-card" data-dossier-section="secrets-intelligence" data-sd-filterable="true">
                  <div class="sd-card-head-row">
                    <h2 class="sd-card-heading">II. Secrets &amp; Intelligence — Epistemic Separation</h2>
                    <button type="button" class="sd-card-more-link" data-action="dossier-tab" data-tab="intel">Full Ledger →</button>
                  </div>
                  <div class="sd-epistemic-stack">
                    <div class="bw-callout-fact">
                      <div class="bw-callout-title">✔ Established Facts${factsArr[0]?.confidence ? ` (${factsArr[0].confidence}% Confidence)` : ''}</div>
                      ${factsArr.length ? factsArr.slice(0, 2).map(f => `<p class="sd-callout-line">${esc(f.summary)} <small>(Day ${f.day} · ${esc(f.source)})</small></p>`).join('') : '<p class="sd-callout-line">No Verified Reports logged yet.</p>'}
                    </div>
                    <div class="bw-callout-belief">
                      <div class="bw-callout-title">💡 Character Beliefs</div>
                      ${beliefsArr.length ? beliefsArr.slice(0, 2).map(b => `<p class="sd-callout-line">${esc(b.summary)} <small>(${esc(b.basis)})</small></p>`).join('') : '<p class="sd-callout-line">No verified subjective convictions logged.</p>'}
                    </div>
                    <div class="bw-callout-rumor">
                      <div class="bw-callout-title">❗ Rumors / Unverified Intelligence</div>
                      ${rumorsArr.length ? rumorsArr.slice(0, 2).map(r => `<p class="sd-callout-line">${esc(r.summary)} <small>(Day ${r.day} · ${r.confidence}%)</small></p>`).join('') : '<p class="sd-callout-line">No active rumors or intelligence recorded.</p>'}
                    </div>
                  </div>
                </article>

                <!-- MIDDLE RIGHT CARD: NEGOTIATION & COGNITIVE PROFILE -->
                <article class="bw-parchment-card" data-testid="dossier-cognitive-identity" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Negotiation &amp; Cognitive Profile</h2>
                  <div class="sd-cog-archetype">
                    <span class="sd-cog-crown" aria-hidden="true">♛</span>
                    <div>
                      <small>Archetype</small>
                      <strong>${esc(archetypeTitle)}</strong>
                    </div>
                  </div>
                  <div class="sd-cog-field">
                    <strong>Core Conflict</strong>
                    <p>${esc(coreConflictText)}</p>
                  </div>
                  <div class="sd-cog-field sd-cog-redline">
                    <span class="sd-redline-shield" aria-hidden="true">🛡</span>
                    <div>
                      <strong>Moral Red-Line</strong>
                      <p>${esc(redLineText)}</p>
                    </div>
                  </div>
                  <div class="sd-cog-field">
                    <strong>Persuasion Hooks</strong>
                    <div class="sd-hook-pills">
                      ${persuasionHooks.map(h => `<span class="bw-pill bw-pill--parchment">${esc(formatDossierFieldLabel(h))}</span>`).join('')}
                    </div>
                  </div>
                </article>

                <!-- BOTTOM ROW: 3 EQUAL QUICK-JUMP MODULAR PARCHMENT CARDS -->
                <div class="sd-quick-row">
                  <button type="button" class="bw-parchment-card sd-quick-card" data-action="dossier-tab" data-tab="chronology" data-sd-filterable="true">
                    <div class="sd-quick-title"><span aria-hidden="true">⏰</span> ${esc(activeRoutineTitle)}</div>
                    <p>${esc(activeRoutineSummary)}</p>
                  </button>
                  <button type="button" class="bw-parchment-card sd-quick-card" data-action="dossier-tab" data-tab="chronology" data-sd-filterable="true">
                    <div class="sd-quick-title"><span aria-hidden="true">🩹</span> Traumas &amp; Milestones</div>
                    <p>${scarsCount} Scars · ${featsCount} Milestones · ${chronoArr.length} Chronology entries →</p>
                  </button>
                  <button type="button" class="bw-parchment-card sd-quick-card" data-action="dossier-tab" data-tab="relationships" data-sd-filterable="true">
                    <div class="sd-quick-title"><span aria-hidden="true">👥</span> Active Relationships</div>
                    <p>${relCount} Tracked Figures${topRelSummary ? ` (${esc(topRelSummary)})` : ''} →</p>
                  </button>
                </div>
              </div>
            </div>

            <!-- TAB II: CHRONOLOGY, ROUTINE, TRAUMAS & DECISIONS -->
            <div class="sd-tabpanel" role="tabpanel" aria-labelledby="sd-tab-chronology" data-dossier-panel="chronology" hidden="until-found">
              <div class="sd-tab-grid-2">
                ${dossier.characterLife?.available ? `
                  <article class="bw-parchment-card sd-card-full" data-testid="dossier-character-life" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Current Life, Presence &amp; Daily Routine</h2>
                    <div class="sd-inline-meta">
                      <strong>${esc(dossier.characterLife.currentLocationName)}</strong>
                      <span>· Home Seat: ${esc(dossier.characterLife.homeLocationName)}</span>
                      <span>· Disposition: ${esc(dossier.characterLife.emotionalState || 'composed')}</span>
                    </div>
                    <p><strong>Now (${esc(watchBlock)}):</strong> ${esc(dossier.characterLife.currentActivity)} ${dossier.characterLife.currentPurpose ? `— ${esc(dossier.characterLife.currentPurpose)}` : ''}</p>
                    ${dossier.characterLife.dailySchedule?.length ? `
                      <div class="sd-watch-grid">
                        ${dossier.characterLife.dailySchedule.map(b => `
                          <div class="sd-watch-card">
                            <strong>${esc(b.timeBlock.toUpperCase())} (${esc(b.hours || '')})</strong>
                            <div>${esc(b.activity)}</div>
                            <small>${esc(b.purpose || '')}</small>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}
                  </article>
                ` : ''}

                ${(dossier.characterLife?.socialEncounters?.length || dossier.characterLife?.personalHistory?.length) ? `
                  <article class="bw-parchment-card" data-testid="dossier-personal-history" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Personal History &amp; Recent Social Encounters</h2>
                    ${(dossier.characterLife.socialEncounters || []).slice(0, 4).map(enc => `
                      <div class="sd-entry-row">
                        <strong>${esc(enc.label)}</strong> <small class="tabular">Day ${enc.day} · ${esc(enc.locationName || enc.locationId)}</small>
                        <p>${esc(enc.summary)}</p>
                      </div>
                    `).join('')}
                    ${(dossier.characterLife.personalHistory || []).slice(0, 5).map(ph => `
                      <div class="sd-entry-row">
                        <strong>${esc(formatDossierFieldLabel(ph.epistemicKind || 'direct_experience'))}</strong> <small class="tabular">Day ${ph.day} · ${esc(ph.source || 'Record')}</small>
                        <p>${esc(ph.summary)}</p>
                      </div>
                    `).join('')}
                  </article>
                ` : ''}

                <article class="bw-parchment-card" data-testid="dossier-recent-decisions" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Recent Consequential Decisions</h2>
                  ${Array.isArray(dossier.recentDecisions) ? dossier.recentDecisions.map(dec => `
                    <div class="sd-entry-row">
                      <strong>${dec.eventId ? `<button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(dec.eventId)}">${esc(dec.label)}</button>` : esc(dec.label)}</strong>
                      <small class="tabular">Day ${dec.day} · ${esc(dec.source)}</small>
                      ${dec.detail ? `<p>${esc(dec.detail)}</p>` : ''}
                    </div>
                  `).join('') : `<p class="sd-muted-empty">${esc(dossier.recentDecisions?.reason || 'No consequential actions logged yet.')}</p>`}
                </article>

                ${dossier.traumasAndScars ? `
                  <article class="bw-parchment-card" data-testid="dossier-traumas-scars" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Traumas &amp; Scars (1–${dossier.traumasAndScars.length})</h2>
                    ${dossier.traumasAndScars.map(t => `
                      <div class="sd-entry-row"><strong>${esc(t.title)}</strong><p>${esc(t.record)}</p></div>
                    `).join('')}
                  </article>
                ` : ''}

                ${dossier.featsAndMilestones ? `
                  <article class="bw-parchment-card" data-testid="dossier-feats-milestones" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Feats &amp; Milestones (1–${dossier.featsAndMilestones.length})</h2>
                    ${dossier.featsAndMilestones.map(f => `
                      <div class="sd-entry-row"><strong>${esc(f.title)}</strong><p>${esc(f.record)}</p></div>
                    `).join('')}
                  </article>
                ` : ''}
              </div>
            </div>

            <!-- TAB III: SECRETS, INTELLIGENCE, PROVENANCE & MEMORY -->
            <div class="sd-tabpanel" role="tabpanel" aria-labelledby="sd-tab-intel" data-dossier-panel="intel" hidden="until-found">
              <div class="sd-tab-grid-2">
                <article class="bw-parchment-card" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Complete Epistemic Ledger</h2>
                  <div class="sd-epistemic-stack">
                    <div class="bw-callout-fact">
                      <div class="bw-callout-title">✔ Established Facts (${factsArr.length})</div>
                      ${factsArr.length ? factsArr.map(f => `<p class="sd-callout-line">${esc(f.summary)} <small class="tabular">(Day ${f.day} · ${esc(f.source)} · ${f.confidence}%)</small></p>`).join('') : '<p class="sd-callout-line">No Verified Reports</p>'}
                    </div>
                    <div class="bw-callout-belief">
                      <div class="bw-callout-title">💡 Character Beliefs (${beliefsArr.length})</div>
                      ${beliefsArr.length ? beliefsArr.map(b => `<p class="sd-callout-line">${esc(b.summary)} <small>(${esc(b.basis)})</small></p>`).join('') : '<p class="sd-callout-line">No Verified Reports</p>'}
                    </div>
                    <div class="bw-callout-rumor">
                      <div class="bw-callout-title">❗ Rumors / Unverified Intelligence (${rumorsArr.length})</div>
                      ${rumorsArr.length ? rumorsArr.map(r => `<p class="sd-callout-line">${esc(r.summary)} <small class="tabular">(Day ${r.day} · ${esc(r.source)} · ${r.confidence}%)</small></p>`).join('') : '<p class="sd-callout-line">No Verified Reports</p>'}
                    </div>
                  </div>
                </article>

                <article class="bw-parchment-card" data-dossier-section="commitments-ledger" data-testid="dossier-commitments-ledger" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Sworn Pledges &amp; Breach Ledger</h2>
                  ${activePromises.length ? activePromises.map(p => `
                    <div class="sd-entry-row">
                      <span class="bw-pill bw-pill--parchment">Active Pledge</span>
                      <small class="tabular">${p.dueDay ? `Due Day ${p.dueDay}` : `Day ${p.madeDay || 1}`}</small>
                      <p>${esc(p.summary || p.text || p.pledge || 'Recorded sovereign commitment.')}</p>
                    </div>
                  `).join('') : '<p class="sd-muted-empty">No open pledges currently binding this figure.</p>'}
                  ${keptPromises.length ? keptPromises.slice(0, 4).map(p => `
                    <div class="sd-entry-row"><span class="bw-pill bw-pill--parchment">Kept Pledge</span> <p>${esc(p.summary || p.text || '')}</p></div>
                  `).join('') : ''}
                  ${breachedPromises.length ? breachedPromises.slice(0, 4).map(p => `
                    <div class="sd-entry-row"><span class="bw-pill bw-pill--parchment sd-rivalry-high">Breached Pledge</span> <p>${esc(p.summary || p.text || '')}</p></div>
                  `).join('') : ''}
                </article>

                ${provLedger ? `
                  <article class="bw-parchment-card" data-dossier-section="provenance-ledger" data-testid="dossier-provenance-ledger" data-sd-filterable="true">
                    <h2 class="sd-card-heading">What They Know &amp; Remember (3-Layer Provenance)</h2>
                    <p class="sd-note">Campaign-isolated memory with source attribution (${provLedger.conversationsCount} recorded exchanges). Undiscovered private secrets remain concealed.</p>
                    ${(() => {
                      const labelMap = { witnessed: 'Witnessed', told: 'Told by Eldar', recorded: 'Authenticated Record', public: 'Public Record', rumour: 'Unverified Rumour' };
                      const entries = [...provLedger.campaignMemories.slice(0, 8), ...provLedger.autobiographical.slice(0, 4)];
                      return entries.length ? entries.map(m => `
                        <div class="sd-entry-row">
                          <span class="bw-pill bw-pill--parchment">${esc(labelMap[m.provenance] || m.provenance)}</span>
                          <small class="tabular">${m.campaignDay > 0 ? `Day ${m.campaignDay}` : 'Pre-Campaign'} · ${esc(m.confidence)}</small>
                          <p>${esc(m.summary)}</p>
                        </div>
                      `).join('') : '<p class="sd-muted-empty">No campaign memories recorded yet.</p>';
                    })()}
                  </article>
                ` : ''}

                <article class="bw-parchment-card sd-card-full" data-dossier-section="personal-chronicle" data-testid="dossier-personal-chronicle" data-sd-filterable="true">
                  <h2 class="sd-card-heading">5. Personal Chronicle &amp; Campaign Memory</h2>
                  <div class="artisan-memory-plates-strip" aria-label="Illustrated archival plates">
                    ${memoryPlates.map(mp => `
                      <figure class="artisan-memory-plate">
                        <img src="${esc(formatArtUrl(mp.img))}" alt="${esc(mp.caption)}" loading="lazy" referrerPolicy="no-referrer">
                        <figcaption>${esc(mp.caption)}</figcaption>
                      </figure>
                    `).join('')}
                  </div>
                  <div class="sd-tab-grid-2" style="margin-top:12px">
                    <div>
                      <div class="intel-subhead">Long-Term Salient Memories</div>
                      ${Array.isArray(dossier.memories?.semantic) ? dossier.memories.semantic.map(m => `
                        <div class="sd-entry-row"><p>◆ ${esc(m.summary)}</p>${m.day ? `<small class="tabular">Day ${m.day} · Salience ${m.salience ?? '—'}</small>` : ''}</div>
                      `).join('') : `<p class="sd-muted-empty">${esc(dossier.memories?.semantic?.reason || 'No consolidated memories.')}</p>`}
                    </div>
                    <div>
                      <div class="intel-subhead">Recent Episodic Interactions</div>
                      ${Array.isArray(dossier.memories?.episodic) ? dossier.memories.episodic.map(m => `
                        <div class="sd-entry-row"><p>• ${esc(m)}</p></div>
                      `).join('') : `<p class="sd-muted-empty">${esc(dossier.memories?.episodic?.reason || 'No recent episodic interactions.')}</p>`}
                    </div>
                  </div>
                </article>
              </div>
            </div>

            <!-- TAB IV: RELATIONSHIPS, HOUSE & LINEAGE -->
            <div class="sd-tabpanel" role="tabpanel" aria-labelledby="sd-tab-relationships" data-dossier-panel="relationships" hidden="until-found">
              <div class="sd-tab-grid-2">
                <article class="bw-parchment-card sd-card-full" data-testid="dossier-house-lineage" data-dossier-section="political-position" data-sd-filterable="true">
                  <h2 class="sd-card-heading">House, Lineage &amp; Institutional Standing</h2>
                  ${dossier.politicalStanding?.available ? `
                    ${dossier.politicalStanding.house ? `
                      <div class="sd-entry-row">
                        <strong>${esc(dossier.politicalStanding.house.name)}</strong> <small>${esc(dossier.politicalStanding.house.category)} · ${esc(dossier.politicalStanding.house.heraldry)}</small>
                        <p>${esc(dossier.politicalStanding.house.charterNote)}</p>
                      </div>
                    ` : ''}
                    ${dossier.politicalStanding.kinLinks?.length ? `
                      <div class="sd-hook-pills" style="margin-top:8px">
                        ${dossier.politicalStanding.kinLinks.map(k => `<button type="button" class="sd-parchment-btn" data-action="open-dossier" data-id="${esc(k.targetId)}">${esc(k.relation)}: ${esc(k.targetName)}</button>`).join('')}
                      </div>
                    ` : ''}
                  ` : `<p class="sd-muted-empty">${esc(dossier.politicalStanding?.reason || 'No registered noble house charter on file.')}</p>`}
                </article>

                <article class="bw-parchment-card sd-card-full" data-dossier-section="relationships" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Directed Relationships (${relCount})</h2>
                  <p class="sd-note">Asymmetric stance breakdown (A → B independent of B → A). Select any figure to open their dossier.</p>
                  <div class="sd-rel-grid">
                    ${dossier.relationships.length ? dossier.relationships.map(rel => `
                      <div class="sd-rel-card" data-sd-filterable="true">
                        <div class="sd-rel-head">
                          <strong><button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(rel.otherId)}">${esc(rel.otherName)}</button></strong>
                          <small>${esc(rel.otherPolityName)}</small>
                        </div>
                        ${renderDirectionMiniRow(`${shortGivenName(dossier.name)} → ${shortGivenName(rel.otherName)}`, rel.outgoing)}
                        ${renderDirectionMiniRow(`${shortGivenName(rel.otherName)} → ${shortGivenName(dossier.name)}`, rel.incoming)}
                      </div>
                    `).join('') : '<p class="sd-muted-empty">No directed relationship edges logged yet.</p>'}
                  </div>
                </article>

                ${dossier.valuedPeople ? `
                  <article class="bw-parchment-card" data-testid="dossier-valued-people" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Most Valued People</h2>
                    ${dossier.valuedPeople.map(p => `<div class="sd-entry-row"><strong>${esc(p.name)}</strong> <small>${esc(p.title)}</small><p>${esc(p.note)}</p></div>`).join('')}
                  </article>
                ` : ''}

                ${dossier.enemiesAndRivals ? `
                  <article class="bw-parchment-card" data-testid="dossier-enemies-rivals" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Enemies &amp; Rivals</h2>
                    ${dossier.enemiesAndRivals.map(e => `<div class="sd-entry-row"><strong>${esc(e.name)}</strong> <small class="sd-rivalry-high">${esc(e.title)}</small><p>${esc(e.note)}</p></div>`).join('')}
                  </article>
                ` : ''}
              </div>
            </div>

            <!-- TAB V: CHRONICLE STORY CARDS & MANUSCRIPT ARCHIVE -->
            <div class="sd-tabpanel" role="tabpanel" aria-labelledby="sd-tab-chronicle" data-dossier-panel="chronicle" hidden="until-found">
              <div class="sd-tab-grid-2">
                <article class="bw-parchment-card sd-card-full" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Linked Manuscript Chapters &amp; Canon Registers</h2>
                  ${renderDossierManuscriptSources(dossier.literaryProfile) || '<p class="sd-muted-empty">No linked manuscript chapters registered.</p>'}
                </article>
                <article class="bw-parchment-card sd-card-full" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Canonical Story Cards (${cardsCount})</h2>
                  ${renderEntityChronicleHistoryHTML({
                    entityName: dossier.name,
                    aliases: dossier.character?.aliases || [],
                    cards: dossier.matchedCards,
                    emptyMessage: dossier.storySections?.personalChronicle?.emptyCardsMessage || 'No archived Story Cards are linked directly to this figure yet.',
                    expandRecords: false
                  })}
                </article>
              </div>
            </div>

            <!-- TAB VI: ARSENAL, COMPANIONS, TRAITS & CHARACTER MATRIX -->
            <div class="sd-tabpanel" role="tabpanel" aria-labelledby="sd-tab-matrix" data-dossier-panel="matrix" hidden="until-found">
              <div class="sd-tab-grid-2">
                ${isEldar ? `
                  <article class="bw-parchment-card sd-card-full" data-testid="dossier-companions" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Sworn War-Mount &amp; Hound Companion</h2>
                    <div class="dossier-companions-grid">
                      ${COMPANION_ANIMALS.map(comp => `
                        <div class="dossier-companion-card sd-companion-card">
                          <div class="dossier-companion-portrait">
                            <img src="${esc(formatArtUrl(comp.art))}" alt="${esc(comp.name)}" referrerPolicy="no-referrer">
                          </div>
                          <div style="min-width:0">
                            <strong>${esc(comp.name)}</strong>
                            <small style="display:block;margin-bottom:4px">${esc(comp.species)} · ${esc(comp.title)}</small>
                            <p style="margin:0;font-size:12.5px;line-height:1.45">${esc(comp.summary)}</p>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  </article>
                ` : ''}

                <article class="bw-parchment-card" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Established Trait Vector</h2>
                  ${Array.isArray(dossier.traits) ? `
                    <div class="sd-trait-grid tabular">
                      ${dossier.traits.map(t => `<div class="sd-trait-pill"><span>${esc(formatDossierFieldLabel(t.key))}</span><strong>${t.value != null ? t.value : 'Canon'}</strong></div>`).join('')}
                    </div>
                  ` : `<p class="sd-muted-empty">${esc(dossier.traits?.reason || 'No trait vector tracked.')}</p>`}
                </article>

                <article class="bw-parchment-card" data-sd-filterable="true">
                  <h2 class="sd-card-heading">Active Ambitions &amp; Objectives</h2>
                  ${Array.isArray(dossier.ambitions) ? dossier.ambitions.map(g => `
                    <div class="sd-entry-row"><strong>${esc(g.label)}</strong> <small class="tabular">Weight ${g.weight}</small></div>
                  `).join('') : `<p class="sd-muted-empty">${esc(dossier.ambitions?.reason || 'No autonomous ambition stack registered.')}</p>`}
                </article>

                ${dossier.weaponsAndCombat ? `
                  <article class="bw-parchment-card" data-testid="dossier-weapons-combat" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Sworn Arsenal &amp; Combat Methods</h2>
                    <div class="intel-subhead">Sworn Arsenal</div>
                    ${dossier.weaponsAndCombat.weapons.map(w => `<div class="sd-entry-row"><strong>${esc(w.name)}</strong><p>${esc(w.description)}</p></div>`).join('')}
                    <div class="intel-subhead" style="margin-top:8px">Combat Methods</div>
                    ${dossier.weaponsAndCombat.methods.map(cm => `<div class="sd-entry-row"><strong>${esc(cm.name)}</strong><p>${esc(cm.description)}</p></div>`).join('')}
                  </article>
                ` : ''}

                ${dossier.characterMatrix ? `
                  <article class="bw-parchment-card" data-testid="dossier-character-matrix" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Character Matrix &amp; Moral Code</h2>
                    ${Object.entries(dossier.characterMatrix).map(([k, v]) => `<div class="sd-entry-row"><strong>${esc(formatDossierFieldLabel(k))}</strong><p>${esc(v)}</p></div>`).join('')}
                  </article>
                ` : ''}

                ${dossier.favouriteLocations ? `
                  <article class="bw-parchment-card" data-testid="dossier-favourite-locations" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Favourite Locations</h2>
                    ${dossier.favouriteLocations.map(l => `<div class="sd-entry-row"><strong>${esc(l.name)}</strong> <small>${esc(l.seat)}</small><p>${esc(l.description)}</p></div>`).join('')}
                  </article>
                ` : ''}

                ${dossier.mealsAndDrinks ? `
                  <article class="bw-parchment-card" data-testid="dossier-meals-drinks" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Preferred Meals &amp; Beverages</h2>
                    ${dossier.mealsAndDrinks.meals.map(m => `<div class="sd-entry-row"><strong>${esc(m.name)}</strong><p>${esc(m.description)}</p></div>`).join('')}
                    ${dossier.mealsAndDrinks.drinks.map(d => `<div class="sd-entry-row"><strong>${esc(d.name)}</strong><p>${esc(d.description)}</p></div>`).join('')}
                  </article>
                ` : ''}

                ${dossier.animals ? `
                  <article class="bw-parchment-card" data-testid="dossier-animals" data-sd-filterable="true">
                    <h2 class="sd-card-heading">Noted Animals</h2>
                    ${dossier.animals.map(a => `<div class="sd-entry-row"><strong>${esc(a.name)}</strong> <small>${esc(a.species)}</small><p>${esc(a.summary)}</p></div>`).join('')}
                  </article>
                ` : ''}
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- SLIM 44px BOTTOM ARCHIVAL FOOTER (No Duplicate Close Button) -->
      <footer class="sd-footer">
        <div class="sd-footer-brand">
          <span class="artisan-wax-seal" aria-hidden="true">♛</span>
          <span>HOUSE GARAMOV ARCHIVAL LEDGER · SEALED BY THE BLACK WARRANT</span>
        </div>
        <div class="sd-footer-actions">
          <button type="button" class="cmd-btn" data-action="export-annals-html">Export Chronicle</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-md">War Record (.md)</button>
          <button type="button" class="cmd-btn gold" data-action="export-war-record-pdf">War Record (.pdf)</button>
        </div>
      </footer>
    </div>
  `;
}
