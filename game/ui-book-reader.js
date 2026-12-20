/**
 * UI Book Reader: Full Book I Pre-War Historical Epic Novel (Chapters I-XVIII plus historical interludes),
 * ${HISTORICAL_MILESTONES_CODEX.length} Pre-War Milestones, Appendix I Dramatis Personae, and Appendix II Gazetteer & Survey.
 */

import {
  CHRONICLE_BOOK_META,
  CHRONICLE_BOOK_PARTS,
  CHRONICLE_BOOK_CHAPTERS,
  CHRONICLE_CONTINENTAL_GAZETTEER,
  CHRONICLE_SURVEY_SECTORS,
  HISTORICAL_MILESTONES_CODEX,
  DOMAIN_AND_CONTINENTAL_LANDMARKS,
  getChronicleChapter,
  searchChronicleChapters,
  searchDramatisPersonae,
  getChronicleBookStats
} from './chronicle-book.js';
import { esc } from './ui-chrome.js';

export function renderChronicleBookModalHTML(bookState = {}) {
  const tab = bookState.tab || 'novel';
  const lastChapterNumber = Math.max(...CHRONICLE_BOOK_CHAPTERS.map(chapter => chapter.number));
  const chapterNum = Math.max(1, Math.min(lastChapterNumber, Number(bookState.chapterNum) || 1));
  const partId = bookState.partId || 'all';
  const query = bookState.query || '';
  const dramatisQuery = bookState.dramatisQuery || '';

  const stats = getChronicleBookStats();
  const filteredChapters = searchChronicleChapters(query, partId);
  const activeChapter = getChronicleChapter(chapterNum) || CHRONICLE_BOOK_CHAPTERS[0];
  const activeChapterIndex = Math.max(0, CHRONICLE_BOOK_CHAPTERS.findIndex(chapter => chapter.id === activeChapter.id));
  const activePart = CHRONICLE_BOOK_PARTS.find(p => p.id === activeChapter.partId) || CHRONICLE_BOOK_PARTS[0];
  const chapterAudioText = `${activeChapter.numeral}. ${activeChapter.title}. ${activeChapter.epigraph}. ${activeChapter.paragraphs.slice(0, 6).join(' ')}`;

  let bodyHTML = '';

  if (tab === 'novel') {
    bodyHTML = `
      <div class="chronicle-book-layout">
        <aside class="chronicle-book-sidebar" aria-label="Book I Table of Contents">
          <input id="bookSearchInput" type="search" value="${esc(query)}" placeholder="Search ${CHRONICLE_BOOK_CHAPTERS.length} narrative entries, names, deeds…" aria-label="Search Book I chapters" style="width:100%;padding:7px 9px;background:#0d1017;border:1px solid var(--border-strong);border-radius:4px;font-size:12px">
          <div style="display:flex;flex-wrap:wrap;gap:4px">
            <button type="button" class="cmd-btn ${partId === 'all' ? 'gold' : ''}" data-action="book-part-filter" data-part="all" style="font-size:11px;padding:3px 7px">All (${CHRONICLE_BOOK_CHAPTERS.length})</button>
            ${CHRONICLE_BOOK_PARTS.map((p, idx) => `
              <button type="button" class="cmd-btn ${partId === p.id ? 'gold' : ''}" data-action="book-part-filter" data-part="${p.id}" style="font-size:11px;padding:3px 7px">Pt ${idx + 1}</button>
            `).join('')}
          </div>
          <div style="display:flex;flex-direction:column;gap:5px">
            ${filteredChapters.length
              ? filteredChapters.map(ch => `
                  <button type="button" class="chronicle-book-toc-btn ${ch.number === activeChapter.number ? 'active' : ''}" data-action="book-chapter" data-chapter="${ch.number}">
                    <small>${esc(ch.numeral)} · ${esc(ch.partId.replace('part_', 'Part '))}</small>
                    <strong>${esc(ch.title)}</strong>
                  </button>
                `).join('')
              : '<p style="margin:6px 0;font-size:12px;color:var(--ink-muted)">No chapters match that search term.</p>'
            }
          </div>
        </aside>
        <section class="chronicle-book-prose" aria-label="Chapter text">
          <article class="chronicle-book-article">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:1px solid var(--border-hairline);padding-bottom:12px">
              <div>
                <small class="tabular" style="color:var(--gold);letter-spacing:0.12em;text-transform:uppercase">${esc(activePart.numeral)}: ${esc(activePart.title)} — ${esc(activePart.subtitle)}</small>
                <h2 style="margin:4px 0 2px;font-family:var(--font-display);font-size:23px;color:var(--gold-bright)">${esc(activeChapter.numeral)} · ${esc(activeChapter.title)}</h2>
                <small style="color:var(--ink-muted)">Part Epigraph: ${esc(activePart.epigraph)}</small>
              </div>
              <button type="button" class="rp-mini-btn" data-action="read-text" data-label="${esc(activeChapter.numeral)}" data-read-text="${esc(chapterAudioText)}">🔊 Read Aloud</button>
            </div>
            <div class="book-epigraph-box">${esc(activeChapter.epigraph)}</div>
            ${(activeChapter.paragraphs[0]?.trim() === activeChapter.epigraph.trim()
              ? activeChapter.paragraphs.slice(1)
              : activeChapter.paragraphs).map(para => `<p>${esc(para)}</p>`).join('')}
            <div style="padding-top:10px;border-top:1px solid var(--border-hairline);display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              <small style="color:var(--gold);text-transform:uppercase;letter-spacing:0.08em">Canon Anchors:</small>
              ${activeChapter.entities.map(ent => `<span class="book-entity-tag">${esc(ent)}</span>`).join('')}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:8px">
              <button type="button" class="cmd-btn" data-action="book-prev-next" data-dir="-1" ${activeChapterIndex <= 0 ? 'disabled' : ''}>◂ Previous Chapter</button>
              <span class="tabular" style="font-size:12px;color:var(--ink-muted)">Entry ${activeChapterIndex + 1} of ${CHRONICLE_BOOK_CHAPTERS.length}</span>
              <button type="button" class="cmd-btn gold" data-action="book-prev-next" data-dir="1" ${activeChapterIndex >= CHRONICLE_BOOK_CHAPTERS.length - 1 ? 'disabled' : ''}>Next Chapter ▸</button>
            </div>
          </article>
        </section>
      </div>
    `;
  } else if (tab === 'milestones') {
    bodyHTML = `
      <div class="chronicle-book-prose" style="flex:1;min-height:0">
        <div class="chronicle-book-article" style="max-width:920px">
          <div class="book-epigraph-box"><strong>Chronicle Edition Note:</strong> ${esc(CHRONICLE_BOOK_META.editionNote)}</div>
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:6px 0 0">${HISTORICAL_MILESTONES_CODEX.length} Canonical Pre-War Milestones</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px">
            ${HISTORICAL_MILESTONES_CODEX.map(ms => `
              <div style="padding:12px;background:#151a25;border:1px solid var(--border-hairline);border-radius:6px">
                <small class="tabular" style="color:var(--gold);text-transform:uppercase">${esc(ms.era)}</small>
                <strong style="display:block;color:var(--gold-bright);margin:3px 0 5px;font-size:14px">${esc(ms.title)}</strong>
                <p style="font-size:13px;line-height:1.52;color:#d6cfc0">${esc(ms.summary)}</p>
              </div>
            `).join('')}
          </div>
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:10px 0 0">Domain &amp; Continental Landmarks</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px">
            ${DOMAIN_AND_CONTINENTAL_LANDMARKS.map(lm => `
              <div style="padding:11px;background:#10141c;border:1px solid var(--border-hairline);border-radius:6px">
                <small class="tabular" style="color:var(--gold)">${esc(lm.realm)}</small>
                <strong style="display:block;color:var(--ink);margin:2px 0 4px;font-size:13.5px">${esc(lm.name)}</strong>
                <p style="font-size:12.5px;line-height:1.48;color:var(--ink-muted)">${esc(lm.note)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'dramatis') {
    const groups = searchDramatisPersonae(dramatisQuery);
    bodyHTML = `
      <div class="chronicle-book-prose" style="flex:1;min-height:0">
        <div class="chronicle-book-article" style="max-width:920px">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
            <div>
              <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:0">Appendix I — Dramatis Personae</h3>
              <small style="color:var(--ink-muted)">Every sovereign, claimant, champion, household officer, and adversary in Book I</small>
            </div>
            <input id="dramatisSearchInput" type="search" value="${esc(dramatisQuery)}" placeholder="Filter Dramatis Personae…" aria-label="Filter Dramatis Personae" style="width:min(280px,100%);padding:7px 10px;background:#0d1017;border:1px solid var(--border-strong);border-radius:4px;font-size:12.5px">
          </div>
          ${groups.map(grp => `
            <div style="margin-top:8px">
              <h4 style="font-family:var(--font-display);font-size:13px;color:var(--gold);letter-spacing:0.08em;margin:0 0 8px;border-bottom:1px solid var(--border-hairline);padding-bottom:4px">${esc(grp.group)}</h4>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px">
                ${grp.entries.map(e => `
                  <div style="padding:10px 12px;background:#141923;border:1px solid var(--border-hairline);border-radius:5px">
                    ${e.art ? `<img src="./${esc(e.art)}" alt="${esc(e.name)} official portrait" loading="lazy" style="display:block;width:100%;max-width:190px;max-height:250px;object-fit:contain;object-position:left center;margin:0 0 8px;border-radius:4px">` : ''}
                    <strong style="display:block;color:var(--gold-bright);font-size:13px;margin-bottom:4px">${esc(e.name)}</strong>
                    <p style="font-size:12.5px;line-height:1.48;color:#d6cfc0">${esc(e.summary)}</p>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    bodyHTML = `
      <div class="chronicle-book-prose" style="flex:1;min-height:0">
        <div class="chronicle-book-article" style="max-width:960px">
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:0">Appendix II — Gazetteer of the Seven Living Empires</h3>
          <div class="book-table-wrap">
            <table class="book-data-table">
              <thead><tr><th>Polity</th><th>Capital</th><th>Emblem</th><th>Standing Force</th><th>Strategic Limit</th></tr></thead>
              <tbody>
                ${CHRONICLE_CONTINENTAL_GAZETTEER.map(g => `
                  <tr>
                    <td><strong>${esc(g.polity)}</strong></td>
                    <td>${esc(g.capital)}</td>
                    <td>${esc(g.emblem)}</td>
                    <td class="tabular">${esc(g.force)}</td>
                    <td>${esc(g.limit)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:10px 0 0">The Great Garamov Survey Baseline (7 Clockwise Boundary Sectors)</h3>
          <small style="color:var(--ink-muted)">Total Frontier: <strong style="color:var(--gold-bright)">${stats.surveyKm.toFixed(1)} km</strong> · <strong style="color:var(--gold-bright)">${stats.surveyPillars} Pillars</strong> · <strong style="color:var(--gold-bright)">${stats.surveyCairns} Cairns</strong> · 18,240 km² · 31,600 Residents</small>
          <div class="book-table-wrap">
            <table class="book-data-table">
              <thead><tr><th>Clockwise Sector</th><th>Length</th><th>Pillars</th><th>Cairns</th><th>Terrain &amp; Works</th></tr></thead>
              <tbody>
                ${CHRONICLE_SURVEY_SECTORS.map(sec => `
                  <tr>
                    <td><strong>${esc(sec.sector)}</strong></td>
                    <td class="tabular">${sec.lengthKm.toFixed(1)} km</td>
                    <td class="tabular">${esc(sec.pillars)} (${sec.pillarCount})</td>
                    <td class="tabular">${esc(sec.cairns)} (${sec.cairnCount})</td>
                    <td>${esc(sec.notes)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="chronicle-book-shell" role="dialog" aria-modal="true" aria-label="Book I: The Valedorn Chronicle Reader">
      <div class="chronicle-book-head">
        <div>
          <small class="tabular" style="color:var(--gold);letter-spacing:0.12em;text-transform:uppercase">${esc(CHRONICLE_BOOK_META.seriesTitle)} · ${esc(CHRONICLE_BOOK_META.closingAnchor)}</small>
          <h2 style="margin:2px 0 0;font-family:var(--font-display);font-size:18px;color:var(--gold-bright)">${esc(CHRONICLE_BOOK_META.title)}</h2>
        </div>
        <div class="chronicle-book-tabs" role="tablist" aria-label="Chronicle Book Sections">
          <button type="button" class="cmd-btn ${tab === 'novel' ? 'gold' : ''}" data-action="book-tab" data-tab="novel">I–XVIII Novel</button>
          <button type="button" class="cmd-btn ${tab === 'milestones' ? 'gold' : ''}" data-action="book-tab" data-tab="milestones">Milestones &amp; Landmarks</button>
          <button type="button" class="cmd-btn ${tab === 'dramatis' ? 'gold' : ''}" data-action="book-tab" data-tab="dramatis">Appendix I: Cast</button>
          <button type="button" class="cmd-btn ${tab === 'gazetteer' ? 'gold' : ''}" data-action="book-tab" data-tab="gazetteer">Appendix II: Gazetteer &amp; Survey</button>
          <button type="button" class="cmd-btn" data-action="close-modal" aria-label="Close Book I reader">Close ✕</button>
        </div>
      </div>
      ${bodyHTML}
    </div>
  `;
}
