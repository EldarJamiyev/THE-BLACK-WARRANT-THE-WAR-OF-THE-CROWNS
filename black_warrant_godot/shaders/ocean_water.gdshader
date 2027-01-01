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
	// Map world XZ cleanly onto the [0,1] continent map (ocean mesh is 1.4x larger than WORLD_W x WORLD_H)
	vec2 world_uv = vec2(v_world_pos.x / 320.0 + 0.5, v_world_pos.z / 160.0 + 0.5);
	float in_map = smoothstep(0.0, 0.02, world_uv.x) * smoothstep(1.0, 0.98, world_uv.x) * smoothstep(0.0, 0.02, world_uv.y) * smoothstep(1.0, 0.98, world_uv.y);
	vec2 map_uv = clamp(world_uv, vec2(0.002), vec2(0.998));
	vec4 hm = texture(heightmap_tex, map_uv);
	vec4 rv = texture(river_tex, map_uv);
	float hm_elev = (hm.r * 255.0 * 256.0 + hm.g * 255.0) / 65535.0;
	float depth_raw = clamp((0.25 - hm_elev) * 5.2, 0.0, 1.0);
	// Bathymetric coastal absorption strictly gated to land shoreline inside map bounds (kills open-sea dashed edge line!)
	float near_land = smoothstep(0.195, 0.252, hm_elev) * in_map;
	float shore_mask = smoothstep(0.32, 0.78, rv.b) * near_land;
	float shallow_absorb = clamp(1.0 - shore_mask * 0.78, 0.06, 1.0);
	depth_raw = mix(max(depth_raw, 0.34), min(depth_raw, shallow_absorb), shore_mask);

	// Isotropic world-space rotated wave octaves (eliminates horizontal horizon glare banding!)
	vec2 wp = v_world_pos.xz;
	vec2 uv1 = vec2(wp.x * 0.40 - wp.y * 0.16, wp.x * 0.16 + wp.y * 0.40) + vec2(TIME * 0.32, TIME * 0.18);
	vec2 uv2 = vec2(wp.x * 0.68 + wp.y * 0.34, -wp.x * 0.34 + wp.y * 0.68) - vec2(TIME * 0.24, -TIME * 0.28);
	float w1 = fbm2(uv1);
	float w2 = fbm2(uv2);
	float waves = (w1 + w2) * 0.5;

	// Deep Nordic fjord slate-indigo transitioning to glacial teal shallows
	vec3 deep_sea = vec3(0.032, 0.072, 0.118);
	vec3 mid_sea = vec3(0.058, 0.135, 0.188);
	vec3 shallow_sea = vec3(0.115, 0.225, 0.268);
	vec3 sea_col = mix(shallow_sea, mid_sea, smoothstep(0.0, 0.28, depth_raw));
	sea_col = mix(sea_col, deep_sea, smoothstep(0.24, 0.78, depth_raw));

	float cam_dist = length(CAMERA_POSITION_WORLD - v_world_pos);
	float dist_fade = smoothstep(28.0, 145.0, cam_dist);

	// Hardware screen-space derivative ripples (zero extra noise fetches!)
	float nx = clamp(dFdx(waves) * 10.0, -0.18, 0.18) * (1.0 - dist_fade * 0.72);
	float nz = clamp(dFdy(waves) * 10.0, -0.18, 0.18) * (1.0 - dist_fade * 0.72);
	NORMAL = normalize(NORMAL + vec3(nx, 0.0, nz) * (1.0 - parchment_blend));

	// Schlick Fresnel reflection (horizontal mirror UV matches PlanarWaterReflection right_m=-right; distance-faded to eliminate horizon bands)
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	float refl_fade = 1.0 - smoothstep(42.0, 120.0, cam_dist);
	vec3 sky_refl = vec3(0.30, 0.38, 0.46);
	if (use_planar_reflection && parchment_blend < 0.5 && refl_fade > 0.02) {
		vec2 refl_uv = clamp(vec2(1.0 - SCREEN_UV.x, SCREEN_UV.y) + vec2(nx, nz) * 0.018, vec2(0.02), vec2(0.98));
		sky_refl = mix(sky_refl, texture(planar_refl_tex, refl_uv).rgb, refl_fade * 0.72);
	}
	sea_col = mix(sea_col, sky_refl, fresnel * (use_planar_reflection ? planar_refl_strength * refl_fade : 0.24));

	// Crisp animated shoreline surf foam strictly gated to real coastlines (zero open-sea rings or horizon edge lines!)
	float coast = shore_mask * (0.68 + 0.32 * (1.0 - smoothstep(0.0, 0.09, depth_raw))) * (1.0 - dist_fade * 0.65);
	float foam_wave = sin(TIME * 2.2 + waves * 8.5 - depth_raw * 24.0) * 0.5 + 0.5;
	float foam = clamp(coast * (0.36 + 0.58 * foam_wave) * smoothstep(0.36, 0.72, w2), 0.0, 0.68);
	sea_col = mix(sea_col, vec3(0.72, 0.80, 0.85), foam * 0.48);

	if (parchment_blend > 0.01) {
		vec3 chart_sea = mix(vec3(0.68, 0.64, 0.54), vec3(0.56, 0.53, 0.45), depth_raw);
		chart_sea = mix(chart_sea, vec3(0.32, 0.26, 0.18), foam * 0.35);
		sea_col = mix(sea_col, chart_sea, parchment_blend);
	}

	float fog_f = smoothstep(72.0, 215.0, cam_dist) * 0.84 * (1.0 - parchment_blend);
	sea_col = mix(sea_col, vec3(0.50, 0.58, 0.67), fog_f);

	ALBEDO = sea_col;
	float water_rough = mix(0.20, 0.42, dist_fade);
	ROUGHNESS = mix(clamp(water_rough + foam * 0.28 + waves * 0.04, 0.20, 0.72), 0.76, parchment_blend);
	METALLIC = mix(0.03 * (1.0 - foam), 0.0, parchment_blend);
	SPECULAR = mix(0.28 * (1.0 - dist_fade * 0.50), 0.12, parchment_blend);
}
