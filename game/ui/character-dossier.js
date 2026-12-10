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

  const canGoBack = Boolean(navMeta.canGoBack);
  const orgBanner = getCharacterOrganizationBanner(dossier.id);

  return `
    <div class="dossier-modal" role="dialog" aria-label="Character Dossier: ${esc(dossier.name)}" data-testid="character-dossier-modal">
      <div class="dossier-header">
        <div class="dossier-identity">
          <div class="dossier-portrait-wrap">
            ${getCharacterPortraitMarkup(dossier.character, 'dossier-portrait-img')}
          </div>
          <div style="min-width:0">
            <div class="dossier-kicker">
              <button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(dossier.polityId || 'garamov_domain')}">${esc(dossier.polityName)}</button>
              <span aria-hidden="true">·</span>
              ${dossier.locationId
                ? `<button type="button" class="intel-link" data-action="focus-location" data-id="${esc(dossier.locationId)}">${esc(dossier.locationName)}</button>`
                : esc(dossier.locationName)}
              ${dossier.leverageScore != null ? `<span aria-hidden="true">·</span><span class="tabular">Political Leverage ${dossier.leverageScore}%</span>` : ''}
            </div>
            <h2 class="dossier-name">${esc(dossier.name)}</h2>
            <div class="dossier-title">${esc(dossier.title)}</div>
            <div class="dossier-heraldry-row">
              ${renderHeraldicBannerHTML(dossier.polityId || 'garamov_domain', { size: 'sm' })}
              ${orgBanner ? renderHeraldicBannerHTML(orgBanner.id, { size: 'sm' }) : ''}
            </div>
          </div>
        </div>
        <div class="dossier-header-actions">
          ${canGoBack ? '<button type="button" class="cmd-btn" data-action="nav-back">← Back</button>' : ''}
          ${dossier.id !== 'eldar_garamov' ? `<button type="button" class="cmd-btn gold" data-action="open-parley" data-id="${esc(dossier.id)}">Open Parley</button>` : ''}
          ${dossier.id !== 'eldar_garamov' ? `<button type="button" class="cmd-btn" data-action="open-writ-drafter">Draft Writ</button>` : ''}
          ${dossier.id !== 'eldar_garamov' ? `<button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="espionage">Cipher Desk</button>` : ''}
          ${dossier.locationId ? `<button type="button" class="cmd-btn" data-action="focus-location" data-id="${esc(dossier.locationId)}">Locate on Atlas</button>` : ''}
          <button type="button" class="cmd-btn" data-action="open-chronicle-character" data-id="${esc(dossier.id)}">Chronicle Mentions</button>
          <button type="button" class="cmd-btn" data-action="close-modal" aria-label="Close dossier">Close [Esc]</button>
        </div>
      </div>

      <div class="dossier-grid">
        <section class="dossier-col">
          <div class="dossier-section" data-dossier-section="biography-personality">
            <h3>1. Biography &amp; 2. Personality</h3>
            <p class="dossier-prose">${esc(dossier.storySections?.biography?.summary || dossier.summary || 'No extended biographical entry is archived for this figure yet.')}</p>
            ${dossier.voiceProfile && dossier.voiceProfile.available !== false ? `
              <div class="intel-meta-line" style="margin-bottom:10px">
                <span>Register: ${esc(dossier.voiceProfile.register || 'Court')}</span>
                <span aria-hidden="true">·</span>
                <span>Cadence: ${esc(dossier.voiceProfile.cadence || '')}</span>
              </div>
            ` : ''}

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

          <div class="dossier-section">
            <h3>Recent Consequential Decisions</h3>
            ${Array.isArray(dossier.recentDecisions) ? dossier.recentDecisions.map(dec => `
              <div class="intel-row-item">
                <div class="intel-row-title">
                  <strong>${dec.eventId ? `<button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(dec.eventId)}">${esc(dec.label)}</button>` : esc(dec.label)}</strong>
                  <span class="intel-meta-inline tabular">Day ${dec.day} · ${esc(dec.source)}</span>
                </div>
                ${dec.detail ? `<div class="intel-row-sub">${esc(dec.detail)}</div>` : ''}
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

        <section class="dossier-col">
          <div class="dossier-section" data-dossier-section="secrets-intelligence">
            <h3>6. Secrets &amp; Intelligence (Epistemic Separation)</h3>
            <p class="intel-note">Strictly distinguishes verified knowledge from subjective convictions and unconfirmed rumors held by ${esc(dossier.name)}.</p>

            <div class="epistemic-group">
              <div class="epistemic-heading confirmed">Established Facts</div>
              ${Array.isArray(dossier.epistemic.establishedFacts) ? dossier.epistemic.establishedFacts.map(f => `
                <div class="intel-row-item">
                  <div class="intel-row-sub" style="color:var(--ink)">${esc(f.summary)}</div>
                  <div class="intel-meta-line tabular">Day ${f.day} · ${esc(f.source)} · Confidence ${f.confidence}%</div>
                </div>
              `).join('') : `<div class="intel-empty">${esc(dossier.epistemic.establishedFacts.reason)}</div>`}
            </div>

            <div class="epistemic-group">
              <div class="epistemic-heading belief">Character Beliefs</div>
              ${Array.isArray(dossier.epistemic.characterBeliefs) ? dossier.epistemic.characterBeliefs.map(b => `
                <div class="intel-row-item">
                  <div class="intel-row-sub" style="color:var(--ink)">${esc(b.summary)}</div>
                  <div class="intel-meta-line">${esc(b.basis)}</div>
                </div>
              `).join('') : `<div class="intel-empty">${esc(dossier.epistemic.characterBeliefs.reason)}</div>`}
            </div>

            <div class="epistemic-group">
              <div class="epistemic-heading rumor">Rumors / Unverified Intelligence</div>
              ${Array.isArray(dossier.epistemic.rumors) ? dossier.epistemic.rumors.map(r => `
                <div class="intel-row-item">
                  <div class="intel-row-sub" style="color:var(--ink)">${esc(r.summary)}</div>
                  <div class="intel-meta-line tabular">Day ${r.day} · ${esc(r.source)} · Unverified (${r.confidence}%)</div>
                </div>
              `).join('') : `<div class="intel-empty">${esc(dossier.epistemic.rumors.reason)}</div>`}
            </div>
          </div>

          <div class="dossier-section" data-dossier-section="personal-chronicle" data-testid="dossier-personal-chronicle">
            <h3>5. Personal Chronicle &amp; Story Cards (${dossier.matchedCards.length})</h3>
            <div class="intel-subhead">Long-Term Salient Memories</div>
            ${Array.isArray(dossier.memories.semantic) ? dossier.memories.semantic.map(m => `
              <div class="intel-row-item">
                <div class="intel-row-sub" style="color:var(--gold-bright)">◆ ${esc(m.summary)}</div>
                ${m.day ? `<div class="intel-meta-line tabular">Day ${m.day} · Salience ${m.salience ?? '—'}</div>` : ''}
              </div>
            `).join('') : `<div class="intel-empty">${esc(dossier.memories.semantic.reason)}</div>`}

            <div class="intel-subhead">Recent Episodic Interactions</div>
            ${Array.isArray(dossier.memories.episodic) ? dossier.memories.episodic.map(m => `
              <div class="intel-row-item">
                <div class="intel-row-sub">• ${esc(m)}</div>
              </div>
            `).join('') : `<div class="intel-empty">${esc(dossier.memories.episodic.reason)}</div>`}

            <div class="intel-subhead">Archived Story Card Records (${dossier.matchedCards.length})</div>
            ${dossier.matchedCards.length ? dossier.matchedCards.map(c => `
              <div class="intel-row-item">
                <div class="intel-row-title">
                  <strong>${esc(c.title)}</strong>
                  <span class="intel-meta-inline">${esc(c.surveyCode || c.type || 'Canon')}</span>
                </div>
                <div class="intel-row-sub">${esc(c.excerpt || (c.entry || c.summary || '').slice(0, 180))}</div>
              </div>
            `).join('') : `<div class="intel-empty">${esc(dossier.storySections?.personalChronicle?.emptyCardsMessage || 'No archived Story Cards are linked directly to this figure yet.')}</div>`}
          </div>
        </section>
      </div>
    </div>
  `;
}
