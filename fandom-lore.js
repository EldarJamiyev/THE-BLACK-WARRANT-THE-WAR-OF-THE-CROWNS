import { FANDOM_LORE_DOSSIERS, FANDOM_MANUSCRIPT_CATEGORIES } from "./fandom-lore-data.js";
import {
  DEEP_REACH_AREA_EQUIVALENT_KM2,
  DEEP_REACH_LAYERS,
  DEEP_REACH_MAPPED_ARTERIAL_KM,
  DEEP_REACH_NODES,
  DEEP_REACH_SURFACE_ENTRANCES_INSIDE_DOMAIN
} from "./game/deep-reach.js";

const REPOSITORY = "EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS";
const TREE_URL = `https://api.github.com/repos/${REPOSITORY}/git/trees/main?recursive=1`;
const root = document.getElementById("fandomLoreRoot");
const loreNavCount = document.getElementById("navLoreCount");
if (loreNavCount) loreNavCount.textContent = String(FANDOM_LORE_DOSSIERS.length);
let rendered = false;
let treePromise = null;
let dossierQuery = "";
let dossierFilter = "all";
let manuscriptQuery = "";
let manuscriptItems = [];

const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

const repoFileURL = (path) =>
  `https://github.com/${REPOSITORY}/blob/main/${path.split("/").map(encodeURIComponent).join("/")}`;

const slugToTitle = (path) => {
  const file = path.split("/").pop() || path;
  return file.replace(/\.md$/i, "")
    .replace(/^\d+[a-z]?[-_. ]*/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b([a-z])/g, (match) => match.toUpperCase());
};

const searchableDossierText = (entry) => [
  entry.title, entry.subtitle, entry.summary, entry.category, entry.status,
  entry.chronology, ...(entry.related || []),
  ...(entry.sections || []).flatMap((section) => [section.heading, ...(section.paragraphs || [])]),
  ...(entry.sources || []).map((source) => source.title)
].join(" ").toLocaleLowerCase();

function dossierCard(entry, index) {
  const sourceLinks = (entry.sources || []).map((source) =>
    `<a class="fandom-lore-source" href="${escapeHTML(repoFileURL(source.path))}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.title)} ↗</a>`
  ).join("");

  const sections = (entry.sections || []).map((section) =>
    `<section class="fandom-lore-section">
      <h4>${escapeHTML(section.heading)}</h4>
      ${(section.paragraphs || []).map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join("")}
    </section>`
  ).join("");

  const related = (entry.related || []).length
    ? `<div class="fandom-lore-related"><strong>Connected entries:</strong> ${entry.related.map(escapeHTML).join(" · ")}</div>`
    : "";
  const portrait = entry.portrait
    ? `<figure class="fandom-lore-portrait" style="margin:0 auto 1.25rem;max-width:320px;text-align:center"><img src="${escapeHTML('./' + encodeURI(entry.portrait))}" alt="${escapeHTML(entry.title)} official portrait" loading="lazy" style="display:block;width:100%;aspect-ratio:3/4;object-fit:cover;border:1px solid rgba(170,137,79,.55);border-radius:6px"><figcaption class="fandom-lore-chronology">Official character portrait · Historical archive</figcaption></figure>`
    : "";

  return `<details class="fandom-lore-card" ${index === 0 ? "open" : ""} data-lore-card="${escapeHTML(entry.id)}">
    <summary>
      <span class="fandom-lore-kicker">${escapeHTML(entry.category)}</span>
      <span>
        <h3>${escapeHTML(entry.title)}</h3>
        <span class="fandom-lore-subtitle">${escapeHTML(entry.subtitle)}</span>
      </span>
      <span class="fandom-lore-status">${escapeHTML(entry.status)}</span>
      <p class="fandom-lore-card-summary">${escapeHTML(entry.summary)}</p>
    </summary>
    <div class="fandom-lore-card-body">
      ${portrait}
      <p class="fandom-lore-chronology"><strong>Chronology:</strong> ${escapeHTML(entry.chronology)}</p>
      ${sections}
      ${related}
      <div class="fandom-lore-sources" aria-label="Source documents">${sourceLinks}</div>
    </div>
  </details>`;
}

function visibleDossiers() {
  const query = dossierQuery.trim().toLocaleLowerCase();
  return FANDOM_LORE_DOSSIERS.filter((entry) => {
    if (dossierFilter !== "all" && entry.category !== dossierFilter) return false;
    return !query || searchableDossierText(entry).includes(query);
  });
}

function renderDossiers() {
  const grid = document.getElementById("fandomLoreGrid");
  const count = document.getElementById("fandomLoreResults");
  const query = document.getElementById("fandomLoreSearch");
  if (!grid || !count) return;

  const entries = visibleDossiers();
  count.textContent = `${entries.length} of ${FANDOM_LORE_DOSSIERS.length} curated, source-linked dossiers`;
  grid.innerHTML = entries.length
    ? entries.map(dossierCard).join("")
    : '<div class="fandom-lore-empty">No dossier matches this search. Clear the search or choose another category.</div>';

  if (query && query.value !== dossierQuery) query.value = dossierQuery;
}


function renderDeepReachRegister() {
  const target = document.getElementById("fandomDeepReachRegister");
  if (!target) return;

  const layers = [...DEEP_REACH_LAYERS].sort((a, b) => a.order - b.order);
  const nodes = [...DEEP_REACH_NODES];
  const knownStatus = (status) => ({
    discovered: "Discovered",
    rumoured: "Reported",
    restricted: "Restricted",
    sealed: "Sealed"
  }[status] || String(status || "Unclassified"));

  target.innerHTML = `
    <div class="fandom-deep-metrics">
      <div><strong>${DEEP_REACH_MAPPED_ARTERIAL_KM.toLocaleString()}</strong><span>km of mapped arterial galleries</span></div>
      <div><strong>${DEEP_REACH_AREA_EQUIVALENT_KM2.toLocaleString()}</strong><span>km² cumulative five-stratum network-equivalent</span></div>
      <div><strong>${DEEP_REACH_SURFACE_ENTRANCES_INSIDE_DOMAIN}</strong><span>registered Domain surface entrances</span></div>
    </div>
    <div class="fandom-deep-caveat">Strata directory, not a spatial floor plan. The vertical order below identifies the five canonical layers; it does not assert their exact geometry, adjacency, continuous access or a complete underground map. A node's existence does not certify nearby galleries as surveyed or safe.</div>
    <div class="fandom-deep-layers">
      ${layers.map((layer) => {
        const layerNodes = nodes.filter((node) => node.layerId === layer.id);
        return `<article class="fandom-deep-layer">
          <div class="fandom-deep-layer-head">
            <span class="fandom-deep-order">STRATUM ${layer.order}</span>
            <h4>${escapeHTML(layer.name)}</h4>
            <span class="fandom-deep-area">${Number(layer.areaEquivalentKm2).toLocaleString()} km² equivalent</span>
          </div>
          <div class="fandom-deep-layer-meta"><b>${escapeHTML(layer.depthBand)}</b><span>${escapeHTML(layer.condition)}</span></div>
          <p>${escapeHTML(layer.purpose)}</p>
          <div class="fandom-deep-nodes" aria-label="Registered nodes in ${escapeHTML(layer.name)}">
            ${layerNodes.length ? layerNodes.map((node) => `<span class="fandom-deep-node" data-status="${escapeHTML(node.initialStatus)}"><b>${escapeHTML(node.name)}</b><small>${escapeHTML(knownStatus(node.initialStatus))} · ${escapeHTML(node.kind.replace(/_/g, " "))}</small></span>`).join("") : '<span class="fandom-lore-empty">No separately registered node in this layer.</span>'}
          </div>
        </article>`;
      }).join("")}
    </div>
    <div class="fandom-lore-sources">
      <a class="fandom-lore-source" href="${escapeHTML(repoFileURL("docs/DEEP_REACH_EXPANSION.md"))}" target="_blank" rel="noopener noreferrer">Deep Reach canon ↗</a>
      <a class="fandom-lore-source" href="${escapeHTML(repoFileURL("game/deep-reach.js"))}" target="_blank" rel="noopener noreferrer">Live strata and node registry ↗</a>
      <a class="fandom-lore-source" href="${escapeHTML(repoFileURL("game/ui/deep-reach-drawer.js"))}" target="_blank" rel="noopener noreferrer">In-game Deep Reach interface ↗</a>
    </div>
  `;
}

function manuscriptCategory(path) {
  return FANDOM_MANUSCRIPT_CATEGORIES.find((category) => category.match(path)) || FANDOM_MANUSCRIPT_CATEGORIES[FANDOM_MANUSCRIPT_CATEGORIES.length - 1];
}

function renderManuscripts() {
  const target = document.getElementById("fandomManuscriptGroups");
  const count = document.getElementById("fandomManuscriptCount");
  if (!target || !count) return;

  const query = manuscriptQuery.trim().toLocaleLowerCase();
  const selected = manuscriptItems.filter((item) =>
    !query || `${item.title} ${item.path} ${item.category.label}`.toLocaleLowerCase().includes(query)
  );

  count.textContent = manuscriptItems.length
    ? `${selected.length} of ${manuscriptItems.length} Markdown files indexed from the repository`
    : "Manuscript index not loaded yet";

  const groups = FANDOM_MANUSCRIPT_CATEGORIES.map((category) => {
    const entries = selected.filter((item) => item.category.id === category.id);
    if (!entries.length) return "";

    const links = entries.map((item) =>
      `<li><a class="fandom-lore-manuscript-link" href="${escapeHTML(repoFileURL(item.path))}" target="_blank" rel="noopener noreferrer">
        ${escapeHTML(item.title)}
        <small>${escapeHTML(item.path)}</small>
      </a></li>`
    ).join("");

    return `<section class="fandom-lore-manuscript-group">
      <h4>${escapeHTML(category.label)} <span>· ${entries.length}</span></h4>
      <p>${escapeHTML(category.description)}</p>
      <ul>${links}</ul>
    </section>`;
  }).join("");

  target.innerHTML = groups || (manuscriptItems.length
    ? '<div class="fandom-lore-empty">No manuscript file matches this search.</div>'
    : '<div class="fandom-lore-empty">Use “Load complete manuscript index” to discover the current repository files.</div>');
}

async function loadManuscriptIndex() {
  const status = document.getElementById("fandomManuscriptStatus");
  const loadButton = document.getElementById("fandomManuscriptLoad");
  if (manuscriptItems.length) {
    renderManuscripts();
    return;
  }

  if (treePromise) return treePromise;
  if (loadButton) loadButton.disabled = true;
  if (status) status.textContent = "Reading the repository tree and grouping the Markdown manuscript files…";

  treePromise = (async () => {
    try {
      const response = await fetch(TREE_URL, { headers: { Accept: "application/vnd.github+json" } });
      if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);
      const result = await response.json();
      if (!Array.isArray(result.tree)) throw new Error("The Git tree response did not contain a file list.");

      if (result.truncated) {
        throw new Error("GitHub marked the recursive tree as truncated; the index cannot claim full coverage.");
      }

      const paths = result.tree
        .filter((item) => item.type === "blob" && /^manuscript\/.+\.md$/i.test(item.path))
        .map((item) => item.path)
        .sort((a, b) => a.localeCompare(b));

      manuscriptItems = paths.map((path) => ({
        path,
        title: slugToTitle(path),
        category: manuscriptCategory(path)
      }));

      if (status) status.textContent = `Complete repository index loaded: ${manuscriptItems.length} Markdown files across the two narrative tracks and their supplements.`;
      renderManuscripts();
    } catch (error) {
      // Offline / GitHub rate-limit fallback: parse local ./manuscript/INDEX.md when available
      try {
        const localRes = await fetch("./manuscript/INDEX.md");
        if (localRes.ok) {
          const md = await localRes.text();
          const localPaths = [...new Set([...md.matchAll(/manuscript\/[A-Za-z0-9_./-]+\.md/g)].map(m => m[0]))].sort((a, b) => a.localeCompare(b));
          if (localPaths.length > 0) {
            manuscriptItems = localPaths.map((p) => ({
              path: p,
              title: slugToTitle(p),
              category: manuscriptCategory(p)
            }));
            if (status) status.textContent = `Loaded ${manuscriptItems.length} Markdown manuscript entries from local ./manuscript/INDEX.md fallback.`;
            renderManuscripts();
            return;
          }
        }
      } catch {
        // Fall through to static link fallback
      }
      if (status) status.textContent = `The live manuscript index could not be loaded (${error.message}). The authoritative index remains available below.`;
      const target = document.getElementById("fandomManuscriptGroups");
      if (target) {
        target.innerHTML = `<div class="fandom-lore-error">
          <p>Live file enumeration is temporarily unavailable. This does not mean the manuscript is empty.</p>
          <a href="${escapeHTML(repoFileURL("manuscript/INDEX.md"))}" target="_blank" rel="noopener noreferrer">Open the authoritative Manuscript Index ↗</a>
        </div>`;
      }
    } finally {
      if (loadButton) loadButton.disabled = false;
      treePromise = null;
    }
  })();

  return treePromise;
}

function renderPage() {
  if (!root) return;
  if (rendered) {
    renderDossiers();
    if (!manuscriptItems.length) loadManuscriptIndex();
    return;
  }

  const categories = ["all", ...new Set(FANDOM_LORE_DOSSIERS.map((entry) => entry.category))];
  const categoryLabels = new Map([
    ["all", "All dossiers"],
    ["History & Dynasties", "History & dynasties"],
    ["Characters & Family", "Characters & family"],
    ["Wars & Historical Events", "Wars & events"],
    ["Institutions & Military", "Institutions & military"],
    ["Institutions & Geography", "Institutions & geography"],
    ["Characters & Story Cycles", "Story cycles"],
    ["Characters & Relationships", "Relationships"]
  ]);

  root.innerHTML = `
    <div class="fandom-lore-intro">
      <div class="fandom-lore-lede">
        <div class="eyebrow">Reader's guide · repository-grounded lore</div>
        <h3>History is made by people. It survives in what they record.</h3>
        <p>This encyclopedia connects the Second Founding, the Garamov family, the Black Banner, Blackthorne Academy, the Deep Reach, political institutions and the people who keep the world functioning. Every dossier links to the repository material behind it; unresolved evidence and player-dependent outcomes remain explicitly unresolved.</p>
      </div>
      <aside class="fandom-lore-note">
        <b>How to read this archive</b>
        <p>Binding canon is distinguished from supplementary, undated pre-campaign story cycles. A manuscript scene does not create a new campaign memory, office, settlement, force total or resolved outcome unless its controlling source explicitly establishes it.</p>
      </aside>
    </div>
    <div class="fandom-lore-jumps" aria-label="Related archive sections">
      <button type="button" data-lore-go="worldmap">Open the World Atlas ↗</button>
      <button type="button" data-lore-go="bookone">Read Book I ↗</button>
      <button type="button" data-lore-go="completearchive">Browse Complete Canon ↗</button>
    </div>
    <div class="fandom-lore-stats" aria-label="Archive scope">
      <div class="fandom-lore-stat"><strong>${FANDOM_LORE_DOSSIERS.length}</strong><span>Source-linked lore dossiers</span></div>
      <div class="fandom-lore-stat"><strong>2</strong><span>Separate narrative tracks</span></div>
      <div class="fandom-lore-stat"><strong>5</strong><span>Deep Reach strata</span></div>
      <div class="fandom-lore-stat"><strong>7</strong><span>Academy Measures</span></div>
    </div>
    <div class="fandom-lore-toolbar">
      <input class="fandom-lore-search" id="fandomLoreSearch" type="search" placeholder="Search histories, characters, events, institutions and sources…" aria-label="Search lore dossiers">
      <div class="fandom-lore-filters" role="group" aria-label="Filter lore dossiers">
        ${categories.map((category) =>
          `<button type="button" class="fandom-lore-filter" data-lore-filter="${escapeHTML(category)}" aria-pressed="${category === "all" ? "true" : "false"}">${escapeHTML(categoryLabels.get(category) || category)}</button>`
        ).join("")}
      </div>
    </div>
    <p class="fandom-lore-results-line" id="fandomLoreResults" aria-live="polite"></p>
    <div class="fandom-lore-grid" id="fandomLoreGrid"></div>

    <section class="fandom-lore-manuscripts" aria-labelledby="fandomDeepReachTitle">
      <div class="fandom-lore-manuscripts-head">
        <div>
          <div class="eyebrow">Separate subsurface registry · live runtime records</div>
          <h3 id="fandomDeepReachTitle">Deep Reach · Five-Stratum Register</h3>
          <p>Read the five canonical strata and their registered nodes from the existing Deep Reach data module. This is a non-spatial index, not an invented route map or surface-access diagram.</p>
        </div>
      </div>
      <div id="fandomDeepReachRegister"><div class="fandom-lore-empty">Loading the canonical five-stratum register…</div></div>
    </section>

    <section class="fandom-lore-manuscripts" aria-labelledby="fandomManuscriptsTitle">
      <div class="fandom-lore-manuscripts-head">
        <div>
          <div class="eyebrow">Complete repository index · live file discovery</div>
          <h3 id="fandomManuscriptsTitle">The Manuscript Library</h3>
          <p>The ancient-era Part I chronology and Eldar's complete-life narrative are separate tracks. This index discovers every Markdown file presently under <code>manuscript/</code>; directory and chapter counts are not mistaken for completed full-length chapters.</p>
        </div>
        <button type="button" class="fandom-lore-load" id="fandomManuscriptLoad">Load complete manuscript index ↗</button>
      </div>
      <div class="fandom-lore-index-status" id="fandomManuscriptStatus" role="status">The manuscript tree is read on demand; no manuscript files are copied into this page.</div>
      <p class="fandom-lore-results-line" id="fandomManuscriptCount" aria-live="polite">Manuscript index not loaded yet</p>
      <div class="fandom-lore-toolbar">
        <input class="fandom-lore-search" id="fandomManuscriptSearch" type="search" placeholder="Filter manuscript files by title or path…" aria-label="Search manuscript files">
      </div>
      <div class="fandom-lore-manuscript-groups" id="fandomManuscriptGroups">
        <div class="fandom-lore-empty">Load the complete index to discover the current source files and supplements.</div>
      </div>
    </section>
  `;

  rendered = true;
  renderDossiers();
  renderDeepReachRegister();
  root.querySelector("#fandomLoreSearch")?.addEventListener("input", (event) => {
    dossierQuery = event.currentTarget.value;
    renderDossiers();
  });
  root.querySelectorAll("[data-lore-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      dossierFilter = button.dataset.loreFilter || "all";
      root.querySelectorAll("[data-lore-filter]").forEach((item) =>
        item.setAttribute("aria-pressed", String(item === button))
      );
      renderDossiers();
    });
  });
  root.querySelector("#fandomManuscriptLoad")?.addEventListener("click", loadManuscriptIndex);
  root.querySelector("#fandomManuscriptSearch")?.addEventListener("input", (event) => {
    manuscriptQuery = event.currentTarget.value;
    renderManuscripts();
  });
  root.querySelectorAll("[data-lore-go]").forEach((button) => {
    button.addEventListener("click", () => {
      const destination = button.dataset.loreGo;
      document.querySelector(`[data-view="${destination}"]`)?.click();
    });
  });

  // Populate the complete tree on first visit. The button remains available
  // to retry after an API/network failure.
  loadManuscriptIndex();
}

window.renderFandomLore = renderPage;
if (root && document.getElementById("lore")?.classList.contains("active")) renderPage();
