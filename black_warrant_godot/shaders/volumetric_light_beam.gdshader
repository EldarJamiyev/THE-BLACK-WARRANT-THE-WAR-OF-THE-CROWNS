shader_type spatial;
render_mode blend_add, depth_draw_never, cull_disabled, unshaded, fog_disabled;

uniform vec4 beam_color : source_color = vec4(0.86, 0.90, 0.98, 1.0);
uniform float intensity : hint_range(0.0, 2.0) = 0.28;
uniform float dust_speed : hint_range(0.0, 2.0) = 0.14;
uniform float dust_amount : hint_range(0.0, 1.0) = 0.55;
uniform float top_fade : hint_range(0.01, 0.45) = 0.14;
uniform float bottom_fade : hint_range(0.15, 0.95) = 0.88;

varying vec3 v_local_pos;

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

void vertex() {
	v_local_pos = VERTEX;
}

void fragment() {
	// UV.y = 0 at aperture/source, 1 at far end of cone
	float axial = smoothstep(0.0, top_fade, UV.y) * (1.0 - smoothstep(bottom_fade * 0.45, bottom_fade, UV.y));
	float ndv = abs(dot(normalize(NORMAL), normalize(VIEW)));
	float fresnel_edge = pow(ndv, 1.85);
	// Soft animated floating dust motes drifting downward inside light shaft
	vec2 muv1 = vec2(UV.x * 7.0 + TIME * dust_speed * 0.22, UV.y * 5.0 - TIME * dust_speed * 0.42);
	vec2 muv2 = vec2(UV.x * 13.0 - TIME * dust_speed * 0.15, UV.y * 9.0 + TIME * dust_speed * 0.26);
	float dust = mix(1.0, 0.62 + 0.68 * (vnoise(muv1) * 0.6 + vnoise(muv2) * 0.4), dust_amount);
	float mote_spark = smoothstep(0.84, 0.96, vnoise(muv2 * 1.9)) * dust_amount * 0.45;
	float alpha = clamp(axial * fresnel_edge * intensity * (dust + mote_spark), 0.0, 0.62);
	ALBEDO = beam_color.rgb * alpha;
	ALPHA = alpha;
}
