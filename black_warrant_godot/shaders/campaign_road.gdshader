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
	return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

void fragment() {
	float grit = vnoise(vec2(UV.x * 7.5, UV.y * 6.5));
	float micro = vnoise(vec2(UV.x * 18.0, UV.y * 16.0));
	float edge_wobble = (grit - 0.5) * 0.14;
	float u_eff = clamp(UV.x + edge_wobble, 0.0, 1.0);
	float lateral = smoothstep(0.02, 0.30, u_eff) * smoothstep(0.98, 0.70, u_eff);

	// Dual pressed wagon-wheel ruts (UV.x = 0.28 / 0.72) + central hoof dimples along UV.y
	float rut_l = exp(-pow((u_eff - 0.28) * 10.5, 2.0));
	float rut_r = exp(-pow((u_eff - 0.72) * 10.5, 2.0));
	float ruts = clamp(rut_l + rut_r, 0.0, 1.0);
	float hoof_dimple = exp(-pow((u_eff - 0.5) * 8.0, 2.0)) * smoothstep(0.55, 0.85, vnoise(vec2(u_eff * 6.0, UV.y * 22.0)));
	float rut_slope = ((u_eff - 0.28) * rut_l + (u_eff - 0.72) * rut_r) * 2.4;
	NORMAL = normalize(NORMAL + vec3(rut_slope * 0.28, 0.0, (hoof_dimple - 0.3) * 0.12) * (1.0 - parchment_blend));

	float phase = fract(UV.y * dash_frequency + (grit - 0.5) * 0.08);
	float dash = smoothstep(0.06, 0.18, phase) * (1.0 - smoothstep(0.54, 0.68, phase));

	vec3 dark_earth = vec3(0.048, 0.036, 0.024);
	vec3 worn_dirt = vec3(0.145, 0.112, 0.072);
	vec3 parchment_ink = vec3(0.062, 0.042, 0.024);
	vec3 base_col = mix(dark_earth, worn_dirt, 0.38 + 0.52 * grit * (0.75 + 0.25 * micro));
	base_col *= (1.0 - ruts * 0.32 - hoof_dimple * 0.22);
	base_col = mix(base_col, parchment_ink, parchment_blend * 0.72);

	ALBEDO = base_col;
	ROUGHNESS = mix(0.94, 0.22, ruts * 0.45 * (1.0 - parchment_blend));
	METALLIC = 0.0;
	SPECULAR = mix(0.16, 0.48, ruts * (1.0 - parchment_blend));
	AO = clamp(1.0 - ruts * 0.35 - hoof_dimple * 0.22, 0.45, 1.0);
	ALPHA = clamp(lateral * dash * (0.68 + 0.32 * grit) * max_opacity, 0.0, 0.65);
}
