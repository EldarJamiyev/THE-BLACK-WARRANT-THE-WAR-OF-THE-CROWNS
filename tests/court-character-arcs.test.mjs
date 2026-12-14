import test from "node:test";
import assert from "node:assert/strict";

import { VOICE_PROFILES } from "../game/npc-dossiers.js";

test("campaign court cast has distinct, psychologically grounded dialogue voices", () => {
  const cassian = VOICE_PROFILES.cassian_garamov;
  const isolde = VOICE_PROFILES.isolde_valemont;
  const severic = VOICE_PROFILES.severic_nhal;
  const roderic = VOICE_PROFILES.roderic_vael;
  const cedric = VOICE_PROFILES.cedric_ravenshield;
  const elsbeth = VOICE_PROFILES.elsbeth_goldmere;

  for (const [id, profile] of Object.entries({
    cassian, isolde, severic, roderic, cedric, elsbeth
  })) {
    assert.ok(profile, "Missing voice profile: " + id);
    assert.ok(profile.voice.length > 100, "Voice profile is too shallow: " + id);
    assert.ok(profile.openerLine, "Missing opener line: " + id);
  }

  assert.match(cassian.voice, /paranoid/i);
  assert.match(cassian.voice, /cruelty/i);
  assert.match(cassian.voice, /self-defeating/i);
  assert.match(cassian.protectedSecret, /Master Severic Nhal.*Veiled Court/);

  assert.match(isolde.voice, /identity/i);
  assert.match(isolde.voice, /paranoia/i);
  assert.match(isolde.voice, /self-destructive/i);
  assert.match(isolde.voice, /not a secret-ancestry reveal/i);

  assert.match(severic.toneTag, /Ashen High Inquisitor/);
  assert.match(severic.voice, /not a faceless mouthpiece/i);
  assert.match(severic.redLines, /upper Veiled Court hierarchy/i);

  assert.match(roderic.voice, /dry.*wit/i);
  assert.match(roderic.voice, /justice/i);
  assert.match(roderic.voice, /legal right/i);

  assert.match(cedric.voice, /stubborn.*humour/i);
  assert.match(cedric.voice, /battlefield defiance/i);
  assert.match(cedric.voice, /never mutiny/i);
  assert.match(cedric.openerLine, /four hundred twenty blades/i);

  assert.match(elsbeth.voice, /razor-sharp/i);
  assert.match(elsbeth.voice, /theatrical wit/i);
  assert.match(elsbeth.voice, /ruthless pragmatism/i);

  assert.notEqual(cassian.voice, severic.voice);
  assert.notEqual(isolde.voice, elsbeth.voice);
  assert.notEqual(roderic.voice, cedric.voice);
});

