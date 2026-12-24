shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;

uniform sampler2D river_tex : filter_linear, repeat_disable;
uniform sampler2D heightmap_tex : filter_linear, repeat_disable;
uniform float parchment_blend : hint_range(0.0, 1.0) = 0.0;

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

void fragment() {
	vec4 hm = texture(heightmap_tex, UV);
	vec4 rv = texture(river_tex, UV);
	float depth_raw = clamp((0.25 - (hm.r * 255.0 * 256.0 + hm.g * 255.0) / 65535.0) * 5.0, 0.0, 1.0);

	vec2 uv1 = UV * vec2(110.0, 55.0) + vec2(TIME * 0.055, TIME * 0.028);
	vec2 uv2 = UV * vec2(190.0, 95.0) - vec2(TIME * 0.042, -TIME * 0.036);
	float w1 = vnoise(uv1);
	float w2 = vnoise(uv2);
	float waves = (w1 + w2) * 0.5;

	vec3 deep_sea = vec3(0.028, 0.064, 0.105);
	vec3 shallow_sea = vec3(0.078, 0.165, 0.215);
	vec3 sea_col = mix(shallow_sea, deep_sea, smoothstep(0.0, 0.65, depth_raw));

	// Disciplined coastal surf foam shimmer strictly near shorelines
	float coast = smoothstep(0.28, 0.72, rv.b) * 0.65 + (1.0 - smoothstep(0.0, 0.08, depth_raw)) * 0.42;
	float foam = clamp(coast * (0.45 + 0.55 * sin(TIME * 2.0 + waves * 7.0)), 0.0, 0.65);
	sea_col = mix(sea_col, vec3(0.58, 0.67, 0.73), foam * 0.44);

	// Subtle sunlit wave glint
	sea_col += vec3(0.025, 0.04, 0.05) * smoothstep(0.62, 0.88, waves);

	if (parchment_blend > 0.01) {
		vec3 chart_sea = mix(vec3(0.68, 0.64, 0.54), vec3(0.56, 0.53, 0.45), depth_raw);
		chart_sea = mix(chart_sea, vec3(0.32, 0.26, 0.18), foam * 0.35);
		sea_col = mix(sea_col, chart_sea, parchment_blend);
	}

	ALBEDO = sea_col;
	ROUGHNESS = mix(0.16, 0.72, parchment_blend);
	METALLIC = mix(0.22, 0.0, parchment_blend);
	SPECULAR = mix(0.75, 0.15, parchment_blend);
	ALPHA = 0.94;
}
