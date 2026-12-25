shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D fabric_normal : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D fabric_rough : filter_linear_mipmap, repeat_enable;
uniform bool use_fabric_maps = false;
uniform vec2 runner_size = vec2(5.4, 22.8);

varying vec3 v_local_pos;

void vertex() {
	v_local_pos = VERTEX;
}

void fragment() {
	// Distortion-free local coordinates across width (u) and runner length (v)
	vec2 uv = vec2(v_local_pos.x / runner_size.x + 0.5, v_local_pos.z / runner_size.y + 0.5);
	vec2 f_uv = uv * vec2(12.0, 48.0);
	float edge_x = min(uv.x, 1.0 - uv.x);
	float edge_z = min(uv.y, 1.0 - uv.y);

	// Fine woven wool cross-hatch micro-texture
	float weave_x = sin(uv.x * 380.0);
	float weave_y = sin(uv.y * 920.0);
	float weave = weave_x * weave_y * 0.055;

	// Deep linear-space northern crimson velvet + hammered antique gold thread (zero washed-out pink)
	vec3 crimson_deep = vec3(0.024, 0.0035, 0.0045);
	vec3 crimson_velvet = vec3(0.068, 0.0095, 0.012);
	vec3 border_burgundy = vec3(0.042, 0.006, 0.008);
	vec3 gold_thread = vec3(0.54, 0.37, 0.11);

	// Damascus diamond brocade pattern in central runner field
	vec2 tile = fract(vec2(uv.x * 7.0, uv.y * 28.0)) - 0.5;
	float d_manh = abs(tile.x) + abs(tile.y);
	float diamond = smoothstep(0.28, 0.34, d_manh);
	float inner_lozenge = (1.0 - smoothstep(0.09, 0.14, d_manh)) * 0.45;
	vec3 col = mix(crimson_velvet, crimson_deep, diamond * 0.65);
	col = mix(col, crimson_velvet * 1.28, inner_lozenge);

	// Crisp double hammered-gold borders + geometric woven fretwork along both sides and runner ends
	float outer_gold_x = smoothstep(0.016, 0.024, edge_x) * (1.0 - smoothstep(0.044, 0.052, edge_x));
	float inner_gold_x = smoothstep(0.092, 0.099, edge_x) * (1.0 - smoothstep(0.112, 0.120, edge_x));
	float channel_x = smoothstep(0.048, 0.056, edge_x) * (1.0 - smoothstep(0.088, 0.096, edge_x));
	float fret_step = step(0.42, fract(uv.y * 44.0));
	float fret_gold = fret_step * smoothstep(0.058, 0.064, edge_x) * (1.0 - smoothstep(0.082, 0.088, edge_x));

	float end_gold = smoothstep(0.008, 0.013, edge_z) * (1.0 - smoothstep(0.022, 0.028, edge_z)) * smoothstep(0.016, 0.024, edge_x);
	float gold_mask = clamp(outer_gold_x + inner_gold_x + fret_gold * 0.85 + end_gold, 0.0, 1.0);

	col = mix(col, border_burgundy, channel_x * 0.72);
	col = mix(col, gold_thread, gold_mask);
	col *= (0.94 + weave);

	// Subtle dark velvet nap sheen at grazing angles (never an additive white/pink wash)
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	col *= (1.0 + fresnel * 0.16);

	if (use_fabric_maps) {
		vec3 fn = texture(fabric_normal, f_uv).rgb;
		fn.xy = clamp(fn.xy + vec2(weave_x, weave_y) * 0.04, vec2(0.05), vec2(0.95));
		NORMAL_MAP = fn;
		NORMAL_MAP_DEPTH = 1.25;
	}
	float r_tex = use_fabric_maps ? texture(fabric_rough, f_uv).r : 0.88;
	ALBEDO = col;
	ROUGHNESS = mix(clamp(0.84 + r_tex * 0.12, 0.84, 0.96), 0.42, gold_mask);
	METALLIC = mix(0.02, 0.44, gold_mask);
	SPECULAR = mix(0.24, 0.55, gold_mask);
}
