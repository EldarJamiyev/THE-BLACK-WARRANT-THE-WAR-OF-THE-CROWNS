/**
 * Priority 2 — Interactive NPC Character Dossier Modal (Sprint 5)
 *
 * Rich, calm, navigable dossier grounded strictly in canon and Sprint 4 state:
 *  - Portrait, full identity, titles, faction, seat, command/court role
 *  - Traits, active ambitions/objectives, recent consequential decisions
 *  - Interactive Bidirectional Directed Relationships (A -> B vs B -> A)
 *    with direct click-through navigation to any linked character's dossier
 *  - Epistemic Separation: Established Facts | Character Beliefs | Rumors / Unverified Intelligence
 *  - Salient & Episodic Memory Ledger + Parley / Atlas / Chronicle actions
 */

import { COMPANION_ANIMALS, formatArtUrl, getCharacterPortraitMarkup } from '../canon-data.js';
import { esc } from '../ui-chrome.js';
import { selectCharacterDossier } from '../selectors/world-intelligence.js';
import { getCharacterOrganizationBanner, renderHeraldicBannerHTML } from '../heraldry.js';
import { renderEntityChronicleHistoryHTML } from './chronicle-history.js';
import { getVisibleProvenanceLedger } from '../persistent-npc-memory.js';

const TITLE_PREFIXES = new Set([
  'king', 'queen', 'emperor', 'empress', 'sea-empress', 'prince', 'princess',
  'grand', 'duke', 'duchess', 'marshal', 'lord', 'lady', 'ser', 'sir',
  'brother', 'sister', 'mistress', 'master', 'warden', 'high', 'arch-prelate',
  'archduke', 'chancellor', 'captain', 'commander', 'general', 'admiral', 'khan'
]);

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
    + '<div class="intel-subhead">Read the Complete Manuscript Archive</div>'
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
    + renderDossierNarrativeBiography(profile)
    + '<div data-testid="dossier-literary-profile">'
    + sections + journeySummary + journeyGuidance
    + '</div>'
    + renderDossierManuscriptSources(profile)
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
        <em style="color:var(--gold-bright);font-style:normal;margin-right:4px">${trustTone} · ${loyaltyTone} · ${rivalryTone}</em>
        (Trust <strong>${edge.trust}</strong> · Loyalty <strong>${edge.loyalty}</strong> · Respect <strong>${edge.respect}</strong> · Rivalry <strong style="color:${edge.rivalry >= 50 ? 'var(--crimson)' : 'inherit'}">${edge.rivalry}</strong>)
      </span>
    </div>
  `;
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
      <div class="dossier-modal" role="dialog" aria-label="Character Dossier Unavailable">
        <div class="dossier-header">
          <h2>Character Dossier</h2>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
        <div class="dossier-body">
          <div class="intel-empty">${esc(dossier.reason)}</div>
        </div>
      </div>
    `;
  }

  if (dossier.historicalOnly) return renderHistoricalParentDossierHTML(dossier, navMeta);

  const canGoBack = Boolean(navMeta.canGoBack);
  const orgBanner = getCharacterOrganizationBanner(dossier.id);
  const campaignDay = (sim?.state?.meta?.totalDaysElapsed || 0) + 1;
  const memoryPlates = [
    { img: 'assets/art/locations/blackthorne-keep.jpg', caption: 'Blackthorne Keep · Night’s Crown' },
    { img: 'assets/art/locations/rimegard.jpg', caption: 'Rimegard Citadel · Northern Pass' },
    { img: 'assets/art/factions/black-banner.jpg', caption: 'The Black Banner Sworn Cadre' },
    { img: 'assets/art/locations/garamov-domain.jpg', caption: '565 km Surveyed Frontier' }
  ];

  return `
    <div class="dossier-modal artisan-book-dossier artisan-oak-frame" role="dialog" aria-label="Character Dossier: ${esc(dossier.name)}" data-testid="character-dossier-modal" data-character-id="${esc(dossier.id)}">
      <div class="artisan-book-topbar">
        <div class="artisan-book-topbar-brand">
          <img class="artisan-book-topbar-crest" src="./assets/banners/thumb/${esc(dossier.polityId || 'garamov_domain')}.webp" alt="" onerror="this.style.display='none'">
          <div class="artisan-book-topbar-title">
            <strong>SOVEREIGN ARCHIVE · CHARACTER DOSSIER · ${esc(dossier.name.toUpperCase())}</strong>
            <small>${esc(dossier.polityName)} · ${esc(dossier.locationName)} · Campaign Day ${campaignDay}</small>
          </div>
        </div>
        <div class="dossier-header-actions">
          ${canGoBack ? '<button type="button" class="cmd-btn" data-action="nav-back">← Back</button>' : ''}
          ${dossier.id !== 'eldar_garamov' ? `<button type="button" class="cmd-btn gold" data-action="open-parley" data-id="${esc(dossier.id)}">Open Parley</button>` : ''}
          ${dossier.id !== 'eldar_garamov' ? `<button type="button" class="cmd-btn" data-action="open-writ-drafter">Draft Writ</button>` : ''}
          ${dossier.id !== 'eldar_garamov' ? `<button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="intrigue">Cipher Desk</button>` : ''}
          ${dossier.locationId ? `<button type="button" class="cmd-btn" data-action="focus-location" data-id="${esc(dossier.locationId)}">Locate on Atlas</button>` : ''}
          <button type="button" class="cmd-btn" data-action="open-chronicle-character" data-id="${esc(dossier.id)}">Chronicle Mentions</button>
          <button type="button" class="cmd-btn danger" data-action="close-modal" aria-label="Close dossier">Close Dossier [Esc]</button>
        </div>
      </div>

      <div class="artisan-book-cover">
        <span class="artisan-book-clasp tl" aria-hidden="true"></span>
        <span class="artisan-book-clasp tr" aria-hidden="true"></span>
        <span class="artisan-book-clasp bl" aria-hidden="true"></span>
        <span class="artisan-book-clasp br" aria-hidden="true"></span>

        <div class="dossier-grid artisan-book-spread">
          <section class="dossier-col artisan-book-page-left artisan-vellum-sheet">
            <div class="dossier-header artisan-book-hero">
              <div class="dossier-identity">
                <div class="dossier-portrait-wrap artisan-book-portrait">
                  ${getCharacterPortraitMarkup(dossier.character, 'dossier-portrait-img')}
                </div>
                <div style="min-width:0;flex:1">
                  <div class="dossier-kicker">
                    <button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(dossier.polityId || 'garamov_domain')}">${esc(dossier.polityName)}</button>
                    <span aria-hidden="true">·</span>
                    ${dossier.locationId
                      ? `<button type="button" class="intel-link" data-action="focus-location" data-id="${esc(dossier.locationId)}">${esc(dossier.locationName)}</button>`
                      : esc(dossier.locationName)}
                  </div>
                  <h2 class="dossier-name">${esc(dossier.name.toUpperCase())}</h2>
                  <div class="dossier-title">${esc(dossier.title)}</div>
                  <div class="dossier-heraldry-row">
                    ${renderHeraldicBannerHTML(dossier.polityId || 'garamov_domain', { size: 'sm' })}
                    ${orgBanner ? renderHeraldicBannerHTML(orgBanner.id, { size: 'sm' }) : ''}
                    ${dossier.leverageScore != null ? `<span class="artisan-book-leverage-badge tabular">Leverage ${dossier.leverageScore}%</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="artisan-book-hero-ribbon">
                <span>Seat: <strong>${esc(dossier.locationName)}</strong></span>
                <span>Polity: <strong>${esc(dossier.polityName)}</strong></span>
                <span>Day <strong>${campaignDay}</strong></span>
              </div>
            </div>

            <div class="dossier-section" data-dossier-section="biography-personality">
              <h3 class="artisan-book-ribbon">I. Biography &amp; Personality</h3>
              <p class="dossier-prose artisan-dropcap">${esc(dossier.storySections?.biography?.summary || dossier.summary || 'No extended biographical entry is archived for this figure yet.')}</p>
            ${dossier.voiceProfile && dossier.voiceProfile.available !== false ? `
              <div class="intel-meta-line" style="margin-bottom:10px">
                <span>Register: ${esc(dossier.voiceProfile.register || 'Court')}</span>
                <span aria-hidden="true">·</span>
                <span>Cadence: ${esc(dossier.voiceProfile.cadence || '')}</span>
              </div>
            ` : ''}

            ${renderDossierLiteraryExpansion(dossier.literaryProfile)}
            ${renderDossierBiographicalRecord(dossier.biography, dossier.lifeChronology)}

            <div class="intel-subhead">Complete Character Story &amp; Canonical Chronicles</div>
            ${renderEntityChronicleHistoryHTML({
              entityName: dossier.name,
              aliases: dossier.character?.aliases || [],
              cards: dossier.matchedCards,
              emptyMessage: dossier.storySections?.personalChronicle?.emptyCardsMessage || 'No archived Story Cards are linked directly to this figure yet.',
              expandRecords: true
            })}

            <div class="intel-subhead">Established Trait Vector</div>
            ${Array.isArray(dossier.traits) ? `
              <div class="dossier-trait-grid tabular">
                ${dossier.traits.map(t => `
                  <div class="dossier-trait-item">
                    <span>${esc(t.key.charAt(0).toUpperCase() + t.key.slice(1))}</span>
                    <strong>${t.value != null ? t.value : 'Canon'}</strong>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="intel-empty">${esc(dossier.traits.reason)}</div>`}

            <div class="intel-subhead">Active Ambitions &amp; Objectives</div>
            ${Array.isArray(dossier.ambitions) ? dossier.ambitions.map(g => `
              <div class="intel-row-item">
                <div class="intel-row-title">
                  <strong>${esc(g.label)}</strong>
                  <span class="intel-meta-inline tabular">Weight ${g.weight}</span>
                </div>
              </div>
            `).join('') : `<div class="intel-empty">${esc(dossier.ambitions.reason)}</div>`}

            ${dossier.characterLife?.available ? `
              <div class="intel-subhead" style="margin-top:10px">Current Life, Presence &amp; Daily Routine</div>
              <div class="intel-row-item" data-testid="dossier-character-life">
                <div class="intel-row-title">
                  <strong>${esc(dossier.characterLife.currentLocationName)}</strong>
                  <span class="intel-meta-inline">${esc(
                    dossier.characterLife.tier === 'player_sovereign'
                      ? 'Player Controlled'
                      : dossier.characterLife.tier === 'historical_record'
                        ? 'Historical Record'
                        : dossier.characterLife.tier === 'strategic_actor'
                          ? 'Strategic Actor'
                          : 'Independent Cast'
                  )} · ${esc(({
                    available: 'Available',
                    busy_council: 'In Council',
                    busy_duty: 'On Duty',
                    unavailable_travel: 'In Transit',
                    unavailable_war: 'On Campaign',
                    deceased_historical: 'Historical'
                  }[dossier.characterLife.availability]) || String(dossier.characterLife.availability || 'Available').replace(/_/g, ' '))}</span>
                </div>
                <div class="intel-row-sub" style="margin-top:3px"><strong style="color:var(--gold)">Now (${esc(dossier.characterLife.currentTimeBlock || 'dawn')}):</strong> ${esc(dossier.characterLife.currentActivity)}</div>
                ${dossier.characterLife.currentPurpose ? `<div class="intel-row-sub" style="margin-top:2px">${esc(dossier.characterLife.currentPurpose)}</div>` : ''}
                ${dossier.characterLife.travelStatus === 'traveling' && dossier.characterLife.intendedDestinationName ? `
                  <div class="intel-row-sub" style="margin-top:4px;color:var(--gold-bright)"><strong>In Transit:</strong> Heading to ${esc(dossier.characterLife.intendedDestinationName)}${dossier.characterLife.travelPurpose ? ` (${esc(dossier.characterLife.travelPurpose)})` : ''}</div>
                ` : ''}
                ${dossier.characterLife.interruptedBy?.reason ? `
                  <div class="intel-row-sub" style="margin-top:4px;color:#e5a96e"><strong>Schedule Interrupted (Day ${dossier.characterLife.interruptedBy.sinceDay}):</strong> ${esc(dossier.characterLife.interruptedBy.reason)}</div>
                ` : ''}
                <div class="intel-meta-line" style="margin-top:5px">
                  <span>Disposition: ${esc(dossier.characterLife.emotionalState || 'composed')}</span>
                  <span>Home Seat: ${esc(dossier.characterLife.homeLocationName)}</span>
                  ${dossier.characterLife.lastCompletedActivity ? `<span>Previous: ${esc(dossier.characterLife.lastCompletedActivity.slice(0, 68))}</span>` : ''}
                </div>
                ${dossier.characterLife.dailySchedule?.length ? `
                  <details style="margin-top:6px">
                    <summary style="cursor:pointer;font-size:11px;color:var(--gold)">View Individual Daily Schedule (${dossier.characterLife.dailySchedule.length} watches)</summary>
                    <div style="display:flex;flex-direction:column;gap:4px;margin-top:5px">
                      ${dossier.characterLife.dailySchedule.map(b => `
                        <div style="padding:4px 6px;background:rgba(10,13,20,0.65);border:1px solid rgba(212,179,110,0.16);border-radius:4px;font-size:11px">
                          <strong style="color:var(--gold-bright)">${esc(b.timeBlock.toUpperCase())} (${esc(b.hours || '')}):</strong> ${esc(b.activity)}
                          <div style="color:var(--ink-muted);font-size:10.5px">${esc(b.purpose || '')}</div>
                        </div>
                      `).join('')}
                    </div>
                  </details>
                ` : ''}
              </div>
              ${(dossier.characterLife.socialEncounters?.length || dossier.characterLife.personalHistory?.length) ? `
                <div class="intel-subhead" style="margin-top:10px">Personal History &amp; Recent Social Encounters</div>
                <div data-testid="dossier-personal-history">
                  ${(dossier.characterLife.socialEncounters || []).slice(0, 3).map(enc => `
                    <div class="intel-row-item">
                      <div class="intel-row-title">
                        <strong>${esc(enc.label)}</strong>
                        <span class="intel-meta-inline tabular">Day ${enc.day} · ${esc(enc.locationName || enc.locationId)}</span>
                      </div>
                      <div class="intel-row-sub">${esc(enc.summary)}</div>
                    </div>
                  `).join('')}
                  ${(dossier.characterLife.personalHistory || []).slice(0, 4).map(ph => `
                    <div class="intel-row-item">
                      <div class="intel-row-title">
                        <strong>${esc(String(ph.epistemicKind || 'direct_experience').replace(/_/g, ' '))}</strong>
                        <span class="intel-meta-inline tabular">Day ${ph.day} · ${esc(ph.source || 'Record')}</span>
                      </div>
                      <div class="intel-row-sub">${esc(ph.summary)}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            ` : ''}

            ${dossier.cognitiveIdentity ? `
              <div class="intel-subhead" style="margin-top:10px">Negotiation &amp; Cognitive Profile</div>
              <div class="intel-row-item" data-testid="dossier-cognitive-identity">
                <div class="intel-row-title">
                  <strong>${esc(dossier.cognitiveIdentity.archetype.charAt(0).toUpperCase() + dossier.cognitiveIdentity.archetype.slice(1))} Archetype</strong>
                  <span class="intel-meta-inline">${esc(String(dossier.cognitiveIdentity.negotiationStyle || '').replace(/_/g, ' '))}</span>
                </div>
                <div class="intel-row-sub">${esc(dossier.cognitiveIdentity.ideology)}</div>
                <div class="intel-row-sub" style="margin-top:4px"><strong style="color:var(--gold)">Conflicting Obligation:</strong> ${esc(dossier.cognitiveIdentity.conflictingObligations)}</div>
                ${dossier.cognitiveIdentity.moralBoundaries?.length ? `<div class="intel-row-sub" style="margin-top:4px"><strong style="color:var(--crimson)">Moral Red-Line:</strong> ${esc(dossier.cognitiveIdentity.moralBoundaries[0])}</div>` : ''}
                ${dossier.cognitiveIdentity.persuasionHooks?.length ? `<div class="intel-meta-line" style="margin-top:5px"><span>Persuasion Hooks: ${esc(dossier.cognitiveIdentity.persuasionHooks.map(h => h.replace(/_/g, ' ')).join(' · '))}</span></div>` : ''}
              </div>
            ` : ''}

            ${(dossier.commitments?.activePromises?.length || dossier.commitments?.activeGrievances?.length) ? `
              <div class="intel-subhead" style="margin-top:10px">Active Pledges &amp; Grievances</div>
              ${(dossier.commitments.activePromises || []).map(pr => `
                <div class="intel-row-item">
                  <div class="intel-row-title">
                    <strong style="color:${pr.overdue ? 'var(--crimson)' : 'var(--gold-bright)'}">${pr.overdue ? 'Overdue Pledge' : 'Active Pledge'}</strong>
                    <span class="intel-meta-inline tabular">Day ${pr.day}${pr.dueDay ? ` · Due Day ${pr.dueDay}` : ''}</span>
                  </div>
                  <div class="intel-row-sub">${esc(pr.summary)}</div>
                </div>
              `).join('')}
              ${(dossier.commitments.activeGrievances || []).map(gr => `
                <div class="intel-row-item">
                  <div class="intel-row-title">
                    <strong style="color:var(--crimson)">${esc(gr.kind)}</strong>
                    <span class="intel-meta-inline tabular">Day ${gr.day}</span>
                  </div>
                  <div class="intel-row-sub">${esc(gr.summary)}</div>
                </div>
              `).join('')}
            ` : ''}
          </div>



          <div class="dossier-section" data-testid="dossier-house-lineage" data-dossier-section="political-position">
            <h3>3. Political Position — House, Lineage &amp; Institutional Standing</h3>
            <div class="intel-meta-line" style="margin-bottom:6px">
              <span>Polity: <strong>${esc(dossier.polityName)}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Seat: <strong>${esc(dossier.locationName)}</strong></span>
            </div>
            ${dossier.politicalStanding && dossier.politicalStanding.available ? `
              ${dossier.politicalStanding.house ? `
                <div class="intel-row-item">
                  <div class="intel-row-title">
                    <strong>${esc(dossier.politicalStanding.house.name)}</strong>
                    <span class="intel-meta-inline">${esc(dossier.politicalStanding.house.category)}</span>
                  </div>
                  <div class="intel-row-sub">Heraldry: ${esc(dossier.politicalStanding.house.heraldry)}</div>
                  <div class="intel-meta-line">
                    <span>Seat: ${dossier.politicalStanding.house.seatId ? `<button type="button" class="intel-link" data-action="focus-location" data-id="${esc(dossier.politicalStanding.house.seatId)}">${esc(dossier.politicalStanding.house.seatName)}</button>` : esc(dossier.politicalStanding.house.seatName)}</span>
                    ${dossier.politicalStanding.house.headId ? `<span aria-hidden="true">·</span><span>Head: <button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(dossier.politicalStanding.house.headId)}">${esc(dossier.politicalStanding.house.headName)}</button></span>` : ''}
                    ${dossier.politicalStanding.house.heirId ? `<span aria-hidden="true">·</span><span>Heir: <button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(dossier.politicalStanding.house.heirId)}">${esc(dossier.politicalStanding.house.heirName)}</button></span>` : ''}
                  </div>
                  <div class="intel-row-sub" style="margin-top:4px">${esc(dossier.politicalStanding.house.charterNote)}</div>
                </div>
              ` : ''}
              <div class="intel-meta-line" style="margin:6px 0">
                <span>Lineage Archive Status: <strong>${esc(
                  dossier.politicalStanding.lineageStatus === 'confirmed_canon' ? 'Confirmed Canon'
                    : dossier.politicalStanding.lineageStatus === 'expanded_canon' ? 'Expanded Realm Register'
                    : dossier.politicalStanding.lineageStatus === 'inferred_surname' ? 'Shared Surname (Bloodline Unverified)'
                    : 'Unresolved Archive'
                )}</strong></span>
              </div>
              ${dossier.politicalStanding.kinLinks.length ? `
                <div class="intel-subhead">Confirmed Kinship &amp; Patronage Links</div>
                <div class="intel-entity-strip">
                  ${dossier.politicalStanding.kinLinks.map(k => `
                    <button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="${esc(k.targetId)}">${esc(k.relation)}: ${esc(k.targetName)}</button>
                  `).join('')}
                </div>
              ` : ''}
              ${dossier.politicalStanding.institution ? `
                <div class="intel-subhead">Realm Institution &amp; Governance</div>
                <div class="intel-row-item">
                  <div class="intel-row-sub" style="color:var(--ink)"><strong>${esc(dossier.politicalStanding.institution.governanceModel)}</strong></div>
                  <div class="intel-row-sub">${esc(dossier.politicalStanding.institution.council)}</div>
                  ${dossier.polityId === 'lumenhold' ? `<div class="intel-row-sub" style="margin-top:3px;color:var(--gold-bright)">${esc(dossier.politicalStanding.institution.religiousHierarchy)}</div>` : ''}
                </div>
              ` : ''}
            ` : `<div class="intel-empty">${esc(dossier.politicalStanding?.reason || 'No registered noble house or institutional charter on file.')}</div>`}
          </div>

          ${(dossier.id === 'eldar_garamov' || dossier.traumasAndScars || dossier.featsAndMilestones || dossier.characterMatrix || dossier.favouriteLocations || dossier.valuedPeople || dossier.enemiesAndRivals || dossier.mealsAndDrinks || dossier.animals || dossier.weaponsAndCombat) ? `
            ${dossier.id === 'eldar_garamov' ? `
            <div class="dossier-section" data-testid="dossier-companions">
              <h3>Sworn War-Mount &amp; Hound Companion</h3>
              <div class="dossier-companions-grid">
                ${COMPANION_ANIMALS.map(comp => `
                  <div class="dossier-companion-card">
                    <div class="dossier-companion-portrait">
                      <img src="${esc(formatArtUrl(comp.art))}" alt="${esc(comp.name)}" referrerPolicy="no-referrer">
                    </div>
                    <div style="min-width:0">
                      <strong style="display:block;color:var(--gold-bright);font-size:13px">${esc(comp.name)}</strong>
                      <small style="display:block;color:var(--gold);font-size:10.5px;margin-bottom:3px">${esc(comp.species)} · ${esc(comp.title)}</small>
                      <p style="margin:0;font-size:11.5px;color:var(--ink-muted);line-height:1.4">${esc(comp.summary)}</p>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
            ` : ''}

            ${dossier.traumasAndScars ? `
              <div class="dossier-section" data-testid="dossier-traumas-scars">
                <h3>Traumas &amp; Scars (1–10)</h3>
                <div class="intel-note">Binding historical memory and physical sacrifices shaping sovereign command.</div>
                ${dossier.traumasAndScars.map(t => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(t.title)}</strong></div>
                    <div class="intel-row-sub">${esc(t.record)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${dossier.featsAndMilestones ? `
              <div class="dossier-section" data-testid="dossier-feats-milestones">
                <h3>Feats &amp; Milestones (1–10)</h3>
                ${dossier.featsAndMilestones.map(f => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(f.title)}</strong></div>
                    <div class="intel-row-sub">${esc(f.record)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${dossier.characterMatrix ? `
              <div class="dossier-section" data-testid="dossier-character-matrix">
                <h3>Character Matrix &amp; Moral Code</h3>
                <div class="dossier-trait-grid tabular">
                  ${Object.entries(dossier.characterMatrix).map(([k, v]) => `
                    <div class="dossier-trait-item" style="grid-column: span 2">
                      <span style="color:var(--gold-bright)">${esc(k.charAt(0).toUpperCase() + k.slice(1))}</span>
                      <span style="font-size:11.5px">${esc(v)}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            ${dossier.favouriteLocations ? `
              <div class="dossier-section" data-testid="dossier-favourite-locations">
                <h3>Top 5 Favourite Locations</h3>
                ${dossier.favouriteLocations.map(l => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(l.name)}</strong> <span class="intel-meta-inline">${esc(l.seat)}</span></div>
                    <div class="intel-row-sub">${esc(l.description)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${dossier.valuedPeople ? `
              <div class="dossier-section" data-testid="dossier-valued-people">
                <h3>Top 10 Most Valued People</h3>
                ${dossier.valuedPeople.map(p => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(p.name)}</strong> <span class="intel-meta-inline">${esc(p.title)}</span></div>
                    <div class="intel-row-sub">${esc(p.note)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${dossier.enemiesAndRivals ? `
              <div class="dossier-section" data-testid="dossier-enemies-rivals">
                <h3>Top 10 Enemies &amp; Rivals</h3>
                ${dossier.enemiesAndRivals.map(e => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(e.name)}</strong> <span class="intel-meta-inline" style="color:var(--crimson)">${esc(e.title)}</span></div>
                    <div class="intel-row-sub">${esc(e.note)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${dossier.mealsAndDrinks ? `
              <div class="dossier-section" data-testid="dossier-meals-drinks">
                <h3>Top 10 Meals &amp; Drinks</h3>
                <div class="intel-subhead">Preferred Domain Meals (5)</div>
                ${dossier.mealsAndDrinks.meals.map(m => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(m.name)}</strong></div>
                    <div class="intel-row-sub">${esc(m.description)}</div>
                  </div>
                `).join('')}
                <div class="intel-subhead" style="margin-top:10px">Preferred Beverages (5)</div>
                ${dossier.mealsAndDrinks.drinks.map(d => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(d.name)}</strong></div>
                    <div class="intel-row-sub">${esc(d.description)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${dossier.animals ? `
              <div class="dossier-section" data-testid="dossier-animals">
                <h3>Top 5 Animals</h3>
                ${dossier.animals.map(a => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(a.name)}</strong> <span class="intel-meta-inline">${esc(a.species)}</span></div>
                    <div class="intel-row-sub">${esc(a.summary)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${dossier.weaponsAndCombat ? `
              <div class="dossier-section" data-testid="dossier-weapons-combat">
                <h3>Top 5 Weapons &amp; Combat Methods</h3>
                <div class="intel-subhead">Sworn Arsenal (5)</div>
                ${dossier.weaponsAndCombat.weapons.map(w => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(w.name)}</strong></div>
                    <div class="intel-row-sub">${esc(w.description)}</div>
                  </div>
                `).join('')}
                <div class="intel-subhead" style="margin-top:10px">Combat Methods (5)</div>
                ${dossier.weaponsAndCombat.methods.map(cm => `
                  <div class="intel-row-item">
                    <div class="intel-row-title"><strong>${esc(cm.name)}</strong></div>
                    <div class="intel-row-sub">${esc(cm.description)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          ` : ''}

          <div class="dossier-section" data-testid="dossier-recent-decisions">
            <h3>Recent Consequential Decisions</h3>
            ${Array.isArray(dossier.recentDecisions) ? dossier.recentDecisions.map(dec => `
              <div class="intel-row-item">
                <div class="intel-row-title">
                  <strong>${dec.eventId ? `<button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(dec.eventId)}">${esc(dec.label)}</button>` : esc(dec.label)}</strong>
                  <span class="intel-meta-inline tabular">Day ${dec.day} · ${esc(dec.source)}</span>
                </div>
                ${dec.detail ? `<div class="intel-row-sub">${esc(dec.detail)}</div>` : ''}
                ${dec.provenance ? `
                  <div class="intel-meta-line" style="margin-top:4px">
                    ${dec.provenance.motivatingConditions?.length ? `<span>Motive: ${esc(dec.provenance.motivatingConditions.slice(0, 2).map(m => String(m).replace(/_/g, ' ')).join(', '))}</span>` : ''}
                    ${dec.provenance.stateAffected?.length ? `<span aria-hidden="true">·</span><span>Effect: ${esc(dec.provenance.stateAffected.slice(0, 2).join(', '))}</span>` : ''}
                    ${dec.provenance.epistemicDelivery ? `<span aria-hidden="true">·</span><span>${dec.provenance.epistemicDelivery === 'courier_queued' ? 'Courier Dispatched' : 'Local Record'}</span>` : ''}
                  </div>
                ` : ''}
              </div>
            `).join('') : `<div class="intel-empty">${esc(dossier.recentDecisions.reason)}</div>`}
          </div>

          <div class="dossier-section" data-dossier-section="relationships">
            <h3>4. Directed Relationships (${dossier.relationships.length})</h3>
            <p class="intel-note">Asymmetric stance breakdown (A → B vs. B → A). Select any figure to open their dossier.</p>
            ${dossier.relationships.length ? dossier.relationships.map(rel => `
              <div class="dossier-rel-card">
                <div class="intel-row-title" style="margin-bottom:5px">
                  <strong><button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(rel.otherId)}">${esc(rel.otherName)}</button></strong>
                  <span class="intel-meta-inline">${esc(rel.otherPolityName)}</span>
                </div>
                ${renderDirectionMiniRow(`${shortGivenName(dossier.name)} → ${shortGivenName(rel.otherName)}`, rel.outgoing)}
                ${renderDirectionMiniRow(`${shortGivenName(rel.otherName)} → ${shortGivenName(dossier.name)}`, rel.incoming)}
                ${rel.outgoing?.modifiers?.length ? `
                  <div class="dossier-mod-list">
                    ${rel.outgoing.modifiers.slice(0, 2).map(m => `<span class="tabular">${esc(m.label)} (${m.delta >= 0 ? '+' : ''}${m.delta})</span>`).join(' · ')}
                  </div>
                ` : ''}
              </div>
            `).join('') : '<div class="intel-empty">No Verified Reports — no directed relationship edges logged yet.</div>'}
          </div>
        </section>

          <section class="dossier-col artisan-book-page-right artisan-vellum-sheet">
            <div class="dossier-section artisan-epistemic-vellum-section" data-dossier-section="secrets-intelligence">
              <h3 class="artisan-book-ribbon">II. Secrets &amp; Intelligence (Epistemic Separation)</h3>
              <p class="intel-note">Strictly distinguishes verified knowledge from subjective convictions and unconfirmed rumors held by ${esc(dossier.name)}.</p>

              <div class="epistemic-group artisan-epistemic-sealed-card">
                <span class="artisan-wax-seal artisan-wax-seal--lg artisan-facts-wax-seal" title="Verified Chancery Record" aria-hidden="true">♛</span>
                <div class="epistemic-heading confirmed">Established Facts</div>
                ${Array.isArray(dossier.epistemic.establishedFacts) ? dossier.epistemic.establishedFacts.map(f => `
                  <div class="intel-row-item">
                    <div class="intel-row-sub">${esc(f.summary)}</div>
                    <div class="intel-meta-line tabular">Day ${f.day} · ${esc(f.source)} · Confidence ${f.confidence}%</div>
                  </div>
                `).join('') : `<div class="intel-empty">${esc(dossier.epistemic.establishedFacts.reason)}</div>`}
              </div>

              <div class="epistemic-group artisan-epistemic-vellum-card">
                <div class="epistemic-heading belief">Character Beliefs</div>
                ${Array.isArray(dossier.epistemic.characterBeliefs) ? dossier.epistemic.characterBeliefs.map(b => `
                  <div class="intel-row-item">
                    <div class="intel-row-sub">${esc(b.summary)}</div>
                    <div class="intel-meta-line">${esc(b.basis)}</div>
                  </div>
                `).join('') : `<div class="intel-empty">${esc(dossier.epistemic.characterBeliefs.reason)}</div>`}
              </div>

              <div class="epistemic-group artisan-epistemic-vellum-card">
                <div class="epistemic-heading rumor">Rumors / Unverified Intelligence</div>
                ${Array.isArray(dossier.epistemic.rumors) ? dossier.epistemic.rumors.map(r => `
                  <div class="intel-row-item">
                    <div class="intel-row-sub">${esc(r.summary)}</div>
                    <div class="intel-meta-line tabular">Day ${r.day} · ${esc(r.source)} · Unverified (${r.confidence}%)</div>
                  </div>
                `).join('') : `<div class="intel-empty">${esc(dossier.epistemic.rumors.reason)}</div>`}
              </div>
            </div>

          ${(() => {
            const provLedger = getVisibleProvenanceLedger(sim?.state, dossier.id);
            if (!provLedger) return '';
            const badgeStyle = (prov) => {
              if (prov === 'witnessed') return 'color:#8ed3a8;border-color:rgba(142,211,168,0.4)';
              if (prov === 'recorded') return 'color:#e5c67e;border-color:rgba(229,198,126,0.4)';
              if (prov === 'told') return 'color:#9cc6eb;border-color:rgba(156,198,235,0.4)';
              if (prov === 'public') return 'color:#d4c7ad;border-color:rgba(212,199,173,0.35)';
              return 'color:#e69b8a;border-color:rgba(230,155,138,0.4)';
            };
            const labelMap = {
              witnessed: 'Witnessed',
              told: 'Told by Eldar',
              recorded: 'Authenticated Record',
              public: 'Public Record',
              rumour: 'Unverified Rumour'
            };
            const entries = [...provLedger.campaignMemories.slice(0, 8), ...provLedger.autobiographical.slice(0, 4)];
            return `
              <div class="dossier-section" data-dossier-section="provenance-ledger" data-testid="dossier-provenance-ledger">
                <h3>What They Know &amp; Remember (3-Layer Provenance)</h3>
                <p class="intel-note">Campaign-isolated memory with source attribution (${provLedger.conversationsCount} recorded exchanges). Undiscovered private secrets remain concealed.</p>
                ${entries.length ? entries.map(m => `
                  <div class="intel-row-item">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:2px">
                      <span style="font-size:10px;padding:1px 6px;border-radius:3px;border:1px solid;${badgeStyle(m.provenance)}">${esc(labelMap[m.provenance] || m.provenance)}</span>
                      <span class="intel-meta-inline tabular">${m.campaignDay > 0 ? `Day ${m.campaignDay}` : 'Pre-Campaign'} · ${esc(m.confidence)}</span>
                    </div>
                    <div class="intel-row-sub" style="color:var(--ink)">${esc(m.summary)}</div>
                  </div>
                `).join('') : '<div class="intel-empty">No campaign memories recorded yet.</div>'}
                ${provLedger.commitments.length ? `
                  <div class="intel-subhead" style="margin-top:8px">Active Pledges &amp; Commitments (${provLedger.commitments.length})</div>
                  ${provLedger.commitments.slice(0, 5).map(c => `
                    <div class="intel-row-item">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                        <strong style="font-size:11.5px;color:var(--gold-bright)">${esc(c.summary)}</strong>
                        <span class="intel-meta-inline tabular" style="color:${c.status === 'kept' ? 'var(--emerald)' : c.status === 'breached' ? '#e27b7e' : 'var(--gold)'}">${esc(c.status.toUpperCase())} · Due Day ${c.dueDay}</span>
                      </div>
                    </div>
                  `).join('')}
                ` : ''}
              </div>
            `;
          })()}

          <div class="dossier-section" data-dossier-section="personal-chronicle" data-testid="dossier-personal-chronicle">
            <h3 class="artisan-book-ribbon">5. Personal Chronicle &amp; Campaign Memory</h3>
            <div class="intel-subhead">Long-Term Salient Memories</div>
            <div class="artisan-memory-plates-strip" aria-label="Illustrated archival plates">
              ${memoryPlates.map(mp => `
                <figure class="artisan-memory-plate">
                  <img src="${esc(formatArtUrl(mp.img))}" alt="${esc(mp.caption)}" loading="lazy" referrerPolicy="no-referrer">
                  <figcaption>${esc(mp.caption)}</figcaption>
                </figure>
              `).join('')}
            </div>
            ${Array.isArray(dossier.memories.semantic) ? dossier.memories.semantic.map(m => `
              <div class="intel-row-item">
                <div class="intel-row-sub">◆ ${esc(m.summary)}</div>
                ${m.day ? `<div class="intel-meta-line tabular">Day ${m.day} · Salience ${m.salience ?? '—'}</div>` : ''}
              </div>
            `).join('') : `<div class="intel-empty">${esc(dossier.memories.semantic.reason)}</div>`}

            <div class="intel-subhead">Recent Episodic Interactions</div>
            ${Array.isArray(dossier.memories.episodic) ? dossier.memories.episodic.map(m => `
              <div class="intel-row-item">
                <div class="intel-row-sub">• ${esc(m)}</div>
              </div>
            `).join('') : `<div class="intel-empty">${esc(dossier.memories.episodic.reason)}</div>`}


          </div>
        </section>
      </div>
      </div>
      <footer class="artisan-book-footer">
        <div class="artisan-book-footer-brand">
          <span class="artisan-wax-seal" aria-hidden="true">♛</span>
          <span>HOUSE GARAMOV ARCHIVAL LEDGER · SEALED BY THE BLACK WARRANT</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="cmd-btn" data-action="export-annals-html">Export Chronicle</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-md">War Record (.md)</button>
          <button type="button" class="cmd-btn gold" data-action="export-war-record-pdf">War Record (.pdf)</button>
          <button type="button" class="cmd-btn danger" data-action="close-modal">Close Ledger (Esc)</button>
        </div>
      </footer>
    </div>
  `;
}
