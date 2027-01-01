shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;

uniform sampler2D river_tex : filter_linear, repeat_disable;
uniform sampler2D heightmap_tex : filter_linear, repeat_disable;
uniform sampler2D planar_refl_tex : filter_linear, repeat_disable;
uniform bool use_planar_reflection = false;
uniform float planar_refl_strength : hint_range(0.0, 1.0) = 0.48;
uniform float parchment_blend : hint_range(0.0, 1.0) = 0.0;

varying vec3 v_world_pos;

float hash21(vec2 p) {
	p = fract(p * vec2(127.1, 311.7));
	p += dot(p, p + 34.5);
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

float fbm2(vec2 p) {
	return vnoise(p) * 0.67 + vnoise(p * 2.08) * 0.33;
}

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec4 hm = texture(heightmap_tex, UV);
	vec4 rv = texture(river_tex, UV);
	float depth_raw = clamp((0.25 - (hm.r * 255.0 * 256.0 + hm.g * 255.0) / 65535.0) * 5.2, 0.0, 1.0);
	// Bathymetric coastal absorption using baked heightmap + shore mask (zero full-screen DEPTH_TEXTURE copy stall!)
	float shore_mask = smoothstep(0.28, 0.76, rv.b);
	float shallow_absorb = clamp(1.0 - shore_mask * 0.78, 0.06, 1.0);
	depth_raw = mix(max(depth_raw, 0.32), min(depth_raw, shallow_absorb), shore_mask);

	vec2 uv1 = UV * vec2(130.0, 65.0) + vec2(TIME * 0.052, TIME * 0.026);
	vec2 uv2 = UV * vec2(220.0, 110.0) - vec2(TIME * 0.038, -TIME * 0.044);
	float w1 = fbm2(uv1);
	float w2 = fbm2(uv2);
	float waves = (w1 + w2) * 0.5;

	// Deep Nordic fjord slate-indigo transitioning to glacial teal shallows
	vec3 deep_sea = vec3(0.032, 0.072, 0.118);
	vec3 mid_sea = vec3(0.058, 0.135, 0.188);
	vec3 shallow_sea = vec3(0.115, 0.225, 0.268);
	vec3 sea_col = mix(shallow_sea, mid_sea, smoothstep(0.0, 0.28, depth_raw));
	sea_col = mix(sea_col, deep_sea, smoothstep(0.24, 0.78, depth_raw));

	// Hardware screen-space derivative ripples (zero extra noise fetches!)
	float nx = clamp(dFdx(waves) * 14.0, -0.24, 0.24);
	float nz = clamp(dFdy(waves) * 14.0, -0.24, 0.24);
	NORMAL = normalize(NORMAL + vec3(nx, 0.0, nz) * (1.0 - parchment_blend));

	// Schlick Fresnel reflection (real PlanarWaterReflection SubViewport when active; keeps deep fjord absorption straight down)
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	vec3 sky_refl = vec3(0.32, 0.40, 0.48);
	if (use_planar_reflection && parchment_blend < 0.5) {
		vec2 refl_uv = clamp(vec2(1.0 - SCREEN_UV.x, SCREEN_UV.y) + vec2(nx, nz) * 0.025, vec2(0.01), vec2(0.99));
		sky_refl = texture(planar_refl_tex, refl_uv).rgb;
	}
	sea_col = mix(sea_col, sky_refl, fresnel * (use_planar_reflection ? planar_refl_strength : 0.26));

	// Crisp animated shoreline surf foam strictly gated to real island/continent coastlines (zero open-sea donut rings!)
	float coast = shore_mask * (0.68 + 0.32 * (1.0 - smoothstep(0.0, 0.09, depth_raw)));
	float foam_wave = sin(TIME * 2.2 + waves * 8.5 - depth_raw * 24.0) * 0.5 + 0.5;
	float foam = clamp(coast * (0.36 + 0.58 * foam_wave) * smoothstep(0.34, 0.70, w2), 0.0, 0.72);
	sea_col = mix(sea_col, vec3(0.72, 0.80, 0.85), foam * 0.50);

	if (parchment_blend > 0.01) {
		vec3 chart_sea = mix(vec3(0.68, 0.64, 0.54), vec3(0.56, 0.53, 0.45), depth_raw);
		chart_sea = mix(chart_sea, vec3(0.32, 0.26, 0.18), foam * 0.35);
		sea_col = mix(sea_col, chart_sea, parchment_blend);
	}

	float cam_dist = length(CAMERA_POSITION_WORLD - v_world_pos);
	float dist_fade = smoothstep(28.0, 145.0, cam_dist);
	float fog_f = smoothstep(72.0, 215.0, cam_dist) * 0.84 * (1.0 - parchment_blend);
	sea_col = mix(sea_col, vec3(0.50, 0.58, 0.67), fog_f);

	ALBEDO = sea_col;
	float water_rough = mix(0.14, 0.36, dist_fade);
	ROUGHNESS = mix(clamp(water_rough + foam * 0.28 + waves * 0.05, 0.14, 0.68), 0.76, parchment_blend);
	METALLIC = mix(0.05 * (1.0 - foam), 0.0, parchment_blend);
	SPECULAR = mix(0.34 * (1.0 - dist_fade * 0.35), 0.12, parchment_blend);
}
