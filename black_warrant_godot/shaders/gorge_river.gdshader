shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back, specular_schlick_ggx;

uniform sampler2D normal_a : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D normal_b : hint_normal, filter_linear_mipmap, repeat_enable;
uniform bool use_normal_maps = false;
uniform sampler2D planar_refl_tex : filter_linear, repeat_disable;
uniform bool use_planar_reflection = false;
uniform float planar_refl_strength : hint_range(0.0, 1.0) = 0.58;
uniform float channel_max_depth = 2.45;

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

float fbm(vec2 p) {
	// 2-octave fast Nordic rapids (2.5x lower ALU on Vulkan Forward+ Intel Arc)
	float v = 0.62 * vnoise(p);
	p *= 2.12;
	v += 0.38 * vnoise(p);
	return v;
}

void fragment() {
	// Analytic riverbed depth profile (eliminates full-screen Vulkan depth copy stall!)
	float bank_dist = clamp(1.0 - abs(UV.y - 0.5) * 2.0, 0.0, 1.0);
	float bank_noise = vnoise(vec2(UV.x * 22.0, UV.y * 5.0)) * 0.14;
	float water_depth = clamp(pow(bank_dist, 1.35) * channel_max_depth + bank_noise * bank_dist, 0.0, channel_max_depth);

	// Dual scrolling flow coordinates rushing beneath Greybridge Crossing
	vec2 uv1 = UV * vec2(38.0, 6.4) + vec2(-TIME * 0.62, TIME * 0.04);
	vec2 uv2 = UV * vec2(66.0, 11.8) + vec2(-TIME * 0.98, -TIME * 0.06);
	float n1 = fbm(uv1);
	float n2 = fbm(uv2);
	float rapids = n1 * 0.55 + n2 * 0.45;

	// Deep northern riverbed depth tinting (linear space: dark olive-slate bed -> glacial emerald -> deep gorge)
	vec3 shallow_bed = vec3(0.032, 0.056, 0.058);
	vec3 mid_current = vec3(0.016, 0.044, 0.064);
	vec3 deep_gorge = vec3(0.008, 0.022, 0.038);
	vec3 water_col = mix(shallow_bed, mid_current, smoothstep(0.06, 0.72, water_depth));
	water_col = mix(water_col, deep_gorge, smoothstep(0.65, 2.35, water_depth));

	// Soft feathered shoreline foam (zero hard white edge bands)
	float shore_env = smoothstep(0.01, 0.14, water_depth) * (1.0 - smoothstep(0.14, 0.68, water_depth));
	float shore_lace = smoothstep(0.36, 0.74, n2 * 0.65 + n1 * 0.35 + sin(TIME * 2.4 - water_depth * 9.0) * 0.09);
	float shore_foam = shore_env * shore_lace * 0.56;

	// Localized soft bridge-pier & abutment eddies (confined to bridge flanks, never a solid stripe)
	float bridge_x = exp(-pow((UV.x - 0.503) * 42.0, 2.0));
	float downstream_x = exp(-pow((UV.x - 0.488) * 28.0, 2.0)) * 0.55;
	float pier_flanks = smoothstep(0.20, 0.34, abs(UV.y - 0.5)) * (1.0 - smoothstep(0.38, 0.48, abs(UV.y - 0.5)));
	float pier_eddy = (bridge_x + downstream_x) * pier_flanks * smoothstep(0.38, 0.74, rapids) * 0.42;

	// Subtle sunlit wave crest flecks in mid-stream
	float crest_foam = smoothstep(0.68, 0.88, rapids) * smoothstep(0.18, 0.55, water_depth) * 0.24;
	float whitewater = clamp(shore_foam + pier_eddy + crest_foam, 0.0, 0.74);

	// Dual-normal wave distortion + procedural micro-ripples so liquid flow reads unmistakably
	float rx = (vnoise(uv1 * 1.45 + vec2(0.09, 0.0)) - vnoise(uv1 * 1.45 - vec2(0.09, 0.0))) * 0.55;
	float rz = (vnoise(uv2 * 1.35 + vec2(0.0, 0.09)) - vnoise(uv2 * 1.35 - vec2(0.0, 0.09))) * 0.55;
	if (use_normal_maps) {
		vec3 nm1 = texture(normal_a, uv1 * 0.62).rgb;
		vec3 nm2 = texture(normal_b, uv2 * 0.50).rgb;
		vec3 nm_mix = mix(nm1, nm2, 0.5);
		nm_mix.xy = clamp(nm_mix.xy + vec2(rx, rz) * 0.32, vec2(0.05), vec2(0.95));
		NORMAL_MAP = nm_mix;
		NORMAL_MAP_DEPTH = 1.05;
	} else {
		NORMAL = normalize(NORMAL + vec3(rx, 0.0, rz));
	}

	// Schlick Fresnel reflection (samples real PlanarWaterReflection SubViewport when active; keeps dark riverbed straight down!)
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	vec3 refl_col = vec3(0.22, 0.30, 0.36);
	if (use_planar_reflection) {
		vec2 refl_uv = clamp(vec2(1.0 - SCREEN_UV.x, SCREEN_UV.y) + vec2(rx, rz) * 0.028, vec2(0.01), vec2(0.99));
		refl_col = texture(planar_refl_tex, refl_uv).rgb;
	}
	water_col = mix(water_col, refl_col, clamp(fresnel * (use_planar_reflection ? planar_refl_strength : 0.36), 0.0, 0.78));
	water_col = mix(water_col, vec3(0.68, 0.74, 0.80), whitewater);

	ALBEDO = water_col;
	ROUGHNESS = mix(0.07, 0.44, whitewater);
	METALLIC = mix(0.14, 0.02, whitewater);
	SPECULAR = 0.85;
	ALPHA = clamp(smoothstep(0.0, 0.24, water_depth) * 0.88 + whitewater * 0.32 + 0.08, 0.12, 0.96);
}
