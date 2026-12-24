shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D heightmap_tex : filter_linear, repeat_disable;
uniform sampler2D polity_tex : filter_linear, repeat_disable;
uniform sampler2D river_tex : filter_linear, repeat_disable;

uniform sampler2D tex_rock : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_grass : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_forest : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_snow : source_color, filter_linear_mipmap, repeat_enable;

uniform float height_scale = 20.0;
uniform float political_blend : hint_range(0.0, 1.0) = 0.22;
uniform float parchment_blend : hint_range(0.0, 1.0) = 0.0;
uniform float winter_amount : hint_range(0.0, 1.0) = 0.28;

varying vec2 world_uv;
varying float v_elev;
varying float v_moist;
varying float v_land;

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
	float elev_land_v = clamp((h - 0.25) / 0.75, 0.0, 1.0);
	float ridge_crag = (fbm(UV * vec2(140.0, 70.0)) - 0.45) * 0.036 * smoothstep(0.16, 0.52, elev_land_v) * hm.a;
	float river_carve = rv.r * 0.026;
	float disp = (h - 0.25 + ridge_crag - river_carve) * height_scale;
	VERTEX.y += disp;

	vec2 texel = vec2(1.0 / 1024.0, 1.0 / 512.0);
	float hL = decode_height(texture(heightmap_tex, UV - vec2(texel.x, 0.0))) - texture(river_tex, UV - vec2(texel.x, 0.0)).r * 0.026;
	float hR = decode_height(texture(heightmap_tex, UV + vec2(texel.x, 0.0))) - texture(river_tex, UV + vec2(texel.x, 0.0)).r * 0.026;
	float hU = decode_height(texture(heightmap_tex, UV - vec2(0.0, texel.y))) - texture(river_tex, UV - vec2(0.0, texel.y)).r * 0.026;
	float hD = decode_height(texture(heightmap_tex, UV + vec2(0.0, texel.y))) - texture(river_tex, UV + vec2(0.0, texel.y)).r * 0.026;

	float crag_dx = (fbm((UV + vec2(texel.x, 0.0)) * vec2(140.0, 70.0)) - fbm((UV - vec2(texel.x, 0.0)) * vec2(140.0, 70.0))) * 0.045 * smoothstep(0.16, 0.52, elev_land_v);
	float crag_dz = (fbm((UV + vec2(0.0, texel.y)) * vec2(140.0, 70.0)) - fbm((UV - vec2(0.0, texel.y)) * vec2(140.0, 70.0))) * 0.045 * smoothstep(0.16, 0.52, elev_land_v);

	float dx = (hR - hL + crag_dx) * height_scale * 3.0;
	float dz = (hD - hU + crag_dz) * height_scale * 3.0;
	NORMAL = normalize(vec3(-dx, 1.0, -dz));

	v_elev = h;
	v_moist = hm.b;
	v_land = hm.a;
}

void fragment() {
	vec4 pol = texture(polity_tex, world_uv);
	vec4 rv = texture(river_tex, world_uv);
	vec2 tile_uv = world_uv * vec2(72.0, 36.0);
	vec2 detail_uv = world_uv * vec2(220.0, 110.0);

	// Real 4K Poly Haven PBR Photogrammetry Albedo Sampling
	vec3 rock_albedo = texture(tex_rock, tile_uv).rgb * vec3(0.52, 0.54, 0.58);
	vec3 grass_albedo = texture(tex_grass, tile_uv).rgb * vec3(0.68, 0.74, 0.56);
	vec3 forest_albedo = texture(tex_forest, tile_uv).rgb * vec3(0.44, 0.54, 0.42);
	vec3 snow_albedo = texture(tex_snow, tile_uv * 0.7).rgb * vec3(0.76, 0.81, 0.88);
	float n_fine = fbm(detail_uv);

	float slope = clamp(1.0 - NORMAL.y, 0.0, 1.0);
	float elev_land = clamp((v_elev - 0.25) / 0.75, 0.0, 1.0);
	float lat_north = clamp(1.0 - world_uv.y * 1.6, 0.0, 1.0);

	// Blend Meadow -> Deep Pine Forest -> Dark Basalt Cliffs -> Snow-Capped Alpine Peaks
	vec3 col_coast = rock_albedo * 0.85 + vec3(0.06, 0.05, 0.03);
	vec3 terrain_col = mix(col_coast, grass_albedo, smoothstep(0.01, 0.07, elev_land));
	terrain_col = mix(terrain_col, forest_albedo, smoothstep(0.42, 0.65, v_moist) * smoothstep(0.04, 0.14, elev_land) * (1.0 - smoothstep(0.42, 0.58, elev_land)));
	terrain_col = mix(terrain_col, rock_albedo * 0.78, smoothstep(0.26, 0.48, elev_land));
	// Steep ridges show dramatic dark northern basalt crags
	terrain_col = mix(terrain_col, rock_albedo * 0.55, smoothstep(0.08, 0.30, slope));

	// Disciplined Alpine Snowline (peaks & sheltered ridges only — never washes out valleys!)
	float snow_thresh = mix(0.62, 0.30, winter_amount) - lat_north * 0.14 + (n_fine - 0.5) * 0.14;
	float snow_mask = smoothstep(snow_thresh - 0.05, snow_thresh + 0.09, elev_land) * (1.0 - smoothstep(0.22, 0.48, slope));
	terrain_col = mix(terrain_col, snow_albedo, clamp(snow_mask, 0.0, 0.88));

	// Micro relief variation
	terrain_col *= (0.85 + n_fine * 0.26);

	// Subtle CK3 Political Realm Overlay & Crisp Engraved Borders
	if (v_land > 0.5) {
		terrain_col = mix(terrain_col, mix(terrain_col, pol.rgb * 0.72, 0.52), political_blend);
		float border = smoothstep(0.28, 0.85, rv.g);
		vec3 border_col = (pol.a > 0.9) ? vec3(0.86, 0.69, 0.34) : vec3(0.58, 0.46, 0.26);
		terrain_col = mix(terrain_col, border_col, border * (0.48 + political_blend * 0.42));
	}

	// Illuminated Parchment Atlas Lens mode
	if (parchment_blend > 0.01) {
		float shade = clamp(dot(NORMAL, normalize(vec3(-0.62, 0.68, -0.52))), 0.18, 1.0);
		vec3 vellum = mix(vec3(0.48, 0.40, 0.28), vec3(0.86, 0.79, 0.64), shade) * (0.88 + n_fine * 0.20);
		vellum = mix(vellum, pol.rgb * 0.65 + vec3(0.20), 0.22);
		vellum = mix(vellum, vec3(0.18, 0.12, 0.07), smoothstep(0.25, 0.85, rv.g) * 0.88);
		terrain_col = mix(terrain_col, vellum, parchment_blend);
	}

	// Glacial Rivers carved deep into valleys with white bank shingle & slate water
	float river_m = smoothstep(0.22, 0.62, rv.r) * v_land;
	float river_bank = smoothstep(0.10, 0.25, rv.r) * (1.0 - river_m) * v_land;
	float flow = vnoise(world_uv * vec2(220.0, 110.0) + vec2(TIME * 0.32, TIME * 0.18));
	vec3 river_col = mix(vec3(0.08, 0.19, 0.25), vec3(0.32, 0.48, 0.56), flow * 0.58);
	terrain_col = mix(terrain_col, rock_albedo * 1.12, river_bank * 0.65);
	terrain_col = mix(terrain_col, river_col, river_m);

	vec3 seabed = vec3(0.03, 0.06, 0.10);
	terrain_col = mix(seabed, terrain_col, smoothstep(0.15, 0.55, v_land));

	ALBEDO = terrain_col;
	ROUGHNESS = mix(0.90, 0.16, river_m);
	METALLIC = mix(0.03, 0.18, river_m);
}
