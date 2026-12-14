/**
 * Resolve the people shown in a settlement hub from authoritative Living Realm
 * positions. The curated settlement list only controls presentation order and is
 * not treated as the full cast or as an override of a character's live position.
 */
export function resolveSettlementCharacterRoster(settlement, simState, characters = []) {
  const roster = { present: [], travelling: [], historical: [] };
  if (!settlement?.id || !Array.isArray(characters)) return roster;

  const lives = simState?.livingRealm?.characterLives || {};
  const playerParty = simState?.logistics?.playerParty || {};
  const playerLocationId = playerParty.currentNodeId || playerParty.locationId || null;
  const curatedIds = Array.isArray(settlement.presentCharacters) ? settlement.presentCharacters : [];
  const curatedOrder = new Map(curatedIds.map((id, index) => [id, index]));
  const seen = new Set();

  for (let registryIndex = 0; registryIndex < characters.length; registryIndex++) {
    const character = characters[registryIndex];
    if (!character?.id || seen.has(character.id)) continue;
    seen.add(character.id);

    const life = lives[character.id] || null;
    const locationId = character.id === 'eldar_garamov' && playerLocationId
      ? playerLocationId
      : life?.locationId
        || life?.lastKnownLocationId
        || life?.homeLocationId
        || character.locationId
        || (curatedOrder.has(character.id) ? settlement.id : null);

    if (locationId !== settlement.id) continue;

    const isHistorical = life?.tier === 'historical_record'
      || life?.travelStatus === 'archived'
      || character.role === 'historical_monarch'
      || character.alive === false
      || /\\(deceased\\)/i.test(String(character.name || ''));

    const entry = { character, life, registryIndex };
    if (isHistorical) roster.historical.push(entry);
    else if (life?.travelStatus === 'traveling') roster.travelling.push(entry);
    else roster.present.push(entry);
  }

  const preserveCuratedOrder = (entries) => entries.sort((a, b) => {
    const aOrder = curatedOrder.has(a.character.id) ? curatedOrder.get(a.character.id) : Number.POSITIVE_INFINITY;
    const bOrder = curatedOrder.has(b.character.id) ? curatedOrder.get(b.character.id) : Number.POSITIVE_INFINITY;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return a.registryIndex - b.registryIndex;
  });

  preserveCuratedOrder(roster.present);
  preserveCuratedOrder(roster.travelling);
  preserveCuratedOrder(roster.historical);
  return roster;
}
