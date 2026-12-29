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
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

void vertex() {
	v_wpos = VERTEX;
	v_slope = clamp(1.0 - NORMAL.y, 0.0, 1.0);
}

void fragment() {
	// 4-Layer PBR Splatmap with macro noise breakup & wet shoreline darkening (Fixes #17, #21, #26)
	vec2 uv = v_wpos.xz * 0.16;
	float macro = vnoise(v_wpos.xz * 0.085);
	float detail = vnoise(v_wpos.xz * 0.34);

	float river_c = sin(v_wpos.x * 0.045) * 2.2;
	float dist_r = abs(v_wpos.z - river_c);
	float wet_bank = 1.0 - smoothstep(4.2, 9.2, dist_r);
	float road_m = (1.0 - smoothstep(1.9, 3.8, abs(v_wpos.x))) * smoothstep(5.4, 8.2, dist_r);
	float cliff_m = smoothstep(0.18, 0.42, v_slope);
	float snow_m = clamp(max(smoothstep(3.8, 7.8, v_wpos.y + (macro - 0.5) * 1.4), snow_accumulation * smoothstep(0.45, 0.85, 1.0 - v_slope) * (0.65 + 0.35 * macro)), 0.0, 0.94);

	vec3 c_grass = texture(grass_alb, uv).rgb * mix(vec3(0.42, 0.49, 0.34), vec3(0.32, 0.38, 0.25), macro);
	vec3 c_mud = texture(mud_alb, uv * 1.2).rgb * vec3(0.46, 0.42, 0.36);
	vec3 c_cobble = texture(cobble_alb, uv * 1.8).rgb * vec3(0.56, 0.54, 0.50);
	vec3 c_rock = texture(rock_alb, uv * 0.85).rgb * vec3(0.44, 0.47, 0.52);
	vec3 c_snow = texture(snow_alb, uv * 0.7).rgb * vec3(0.84, 0.88, 0.94);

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
	col = mix(col, c_snow, snow_m * 0.78);

	// Wet shoreline darkening + Spring rain puddle roughness modulation (roughness *= 0.62)
	float wet_edge = 1.0 - smoothstep(4.0, 7.6, dist_r);
	float rain_puddle = smoothstep(0.56, 0.80, detail) * (1.0 - smoothstep(0.08, 0.22, v_slope)) * wetness_amount * (1.0 - snow_m);
	col *= mix(1.0, 0.54, wet_edge) * mix(1.0, 0.82, wetness_amount * (1.0 - snow_m) * 0.45 + rain_puddle * 0.30);

	float r_base = mix(texture(grass_rgh, uv).r, texture(mud_rgh, uv * 1.2).r, wet_bank);
	float dry_r = clamp(0.78 + r_base * 0.18, 0.65, 0.95) * mix(1.0, 0.62, wetness_amount * (1.0 - snow_m));
	dry_r = mix(dry_r, 0.16, rain_puddle * 0.80);
	ALBEDO = col * (0.86 + detail * 0.24);
	NORMAL_MAP = nrm;
	NORMAL_MAP_DEPTH = 0.92;
	ROUGHNESS = mix(dry_r, 0.18, wet_edge);
	METALLIC = 0.02;
}
