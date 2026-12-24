shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D heightmap_tex : filter_linear, repeat_disable;
uniform sampler2D polity_tex : filter_linear, repeat_disable;
uniform sampler2D river_tex : filter_linear, repeat_disable;

uniform float height_scale = 20.0;
uniform float political_blend : hint_range(0.0, 1.0) = 0.28;
uniform float parchment_blend : hint_range(0.0, 1.0) = 0.0;
uniform float winter_amount : hint_range(0.0, 1.0) = 0.30;

varying vec2 world_uv;
varying float v_elev;
varying float v_moist;
varying float v_land;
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
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
	float v = 0.0;
	float amp = 0.5;
	for (int i = 0; i < 4; i++) {
		v += amp * vnoise(p);
		p *= 2.07;
		amp *= 0.5;
	}
	return v;
}

void vertex() {
	world_uv = UV;
	vec4 hm = texture(heightmap_tex, UV);
	float h = decode_height(hm);
	vec4 rv = texture(river_tex, UV);
	float river_carve = rv.r * 0.018;
	float disp = (h - 0.25 - river_carve) * height_scale;
	VERTEX.y += disp;

	// Analytical central-difference normal from 16-bit heightmap
	vec2 texel = vec2(1.0 / 1024.0, 1.0 / 512.0);
	float hL = decode_height(texture(heightmap_tex, UV - vec2(texel.x, 0.0))) - texture(river_tex, UV - vec2(texel.x, 0.0)).r * 0.018;
	float hR = decode_height(texture(heightmap_tex, UV + vec2(texel.x, 0.0))) - texture(river_tex, UV + vec2(texel.x, 0.0)).r * 0.018;
	float hU = decode_height(texture(heightmap_tex, UV - vec2(0.0, texel.y))) - texture(river_tex, UV - vec2(0.0, texel.y)).r * 0.018;
	float hD = decode_height(texture(heightmap_tex, UV + vec2(0.0, texel.y))) - texture(river_tex, UV + vec2(0.0, texel.y)).r * 0.018;

	float dx = (hR - hL) * height_scale * 2.2;
	float dz = (hD - hU) * height_scale * 2.2;
	NORMAL = normalize(vec3(-dx, 1.0, -dz));

	v_elev = h;
	v_moist = hm.b;
	v_land = hm.a;
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec4 pol = texture(polity_tex, world_uv);
	vec4 rv = texture(river_tex, world_uv);
	float n_fine = fbm(world_uv * vec2(260.0, 130.0));
	float n_micro = vnoise(world_uv * vec2(780.0, 390.0));

	// Slope factor from interpolated normal
	float slope = clamp(1.0 - NORMAL.y, 0.0, 1.0);
	float elev_land = clamp((v_elev - 0.25) / 0.75, 0.0, 1.0);
	float lat_north = clamp(1.0 - world_uv.y * 1.35, 0.0, 1.0);

	// Grounded Northern Medieval Biome Palette (matched to atlas-l3-blackthorne-relief.jpg)
	vec3 col_coast = vec3(0.32, 0.29, 0.24);
	vec3 col_plain = mix(vec3(0.24, 0.28, 0.19), vec3(0.35, 0.31, 0.21), 1.0 - v_moist);
	vec3 col_forest = vec3(0.11, 0.17, 0.12);
	vec3 col_highland = vec3(0.24, 0.23, 0.21);
	vec3 col_basalt = vec3(0.16, 0.17, 0.19);
	vec3 col_snow = vec3(0.84, 0.88, 0.93);

	vec3 terrain_col = mix(col_coast, col_plain, smoothstep(0.01, 0.07, elev_land));
	terrain_col = mix(terrain_col, col_forest, smoothstep(0.45, 0.68, v_moist) * smoothstep(0.04, 0.15, elev_land) * (1.0 - smoothstep(0.42, 0.56, elev_land)));
	terrain_col = mix(terrain_col, col_highland, smoothstep(0.30, 0.50, elev_land));
	terrain_col = mix(terrain_col, col_basalt, smoothstep(0.14, 0.42, slope));

	// Dynamic Snowline + Northern Winter Blackfrost Crawl
	float snow_thresh = mix(0.68, 0.24, winter_amount) - lat_north * 0.22 + (n_fine - 0.5) * 0.12;
	float snow_mask = smoothstep(snow_thresh - 0.06, snow_thresh + 0.08, elev_land) * (1.0 - smoothstep(0.38, 0.68, slope));
	terrain_col = mix(terrain_col, col_snow, clamp(snow_mask, 0.0, 0.94));

	// Fine stone/soil grain modulation
	terrain_col *= (0.86 + n_fine * 0.22 + (n_micro - 0.5) * 0.08);

	// Subtle CK3 Political Realm Overlay & Crisp Engraved Borders
	if (v_land > 0.5) {
		terrain_col = mix(terrain_col, mix(terrain_col, pol.rgb, 0.62), political_blend);
		float border = smoothstep(0.25, 0.85, rv.g);
		vec3 border_col = (pol.a > 0.9) ? vec3(0.92, 0.77, 0.44) : vec3(0.68, 0.55, 0.32);
		terrain_col = mix(terrain_col, border_col, border * (0.45 + political_blend * 0.45));
	}

	// Illuminated Parchment Atlas Lens mode
	if (parchment_blend > 0.01) {
		float shade = clamp(dot(NORMAL, normalize(vec3(-0.6, 0.72, -0.55))), 0.2, 1.0);
		vec3 vellum = mix(vec3(0.64, 0.55, 0.40), vec3(0.91, 0.85, 0.72), shade) * (0.92 + n_fine * 0.14);
		vellum = mix(vellum, pol.rgb * 0.75 + vec3(0.22), 0.22);
		vellum = mix(vellum, vec3(0.20, 0.14, 0.09), smoothstep(0.25, 0.85, rv.g) * 0.85);
		terrain_col = mix(terrain_col, vellum, parchment_blend);
	}

	// Glacial Rivers carved into valleys with animated shimmer
	float river_m = smoothstep(0.22, 0.65, rv.r) * v_land;
	float flow = vnoise(world_uv * vec2(180.0, 90.0) + vec2(TIME * 0.28, TIME * 0.16));
	vec3 river_col = mix(vec3(0.11, 0.24, 0.31), vec3(0.42, 0.60, 0.68), flow * 0.55);
	terrain_col = mix(terrain_col, river_col, river_m);

	// Underwater dark seabed below ocean plane
	vec3 seabed = vec3(0.04, 0.08, 0.12);
	terrain_col = mix(seabed, terrain_col, smoothstep(0.15, 0.55, v_land));

	ALBEDO = terrain_col;
	ROUGHNESS = mix(0.88, 0.18, river_m);
	METALLIC = mix(0.02, 0.14, river_m);
}
