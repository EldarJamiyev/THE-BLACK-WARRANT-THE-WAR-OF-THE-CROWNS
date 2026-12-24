shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform vec4 base_color : source_color = vec4(0.18, 0.19, 0.22, 1.0);
uniform vec4 trim_color : source_color = vec4(0.72, 0.56, 0.26, 1.0);
uniform float metallic_val : hint_range(0.0, 1.0) = 0.78;
uniform float roughness_val : hint_range(0.05, 1.0) = 0.34;
uniform float wear_amount : hint_range(0.0, 1.0) = 0.42;
instance uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;

varying vec3 v_local_pos;
varying vec3 v_local_nrm;

float hash31(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float n000 = hash31(i);
	float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
	float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
	float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
	float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
	float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
	float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
	float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
	return mix(
		mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
		mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
		f.z
	);
}

void vertex() {
	v_local_pos = VERTEX;
	v_local_nrm = NORMAL;
}

void fragment() {
	// Brushed forged steel grain + horizontal armor plate seams + subtle oil-quenched patina
	float brush = noise3(v_local_pos * vec3(48.0, 14.0, 48.0));
	float micro = noise3(v_local_pos * 24.0);
	float plate_band = smoothstep(0.92, 0.99, abs(sin(v_local_pos.y * 22.0)));
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.4);

	// Darken recessed undersides, brighten hammered plate edges
	float upward = clamp(v_local_nrm.y * 0.5 + 0.5, 0.0, 1.0);
	vec3 col = base_color.rgb * (0.76 + 0.34 * upward + (brush - 0.5) * 0.16);
	// Subtle battle-scratched metallic edge sheen
	col = mix(col, base_color.rgb * 1.48 + vec3(0.06), smoothstep(0.68, 0.92, micro) * wear_amount * 0.45);
	// Fine dark plate articulation seam lines
	col = mix(col, col * 0.42, plate_band * 0.65);
	// Subtle hammered-brass trim glint along upper chest/shoulder ridges
	float trim_line = smoothstep(0.96, 0.995, sin(v_local_pos.y * 14.0 + 0.4)) * step(0.85, v_local_pos.y) * step(v_local_pos.y, 1.48);
	col = mix(col, trim_color.rgb, trim_line * 0.65);
	// Crisp steel rim reflection
	col += mix(base_color.rgb, vec3(0.82, 0.86, 0.92), 0.35) * fresnel * 0.24 * metallic_val;

	// Hit-flash instance override (zero material duplication!)
	col = mix(col, vec3(1.0, 0.92, 0.78), flash_amount * 0.85);

	ALBEDO = col;
	METALLIC = clamp(metallic_val - plate_band * 0.25 + trim_line * 0.15, 0.0, 1.0);
	ROUGHNESS = clamp(roughness_val + (brush - 0.5) * 0.14 + plate_band * 0.22 - trim_line * 0.12, 0.14, 0.92);
	SPECULAR = 0.65;
	EMISSION = vec3(1.0, 0.82, 0.55) * flash_amount * 1.4;
}
