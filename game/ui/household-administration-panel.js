import { CANON_CHARACTERS } from '../canon-data.js';
import { esc } from '../ui-chrome.js';
import {
  HOUSEHOLD_OFFICE_ASSIGNMENTS,
  HOUSEHOLD_STAFFING_POLICY,
  getHouseholdOfficeAssignments
} from '../household-office-registry.js';

/**
 * Read-only court presentation of the canonical office map.
 * Story-Card-only officers remain visible by name; only runtime-registered
 * characters receive dossier links. The panel creates no NPCs or state.
 */
export function renderHouseholdAdministrationPanel(sim) {
  const dynasty = sim?.state?.dynasty || {};
  const regency = dynasty.regency || {};
  const regencyLabel = regency.inEffect
    ? 'Standing Civil Regency active'
    : (dynasty.regencyWritActive === false
      ? 'Standing Regency Writ inactive'
      : 'Standing Civil Regency follows its existing legal trigger');
  const groups = new Map();

  for (const office of getHouseholdOfficeAssignments(dynasty)) {
    if (!groups.has(office.department)) groups.set(office.department, []);
    groups.get(office.department).push(office);
  }

  const groupHtml = [...groups.entries()].map(([department, offices]) => {
    const rows = offices.map(office => {
      const runtimeCharacter = office.assignedHolderId
        ? CANON_CHARACTERS.find(character => character.id === office.assignedHolderId)
        : null;
      const holder = runtimeCharacter
        ? '<button type="button" class="intel-link" data-action="open-dossier" data-id="' +
          esc(runtimeCharacter.id) + '">' + esc(runtimeCharacter.name) + '</button>'
        : esc(office.holderName);
      const duties = office.additionalDuties.length
        ? '<div class="intel-row-sub">Integrated duties: ' +
          office.additionalDuties.map(esc).join(' · ') + '</div>'
        : '';
      const boundaries = office.boundaries.map(esc).join(' ');
      return '<div class="intel-row-item" data-testid="household-office-' + esc(office.id) + '">' +
        '<div class="intel-row-title"><strong>' + esc(office.office) + '</strong>' +
        '<span class="intel-meta-inline">' + holder + '</span></div>' +
        '<div class="intel-row-sub">' + esc(office.scope) + '</div>' + duties +
        '<div class="intel-row-sub" style="color:var(--ink-muted)">Jurisdiction: ' + boundaries + '</div>' +
      '</div>';
    }).join('');
    return '<div class="intel-subhead">' + esc(department) + '</div>' + rows;
  }).join('');

  return '<details class="intel-collapsible" open data-testid="garamov-household-organization">' +
    '<summary><span>House Garamov · Household, Court &amp; Citadel Offices</span>' +
    '<span class="intel-meta-inline">' + HOUSEHOLD_OFFICE_ASSIGNMENTS.length + ' consolidated assignments</span></summary>' +
    '<div class="intel-collapsible-body">' +
      '<div class="kv-row"><span>Regency authority</span><strong>' + esc(regencyLabel) + '</strong></div>' +
      '<p class="intel-note">Existing House officers carry related responsibilities; unnamed service staff remain unnamed. This roster creates no new named characters, soldiers, resource pools or rival command structures.</p>' +
      groupHtml +
      '<div class="intel-row-item" data-testid="household-staffing-policy">' +
        '<strong>Consolidated service roles — no additional named officers</strong>' +
        '<div class="intel-row-sub">Cellarers and pantry workers, kitchen staff, chamber attendants and ladies-in-waiting, masons, carpenters, roofers, farriers, grooms, forge assistants, foresters and licensed huntsmen remain unnamed staff groups under the established officers.</div>' +
        '<div class="intel-row-sub">Chamberlain duties are handled by the Seneschal; cellar and pantry oversight by the Seneschal; farriers by existing stable staff; masonry and carpentry coordination by the Castellan. Falconry is optional, not a standing office. No permanent court chaplain is added under current Compact arrangements.</div>' +
        '<div class="intel-row-sub">' + esc(HOUSEHOLD_STAFFING_POLICY.wardPolicy) + ' ' + esc(HOUSEHOLD_STAFFING_POLICY.consortPolicy) + '</div>' +
      '</div>' +
    '</div>' +
  '</details>';
}
