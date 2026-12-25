shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D heightmap_tex : filter_linear, repeat_disable;
uniform sampler2D polity_tex : filter_linear, repeat_disable;
uniform sampler2D river_tex : filter_linear, repeat_disable;
uniform sampler2D splatmap_tex : filter_linear, repeat_disable;
uniform bool use_splatmap = false;

uniform sampler2D tex_rock : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_rock_nrm : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_grass : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_grass_nrm : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_forest : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_snow : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_snow_nrm : hint_normal, filter_linear_mipmap, repeat_enable;
uniform bool use_pbr_normals = false;

uniform float height_scale = 20.0;
uniform float political_blend : hint_range(0.0, 1.0) = 0.14;
uniform float parchment_blend : hint_range(0.0, 1.0) = 0.0;
uniform float winter_amount : hint_range(0.0, 1.0) = 0.34;

varying vec2 world_uv;
varying float v_elev;
varying float v_moist;
varying float v_land;
varying float v_world_slope;
varying vec3 v_world_pos;

float decode_height(vec4 h) {
	return (h.r * 255.0 * 256.0 + h.g * 255.0) / 65535.0;
}

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

float fbm(vec2 p) {
	float v = 0.0;
	float amp = 0.5;
	for (int i = 0; i < 5; i++) {
		v += amp * vnoise(p);
		p *= 2.04;
		amp *= 0.5;
	}
	return v;
}

float ridged_fbm(vec2 p) {
	float v = 0.0;
	float amp = 0.5;
	for (int i = 0; i < 4; i++) {
		float n = 1.0 - abs(vnoise(p) * 2.0 - 1.0);
		v += amp * n * n;
		p *= 2.12;
		amp *= 0.5;
	}
	return v;
}

void vertex() {
	world_uv = UV;
	vec4 hm = texture(heightmap_tex, UV);
	float h = decode_height(hm);
	vec4 rv = texture(river_tex, UV);
	float elev_land_v = clamp((h - 0.25) / 0.75, 0.0, 1.0);
	// Sculpted thermally eroded alpine ridges + gentle glacial crag micro-detail (no sharp faceted spikes)
	float ridge_crag = (ridged_fbm(UV * vec2(140.0, 70.0)) - 0.44) * 0.020 * smoothstep(0.18, 0.52, elev_land_v) * hm.a;
	float river_carve = rv.r * 0.032;
	float disp = (h - 0.25 + ridge_crag - river_carve) * height_scale;
	VERTEX.y += disp;

	vec2 texel = vec2(1.0 / 1024.0, 1.0 / 512.0);
	float hL = decode_height(texture(heightmap_tex, UV - vec2(texel.x, 0.0))) - texture(river_tex, UV - vec2(texel.x, 0.0)).r * 0.032;
	float hR = decode_height(texture(heightmap_tex, UV + vec2(texel.x, 0.0))) - texture(river_tex, UV + vec2(texel.x, 0.0)).r * 0.032;
	float hU = decode_height(texture(heightmap_tex, UV - vec2(0.0, texel.y))) - texture(river_tex, UV - vec2(0.0, texel.y)).r * 0.032;
	float hD = decode_height(texture(heightmap_tex, UV + vec2(0.0, texel.y))) - texture(river_tex, UV + vec2(0.0, texel.y)).r * 0.032;

	float crag_dx = (ridged_fbm((UV + vec2(texel.x, 0.0)) * vec2(140.0, 70.0)) - ridged_fbm((UV - vec2(texel.x, 0.0)) * vec2(140.0, 70.0))) * 0.024 * smoothstep(0.18, 0.52, elev_land_v);
	float crag_dz = (ridged_fbm((UV + vec2(0.0, texel.y)) * vec2(140.0, 70.0)) - ridged_fbm((UV - vec2(0.0, texel.y)) * vec2(140.0, 70.0))) * 0.024 * smoothstep(0.18, 0.52, elev_land_v);

	float dx = (hR - hL + crag_dx) * height_scale * 3.4;
	float dz = (hD - hU + crag_dz) * height_scale * 3.4;
	vec3 nrm = normalize(vec3(-dx, 1.0, -dz));
	NORMAL = nrm;

	v_elev = h;
	v_moist = hm.b;
	v_land = hm.a;
	v_world_slope = clamp(1.0 - nrm.y, 0.0, 1.0);
	v_world_pos = VERTEX;
}

void fragment() {
	vec4 pol = texture(polity_tex, world_uv);
	vec4 rv = texture(river_tex, world_uv);
	vec2 tile_uv = world_uv * vec2(84.0, 42.0);
	vec2 macro_uv = world_uv * vec2(26.0, 13.0);
	vec2 detail_uv = world_uv * vec2(260.0, 130.0);

	// Rich Nordic PBR photogrammetry textures (desaturated cold granite-slate, moss-heather, dark pine floor, crisp snow)
	vec3 rock_raw = texture(tex_rock, tile_uv).rgb;
	vec3 rock_macro = texture(tex_rock, macro_uv).rgb;
	vec3 rock_mix = mix(rock_raw, rock_macro, 0.38);
	float rock_luma = dot(rock_mix, vec3(0.299, 0.587, 0.114));
	// Convert warm rock into crisp cold northern granite-slate (eliminates yellowish clay slopes!)
	vec3 rock_albedo = mix(rock_mix, vec3(rock_luma), 0.72) * vec3(0.50, 0.54, 0.60);
	vec3 dark_basalt = rock_albedo * vec3(0.54, 0.58, 0.65);

	vec3 grass_albedo = texture(tex_grass, tile_uv).rgb * vec3(0.46, 0.56, 0.38);
	vec3 heather_albedo = texture(tex_forest, tile_uv * 0.85).rgb * vec3(0.42, 0.44, 0.33);
	vec3 forest_albedo = texture(tex_forest, tile_uv).rgb * vec3(0.28, 0.38, 0.28);
	vec3 snow_albedo = texture(tex_snow, tile_uv * 0.75).rgb * vec3(0.92, 0.95, 0.99);

	float n_fine = fbm(detail_uv);
	float n_crag = ridged_fbm(world_uv * vec2(190.0, 95.0));
	float slope = v_world_slope;
	float elev_land = clamp((v_elev - 0.25) / 0.75, 0.0, 1.0);
	float lat_north = clamp(1.0 - world_uv.y * 1.45, 0.0, 1.0);

	// Stratified northern biome blending driven by eroded Blender splatmap + Poly Haven 2K PBR maps
	vec4 splat = use_splatmap ? texture(splatmap_tex, world_uv) : vec4(0.0);
	vec3 col_coast = dark_basalt * 0.95 + vec3(0.04, 0.045, 0.05);
	vec3 terrain_col = mix(col_coast, grass_albedo, smoothstep(0.008, 0.055, elev_land));
	terrain_col = mix(terrain_col, heather_albedo, smoothstep(0.10, 0.28, elev_land) * (0.45 + 0.55 * n_fine));
	float forest_w = use_splatmap ? max(splat.a * 0.85, smoothstep(0.38, 0.62, v_moist) * smoothstep(0.03, 0.14, elev_land) * (1.0 - smoothstep(0.38, 0.54, elev_land))) : (smoothstep(0.38, 0.62, v_moist) * smoothstep(0.03, 0.14, elev_land) * (1.0 - smoothstep(0.38, 0.54, elev_land)));
	terrain_col = mix(terrain_col, forest_albedo, clamp(forest_w, 0.0, 1.0));
	terrain_col = mix(terrain_col, rock_albedo, use_splatmap ? clamp(splat.g * 0.72 + smoothstep(0.24, 0.46, elev_land) * 0.45, 0.0, 1.0) : smoothstep(0.24, 0.46, elev_land));

	// Steep northern granite cliffs & dark strata crevices
	float cliff_mask = use_splatmap ? clamp(max(smoothstep(0.07, 0.24, slope), splat.g * 0.85), 0.0, 1.0) : smoothstep(0.07, 0.24, slope);
	float strata = 0.84 + 0.28 * sin(v_world_pos.y * 2.6 + n_crag * 4.0);
	terrain_col = mix(terrain_col, dark_basalt * strata, cliff_mask * 0.90);

	// Crisp Glacier-White Alpine Snowline with eroded splatmap snowpack + windswept ridge dusting
	float snow_thresh = mix(0.46, 0.22, winter_amount) - lat_north * 0.14 + (n_fine - 0.5) * 0.13;
	float ridge_snow = smoothstep(snow_thresh - 0.06, snow_thresh + 0.07, elev_land) * (1.0 - smoothstep(0.24, 0.52, slope));
	float crevice_snow = smoothstep(snow_thresh + 0.06, snow_thresh + 0.18, elev_land) * smoothstep(0.35, 0.75, n_crag) * 0.55;
	float splat_snow = use_splatmap ? splat.b * mix(0.65, 1.0, winter_amount) * (0.78 + 0.22 * n_fine) : 0.0;
	float snow_mask = clamp(max(max(ridge_snow, crevice_snow), splat_snow), 0.0, 0.94);
	// Cool ambient blue tint in snow micro-crevices
	vec3 snow_lit = mix(snow_albedo * vec3(0.84, 0.90, 0.98), snow_albedo, smoothstep(0.25, 0.75, n_fine));
	terrain_col = mix(terrain_col, snow_lit, snow_mask);

	// Micro relief AO contrast + sweeping overhead Nordic cloud shadows across valleys & peaks!
	float cloud_shadow = smoothstep(0.36, 0.76, fbm(world_uv * vec2(16.0, 8.0) + vec2(TIME * 0.014, TIME * 0.007)));
	terrain_col *= (0.82 + n_fine * 0.30) * mix(1.0, 0.76, cloud_shadow * (1.0 - parchment_blend));

	// Disciplined CK3 Political Overlay & Brass-Engraved Realm Borders
	if (v_land > 0.5) {
		terrain_col = mix(terrain_col, mix(terrain_col, pol.rgb * 0.74, 0.54), political_blend);
		float border = smoothstep(0.28, 0.85, rv.g);
		vec3 border_col = (pol.a > 0.9) ? vec3(0.88, 0.71, 0.36) : vec3(0.58, 0.46, 0.26);
		terrain_col = mix(terrain_col, border_col, border * (0.42 + political_blend * 0.48));
	}

	// True Illustrated Cartographic Vellum Parchment Lens (inked elevation contours, cross-hatch shading, sepia coasts & rivers)
	if (parchment_blend > 0.01) {
		float shade = clamp(dot(NORMAL, normalize(vec3(-0.62, 0.68, -0.52))), 0.20, 1.0);
		float grain_v = fbm(world_uv * vec2(120.0, 60.0));
		vec3 vellum = mix(vec3(0.56, 0.47, 0.34), vec3(0.88, 0.81, 0.66), shade) * (0.90 + grain_v * 0.16);
		// Inked topographic contour lines every 8% elevation interval
		float contour_phase = fract(elev_land * 14.0);
		float contour_line = (1.0 - smoothstep(0.0, 0.065, min(contour_phase, 1.0 - contour_phase))) * smoothstep(0.05, 0.18, elev_land);
		// Fine cartographic hachure hatching on steeper mountain slopes
		float hachure = smoothstep(0.14, 0.34, slope) * (0.5 + 0.5 * sin((world_uv.x * 900.0 + world_uv.y * 520.0))) * 0.28;
		// Dark sepia ink coastline outline
		float coast_ink = smoothstep(0.24, 0.62, rv.b) * 0.72;
		vellum = mix(vellum, pol.rgb * 0.52 + vec3(0.28, 0.24, 0.18), 0.24);
		vec3 ink_col = vec3(0.17, 0.11, 0.06);
		vellum = mix(vellum, ink_col, clamp(contour_line * 0.36 + hachure + coast_ink * 0.55, 0.0, 0.78));
		vellum = mix(vellum, ink_col, smoothstep(0.25, 0.85, rv.g) * 0.86);
		vellum = mix(vellum, vec3(0.22, 0.30, 0.36), smoothstep(0.22, 0.65, rv.r) * 0.65);
		terrain_col = mix(terrain_col, vellum, parchment_blend);
	}

	// Alpine Rivers + Wet Darkened Cliff Chutes (3D semi-transparent cascade ribbons handle aerated waterfall foam)
	float river_m = smoothstep(0.24, 0.62, rv.r) * v_land;
	float river_bank = smoothstep(0.11, 0.27, rv.r) * (1.0 - river_m) * v_land;
	float waterfall_m = smoothstep(0.10, 0.26, slope) * river_m;

	float flow_valley = fbm(world_uv * vec2(260.0, 130.0) + vec2(TIME * 0.28, TIME * 0.22));
	// World-space vertical trickle (zero UV stretching on steep cliffs, no solid white painted bands)
	vec2 cliff_flow_uv = vec2((v_world_pos.x + v_world_pos.z) * 1.85, v_world_pos.y * 0.85 - TIME * 1.45);
	float rivulet = smoothstep(0.46, 0.78, fbm(cliff_flow_uv));

	vec3 valley_water = mix(vec3(0.045, 0.135, 0.195), vec3(0.14, 0.28, 0.35), flow_valley * 0.78);
	// Wet dark basalt rock beneath waterfalls with only faint damp mineral sheen
	vec3 wet_cliff = dark_basalt * 0.46;
	vec3 fall_rock = mix(wet_cliff, vec3(0.24, 0.33, 0.40), 0.26 + rivulet * 0.22);
	vec3 water_col = mix(valley_water, fall_rock, waterfall_m);
	// Wet dark river stones along shoreline
	terrain_col = mix(terrain_col, dark_basalt * 0.64, river_bank * 0.80);
	terrain_col = mix(terrain_col, water_col, river_m * mix(1.0, 0.78, waterfall_m));

	vec3 seabed = vec3(0.025, 0.055, 0.095);
	terrain_col = mix(seabed, terrain_col, smoothstep(0.15, 0.55, v_land));

	// True CC0 Poly Haven Normal Maps blended across Meadow, Granite Cliff (>38 deg) & Glacial Snow (Fixes #16, #18, #24, #25)
	if (use_pbr_normals) {
		vec3 n_grass_m = texture(tex_grass_nrm, tile_uv).rgb;
		vec3 n_rock_m = texture(tex_rock_nrm, tile_uv * 0.9).rgb;
		vec3 n_snow_m = texture(tex_snow_nrm, tile_uv * 0.75).rgb;
		vec3 n_blend = mix(n_grass_m, n_rock_m, clamp(cliff_mask + smoothstep(0.24, 0.48, elev_land) * 0.7, 0.0, 1.0));
		n_blend = mix(n_blend, n_snow_m, snow_mask * 0.85);
		NORMAL_MAP = n_blend;
		NORMAL_MAP_DEPTH = mix(1.05, 0.35, max(parchment_blend, river_m * (1.0 - waterfall_m * 0.5) * 0.75));
	}

	ALBEDO = terrain_col;
	float base_rough = mix(0.90, 0.65, snow_mask);
	ROUGHNESS = mix(base_rough, mix(0.12, 0.24, waterfall_m), river_m);
	METALLIC = mix(0.02, 0.24 * (1.0 - waterfall_m), river_m);
	SPECULAR = mix(0.45, 0.82, max(river_m, snow_mask * 0.45));
}
