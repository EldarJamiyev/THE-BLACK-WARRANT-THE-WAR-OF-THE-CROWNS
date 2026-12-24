shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;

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
		p *= 2.05;
		a *= 0.5;
	}
	return v;
}

void fragment() {
	// Rapid glacial current rushing West-to-East beneath Greybridge Crossing
	vec2 flow_uv1 = UV * vec2(36.0, 5.5) + vec2(-TIME * 0.72, TIME * 0.04);
	vec2 flow_uv2 = UV * vec2(62.0, 11.0) + vec2(-TIME * 1.12, -TIME * 0.06);
	float n1 = fbm(flow_uv1);
	float n2 = fbm(flow_uv2);
	float rapids = (n1 + n2) * 0.5;

	// Edge bank foam (UV.y near 0 or 1) + bridge pier eddy foam near UV.x ~ 0.5
	float bank_dist = min(UV.y, 1.0 - UV.y);
	float bank_foam = (1.0 - smoothstep(0.02, 0.22, bank_dist)) * smoothstep(0.32, 0.72, n2);
	float pier_eddy = exp(-pow((UV.x - 0.5) * 22.0, 2.0)) * smoothstep(0.38, 0.74, rapids) * 0.85;
	float whitewater = clamp(bank_foam * 0.85 + pier_eddy + smoothstep(0.68, 0.88, rapids) * 0.45, 0.0, 0.92);

	vec3 deep_glacial = vec3(0.045, 0.135, 0.195);
	vec3 shallow_teal = vec3(0.11, 0.25, 0.30);
	vec3 water_col = mix(shallow_teal, deep_glacial, smoothstep(0.05, 0.32, bank_dist));

	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	water_col = mix(water_col, vec3(0.46, 0.56, 0.64), fresnel * 0.44);
	water_col = mix(water_col, vec3(0.84, 0.90, 0.94), whitewater);

	float nx = (vnoise(flow_uv1 + vec2(0.09, 0.0)) - vnoise(flow_uv1 - vec2(0.09, 0.0))) * 0.45;
	float nz = (vnoise(flow_uv2 + vec2(0.0, 0.09)) - vnoise(flow_uv2 - vec2(0.0, 0.09))) * 0.45;
	NORMAL = normalize(NORMAL + vec3(nx, 0.0, nz));

	ALBEDO = water_col;
	ROUGHNESS = mix(0.10, 0.48, whitewater);
	METALLIC = mix(0.28, 0.02, whitewater);
	SPECULAR = 0.88;
	ALPHA = mix(0.92, 0.99, whitewater);
}
