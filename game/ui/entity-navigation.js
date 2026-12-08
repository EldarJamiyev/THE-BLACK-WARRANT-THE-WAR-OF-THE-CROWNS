/**
 * Unified Entity Deep-Linking & Navigation Context (Sprint 5)
 *
 * Allows clicking any character, location, polity, or chronicle event from
 * the Court Dashboard, Character Dossier, Parley Stage, Atlas, or World Chronicle
 * to jump cleanly to the target view while preserving a Back-navigation stack.
 */

export class EntityNavigator {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.stack = [];
    this.current = null;
  }

  _push(entry, recordHistory = true) {
    if (recordHistory && this.current) {
      this.stack.push(this.current);
      if (this.stack.length > 24) this.stack.shift();
    }
    this.current = entry;
  }

  canGoBack() {
    return this.stack.length > 0;
  }

  peekPrevious() {
    return this.stack.length ? this.stack[this.stack.length - 1] : null;
  }

  clearHistory() {
    this.stack = [];
    this.current = null;
  }

  openCharacterDossier(characterId, opts = {}) {
    if (!characterId) return false;
    this._push({ type: 'character', id: characterId, label: opts.label || characterId }, opts.recordHistory !== false);
    if (typeof this.handlers.onOpenCharacterDossier === 'function') {
      this.handlers.onOpenCharacterDossier(characterId, { canGoBack: this.canGoBack(), previous: this.peekPrevious() });
      return true;
    }
    return false;
  }

  openParley(characterId, opts = {}) {
    if (!characterId) return false;
    this._push({ type: 'parley', id: characterId, label: opts.label || characterId }, opts.recordHistory !== false);
    if (typeof this.handlers.onOpenParley === 'function') {
      this.handlers.onOpenParley(characterId);
      return true;
    }
    return false;
  }

  focusLocation(locationId, opts = {}) {
    if (!locationId) return false;
    this._push({ type: 'location', id: locationId, label: opts.label || locationId }, opts.recordHistory !== false);
    if (typeof this.handlers.onFocusLocation === 'function') {
      this.handlers.onFocusLocation(locationId, {
        openHub: Boolean(opts.openHub),
        openLocationDossier: opts.openLocationDossier !== false
      });
      return true;
    }
    return false;
  }

  focusPolity(polityId, opts = {}) {
    if (!polityId) return false;
    this._push({ type: 'polity', id: polityId, label: opts.label || polityId }, opts.recordHistory !== false);
    if (typeof this.handlers.onFocusPolity === 'function') {
      this.handlers.onFocusPolity(polityId);
      return true;
    }
    return false;
  }

  openChronicle(filters = {}, opts = {}) {
    this._push({ type: 'chronicle', filters, highlightEventId: opts.highlightEventId || null, label: 'World Chronicle' }, opts.recordHistory !== false);
    if (typeof this.handlers.onOpenChronicle === 'function') {
      this.handlers.onOpenChronicle(filters, { highlightEventId: opts.highlightEventId || null });
      return true;
    }
    return false;
  }

  openCourtDashboard(section = 'briefing', opts = {}) {
    this._push({ type: 'court', section, label: 'Royal Court' }, opts.recordHistory !== false);
    if (typeof this.handlers.onOpenCourtDashboard === 'function') {
      this.handlers.onOpenCourtDashboard(section);
      return true;
    }
    return false;
  }

  goBack() {
    if (!this.stack.length) return false;
    const prev = this.stack.pop();
    this.current = null;
    if (prev.type === 'character') return this.openCharacterDossier(prev.id, { recordHistory: false });
    if (prev.type === 'parley') return this.openParley(prev.id, { recordHistory: false });
    if (prev.type === 'location') return this.focusLocation(prev.id, { recordHistory: false });
    if (prev.type === 'polity') return this.focusPolity(prev.id, { recordHistory: false });
    if (prev.type === 'chronicle') return this.openChronicle(prev.filters || {}, { highlightEventId: prev.highlightEventId, recordHistory: false });
    if (prev.type === 'court') return this.openCourtDashboard(prev.section || 'briefing', { recordHistory: false });
    return false;
  }
}
