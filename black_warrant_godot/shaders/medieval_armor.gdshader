shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform vec4 base_color : source_color = vec4(0.20, 0.21, 0.24, 1.0);
uniform vec4 trim_color : source_color = vec4(0.74, 0.58, 0.28, 1.0);
uniform sampler2D normal_tex : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D rough_tex : filter_linear_mipmap, repeat_enable;
uniform bool use_pbr_maps = false;
uniform float metallic_val : hint_range(0.0, 1.0) = 0.74;
uniform float roughness_val : hint_range(0.10, 1.0) = 0.40;
uniform float wear_amount : hint_range(0.0, 1.0) = 0.46;
uniform float snow_accumulation : hint_range(0.0, 1.0) = 0.0;
uniform float wetness_amount : hint_range(0.0, 1.0) = 0.0;
instance uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;

varying vec3 v_local_pos;
varying vec3 v_local_nrm;
varying vec3 v_world_nrm;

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
	v_world_nrm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	// Triplanar-projected real Poly Haven CC0 forged-steel roughness & micro-normal detail (zero plastic shine!)
	vec2 pbr_uv = vec2(v_local_pos.x + v_local_pos.z, v_local_pos.y) * 2.2;
	float map_rough = use_pbr_maps ? texture(rough_tex, pbr_uv).r : 0.5;
	float brush = noise3(v_local_pos * vec3(46.0, 14.0, 46.0));
	float micro = noise3(v_local_pos * 26.0);
	float plate_band = smoothstep(0.92, 0.99, abs(sin(v_local_pos.y * 22.0)));
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.6);

	float upward = clamp(v_local_nrm.y * 0.5 + 0.5, 0.0, 1.0);
	vec3 col = base_color.rgb * (0.78 + 0.30 * upward + (brush - 0.5) * 0.14);
	// Hammered edge wear & muted gunmetal patina
	col = mix(col, base_color.rgb * 1.42 + vec3(0.07), smoothstep(0.66, 0.90, micro) * wear_amount * 0.42);
	// Darkened plate seams
	col = mix(col, col * 0.44, plate_band * 0.65);
	// Subtle hammered-brass trim line along breastplate edge
	float trim_line = smoothstep(0.96, 0.995, sin(v_local_pos.y * 14.0 + 0.4)) * step(0.85, v_local_pos.y) * step(v_local_pos.y, 1.48);
	col = mix(col, trim_color.rgb, trim_line * 0.62);
	// Strong directional rim contrast on steel edges (warm golden grazing glint + cool northern sky rim)
	vec3 rim_tint = mix(vec3(0.45, 0.56, 0.72), vec3(0.95, 0.80, 0.58), upward);
	col += rim_tint * fresnel * (0.28 + 0.24 * metallic_val);

	// Winter world_normal.y snow dusting on armor shoulders & Spring rain wet-armor sheen (roughness *= 0.62)
	float shoulder_snow = smoothstep(0.52, 0.86, v_world_nrm.y) * snow_accumulation * (0.65 + 0.35 * micro);
	col = mix(col, vec3(0.88, 0.93, 0.99), clamp(shoulder_snow * 0.82, 0.0, 0.82));
	col *= mix(1.0, 0.84, wetness_amount * (1.0 - shoulder_snow));

	// Hit-flash instance override
	col = mix(col, vec3(1.0, 0.92, 0.78), flash_amount * 0.85);

	if (use_pbr_maps) {
		NORMAL_MAP = texture(normal_tex, pbr_uv).rgb;
		NORMAL_MAP_DEPTH = 0.82;
	}
	float base_rough = clamp(roughness_val * (0.76 + map_rough * 0.56) + plate_band * 0.20 - trim_line * 0.08, 0.36, 0.92);
	float wet_rough = base_rough * mix(1.0, 0.62, wetness_amount);
	ALBEDO = col;
	METALLIC = clamp(metallic_val - plate_band * 0.25 + trim_line * 0.14 - shoulder_snow * 0.65, 0.0, 0.78);
	ROUGHNESS = clamp(mix(wet_rough, 0.74, shoulder_snow), 0.18, 0.92);
	SPECULAR = mix(0.58, 0.78, wetness_amount * (1.0 - shoulder_snow));
	EMISSION = vec3(1.0, 0.82, 0.55) * flash_amount * 1.4;
}
