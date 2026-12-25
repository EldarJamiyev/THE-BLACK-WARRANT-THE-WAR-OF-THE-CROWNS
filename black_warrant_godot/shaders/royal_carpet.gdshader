shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D fabric_normal : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D fabric_rough : filter_linear_mipmap, repeat_enable;
uniform bool use_fabric_maps = false;

void fragment() {
	vec2 uv = UV;
	vec2 f_uv = uv * vec2(8.0, 32.0);
	float edge = min(uv.x, 1.0 - uv.x);
	float weave = sin(uv.x * 260.0) * sin(uv.y * 520.0) * 0.030;

	vec3 crimson_deep = vec3(0.10, 0.020, 0.024);
	vec3 crimson_velvet = vec3(0.18, 0.034, 0.040);
	vec3 gold_thread = vec3(0.58, 0.44, 0.19);

	vec2 tile = fract(vec2(uv.x * 6.0, uv.y * 22.0)) - 0.5;
	float diamond = smoothstep(0.30, 0.36, abs(tile.x) + abs(tile.y));
	vec3 col = mix(crimson_velvet, crimson_deep, diamond * 0.55);

	float outer_gold = smoothstep(0.035, 0.045, edge) * (1.0 - smoothstep(0.065, 0.075, edge));
	float inner_gold = smoothstep(0.105, 0.112, edge) * (1.0 - smoothstep(0.122, 0.130, edge));
	float border_pattern = smoothstep(0.065, 0.105, edge) * (1.0 - smoothstep(0.105, 0.112, edge));
	float motif = step(0.45, fract(uv.y * 36.0)) * step(0.072, edge) * (1.0 - step(0.098, edge));
	float gold_mask = clamp(outer_gold + inner_gold + motif * 0.75, 0.0, 1.0);

	col = mix(col, vec3(0.16, 0.045, 0.045), border_pattern * 0.45);
	col = mix(col, gold_thread, gold_mask);
	col *= (0.94 + weave);

	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
	col += vec3(0.08, 0.025, 0.025) * fresnel;

	if (use_fabric_maps) {
		NORMAL_MAP = texture(fabric_normal, f_uv).rgb;
		NORMAL_MAP_DEPTH = 0.90;
	}
	float r_tex = use_fabric_maps ? texture(fabric_rough, f_uv).r : 0.88;
	ALBEDO = col;
	ROUGHNESS = mix(clamp(0.80 + r_tex * 0.15, 0.78, 0.96), 0.38, gold_mask);
	METALLIC = mix(0.02, 0.62, gold_mask);
}
