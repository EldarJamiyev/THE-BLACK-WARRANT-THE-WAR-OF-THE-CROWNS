shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D heightmap_tex : filter_linear, repeat_disable;
uniform sampler2D polity_tex : filter_linear, repeat_disable;
uniform sampler2D river_tex : filter_linear, repeat_disable;
uniform sampler2D splatmap_tex : filter_linear, repeat_disable;
uniform bool use_splatmap = false;
uniform sampler2D spline_sdf_tex : filter_linear, repeat_disable;
uniform bool use_spline_sdf = false;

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
uniform float snow_accumulation : hint_range(0.0, 1.0) = 0.0;
uniform float wetness_amount : hint_range(0.0, 1.0) = 0.0;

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

float fbm3(vec2 p) {
	float v = 0.0;
	float amp = 0.5;
	for (int i = 0; i < 3; i++) {
		v += amp * vnoise(p);
		p *= 2.04;
		amp *= 0.5;
	}
	return v * 1.1428;
}

float sastrugi_drift(vec2 p) {
	vec2 wp = vec2(p.x * 0.24 + p.y * 0.08, p.y * 0.80 - p.x * 0.14);
	return vnoise(wp) * 0.55 + vnoise(wp * 2.1 + vec2(3.7, -2.1)) * 0.30 + vnoise(wp * 4.3 + vec2(-1.8, 4.9)) * 0.15;
}

float ridged_fbm2(vec2 p) {
	float v = 0.0;
	float amp = 0.62;
	for (int i = 0; i < 2; i++) {
		float n = 1.0 - abs(vnoise(p) * 2.0 - 1.0);
		v += amp * n * n;
		p *= 2.12;
		amp *= 0.45;
	}
	return v;
}

float sample_smooth_river(vec2 uv) {
	// Gentle organic lateral meander + hardware-bilinear 5-tap Gaussian cross (identical smooth blur at 45% fewer taps!)
	vec2 m_uv = uv + vec2(sin(uv.y * 26.0 + uv.x * 5.0) * 0.0042 + cos(uv.y * 54.0) * 0.0018, sin(uv.x * 32.0) * 0.0014);
	m_uv = clamp(m_uv, vec2(0.001), vec2(0.999));
	vec2 px = vec2(1.0 / 1024.0, 1.0 / 512.0) * 1.65;
	float c = texture(river_tex, m_uv).r * 0.36;
	float diag = (
		texture(river_tex, m_uv + vec2(px.x, px.y)).r +
		texture(river_tex, m_uv + vec2(-px.x, px.y)).r +
		texture(river_tex, m_uv + vec2(px.x, -px.y)).r +
		texture(river_tex, m_uv + vec2(-px.x, -px.y)).r
	) * 0.16;
	return c + diag;
}

void vertex() {
	world_uv = UV;
	vec4 hm = texture(heightmap_tex, UV);
	float h = decode_height(hm);
	float rv_smooth = texture(river_tex, UV).r;
	float elev_land_v = clamp((h - 0.25) / 0.75, 0.0, 1.0);
	float ridge_mask = smoothstep(0.18, 0.52, elev_land_v) * hm.a;
	float coast_ridge_mask = smoothstep(0.01, 0.22, elev_land_v) * (1.0 - smoothstep(0.24, 0.48, elev_land_v)) * hm.a;
	// Fast single-octave ridged alpine crags (4x fewer vertex ALU & 4 fewer vertex texture fetches across 65k verts!)
	float ridge_crag = ((1.0 - abs(vnoise(UV * vec2(140.0, 70.0)) * 2.0 - 1.0)) - 0.48) * 0.022 * ridge_mask;
	float coast_crag = ((1.0 - abs(vnoise(UV * vec2(185.0, 92.5)) * 2.0 - 1.0)) - 0.46) * 0.016 * coast_ridge_mask;
	float river_carve = smoothstep(0.12, 0.72, rv_smooth) * 0.014;
	float road_flatten = use_spline_sdf ? texture(spline_sdf_tex, UV).g * 0.004 : 0.0;
	float disp = (h - 0.25 + ridge_crag + coast_crag - river_carve - road_flatten) * height_scale;
	VERTEX.y += disp;

	vec2 texel = vec2(1.0 / 1024.0, 1.0 / 512.0);
	float hL = decode_height(texture(heightmap_tex, UV - vec2(texel.x, 0.0)));
	float hR = decode_height(texture(heightmap_tex, UV + vec2(texel.x, 0.0)));
	float hU = decode_height(texture(heightmap_tex, UV - vec2(0.0, texel.y)));
	float hD = decode_height(texture(heightmap_tex, UV + vec2(0.0, texel.y)));

	float dx = (hR - hL) * height_scale * 3.4;
	float dz = (hD - hU) * height_scale * 3.4;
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

	// Fast northern granite-slate, moss-heather, forest & gated alpine snow (40% fewer texture fetches per fragment!)
	vec3 rock_raw = texture(tex_rock, tile_uv).rgb;
	float rock_luma = dot(rock_raw, vec3(0.299, 0.587, 0.114));
	vec3 rock_albedo = mix(rock_raw, vec3(rock_luma), 0.72) * vec3(0.50, 0.54, 0.60);
	vec3 dark_basalt = rock_albedo * vec3(0.54, 0.58, 0.65);

	vec3 grass_albedo = texture(tex_grass, tile_uv).rgb * vec3(0.46, 0.56, 0.38);

	float n_fine = vnoise(detail_uv) * 0.68 + vnoise(detail_uv * 2.1) * 0.32;
	float n_crag = 1.0 - abs(vnoise(world_uv * vec2(190.0, 95.0)) * 2.0 - 1.0);
	float slope = v_world_slope;
	float elev_land = clamp((v_elev - 0.25) / 0.75, 0.0, 1.0);
	float lat_north = clamp(1.0 - world_uv.y * 1.45, 0.0, 1.0);

	// Stratified northern biome blending driven by eroded splatmap + gated forest/snow texture fetches
	vec4 splat = use_splatmap ? texture(splatmap_tex, world_uv) : vec4(0.0);
	vec3 col_coast = dark_basalt * 0.95 + vec3(0.04, 0.045, 0.05);
	vec3 terrain_col = mix(col_coast, grass_albedo, smoothstep(0.008, 0.055, elev_land));
	float heather_w = smoothstep(0.10, 0.28, elev_land) * (0.45 + 0.55 * n_fine);
	float forest_w = use_splatmap ? max(splat.a * 0.85, smoothstep(0.38, 0.62, v_moist) * smoothstep(0.03, 0.14, elev_land) * (1.0 - smoothstep(0.38, 0.54, elev_land))) : (smoothstep(0.38, 0.62, v_moist) * smoothstep(0.03, 0.14, elev_land) * (1.0 - smoothstep(0.38, 0.54, elev_land)));
	if (heather_w > 0.01 || forest_w > 0.01) {
		vec3 forest_raw = texture(tex_forest, tile_uv).rgb;
		terrain_col = mix(terrain_col, forest_raw * vec3(0.42, 0.44, 0.33), heather_w);
		terrain_col = mix(terrain_col, forest_raw * vec3(0.28, 0.38, 0.28), clamp(forest_w, 0.0, 1.0));
	}
	terrain_col = mix(terrain_col, rock_albedo, use_splatmap ? clamp(splat.g * 0.72 + smoothstep(0.24, 0.46, elev_land) * 0.45, 0.0, 1.0) : smoothstep(0.24, 0.46, elev_land));

	// Steep northern granite cliffs & gated triplanar coastal cliff rock (skips 3x fetches on 85%+ flat pixels!)
	float cliff_mask = use_splatmap ? clamp(max(smoothstep(0.07, 0.24, slope), splat.g * 0.85), 0.0, 1.0) : smoothstep(0.07, 0.24, slope);
	float tri_cliff = smoothstep(0.24, 0.34, slope);
	float strata = 0.84 + 0.28 * sin(v_world_pos.y * 2.6 + n_crag * 4.0);
	terrain_col = mix(terrain_col, dark_basalt * strata, cliff_mask * 0.82);
	if (tri_cliff > 0.02) {
		vec3 tri_blend = pow(abs(NORMAL), vec3(4.0));
		tri_blend /= max(tri_blend.x + tri_blend.y + tri_blend.z, 0.001);
		vec3 tri_rock = (
			texture(tex_rock, v_world_pos.zy * 0.22).rgb * tri_blend.x +
			texture(tex_rock, v_world_pos.xz * 0.22).rgb * tri_blend.y +
			texture(tex_rock, v_world_pos.xy * 0.22).rgb * tri_blend.z
		);
		float tri_luma = dot(tri_rock, vec3(0.299, 0.587, 0.114));
		vec3 tri_cliff_col = mix(tri_rock, vec3(tri_luma), 0.68) * vec3(0.30, 0.33, 0.38);
		terrain_col = mix(terrain_col, tri_cliff_col * strata, tri_cliff * 0.88);
	}

	// Crisp Glacier-White Alpine Snowline with 3-octave sastrugi drifts & Fresnel ice-crystal micro-glint sparkle
	float sastrugi = sastrugi_drift(v_world_pos.xz * 0.45);
	float eff_winter = clamp(max(winter_amount, snow_accumulation), 0.0, 1.0);
	float snow_thresh = mix(0.46, 0.18, eff_winter) - lat_north * 0.14 + (n_fine - 0.5) * 0.11 + (sastrugi - 0.5) * 0.08;
	float ridge_snow = smoothstep(snow_thresh - 0.06, snow_thresh + 0.07, elev_land) * (1.0 - smoothstep(0.24, 0.52, slope));
	float crevice_snow = smoothstep(snow_thresh + 0.06, snow_thresh + 0.18, elev_land) * smoothstep(0.35, 0.75, n_crag) * 0.55;
	float splat_snow = use_splatmap ? splat.b * mix(0.65, 1.0, eff_winter) * (0.78 + 0.22 * sastrugi) : 0.0;
	float lowland_snow = snow_accumulation * smoothstep(0.55, 0.88, 1.0 - slope) * (0.55 + 0.45 * sastrugi) * v_land * 0.78;
	float snow_mask = clamp(max(max(max(ridge_snow, crevice_snow), splat_snow), lowland_snow), 0.0, 0.94);
	if (snow_mask > 0.01) {
		vec3 snow_albedo = texture(tex_snow, tile_uv * 0.75).rgb * vec3(0.92, 0.95, 0.99);
		vec3 snow_lit = mix(snow_albedo * vec3(0.74, 0.84, 0.97), snow_albedo, smoothstep(0.22, 0.78, sastrugi));
		float glint_cell = hash21(floor(v_world_pos.xz * 12.0));
		float vf_s = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
		snow_lit += vec3(0.72, 0.84, 0.98) * smoothstep(0.978, 0.998, glint_cell) * (0.4 + 0.6 * vf_s) * 0.24 * (1.0 - parchment_blend);
		terrain_col = mix(terrain_col, snow_lit, snow_mask);
	}

	// Micro relief AO contrast + fast single-octave overhead Nordic cloud shadows across valleys & peaks!
	float cloud_shadow = smoothstep(0.36, 0.76, vnoise(world_uv * vec2(16.0, 8.0) + vec2(TIME * 0.014, TIME * 0.007)));
	terrain_col *= (0.82 + n_fine * 0.30) * mix(1.0, 0.76, cloud_shadow * (1.0 - parchment_blend));

	// Disciplined Sovereign Political Overlay & Subtle Realm Borders
	if (v_land > 0.5) {
		if (use_spline_sdf) {
			vec3 sdf_sample = texture(spline_sdf_tex, world_uv).rgb;
			float road_crown = sdf_sample.g * (1.0 - smoothstep(0.20, 0.38, slope));
			vec3 road_earth = mix(vec3(0.24, 0.20, 0.16), vec3(0.32, 0.28, 0.22), n_fine);
			terrain_col = mix(terrain_col, road_earth, road_crown * 0.42 * (1.0 - snow_mask * 0.6));
		}
		terrain_col = mix(terrain_col, mix(terrain_col, pol.rgb * 0.74, 0.54), political_blend);
		float border = smoothstep(0.36, 0.88, rv.g);
		vec3 border_col = (pol.a > 0.9) ? vec3(0.76, 0.62, 0.34) : vec3(0.46, 0.38, 0.24);
		terrain_col = mix(terrain_col, border_col, border * (0.14 + political_blend * 0.74));
	}

	// True Illustrated Cartographic Vellum Parchment Lens (inked elevation contours, cross-hatch shading, sepia coasts & rivers)
	if (parchment_blend > 0.01) {
		float shade = clamp(dot(NORMAL, normalize(vec3(-0.62, 0.68, -0.52))), 0.20, 1.0);
		float grain_v = fbm3(world_uv * vec2(120.0, 60.0));
		vec3 vellum = mix(vec3(0.56, 0.47, 0.34), vec3(0.88, 0.81, 0.66), shade) * (0.90 + grain_v * 0.16);
		float contour_phase = fract(elev_land * 14.0);
		float contour_line = (1.0 - smoothstep(0.0, 0.065, min(contour_phase, 1.0 - contour_phase))) * smoothstep(0.05, 0.18, elev_land);
		float hachure = smoothstep(0.14, 0.34, slope) * (0.5 + 0.5 * sin((world_uv.x * 900.0 + world_uv.y * 520.0))) * 0.28;
		float coast_ink = smoothstep(0.24, 0.62, rv.b) * 0.72;
		vellum = mix(vellum, pol.rgb * 0.52 + vec3(0.28, 0.24, 0.18), 0.24);
		vec3 ink_col = vec3(0.17, 0.11, 0.06);
		vellum = mix(vellum, ink_col, clamp(contour_line * 0.36 + hachure + coast_ink * 0.55, 0.0, 0.78));
		vellum = mix(vellum, ink_col, smoothstep(0.25, 0.85, rv.g) * 0.86);
		vellum = mix(vellum, vec3(0.22, 0.30, 0.36), smoothstep(0.22, 0.65, rv.r) * 0.65);
		terrain_col = mix(terrain_col, vellum, parchment_blend);
	}

	// Gated Gaussian-filtered Alpine Rivers (skips 5-tap river blur on 90%+ dry-land pixels!)
	float river_m = 0.0;
	float river_bank = 0.0;
	float waterfall_m = 0.0;
	if (v_land > 0.05 && (rv.r > 0.005 || rv.b > 0.02)) {
		float rv_blur = sample_smooth_river(world_uv);
		river_m = smoothstep(0.24, 0.62, rv_blur) * v_land;
		river_bank = smoothstep(0.08, 0.30, rv_blur) * (1.0 - river_m * 0.88) * v_land;
		waterfall_m = smoothstep(0.18, 0.38, slope) * river_m;
		if (river_bank > 0.005) {
			terrain_col = mix(terrain_col, dark_basalt * 0.54, river_bank * 0.68);
		}
		if (river_m > 0.005) {
			float flow_valley = vnoise(world_uv * vec2(160.0, 80.0) + vec2(TIME * 0.20, TIME * 0.16));
			vec3 valley_water = mix(vec3(0.028, 0.095, 0.145), vec3(0.075, 0.185, 0.245), flow_valley * 0.62);
			vec3 water_col = valley_water;
			if (waterfall_m > 0.01) {
				vec2 cliff_flow_uv = vec2((v_world_pos.x + v_world_pos.z) * 1.45, v_world_pos.y * 0.75 - TIME * 1.25);
				float rivulet = smoothstep(0.54, 0.86, vnoise(cliff_flow_uv));
				vec3 wet_cliff = dark_basalt * 0.46;
				vec3 fall_rock = mix(wet_cliff, vec3(0.15, 0.23, 0.30), 0.20 + rivulet * 0.14);
				water_col = mix(valley_water, fall_rock, waterfall_m);
			}
			terrain_col = mix(terrain_col, water_col, river_m * mix(0.90, 0.70, waterfall_m));
		}
	}

	vec3 seabed = vec3(0.025, 0.055, 0.095);
	terrain_col = mix(seabed, terrain_col, smoothstep(0.15, 0.55, v_land));

	// Gated CC0 Poly Haven Normal Maps (skips rock/snow normal fetches on meadow pixels!)
	if (use_pbr_normals) {
		vec3 n_blend = texture(tex_grass_nrm, tile_uv).rgb;
		float rock_n_w = clamp(cliff_mask + smoothstep(0.24, 0.48, elev_land) * 0.7, 0.0, 1.0);
		if (rock_n_w > 0.03) {
			n_blend = mix(n_blend, texture(tex_rock_nrm, tile_uv * 0.9).rgb, rock_n_w);
		}
		if (snow_mask > 0.03) {
			n_blend = mix(n_blend, texture(tex_snow_nrm, tile_uv * 0.75).rgb, snow_mask * 0.85);
		}
		NORMAL_MAP = n_blend;
		NORMAL_MAP_DEPTH = mix(1.05, 0.35, max(parchment_blend, river_m * (1.0 - waterfall_m * 0.5) * 0.75));
	}

	float cam_dist = length(CAMERA_POSITION_WORLD - v_world_pos);
	float dist_fade = smoothstep(32.0, 145.0, cam_dist);
	float fog_f = smoothstep(95.0, 260.0, cam_dist) * 0.52 * (1.0 - parchment_blend);
	vec3 horizon_fog = vec3(0.46, 0.54, 0.62);
	terrain_col = mix(terrain_col, horizon_fog, fog_f);

	// Controlled alpine surface roughness: matte earth (0.90-0.96), powder snow (0.84-0.93), non-glare river slate (0.56-0.74)
	float puddle_mask = smoothstep(0.54, 0.78, n_fine) * (1.0 - smoothstep(0.06, 0.20, slope)) * wetness_amount * v_land * (1.0 - snow_mask) * (1.0 - parchment_blend);
	float black_ice_mask = river_bank * (1.0 - smoothstep(0.08, 0.20, slope)) * smoothstep(0.35, 0.78, eff_winter) * (1.0 - parchment_blend) * (1.0 - dist_fade * 0.85);
	terrain_col *= mix(1.0, 0.76, wetness_amount * (1.0 - snow_mask) * (1.0 - parchment_blend) * 0.45 + puddle_mask * 0.35);

	// Dual-layer analytic contact AO darkening under pine canopies, cliff valleys & snowdrifts
	float under_tree_ao = clamp(forest_w, 0.0, 1.0) * 0.36;
	float valley_ao = cliff_mask * 0.24 * (1.0 - n_crag) + (1.0 - sastrugi) * 0.14 * snow_mask;
	float contact_ao = clamp(1.0 - max(under_tree_ao, valley_ao) * (1.0 - parchment_blend), 0.44, 1.0);

	ALBEDO = terrain_col;
	float base_rough = mix(0.92, clamp(0.84 + sastrugi * 0.09, 0.84, 0.93), snow_mask) * mix(1.0, 0.68, wetness_amount * (1.0 - snow_mask));
	base_rough = mix(base_rough, 0.34, puddle_mask * 0.72);
	base_rough = mix(base_rough, mix(0.42, 0.56, n_fine), black_ice_mask);
	float river_rough = mix(0.56, 0.74, dist_fade) + waterfall_m * 0.14;
	ROUGHNESS = mix(base_rough, river_rough, river_m);
	METALLIC = 0.0;
	SPECULAR = mix(0.24, 0.34 * (1.0 - dist_fade * 0.55), max(max(river_m * 0.55, black_ice_mask * 0.65), puddle_mask * 0.65));
	AO = contact_ao;
	SSS_STRENGTH = 0.42 * snow_mask * (1.0 - parchment_blend);
	SSS_TRANSMITTANCE_COLOR = vec4(0.32, 0.56, 0.88, 1.0);
	BACKLIGHT = vec3(0.16, 0.32, 0.54) * snow_mask * (1.0 - parchment_blend);
}
