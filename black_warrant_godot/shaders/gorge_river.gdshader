shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;

uniform sampler2D depth_tex : hint_depth_texture, filter_linear_mipmap;
uniform sampler2D normal_a : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D normal_b : hint_normal, filter_linear_mipmap, repeat_enable;
uniform bool use_normal_maps = false;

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
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * vnoise(p);
		p *= 2.06;
		a *= 0.5;
	}
	return v;
}

void fragment() {
	// True depth-based water depth from DEPTH_TEXTURE (Fixes #33, #34, #35)
	float scene_depth_raw = texture(depth_tex, SCREEN_UV).r;
	vec3 ndc = vec3(SCREEN_UV * 2.0 - 1.0, scene_depth_raw);
	vec4 view_scene = INV_PROJECTION_MATRIX * vec4(ndc, 1.0);
	view_scene.xyz /= view_scene.w;
	float water_depth = max(0.0, (-view_scene.z) - (-VERTEX.z));

	// Dual scrolling flow coordinates rushing beneath Greybridge Crossing
	vec2 uv1 = UV * vec2(32.0, 4.8) + vec2(-TIME * 0.58, TIME * 0.03);
	vec2 uv2 = UV * vec2(54.0, 9.2) + vec2(-TIME * 0.92, -TIME * 0.05);
	float n1 = fbm(uv1);
	float n2 = fbm(uv2);
	float rapids = (n1 + n2) * 0.5;

	// Depth-based riverbed translucency & deep glacial slate-emerald current
	vec3 shallow_bed = vec3(0.11, 0.21, 0.22);
	vec3 mid_current = vec3(0.05, 0.14, 0.19);
	vec3 deep_gorge = vec3(0.025, 0.075, 0.115);
	vec3 water_col = mix(shallow_bed, mid_current, smoothstep(0.08, 0.85, water_depth));
	water_col = mix(water_col, deep_gorge, smoothstep(0.75, 2.6, water_depth));

	// Crisp animated shoreline & bridge-pier foam where depth < 0.45m
	float shore_foam = (1.0 - smoothstep(0.02, 0.48, water_depth)) * smoothstep(0.28, 0.68, n2 + sin(TIME * 3.0 - water_depth * 14.0) * 0.15);
	float pier_eddy = exp(-pow((UV.x - 0.5) * 24.0, 2.0)) * smoothstep(0.36, 0.72, rapids) * 0.80;
	float crest_foam = smoothstep(0.70, 0.88, rapids) * 0.42;
	float whitewater = clamp(shore_foam * 0.95 + pier_eddy + crest_foam, 0.0, 0.92);

	// Fresnel atmospheric sky reflection
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.4);
	water_col = mix(water_col, vec3(0.46, 0.56, 0.65), fresnel * 0.52);
	water_col = mix(water_col, vec3(0.86, 0.91, 0.95), whitewater);

	if (use_normal_maps) {
		vec3 nm1 = texture(normal_a, uv1 * 0.35).rgb;
		vec3 nm2 = texture(normal_b, uv2 * 0.28).rgb;
		NORMAL_MAP = normalize(mix(nm1, nm2, 0.5));
		NORMAL_MAP_DEPTH = 0.65;
	} else {
		float nx = (vnoise(uv1 + vec2(0.08, 0.0)) - vnoise(uv1 - vec2(0.08, 0.0))) * 0.42;
		float nz = (vnoise(uv2 + vec2(0.0, 0.08)) - vnoise(uv2 - vec2(0.0, 0.08))) * 0.42;
		NORMAL = normalize(NORMAL + vec3(nx, 0.0, nz));
	}

	ALBEDO = water_col;
	ROUGHNESS = mix(0.08, 0.46, whitewater);
	METALLIC = mix(0.24, 0.02, whitewater);
	SPECULAR = 0.90;
	ALPHA = clamp(smoothstep(0.02, 0.32, water_depth) * 0.88 + whitewater * 0.45 + 0.12, 0.38, 0.98);
}
