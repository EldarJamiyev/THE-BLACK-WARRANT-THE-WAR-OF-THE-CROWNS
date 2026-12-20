/**
 * Shared court/presence register renderer for all settlement hubs and Deep Reach.
 */
import { esc } from '../ui-chrome.js';
import { getCharacterPortraitMarkup } from '../canon-data.js';
const FILTERS = [['all','All'],['dynasty','Dynasty'],['state-law','State & Law'],['black-banner','Black Banner'],['household','Household'],['visiting','Visitors'],['presence','Presence']];

function renderToolbar() {
  return '<div class="artisan-court-controls"><label class="sr-only">Search people, titles and offices</label>'
    + '<input class="artisan-court-search" type="search" data-court-search placeholder="Search names, titles or offices…" autocomplete="off" spellcheck="false">'
    + '<div class="artisan-court-filters" role="group" aria-label="Filter court figures">'
    + FILTERS.map((item,index) => '<button type="button" class="court-filter-chip' + (index === 0 ? ' is-active' : '')
      + '" data-court-filter="' + item[0] + '" aria-pressed="' + (index === 0 ? 'true' : 'false') + '">' + item[1] + '</button>').join('')
    + '</div></div>';
}
function renderActions(person,variant) {
  const memorial = person.presenceStatus === 'memorial';
  const dossier = '<button type="button" class="cmd-btn" data-action="open-dossier" data-id="' + esc(person.id)
    + '"' + (variant === 'settlement-hub' ? ' data-presence-source="settlement-hub"' : '') + '>'
    + (person.storyCardOnly ? 'Story Card' : 'Dossier') + '</button>';
  if (memorial) return dossier + '<button type="button" class="cmd-btn" data-action="settlement-tab" data-tab="history">Annals</button>';
  if (person.storyCardOnly) return dossier;
  if (person.presenceStatus === 'in_transit' && person.locationId) {
    return dossier + '<button type="button" class="cmd-btn" data-action="focus-location" data-id="' + esc(person.locationId) + '">Locate</button>';
  }
  if (person.id === 'eldar_garamov') return dossier + '<button type="button" class="cmd-btn gold" data-action="open-war-council">Council</button>';
  return dossier + '<button type="button" class="cmd-btn gold" data-action="open-parley" data-id="' + esc(person.id)
    + '"' + (variant === 'settlement-hub' ? ' data-presence-source="settlement-hub"' : '') + '>Parley</button>';
}
function searchText(person) {
  return esc([person.name,person.title,person.role,person.courtSectionTitle,person.courtSubsectionTitle,person.courtInstitutionLabel].filter(Boolean).join(' ').toLowerCase());
}
function settlementCard(person,section) {
  const variant = person.courtIsHero ? ' is-sovereign' : (person.courtIsCompact ? ' is-compact-seat' : '');
  return '<article class="artisan-court-card' + variant + '" data-character-id="' + esc(person.id)
    + '" data-presence-status="' + esc(person.presenceStatus || 'present') + '" data-storycard-only="' + (person.storyCardOnly ? 'true' : 'false')
    + '" data-court-person data-court-category="' + esc(section.category) + '" data-court-search-text="' + searchText(person) + '">'
    + '<div class="artisan-court-portrait">' + getCharacterPortraitMarkup(person,'portrait-img')
    + '<span class="artisan-presence-badge status-' + esc(person.presenceStatus || 'present') + '">' + esc(person.presenceLabel || 'Present') + '</span></div>'
    + '<div class="artisan-court-meta"><strong>' + esc(person.name) + '</strong><small>' + esc(person.title || person.role || 'Household Figure') + '</small>'
    + '<small class="artisan-court-office-label">' + esc(person.courtSubsectionTitle || person.courtSectionTitle || '') + '</small>'
    + (person.transitDetail ? '<div class="artisan-court-activity">' + esc(person.transitDetail) + '</div>'
      : (person.currentActivity ? '<div class="artisan-court-activity" title="' + esc(person.currentActivity) + '">' + esc(String(person.currentActivity).slice(0,52))
        + (String(person.currentActivity).length > 52 ? '…' : '') + '</div>' : ''))
    + '</div><div class="artisan-court-actions">' + renderActions(person,'settlement-hub') + '</div></article>';
}
function deepReachCard(person,section) {
  return '<article class="dr-presence-card" data-character-id="' + esc(person.id)
    + '" data-presence-status="' + esc(person.presenceStatus || 'present') + '" data-storycard-only="' + (person.storyCardOnly ? 'true' : 'false')
    + '" data-court-person data-court-category="' + esc(section.category) + '" data-court-search-text="' + searchText(person) + '">'
    + '<div class="dr-presence-portrait">' + getCharacterPortraitMarkup(person,'portrait-img') + '</div>'
    + '<div class="dr-presence-copy"><div class="dr-kicker">' + esc(person.presenceLabel || 'Present') + '</div>'
    + '<b>' + esc(person.name) + '</b><span>' + esc(person.title || person.role || 'Deep Reach Figure') + '</span>'
    + '<small>' + esc(person.courtSubsectionTitle || person.courtSectionTitle || '') + '</small>'
    + '<p>' + esc(person.transitDetail || person.currentActivity || 'At station') + '</p>'
    + '<div class="dr-presence-actions">' + renderActions(person,'deep-reach') + '</div></div></article>';
}
function renderSubgroup(section,group,variant) {
  const deep = variant === 'deep-reach';
  const heading = deep ? 'dr-court-band-head' : 'artisan-court-band-head';
  const grid = deep ? 'dr-court-grid' : 'artisan-court-grid';
  const card = deep ? deepReachCard : settlementCard;
  const content = '<div class="' + heading + '"><span>' + esc(group.title) + '</span><em>' + group.people.length + '</em></div>'
    + '<div class="' + grid + '">' + group.people.map(person => card(person,section)).join('') + '</div>';
  if (!deep && group.id === 'inner-household-circle') {
    return '<div data-court-subgroup><section class="artisan-court-social-group" data-social-group-id="blackthorne_keep_ladies">' + content + '</section></div>';
  }
  if (!deep && group.id === 'supplemental-figures') {
    return '<section class="artisan-court-storycard-only" data-storycard-only-section="true" data-court-subgroup>' + content + '</section>';
  }
  return '<div class="' + (deep ? 'dr-court-subgroup' : 'artisan-court-subgroup') + '" data-court-subgroup>' + content + '</div>';
}
export function renderCourtPresenceHTML(presence = {},options = {}) {
  const variant = options.variant || 'settlement-hub';
  const deep = variant === 'deep-reach';
  const sections = presence.courtSections || [];
  if (!sections.length) return deep
    ? '<p class="dr-muted">No named figures are currently stationed here.</p>'
    : '<div class="intel-empty" style="margin:10px">No named figures are currently stationed inside ' + esc(options.locationName || 'this location') + '.</div>';
  const rows = sections.map(section => {
    const wrapper = deep ? 'dr-court-section' : 'artisan-court-section';
    const summary = deep ? 'dr-court-section-head' : 'artisan-court-section-head';
    return '<details class="' + wrapper + (section.variant === 'hero' ? ' is-hero-section' : '')
      + (section.variant === 'compact' ? ' is-compact-section' : '') + '" data-court-section data-court-category="' + esc(section.category)
      + '" data-court-section-id="' + esc(section.id) + '"' + (section.defaultOpen ? ' open' : '') + '>'
      + '<summary class="' + summary + '"><span>' + esc(section.title) + '</span><em>' + section.count + '</em></summary>'
      + '<div class="' + (deep ? 'dr-court-section-body' : 'artisan-court-section-body') + '">'
      + section.subgroups.map(group => renderSubgroup(section,group,variant)).join('') + '</div></details>';
  }).join('');
  return '<div class="' + (deep ? 'dr-court-presence' : 'artisan-court-presence') + '" data-court-root data-active-court-filter="all">'
    + renderToolbar() + '<div class="' + (deep ? 'dr-court-sections' : 'artisan-court-sections') + '">' + rows + '</div>'
    + '<p class="' + (deep ? 'dr-muted' : 'intel-note') + ' court-filter-empty" data-court-empty hidden>No figures match this search or filter.</p></div>';
}
