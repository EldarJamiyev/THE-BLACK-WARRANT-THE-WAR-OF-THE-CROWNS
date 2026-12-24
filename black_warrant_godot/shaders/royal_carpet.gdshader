shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

void fragment() {
	vec2 uv = UV;
	// Woven royal crimson wool carpet with ornate hammered-gold damask border & subtle center medallions
	float edge = min(uv.x, 1.0 - uv.x);
	float weave = sin(uv.x * 260.0) * sin(uv.y * 520.0) * 0.035;

	vec3 crimson_deep = vec3(0.10, 0.020, 0.024);
	vec3 crimson_velvet = vec3(0.18, 0.034, 0.040);
	vec3 gold_thread = vec3(0.56, 0.42, 0.18);

	// Repeating heraldic diamond damask weave in center field
	vec2 tile = fract(vec2(uv.x * 6.0, uv.y * 22.0)) - 0.5;
	float diamond = smoothstep(0.30, 0.36, abs(tile.x) + abs(tile.y));
	vec3 col = mix(crimson_velvet, crimson_deep, diamond * 0.55);

	// Double hammered-gold woven border bands along outer runner margins
	float outer_gold = smoothstep(0.035, 0.045, edge) * (1.0 - smoothstep(0.065, 0.075, edge));
	float inner_gold = smoothstep(0.105, 0.112, edge) * (1.0 - smoothstep(0.122, 0.130, edge));
	float border_pattern = smoothstep(0.065, 0.105, edge) * (1.0 - smoothstep(0.105, 0.112, edge));
	float motif = step(0.45, fract(uv.y * 36.0)) * step(0.072, edge) * (1.0 - step(0.098, edge));
	float gold_mask = clamp(outer_gold + inner_gold + motif * 0.75, 0.0, 1.0);

	col = mix(col, vec3(0.18, 0.05, 0.05), border_pattern * 0.45);
	col = mix(col, gold_thread, gold_mask);
	col *= (0.94 + weave);

	// Subtle velvet sheen at grazing angle
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
	col += vec3(0.10, 0.03, 0.03) * fresnel;

	ALBEDO = col;
	ROUGHNESS = mix(0.86, 0.42, gold_mask);
	METALLIC = mix(0.02, 0.58, gold_mask);
}
