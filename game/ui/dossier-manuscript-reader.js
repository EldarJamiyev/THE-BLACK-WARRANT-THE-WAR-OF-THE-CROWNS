/**
 * Safe, in-game reader for the authored character and location manuscript archive.
 * Manuscripts remain source documents; opening them here never grants an NPC knowledge.
 */

export function isAllowedDossierManuscriptPath(value) {
  const path = String(value || '').replace(/^\.\//, '');
  return (path.startsWith('manuscript/') || path.startsWith('docs/'))
    && path.endsWith('.md')
    && !path.split('/').some(part => !part || part === '.' || part === '..' || part.startsWith('.'))
    && /^[A-Za-z0-9_./-]+$/.test(path);
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function renderInlineMarkdown(value) {
  let text = escapeHTML(value);
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  text = text.replace(/_([^_]+)_/g, '<em>$1</em>');
  // Repository links are rendered as their readable labels; navigation stays inside this reader.
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
  return text;
}

export function renderDossierMarkdown(markdown) {
  const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
  const output = [];
  let paragraph = [];
  let listType = null;
  let codeLines = [];
  let inCode = false;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    output.push('<p>' + paragraph.map(renderInlineMarkdown).join(' ') + '</p>');
    paragraph = [];
  };
  const closeList = () => {
    if (listType) {
      output.push(listType === 'ol' ? '</ol>' : '</ul>');
      listType = null;
    }
  };
  const flushCode = () => {
    output.push('<pre><code>' + escapeHTML(codeLines.join('\n')) + '</code></pre>');
    codeLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (/^\s*```/.test(line)) {
      flushParagraph();
      closeList();
      if (inCode) flushCode();
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }
    if (!line.trim()) {
      flushParagraph();
      closeList();
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      closeList();
      const level = Math.min(5, heading[1].length + 1);
      output.push('<h' + level + '>' + renderInlineMarkdown(heading[2]) + '</h' + level + '>');
      continue;
    }
    if (/^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line)) {
      flushParagraph();
      closeList();
      output.push('<hr>');
      continue;
    }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      flushParagraph();
      closeList();
      output.push('<blockquote>' + renderInlineMarkdown(quote[1]) + '</blockquote>');
      continue;
    }
    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const nextType = unordered ? 'ul' : 'ol';
      if (listType !== nextType) {
        closeList();
        output.push(nextType === 'ol' ? '<ol>' : '<ul>');
        listType = nextType;
      }
      output.push('<li>' + renderInlineMarkdown((unordered || ordered)[1]) + '</li>');
      continue;
    }
    closeList();
    paragraph.push(line.trim());
  }
  flushParagraph();
  closeList();
  if (inCode) flushCode();
  return output.join('\n');
}

export function renderDossierManuscriptReaderHTML({ title, sourcePath, markdown, error = '' }) {
  const body = error
    ? '<p class="dossier-manuscript-error">' + escapeHTML(error) + '</p>'
    : renderDossierMarkdown(markdown);
  return `
    <div class="dossier-manuscript-overlay" data-testid="dossier-manuscript-reader" role="dialog" aria-modal="true" aria-label="Archive manuscript: ${escapeHTML(title)}">
      <article class="dossier-manuscript-reader">
        <header class="dossier-manuscript-reader-head">
          <div style="min-width:0">
            <strong>${escapeHTML(title)}</strong>
            <small>${escapeHTML(sourcePath || 'Repository manuscript archive')}</small>
          </div>
          <button type="button" class="cmd-btn danger" data-action="close-dossier-manuscript" aria-label="Close manuscript reader">Close [Esc]</button>
        </header>
        <div class="dossier-manuscript-reader-body">${body}</div>
      </article>
    </div>
  `;
}
