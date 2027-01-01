shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back, diffuse_burley, specular_schlick_ggx;

uniform float snow_accumulation : hint_range(0.0, 1.0) = 0.0;
uniform float wetness_amount : hint_range(0.0, 1.0) = 0.0;
uniform vec4 snow_color : source_color = vec4(0.90, 0.94, 0.99, 1.0);

varying vec3 v_world_pos;
varying vec3 v_world_nrm;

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

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_world_nrm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	float up_mask = smoothstep(0.42, 0.80, v_world_nrm.y);
	float drift = vnoise(v_world_pos.xz * 0.85) * 0.55 + vnoise(v_world_pos.xz * 3.1) * 0.30 + vnoise(v_world_pos.xz * 6.8) * 0.15;
	float snow_cov = clamp((up_mask * (0.68 + drift * 0.45) - (1.0 - snow_accumulation) * 0.82) * 1.45, 0.0, 1.0) * smoothstep(0.01, 0.12, snow_accumulation);
	float wet_cov = clamp(wetness_amount * (0.45 + 0.55 * up_mask) * (0.72 + drift * 0.28), 0.0, 1.0) * (1.0 - snow_cov);

	// Fresnel ice-crystal micro-glint sparkle on sunlit snow caps
	float glint = smoothstep(0.974, 0.998, hash21(floor(v_world_pos.xz * 22.0)));
	float vf = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	vec3 wet_tint = vec3(0.06, 0.075, 0.095);
	vec3 snow_lit = mix(snow_color.rgb * vec3(0.78, 0.86, 0.97), snow_color.rgb, drift) + vec3(0.72, 0.85, 1.0) * glint * (0.4 + 0.6 * vf) * 0.45;
	float total_alpha = clamp(max(snow_cov * 0.92, wet_cov * 0.30), 0.0, 0.94);

	ALBEDO = mix(wet_tint, snow_lit, snow_cov / max(snow_cov + wet_cov * 0.35, 0.001));
	ROUGHNESS = mix(clamp(0.46 * 0.62, 0.12, 0.42), clamp(0.78 + drift * 0.10, 0.78, 0.88), snow_cov);
	METALLIC = mix(0.06, 0.0, snow_cov);
	SPECULAR = mix(0.72, 0.42, snow_cov);
	SSS_STRENGTH = 0.48 * snow_cov;
	SSS_TRANSMITTANCE_COLOR = vec4(0.32, 0.56, 0.88, 1.0);
	BACKLIGHT = vec3(0.22, 0.38, 0.60) * snow_cov;
	ALPHA = total_alpha;
}
