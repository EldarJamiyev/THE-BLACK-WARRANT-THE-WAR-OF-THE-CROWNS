import { CANON_CHARACTERS } from '../canon-data.js';
import { esc } from '../ui-chrome.js';
import {
  HOUSEHOLD_OFFICE_ASSIGNMENTS,
  HOUSEHOLD_SERVICE_GROUPS,
  HOUSEHOLD_STAFFING_POLICY,
  getHouseholdOfficeAssignments
} from '../household-office-registry.js';

/**
 * Read-only court presentation of existing offices and unnamed service groups.
 * It never creates an NPC, staff member, troop, resource or appointment.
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

  const serviceGroupsHtml = HOUSEHOLD_SERVICE_GROUPS.map(group => {
    const coordinators = group.coordinatorIds
      .map(id => CANON_CHARACTERS.find(character => character.id === id))
      .filter(Boolean);
    const coordinatorHtml = coordinators.length
      ? '<div class="intel-row-sub">Existing coordinators: ' + coordinators.map(character =>
          '<button type="button" class="intel-link" data-action="open-dossier" data-id="' +
          esc(character.id) + '">' + esc(character.name) + '</button>'
        ).join(' · ') + '</div>'
      : '';
    return '<div class="intel-row-item" data-testid="household-service-group-' + esc(group.id) + '">' +
      '<strong>' + esc(group.name) + '</strong>' +
      '<div class="intel-row-sub">' + esc(group.description) + '</div>' +
      coordinatorHtml +
      '<div class="intel-row-sub">Existing unnamed occupations: ' + group.occupations.map(esc).join(' · ') + '</div>' +
      '<div class="intel-row-sub" style="color:var(--ink-muted)">Boundaries: ' + group.boundaries.map(esc).join(' ') + '</div>' +
      '</div>';
  }).join('');

  const unfilledRolesHtml = Object.values(HOUSEHOLD_STAFFING_POLICY.unfilledRoles || {}).map(role =>
    '<div class="intel-row-item" data-testid="household-unfilled-role">' +
      '<strong>' + esc(role.label || 'Unfilled household role') + ' · Unfilled</strong>' +
      '<div class="intel-row-sub">No assigned holder.</div>' +
      '<div class="intel-row-sub" style="color:var(--ink-muted)">' + esc(role.note || 'This position remains open.') + '</div>' +
    '</div>'
  ).join('');

  return '<details class="intel-collapsible" open data-testid="garamov-household-organization">' +
    '<summary><span>House Garamov · Household, Court &amp; Citadel Offices</span>' +
    '<span class="intel-meta-inline">' + HOUSEHOLD_OFFICE_ASSIGNMENTS.length + ' existing office-holders · ' +
      HOUSEHOLD_SERVICE_GROUPS.length + ' service groups</span></summary>' +
    '<div class="intel-collapsible-body">' +
      '<div class="kv-row"><span>Regency authority</span><strong>' + esc(regencyLabel) + '</strong></div>' +
      '<p class="intel-note">Related responsibilities are consolidated into existing named officers. Ordinary occupations remain unnamed staff groups. This map creates no new character, soldier, resource pool or rival command structure.</p>' +
      groupHtml +
      '<div class="intel-subhead">Consolidated service groups</div>' +
      serviceGroupsHtml +
      '<div class="intel-subhead">Unfilled household posts</div>' +
      unfilledRolesHtml +
      '<div class="intel-row-item" data-testid="household-staffing-policy">' +
        '<strong>No one-character-per-occupation rule</strong>' +
        '<div class="intel-row-sub">' + esc(HOUSEHOLD_STAFFING_POLICY.namedCharacterCreation.replaceAll('_', ' ')) + '.</div>' +
        '<div class="intel-row-sub">Eldar remains married to Aliya; there is no child or direct descendant at Campaign Day 1. Serella remains the established House heir.</div>' +
      '</div>' +
    '</div>' +
  '</details>';
}
