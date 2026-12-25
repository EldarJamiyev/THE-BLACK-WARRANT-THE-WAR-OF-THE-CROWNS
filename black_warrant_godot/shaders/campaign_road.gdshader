shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform float parchment_blend : hint_range(0.0, 1.0) = 0.0;
uniform float dash_frequency : hint_range(0.5, 4.0) = 1.35;
uniform float max_opacity : hint_range(0.1, 0.65) = 0.62;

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
	float grit = vnoise(vec2(UV.x * 7.5, UV.y * 6.5));
	float micro = vnoise(vec2(UV.x * 18.0, UV.y * 16.0));

	// Soft feathered lateral edges so the trail nests into terrain contours
	float edge_wobble = (grit - 0.5) * 0.14;
	float u_eff = clamp(UV.x + edge_wobble, 0.0, 1.0);
	float lateral = smoothstep(0.02, 0.30, u_eff) * smoothstep(0.98, 0.70, u_eff);

	// Weathered dashed trail cadence along cumulative route distance (UV.y)
	float phase = fract(UV.y * dash_frequency + (grit - 0.5) * 0.08);
	float dash = smoothstep(0.06, 0.18, phase) * (1.0 - smoothstep(0.54, 0.68, phase));

	// Grounded weathered dirt / aged parchment linear palette (zero emission)
	vec3 dark_earth = vec3(0.048, 0.036, 0.024);
	vec3 worn_dirt = vec3(0.145, 0.112, 0.072);
	vec3 parchment_ink = vec3(0.062, 0.042, 0.024);
	vec3 base_col = mix(dark_earth, worn_dirt, 0.38 + 0.52 * grit * (0.75 + 0.25 * micro));
	base_col = mix(base_col, parchment_ink, parchment_blend * 0.72);

	ALBEDO = base_col;
	ROUGHNESS = 0.95;
	METALLIC = 0.0;
	SPECULAR = 0.16;
	ALPHA = clamp(lateral * dash * (0.68 + 0.32 * grit) * max_opacity, 0.0, 0.65);
}
