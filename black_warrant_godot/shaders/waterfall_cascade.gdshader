shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform float flow_speed : hint_range(0.4, 4.0) = 1.55;
uniform float max_alpha : hint_range(0.2, 0.85) = 0.72;

float hash21(vec2 p) {
	p = fract(p * vec2(127.1, 311.7));
	p += dot(p, p + 41.3);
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
	float amp = 0.5;
	for (int i = 0; i < 4; i++) {
		v += amp * vnoise(p);
		p *= 2.05;
		amp *= 0.5;
	}
	return v;
}

void fragment() {
	// Normal-distortion turbulence field for natural alpine cascade wobble
	vec2 warp_uv = vec2(UV.x * 4.5, UV.y * 2.6 - TIME * (flow_speed * 0.45));
	float w_x = fbm(warp_uv) - 0.5;
	float w_y = fbm(warp_uv + vec2(5.2, 1.7)) - 0.5;

	// Dual-layer vertically scrolling foam streaks
	vec2 uv_a = vec2(UV.x * 9.0 + w_x * 0.65, UV.y * 3.4 - TIME * flow_speed + w_y * 0.25);
	vec2 uv_b = vec2(UV.x * 5.2 - w_x * 0.45 + 2.3, UV.y * 2.1 - TIME * (flow_speed * 0.64) - w_y * 0.20);
	float layer_a = fbm(uv_a);
	float layer_b = fbm(uv_b);
	float braided = smoothstep(0.26, 0.76, layer_a * 0.60 + layer_b * 0.40);
	float fine_foam = smoothstep(0.50, 0.84, layer_a);

	// Smooth 4-edge alpha feathering (top crest, bottom basin, and wispy lateral edges)
	float top_fade = smoothstep(0.0, 0.20, UV.y);
	float bot_fade = smoothstep(1.0, 0.74, UV.y);
	float side_break = (layer_b - 0.5) * 0.22;
	float side_fade = smoothstep(0.02, 0.28, UV.x + side_break) * smoothstep(0.98, 0.72, UV.x + side_break);
	float edge_mask = top_fade * bot_fade * side_fade;

	// Subtle procedural normal perturbation for sunlight liquid glint
	float nx = (vnoise(uv_a + vec2(0.12, 0.0)) - vnoise(uv_a - vec2(0.12, 0.0))) * 0.48;
	float ny = (vnoise(uv_b + vec2(0.0, 0.12)) - vnoise(uv_b - vec2(0.0, 0.12))) * 0.35;
	NORMAL = normalize(NORMAL + vec3(nx, ny, 0.0));

	// Grounded cold alpine mist & foam palette (never clipped opaque white tape)
	vec3 cool_veil = vec3(0.15, 0.24, 0.31);
	vec3 aerated_foam = vec3(0.62, 0.70, 0.77);
	vec3 crest_highlight = vec3(0.78, 0.84, 0.90);
	vec3 col = mix(cool_veil, aerated_foam, braided);
	col = mix(col, crest_highlight, fine_foam * 0.55);

	ALBEDO = col;
	ROUGHNESS = mix(0.16, 0.44, braided);
	METALLIC = 0.03;
	SPECULAR = 0.70;
	ALPHA = clamp(edge_mask * mix(0.14, max_alpha, braided * 0.85 + fine_foam * 0.15), 0.0, max_alpha);
}
