// Discrete dialogue-space simulation. Settlement travel remains in logistics.
const LINKS = {
  audience_chamber: ['hall', 'study'],
  hall: ['audience_chamber', 'courtyard', 'private_chambers'],
  study: ['audience_chamber', 'hall'],
  courtyard: ['hall'],
  private_chambers: ['hall']
};
export function sceneRoute(from, to) {
  if (!LINKS[from] || !LINKS[to]) return null;
  const queue = [[from]], seen = new Set([from]);
  while (queue.length) {
    const path = queue.shift(), end = path.at(-1);
    if (end === to) return path;
    for (const next of LINKS[end]) if (!seen.has(next)) {
      seen.add(next); queue.push([...path, next]);
    }
  }
  return null;
}
export function prepareDialogueSpace(saved, locationId, npcId, legacyRoom) {
  const space = saved ? structuredClone(saved) : {
    locationId, revision: 0, actors: {}, objects: {}, events: []
  };
  space._baseRevision = Number(saved?.revision) || 0;
  space.actors ||= {}; space.objects ||= {}; space.events ||= [];
  const room = LINKS[legacyRoom] ? legacyRoom : 'audience_chamber';
  space.actors.eldar_garamov ||= { room, posture: 'standing' };
  if (!space.actors[npcId]) {
    space.actors[npcId] = { room, posture: 'standing' };
    finish(space, { kind: 'register', actorId: npcId, room });
  }
  if (npcId === 'eveline_rosenthal' && !space.objects.eveline_envoy_seal) {
    space.objects.eveline_envoy_seal = { id: 'eveline_envoy_seal', label: 'envoy seal', portable: true, holder: npcId, room: null };
  }
  return space;
}
export function projectDialogueSpace(space, npcId) {
  const player = space?.actors?.eldar_garamov, npc = space?.actors?.[npcId];
  if (!player || !npc) return null;
  return { locationId: space.locationId, room: npc.room, revision: space.revision,
    playerRoom: player.room, playerPosture: player.posture, npcPosture: npc.posture,
    together: player.room === npc.room,
    objects: Object.values(space.objects || {}).filter(o => o.holder === npcId || o.holder === 'eldar_garamov' || o.room === npc.room).map(o => ({ ...o })) };
}
function finish(space, event) {
  space.revision = (Number(space.revision) || 0) + 1;
  space.events.push({ ...event, revision: space.revision });
  if (space.events.length > 64) space.events.shift();
}
export function parseSceneAction(text) {
  const t = String(text || '').trim().replace(/^\*|\*$/g, '').toLowerCase();
  if (/\b(?:don't|do not|never|won't|refuse to)\b/.test(t)) return null;
  const movement = t.match(/^(?:i\s+)?(?:walk|go|move|enter|return|head|step)(?:\s+(?:to|into|toward))?\s+(?:the\s+)?(audience chamber|private chambers|bedroom|bedchamber|study|hall|courtyard)[.! ]*$/);
  if (movement) {
    const rooms = { 'audience chamber': 'audience_chamber', 'private chambers': 'private_chambers',
      bedroom: 'private_chambers', bedchamber: 'private_chambers', study: 'study', hall: 'hall', courtyard: 'courtyard' };
    return { kind: 'move', room: rooms[movement[1]] };
  }
  if (/^(?:i\s+)?(?:sit|sit down)[.! ]*$/.test(t)) return { kind: 'posture', posture: 'seated' };
  if (/^(?:i\s+)?(?:stand|stand up|rise)[.! ]*$/.test(t)) return { kind: 'posture', posture: 'standing' };
  if (/^(?:i\s+)?(?:kneel|kneel down)[.! ]*$/.test(t)) return { kind: 'posture', posture: 'kneeling' };
  if (/^(?:i\s+)?(?:lie down|lay down|get into bed)[.! ]*$/.test(t)) return { kind: 'posture', posture: 'reclining' };
  const object = t.match(/^(?:i\s+)?(pick up|set down|put down)\s+(?:the\s+)?([a-z ]+)[.! ]*$/);
  if (object) return { kind: object[1] === 'pick up' ? 'pickup' : 'putdown', object: object[2].trim() };
  return null;
}
// Mutates only the caller's working copy. Rejected actions have no effects.
export function applySceneAction(space, actorId, action) {
  const actor = space?.actors?.[actorId];
  if (!actor || !action) return { ok: false, reason: 'Unknown actor or action.' };
  if (action.kind === 'move') {
    const route = sceneRoute(actor.room, action.room);
    if (!route) return { ok: false, reason: 'There is no accessible route.' };
    if (route.length === 1) return { ok: false, reason: 'Already in that room.' };
    const from = actor.room;
    actor.room = action.room; actor.posture = 'standing';
    finish(space, { kind: 'move', actorId, from, to: action.room, route });
    return { ok: true, text: 'You reach the ' + action.room.replaceAll('_', ' ') + '.' };
  }
  if (action.kind === 'posture' && ['standing', 'seated', 'kneeling', 'reclining'].includes(action.posture)) {
    if (action.posture === 'reclining' && actor.room !== 'private_chambers') return { ok: false, reason: 'No suitable place to recline in this room.' };
    if (actor.posture === action.posture) return { ok: false, reason: 'Already in that posture.' };
    actor.posture = action.posture;
    finish(space, { kind: 'posture', actorId, posture: action.posture, room: actor.room });
    return { ok: true, text: 'You are now ' + action.posture + '.' };
  }
  if (['pickup', 'putdown'].includes(action.kind)) {
    const object = Object.values(space.objects).find(o => o.id === action.object || o.label?.toLowerCase() === action.object);
    if (!object || !object.portable) return { ok: false, reason: 'No available portable object by that name.' };
    if (action.kind === 'pickup' && (!object.holder && object.room === actor.room)) {
      object.holder = actorId; object.room = null;
    } else if (action.kind === 'putdown' && object.holder === actorId) {
      object.holder = null; object.room = actor.room;
    } else return { ok: false, reason: 'The object is not available to that actor.' };
    finish(space, { kind: action.kind, actorId, objectId: object.id, room: actor.room });
    return { ok: true, text: 'You ' + (action.kind === 'pickup' ? 'pick up ' : 'set down ') + (object.label || object.id) + '.' };
  }
  return { ok: false, reason: 'That action is unavailable.' };
}
export function applyAcceptedInvitation(space, npcId, room) {
  const player = space?.actors?.eldar_garamov, npc = space?.actors?.[npcId];
  if (!player || !npc || player.room !== npc.room || !sceneRoute(npc.room, room)) return false;
  if (npc.room === room) return true;
  const route = sceneRoute(npc.room, room);
  const from = npc.room;
  player.room = room; npc.room = room;
  player.posture = npc.posture = 'standing';
  finish(space, { kind: 'accepted_invitation', actorId: npcId, from, to: room, route });
  return true;
}
export function saveDialogueSpace(state, space) {
  if (!state.livingRealm || !space?.locationId) return false;
  const current = state.livingRealm.dialogueSpaces?.[space.locationId];
  if ((Number(current?.revision) || 0) !== space._baseRevision) return false;
  state.livingRealm.dialogueSpaces ||= {};
  const { _baseRevision, ...persisted } = space;
  state.livingRealm.dialogueSpaces[space.locationId] = persisted;
  return true;
}
