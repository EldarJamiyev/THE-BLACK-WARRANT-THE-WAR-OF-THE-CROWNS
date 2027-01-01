shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D grass_alb : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D grass_nrm : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D grass_rgh : filter_linear_mipmap, repeat_enable;
uniform sampler2D mud_alb : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D mud_nrm : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D mud_rgh : filter_linear_mipmap, repeat_enable;
uniform sampler2D cobble_alb : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D cobble_nrm : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D rock_alb : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D rock_nrm : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D snow_alb : source_color, filter_linear_mipmap, repeat_enable;
uniform float snow_accumulation : hint_range(0.0, 1.0) = 0.0;
uniform float wetness_amount : hint_range(0.0, 1.0) = 0.0;

varying vec3 v_wpos;
varying float v_slope;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

float sastrugi_drift(vec2 p) {
	vec2 wind_p = vec2(p.x * 0.22 + p.y * 0.06, p.y * 0.78 - p.x * 0.14);
	return vnoise(wind_p) * 0.55 + vnoise(wind_p * 2.15 + vec2(4.2, -1.7)) * 0.30 + vnoise(wind_p * 4.4 + vec2(-2.3, 5.1)) * 0.15;
}

void vertex() {
	v_wpos = VERTEX;
	v_slope = clamp(1.0 - NORMAL.y, 0.0, 1.0);
}

void fragment() {
	vec2 uv = v_wpos.xz * 0.16;
	float macro = vnoise(v_wpos.xz * 0.085);
	float detail = vnoise(v_wpos.xz * 0.34);
	float sastrugi = sastrugi_drift(v_wpos.xz);

	float river_c = sin(v_wpos.x * 0.045) * 2.2;
	float dist_r = abs(v_wpos.z - river_c);
	float wet_bank = 1.0 - smoothstep(4.2, 9.2, dist_r);
	float road_m = (1.0 - smoothstep(1.9, 3.8, abs(v_wpos.x))) * smoothstep(5.4, 8.2, dist_r);
	float cliff_m = smoothstep(0.18, 0.42, v_slope);
	float snow_m = clamp(max(smoothstep(3.8, 7.8, v_wpos.y + (macro - 0.5) * 1.4 + (sastrugi - 0.5) * 0.8), snow_accumulation * smoothstep(0.45, 0.85, 1.0 - v_slope) * (0.62 + 0.38 * sastrugi)), 0.0, 0.94);

	// Dual pressed wagon-wheel ruts & central hoof-trail dimples along Greybridge road corridors
	float rut_l = exp(-pow((v_wpos.x + 0.82) * 3.8, 2.0));
	float rut_r = exp(-pow((v_wpos.x - 0.82) * 3.8, 2.0));
	float ruts = clamp((rut_l + rut_r) * road_m, 0.0, 1.0);
	float hoof_dimple = exp(-pow(v_wpos.x * 2.6, 2.0)) * smoothstep(0.58, 0.84, vnoise(vec2(v_wpos.x * 1.8, v_wpos.z * 2.2))) * road_m;
	vec2 rut_nrm_off = vec2(((v_wpos.x + 0.82) * rut_l + (v_wpos.x - 0.82) * rut_r) * road_m * 0.44, (hoof_dimple - 0.5) * 0.14);

	vec3 c_grass = texture(grass_alb, uv).rgb * mix(vec3(0.42, 0.49, 0.34), vec3(0.32, 0.38, 0.25), macro);
	vec3 c_mud = texture(mud_alb, uv * 1.2).rgb * vec3(0.46, 0.42, 0.36);
	vec3 c_cobble = texture(cobble_alb, uv * 1.8).rgb * vec3(0.56, 0.54, 0.50);
	vec3 c_rock = texture(rock_alb, uv * 0.85).rgb * vec3(0.44, 0.47, 0.52);
	vec3 c_snow = texture(snow_alb, uv * 0.7).rgb * mix(vec3(0.68, 0.80, 0.94), vec3(0.84, 0.91, 0.99), smoothstep(0.22, 0.78, sastrugi));

	vec3 n_grass = texture(grass_nrm, uv).rgb;
	vec3 n_mud = texture(mud_nrm, uv * 1.2).rgb;
	vec3 n_cobble = texture(cobble_nrm, uv * 1.8).rgb;
	vec3 n_rock = texture(rock_nrm, uv * 0.85).rgb;

	vec3 col = mix(c_grass, c_mud, clamp(wet_bank * 0.92 + smoothstep(0.62, 0.86, detail) * 0.28, 0.0, 1.0));
	vec3 nrm = mix(n_grass, n_mud, wet_bank);
	col = mix(col, c_cobble, road_m * 0.86);
	nrm = mix(nrm, n_cobble, road_m * 0.86);
	col = mix(col, c_rock, cliff_m * 0.90);
	nrm = mix(nrm, n_rock, cliff_m * 0.90);
	col = mix(col, c_snow, snow_m * 0.82);
	nrm.xy = clamp(nrm.xy + rut_nrm_off + vec2(sastrugi - 0.5) * 0.14 * snow_m, vec2(0.05), vec2(0.95));

	// Fresnel ice-crystal micro-glint sparkle on sunlit snowdrifts
	float glint_cell = hash21(floor(v_wpos.xz * 18.0));
	float view_fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	float sparkle = smoothstep(0.972, 0.998, glint_cell) * (0.45 + 0.55 * view_fres) * snow_m;
	col += vec3(0.75, 0.86, 1.0) * sparkle * 0.55;

	// High-contrast roughness: black-ice banks/glazed ruts (0.06-0.12) vs powder snow (0.78-0.90) vs matte mud/oak (0.85-0.96)
	float wet_edge = 1.0 - smoothstep(4.0, 7.6, dist_r);
	float ice_mask = clamp((wet_edge * smoothstep(0.25, 0.70, snow_accumulation) + ruts * 0.45 * snow_accumulation) * smoothstep(0.35, 0.75, macro), 0.0, 1.0);
	float rain_puddle = smoothstep(0.56, 0.80, detail) * (1.0 - smoothstep(0.08, 0.22, v_slope)) * wetness_amount * (1.0 - snow_m);
	col *= mix(1.0, 0.54, wet_edge) * mix(1.0, 0.82, wetness_amount * (1.0 - snow_m) * 0.45 + rain_puddle * 0.30);

	float r_base = mix(texture(grass_rgh, uv).r, texture(mud_rgh, uv * 1.2).r, wet_bank);
	float dry_r = clamp(0.84 + r_base * 0.12, 0.82, 0.96) * mix(1.0, 0.62, wetness_amount * (1.0 - snow_m));
	dry_r = mix(dry_r, clamp(0.78 + sastrugi * 0.12, 0.78, 0.90), snow_m);
	dry_r = mix(dry_r, 0.16, rain_puddle * 0.80);
	float final_r = mix(mix(dry_r, 0.18, wet_edge * (1.0 - ice_mask)), mix(0.06, 0.12, detail), ice_mask);

	// Dual-layer analytic contact AO (rut cavities, hoof dimples, cliff bases)
	float cavity_ao = 1.0 - clamp(ruts * 0.46 + hoof_dimple * 0.32 + cliff_m * 0.22 * (1.0 - detail) + (1.0 - sastrugi) * 0.16 * snow_m, 0.0, 0.56);
	ALBEDO = col * (0.88 + detail * 0.20);
	NORMAL_MAP = nrm;
	NORMAL_MAP_DEPTH = 1.08;
	ROUGHNESS = final_r;
	METALLIC = mix(0.02, 0.06, ice_mask);
	SPECULAR = mix(0.38, 0.68, ice_mask);
	AO = clamp(cavity_ao, 0.42, 1.0);
	// Zero-pass analytic backlit snow translucency (eliminates screen-space SSS pass cost!)
	BACKLIGHT = vec3(0.24, 0.42, 0.68) * snow_m;
}
