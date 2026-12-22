import {
  FANDOM_ARCHIVE_META,
  FANDOM_SOURCE_LINKS,
  FANDOM_HISTORY_STORIES,
  FANDOM_DOMAIN_LOCATION_STORIES,
  FANDOM_DOMAIN_INSTITUTIONAL_STORIES,
  FANDOM_CANONICAL_TIMELINE,
  FANDOM_MANUSCRIPT_TRACKS,
  FANDOM_BOOK_REFERENCE,
  FANDOM_ARCHIVE_REGISTRIES
} from './fandom-lore-data.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[ch]));
const href = path => './' + String(path || '').replace(/^\.\//, '');
const sourceLink = path => href(path);
const main = document.querySelector('.main');
const nav = document.querySelector('.side-nav');
const openLoreView = id => {
  if (typeof window.setView === 'function') {
    window.setView(id);
    return;
  }
  document.querySelectorAll('.view').forEach(view => view.classList.toggle('active', view.id === id));
  document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === id));
  const label = nav?.querySelector('[data-view="' + id + '"]')?.innerText?.trim() || id;
  const crumb = document.getElementById('crumbCurrent');
  if (crumb) crumb.textContent = label;
  window.scrollTo?.({ top: 0, behavior: 'auto' });
};

if (main && nav && !document.getElementById('garamovcodex')) {
  const section = document.createElement('section');
  section.className = 'view';
  section.id = 'garamovcodex';
  section.innerHTML = `
    <div class="section-head">
      <div><div class="eyebrow">House Garamov · Historical and institutional codex</div><h2>The Garamov Codex</h2></div>
      <p>A connected account of the Domain’s founding, occupation, restoration, family, institutions, people and places—linked to the repository’s canonical data.</p>
    </div>
    <div class="gc-hero">
      <div>
        <div class="gc-kicker">The First Compact · The Second Compact · The restored Domain</div>
        <h2>A country remembered in measures, restored by mandate.</h2>
        <p>House Garamov’s history is not an uninterrupted royal inheritance. It is the history of a reciprocal compact, its breach through occupation, the survival of a family name, the resistance of mountain communities, Eldar Garamov’s recovery of Blackthorne Keep, and the later constitutional restoration of the Domain. This codex connects those events to the people and institutions that still carry their consequences.</p>
        <div class="gc-quick">
          <button type="button" data-gc-jump="bookone">Read Book I</button>
          <button type="button" data-gc-jump="worldmap">Open the surface atlas</button>
          <button type="button" data-gc-jump="empires">Survey the Seven Empires</button>
          <button type="button" data-gc-jump="highthrone">High Throne &amp; succession</button>
          <button type="button" data-gc-jump="relationships">Relationship finder</button>
          <button type="button" data-gc-tab-jump="deepreach">Explore the Deep Reach</button>
          <button type="button" data-gc-tab-jump="institutions">Black Banner &amp; Academy</button>
        </div>
      </div>
      <div class="gc-hero-mark"><strong>G</strong><span>Measure · Oath · Restoration</span></div>
    </div>
    <div class="gc-metrics" id="gcMetrics"></div>
    <div class="gc-tabs" role="tablist" aria-label="Garamov Codex sections">
      <button class="gc-tab" type="button" data-gc-tab="history" role="tab">History &amp; chronology</button>
      <button class="gc-tab" type="button" data-gc-tab="places" role="tab">Places &amp; local stories</button>
      <button class="gc-tab" type="button" data-gc-tab="institutions" role="tab">People &amp; institutions</button>
      <button class="gc-tab" type="button" data-gc-tab="deepreach" role="tab">The Deep Reach</button>
      <button class="gc-tab" type="button" data-gc-tab="book" role="tab">Book &amp; manuscripts</button>
      <button class="gc-tab" type="button" data-gc-tab="sources" role="tab">Source register</button>
    </div>
    <div class="gc-pane" id="gcPane-history" role="tabpanel"></div>
    <div class="gc-pane" id="gcPane-places" role="tabpanel" hidden></div>
    <div class="gc-pane" id="gcPane-institutions" role="tabpanel" hidden></div>
    <div class="gc-pane" id="gcPane-deepreach" role="tabpanel" hidden></div>
    <div class="gc-pane" id="gcPane-book" role="tabpanel" hidden></div>
    <div class="gc-pane" id="gcPane-sources" role="tabpanel" hidden></div>
    <p class="gc-source-note">Editorial prose is a navigation and reading layer, not an alternate canon. Where exact dates, identities, documentary provenance or outcomes remain unresolved, the entry preserves that status. Source links lead to the repository records that govern the subject.</p>
  `;
  const footer = main.querySelector('.footer');
  if (footer) main.insertBefore(section, footer);
  else main.appendChild(section);

  const codexNav = document.createElement('button');
  codexNav.type = 'button';
  codexNav.dataset.view = 'garamovcodex';
  codexNav.innerHTML = '<span class="ico">♜</span>Garamov Codex <span class="nav-count">NEW</span>';
  const anchor = nav.querySelector('[data-view="worldmap"]');
  if (anchor) nav.insertBefore(codexNav, anchor);
  else nav.appendChild(codexNav);

  const metrics = [
    [FANDOM_ARCHIVE_META.storyCardTotal.toLocaleString('en-US'), 'canonical Story Cards'],
    [FANDOM_ARCHIVE_META.surfaceLocations, 'canonical surface locations'],
    [FANDOM_ARCHIVE_META.surfaceRoutes, 'canonical surface routes'],
    [FANDOM_ARCHIVE_META.chronicle.chapters, 'Chronicle entries · chapters + interlude']
  ];
  const canonNavCount = document.querySelector('[data-view="completearchive"] .nav-count');
  if (canonNavCount) canonNavCount.textContent = String(FANDOM_ARCHIVE_META.storyCardTotal);
  const footerCount = document.getElementById('gcFooterStoryCardCount');
  if (footerCount) footerCount.textContent = FANDOM_ARCHIVE_META.storyCardTotal.toLocaleString('en-US');
  document.getElementById('gcMetrics').innerHTML = metrics.map(([n,label]) =>
    `<div class="gc-metric"><strong>${esc(n)}</strong><span>${esc(label)}</span></div>`
  ).join('');

  const renderSources = paths => {
    const wanted = new Set(paths || []);
    return FANDOM_SOURCE_LINKS.filter(item => wanted.has(item.path)).map(item =>
      `<a href="${esc(sourceLink(item.path))}" target="_blank" rel="noopener">${esc(item.title)} ↗</a>`
    ).join('');
  };
  const sourceCards = FANDOM_SOURCE_LINKS.map(item =>
    `<a class="gc-source" href="${esc(sourceLink(item.path))}" target="_blank" rel="noopener"><strong>${esc(item.title)} ↗</strong><span>${esc(item.purpose)}</span></a>`
  ).join('');
  const storyCard = story => `
    <article class="gc-story" id="gc-story-${esc(story.id)}">
      <div class="gc-story-head"><div><div class="gc-era">${esc(story.era)}</div><h3>${esc(story.title)}</h3></div><span class="gc-status">${esc(story.status)}</span></div>
      <p class="gc-deck">${esc(story.deck)}</p>
      ${story.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
      <div class="gc-facts"><b>Established limits &amp; reference facts</b><ul>${story.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
      <div class="gc-links">${renderSources(story.sources)}</div>
    </article>`;
  const timeline = FANDOM_CANONICAL_TIMELINE.map(item => `
    <article class="gc-time"><small>${esc(item.label)}</small><h4>${esc(item.title)}</h4><p>${esc(item.summary)}</p></article>
  `).join('');

  document.getElementById('gcPane-history').innerHTML = `
    <p class="gc-intro">The Domain’s modern history has two founding instruments and one long interruption. The First Compact established reciprocal self-government; later occupation suppressed that government in practice. Eldar’s age-twenty recovery began provisional restoration, while the Second Compact at age twenty-five supplied formal recognition. The sequence below keeps those stages separate and leaves missing dates and genealogy unresolved.</p>
    <div class="gc-subhead"><h3>The historical narrative</h3><p>Seven connected dossiers; each links to its controlling source.</p></div>
    <div class="gc-story-grid">${FANDOM_HISTORY_STORIES.map(storyCard).join('')}</div>
    <div class="gc-subhead"><h3>Age-anchored chronology</h3><p>No artificial calendar year or exact birthday is introduced.</p></div>
    <div class="gc-timeline">${timeline}</div>
  `;

  const locationCard = place => `
    <article class="gc-story">
      <div class="gc-era">${esc(place.role)}</div><h3>${esc(place.title)}</h3>
      <p>${esc(place.paragraph)}</p>
      <div class="gc-facts"><b>Story pressure</b><ul><li>${esc(place.tension)}</li></ul></div>
      <div class="gc-links">
        <button class="gc-action" type="button" data-gc-map="${esc(place.mapQuery)}">Locate on surface map ↗</button>
        ${renderSources(place.sources)}
      </div>
    </article>`;
  document.getElementById('gcPane-places').innerHTML = `
    <p class="gc-intro">The Domain is not simply a keep surrounded by mountains. Its story lives in a town, courts, roads, water rights, industry, supply corridors, forests, watch systems and places where law is tested. These dossiers describe existing locations and functions; they do not add settlements, garrisons or route edges.</p>
    <div class="gc-warning"><strong>Geographic rule:</strong> the continental atlas is schematic where the source atlas says so. The Domain survey is the authoritative local record. A locality such as Longdark or a watch landmark such as Gatewatch is not automatically a settlement.</div>
    <div class="gc-story-grid">${FANDOM_DOMAIN_LOCATION_STORIES.map(locationCard).join('')}</div>
  `;

  const academy = FANDOM_ARCHIVE_REGISTRIES.academy;
  const darianAbilityNames = { bladeTechnique:'Blade technique', footwork:'Footwork', horsemanship:'Horsemanship', tacticalReading:'Tactical reading', rhetoric:'Rhetoric', rogueryKnowledge:'Roguery knowledge', practicalRoguery:'Practical roguery' };
  const darianPotentialNames = { overall:'Overall potential', martial:'Martial potential', intelligence:'Intelligence', horsemanship:'Horsemanship', rogueryKnowledge:'Roguery knowledge' };
  const darianAbilityRows = Object.entries(academy.darian.currentAbility).map(([key,value]) => '<li>' + esc(darianAbilityNames[key] || key) + ': ' + esc(value) + '/100</li>').join('');
  const darianPotentialRows = Object.entries(academy.darian.potential).map(([key,value]) => '<li>' + esc(darianPotentialNames[key] || key) + ': ' + esc(value) + '/100 potential</li>').join('');
  const bannerStory = FANDOM_DOMAIN_INSTITUTIONAL_STORIES.find(item => item.id === 'black-banner-ledger');
  document.getElementById('gcPane-institutions').innerHTML = `
    <p class="gc-intro">The Domain’s institutions work because their jurisdictions are distinct. Sovereign authority, community representation, judicial independence, treasury custody, household administration, military command and professional instruction must not be collapsed into one office.</p>
    <div class="gc-story-grid">
      ${FANDOM_DOMAIN_INSTITUTIONAL_STORIES.map(story => `
        <article class="gc-story"><div class="gc-era">Constitutional and operational boundaries</div><h3>${esc(story.title)}</h3><p>${esc(story.paragraph)}</p><div class="gc-links">${renderSources(story.sources)}</div></article>
      `).join('')}
    </div>
    <div class="gc-subhead"><h3>${esc(academy.institution.name)}</h3><p>${esc(academy.institution.commonName)} · ${esc(academy.institution.motto)}</p></div>
    <article class="gc-story">
      <div class="gc-era">Blackthorne Ward · Garamov Domain · exclusive Banner qualification institution</div>
      <h3>Master Edran Thalen — ${esc(academy.headmaster.title)}</h3>
      <p>${esc(academy.headmaster.biography)}</p>
      <p><strong>Teaching principle:</strong> ${esc(academy.headmaster.philosophy)}</p>
      <p><strong>Authority boundary:</strong> ${esc(academy.headmaster.commandAuthority)}</p>
      <div class="gc-facts"><b>Black Banner admission floor</b><ul><li>Every one of the twelve recognized combat skills must individually reach ${esc(academy.qualificationFloor)}/100 or higher.</li><li>There is no averaging, substitution, honorary admission or offset between disciplines.</li><li>The Academy’s opening register recognizes the existing 1,000 sworn Bannermen as qualified graduates; it does not fabricate 1,000 individual historical examinations.</li></ul></div>
    </article>
    <div class="gc-subhead"><h3>The Academy’s three responsibilities</h3><p>It trains the Brotherhood without absorbing the Domain’s separate military and security establishments.</p></div>
    <div class="gc-grid">
      <article class="gc-mini"><div class="gc-meta">I · Qualification</div><h3>Train and certify</h3><p>Develop, teach and certify every candidate who seeks the Black Banner title.</p></article>
      <article class="gc-mini"><div class="gc-meta">II · Domain instruction</div><h3>Professional service</h3><p>Teach Wardens, engineers, signals staff, military surgeons, scouts and logistics specialists without merging their establishments with the Banner.</p></article>
      <article class="gc-mini"><div class="gc-meta">III · Institutional memory</div><h3>Preserve martial knowledge</h3><p>Maintain and improve weapon practice, physical preparation, formation discipline, mountain movement, field judgment, equipment care and recovery.</p></article>
    </div>
    <div class="gc-subhead"><h3>The Seven Measures</h3><p>Instruction advances by demonstrated mastery, not social rank or an invented graduation date.</p></div>
    <div class="gc-grid">${academy.measures.map(item => `
      <article class="gc-mini"><div class="gc-meta">${esc(item.name)}</div><p>${esc(item.purpose)}</p></article>
    `).join('')}</div>
    <div class="gc-subhead"><h3>The Academy campus</h3><p>These are facilities within Blackthorne Ward, not new towns or forts.</p></div>
    <div class="gc-grid">${academy.facilities.map(item => `
      <article class="gc-mini"><div class="gc-meta">Academy facility</div><h3>${esc(item.name)}</h3><p>${esc(item.purpose)}</p></article>
    `).join('')}</div>
    <div class="gc-subhead"><h3>The twelve combat disciplines</h3><p>The qualification standard applies separately to every discipline.</p></div>
    <div class="gc-detail-list">${academy.skills.map((skill,index) => `
      <div class="gc-detail"><h4>${String(index+1).padStart(2,'0')} · ${esc(skill.name)}</h4><p>Required individual result: ${esc(academy.qualificationFloor)}/100 or higher.</p></div>
    `).join('')}</div>
    <div class="gc-subhead"><h3>Darian Garamov — supervised family instruction</h3><p>Age ${esc(academy.darian.ageAtCampaignStart)} at Campaign Day 1 · personal instructor: Master Edran Thalen</p></div>
    <article class="gc-story">
      <div class="gc-era">Family instruction · not Academy recruitment</div>
      <h3>A young student, not a sworn candidate</h3>
      <p>Darian receives supervised instruction from Edran. The register explicitly marks him as not an Academy recruit, not a Black Banner candidate, not a member and without command authority. The Academy setting is used for careful family instruction; it does not create a new troop, a precocious officer or an exemption from age and competence limits.</p>
      <div class="gc-facts"><b>Current recorded development profile · not adult mastery</b><ul>${darianAbilityRows}</ul></div>
      <div class="gc-facts"><b>Potential assessments · not present ability</b><ul>${darianPotentialRows}</ul></div>
      <p><strong>Roguery boundary:</strong> ${esc(academy.darian.rogueryBoundary)}</p>
      <p><strong>Comparative boundary:</strong> ${esc(academy.darian.comparativeBoundary)}</p>
      <div class="gc-facts"><b>Recorded sparring exhibition</b><ul>
        <li>Against Garrick Vane: ${esc(academy.darian.sparringRecord.result)} by ${esc(academy.darian.sparringRecord.score)}.</li>
        <li>${esc(academy.darian.sparringRecord.format)}; supervised by Edran Thalen.</li>
        <li>${esc(academy.darian.sparringRecord.interpretation)}</li>
        <li>Pre-campaign; exact calendar date unassigned. No injury, rank change or authority transfer.</li>
      </ul></div>
    </article>
    <div class="gc-links"><a href="${esc(sourceLink('docs/BLACKTHORNE_ACADEMY_CANON.md'))}" target="_blank" rel="noopener">Complete Academy canon ↗</a><a href="${esc(sourceLink('game/blackthorne-academy.js'))}" target="_blank" rel="noopener">Academy runtime registry ↗</a></div>
  `;

  const deep = FANDOM_ARCHIVE_REGISTRIES.deepReach;
  document.getElementById('gcPane-deepreach').innerHTML = `
    <p class="gc-intro">The Deep Reach is a compartmentalized subsurface engineering, survey, industrial, waterworks and logistics service. Eldar Garamov retains ultimate sovereign authority; Korvin Varga administers operations under delegated authority. It is neither a criminal syndicate nor a surface province, independent polity or eighth empire.</p>
    <div class="gc-metrics">
      <div class="gc-metric"><strong>${deep.areaEquivalentKm2.toLocaleString('en-US')} km²</strong><span>five-stratum network-equivalent</span></div>
      <div class="gc-metric"><strong>${deep.mappedArterialKm.toLocaleString('en-US')} km</strong><span>mapped arterial galleries</span></div>
      <div class="gc-metric"><strong>${deep.surfaceEntrancesInsideDomain}</strong><span>registered Domain surface entrances</span></div>
      <div class="gc-metric"><strong>${deep.layers.length}</strong><span>separate strata</span></div>
    </div>
    <div class="gc-warning"><strong>Surface-map protection:</strong> 91,200 km² is the cumulative area-equivalent of five overlapping 18,240 km² strata, not a flat cavern or new surface territory. The complete topology remains unknown. Two external approaches remain compartmentalized without surface coordinates. No registered entrance lies inside the surveyed Domain. Widow’s Notch remains sealed. The underground graph is separate from the surface gazetteer and ProvinceGraph.</div>
    <div class="gc-subhead"><h3>Origin, loss and modern recovery</h3><p>The infrastructure is ancient; the modern service is a documented restoration of fragments.</p></div>
    <article class="gc-story">
      <div class="gc-era">${esc(deep.origin.attribution)}</div>
      <h3>Works older than the current Domain</h3>
      <p>The oldest infrastructure is attributed to the Forgotten First Empire’s Elyrathi Office of Deep Works. Its recorded functions included:</p>
      <div class="gc-facts"><ul>${deep.origin.originalFunctions.map(item => '<li>'+esc(item)+'</li>').join('')}</ul></div>
      <p>${esc(deep.origin.postCollapse)}</p>
      <p>${esc(deep.origin.modernRecovery)}</p>
      <p><strong>Survey limit:</strong> ${esc(deep.origin.surveyLimit)}</p>
    </article>
    <div class="gc-subhead"><h3>Korvin Varga — The Frost-Ledger</h3><p>${esc(deep.steward.title)} · age ${esc(deep.steward.ageAtCampaignStart)} at Campaign Day 1</p></div>
    <article class="gc-story"><h3>Stewardship, not sovereignty</h3><p>${esc(deep.steward.biography)}</p><p><strong>Public role:</strong> ${esc(deep.steward.publicStance)}</p><p><strong>Publicly established scope:</strong> ${esc(deep.steward.publicKnowledge)}</p></article>
    <div id="gcDeepReachCrossSection" class="gc-cross-section" role="img" aria-label="Diagrammatic vertical index of the five Deep Reach strata, not a surveyed route map or to-scale cross-section"></div>
    <div class="gc-subhead"><h3>Five strata</h3><p>Vertical index only; this is not a surveyed plan view and does not imply passage between every adjacent layer.</p></div>
    <div class="gc-strata">${deep.layers.map((layer,index) => `
      <div class="gc-stratum"><span class="gc-depth">${String(index+1).padStart(2,'0')}</span><div><strong>${esc(layer.name)}</strong><small>${esc(layer.depthBand)} · ${esc(layer.purpose)} Condition: ${esc(layer.condition)}</small></div><em>Survey bounded</em></div>
    `).join('')}</div>
    <div class="gc-subhead"><h3>The Five Measures</h3><p>Operational portfolios under Korvin’s delegated administration.</p></div>
    <div class="gc-grid">${deep.measures.map(item => `
      <article class="gc-mini"><div class="gc-meta">${esc(item.title)}</div><p>${esc(item.remit)}</p></article>
    `).join('')}</div>
    <div class="gc-subhead"><h3>Work organizations</h3><p>These are services and work groups, not independent factions or sovereign houses.</p></div>
    <div class="gc-grid">${deep.organizations.map(item => `
      <article class="gc-mini"><h3>${esc(item.name)}</h3><p>${esc(item.function)}</p></article>
    `).join('')}</div>
    <div class="gc-subhead"><h3>Potential story files</h3><p>These are campaign arcs and conditional material, not completed historical events.</p></div>
    <div class="gc-grid">${deep.campaignArcs.map(item => `
      <article class="gc-mini"><div class="gc-meta">${esc(item.stage)} · campaign arc</div><h3>${esc(item.title)}</h3><p>${esc(item.summary)}</p></article>
    `).join('')}</div>
    <div class="gc-links"><a href="${esc(sourceLink('docs/DEEP_REACH_EXPANSION.md'))}" target="_blank" rel="noopener">Complete Deep Reach register ↗</a><a href="${esc(sourceLink('game/deep-reach.js'))}" target="_blank" rel="noopener">Deep Reach runtime registry ↗</a></div>
  `;

  const crossSection = document.getElementById('gcDeepReachCrossSection');
  if (crossSection) crossSection.innerHTML = '<div class="gc-cross-heading"><strong>Subsurface index</strong><span>Diagrammatic · not to scale · no passage topology implied</span></div>' + '<div class="gc-cross-layer gc-cross-surface"><b>Surface survey</b><small>18,240 km² Domain boundary · 0 registered internal surface entrances</small></div>' + deep.layers.map((layer,index) => '<div class="gc-cross-layer" data-layer="' + (index + 1) + '"><span>' + String(index + 1).padStart(2,'0') + '</span><div><b>' + esc(layer.name) + '</b><small>' + esc(layer.depthBand) + ' · schematic layer band only</small></div></div>').join('') + '<div class="gc-cross-foot">The full network is incomplete; sealed, restricted, unverified and collapsed passages are not drawn as connected routes.</div>';

  const book = FANDOM_BOOK_REFERENCE;
  const bookChapters = book.chapters.map((item,index) => `
    <div class="gc-detail"><h4>${esc(item.numeral || (item.number ? 'Chapter '+item.number : 'Interlude'))} · ${esc(item.title)}</h4><p>${esc(item.epigraph || '')}</p></div>
  `).join('');
  document.getElementById('gcPane-book').innerHTML = `
    <p class="gc-intro">The Valedorn Chronicle · Book I is the complete pre-game historical epic, not a summary of the playable campaign. Its narrative endpoint is deliberately fixed at the opening instant of Campaign Day 1; the succession and later player decisions remain unresolved.</p>
    <article class="gc-story">
      <div class="gc-era">${esc(book.meta.seriesTitle)}</div>
      <h3>${esc(book.meta.title)}</h3>
      <p class="gc-deck">${esc(book.meta.subtitle)}</p>
      <p>${esc(book.meta.arcSpan)}</p>
      <p>${esc(book.meta.editionNote)}</p>
      <div class="gc-facts"><b>Chronicle register</b><ul><li>${book.stats.parts} parts.</li><li>${book.stats.chapters} entries: eighteen numbered chapters and one interlude.</li><li>${book.stats.appendixEntries} Dramatis Personae entries in ${book.stats.appendixGroups} groups.</li><li>${book.stats.gazetteerPolities} gazetteer polities and ${book.stats.surveySectors} survey sectors.</li><li>${book.stats.historicalMilestones} historical milestones and ${book.stats.landmarks} landmarks.</li></ul></div>
      <div class="gc-links"><button class="gc-action" type="button" data-gc-jump="bookone">Open the complete Book I reader ↗</button><a href="${esc(sourceLink('game/chronicle-book.js'))}" target="_blank" rel="noopener">Canonical Chronicle module ↗</a><a href="${esc(sourceLink('docs/source-documents/The_Black_Warrant_The_War_of_the_Crowns.md'))}" target="_blank" rel="noopener">Markdown novel source ↗</a></div>
    </article>
    <div class="gc-subhead"><h3>Six parts</h3><p>The part titles and ordering come directly from the Chronicle module.</p></div>
    <div class="gc-grid">${book.parts.map(part => `
      <article class="gc-mini"><div class="gc-meta">${esc(part.numeral)}</div><h3>${esc(part.title)}</h3><p>${esc(part.subtitle)}</p></article>
    `).join('')}</div>
    <div class="gc-subhead"><h3>All Chronicle entries</h3><p>Rendered from the same source as the Book I reader; no second novel text is created here.</p></div>
    <div class="gc-detail-list">${bookChapters}</div>
    <div class="gc-subhead"><h3>Two distinct manuscript tracks</h3><p>The ancient-era narrative and Eldar’s lifetime remain separate chronologies.</p></div>
    <div class="gc-grid">${FANDOM_MANUSCRIPT_TRACKS.map(track => `
      <article class="gc-mini"><div class="gc-meta">${esc(track.kind)}</div><h3>${esc(track.title)}</h3><p>${esc(track.description)}</p><div class="gc-links"><a href="${esc(sourceLink(track.path))}" target="_blank" rel="noopener">Open index ↗</a></div></article>
    `).join('')}</div>
  `;

  document.getElementById('gcPane-sources').innerHTML = `
    <p class="gc-intro">The codex is a reading and navigation layer over the repository. These sources govern the entries above. Where a summary and an authoritative source appear to differ, the source register and implementation are to be reconciled before the archive is changed.</p>
    <div class="gc-source-list">${sourceCards}</div>
    <div class="gc-warning"><strong>Editorial boundary:</strong> source documents can distinguish established facts, evidence leads, proposed events and unresolved questions. A story prompt or campaign arc is not proof that an event occurred. The codex preserves these distinctions.</div>
  `;

  function selectTab(tab) {
    const valid = ['history','places','institutions','deepreach','book','sources'];
    const selected = valid.includes(tab) ? tab : 'history';
    section.querySelectorAll('[data-gc-tab]').forEach(button => {
      const active = button.dataset.gcTab === selected;
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    valid.forEach(name => {
      const pane = document.getElementById('gcPane-' + name);
      if (pane) pane.hidden = name !== selected;
    });
  }
  section.querySelectorAll('[data-gc-tab]').forEach(button =>
    button.addEventListener('click', () => selectTab(button.dataset.gcTab))
  );
  section.querySelectorAll('[data-gc-tab-jump]').forEach(button =>
    button.addEventListener('click', () => { selectTab(button.dataset.gcTabJump); openLoreView('garamovcodex'); })
  );
  section.querySelectorAll('[data-gc-jump]').forEach(button =>
    button.addEventListener('click', () => openLoreView(button.dataset.gcJump))
  );
  section.querySelectorAll('[data-gc-map]').forEach(button => button.addEventListener('click', () => {
    const query = button.dataset.gcMap;
    openLoreView('worldmap');
    const input = document.getElementById('worldMapSearch');
    const find = document.getElementById('worldMapFind');
    if (input && find) { input.value = query; find.click(); }
  }));
  codexNav.addEventListener('click', () => { openLoreView('garamovcodex'); selectTab('history'); });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#garamovcodex') { window.setView?.('garamovcodex'); selectTab('history'); }
  });
  selectTab('history');
}
