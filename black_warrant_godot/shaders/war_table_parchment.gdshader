shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

// Crisp 2048px-grade illuminated heraldic parchment War Table map driven directly by canonical world maps.
uniform sampler2D parchment_overlay : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D heightmap_tex : filter_linear, repeat_disable;
uniform sampler2D polity_tex : filter_linear, repeat_disable;
uniform sampler2D river_tex : filter_linear, repeat_disable;
uniform bool use_world_maps = false;

float decode_h(vec4 h) {
	return (h.r * 255.0 * 256.0 + h.g * 255.0) / 65535.0;
}

float hash21(vec2 p) {
	p = fract(p * vec2(127.1, 311.7));
	p += dot(p, p + 43.12);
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

void fragment() {
	vec2 uv = UV;
	float edge_x = min(uv.x, 1.0 - uv.x);
	float edge_y = min(uv.y, 1.0 - uv.y);
	float edge = min(edge_x, edge_y);

	// Base aged calfskin vellum with warm parchment contrast so inked continents & rivers read clearly from afar
	float fiber = vnoise(uv * vec2(240.0, 130.0)) * 0.5 + vnoise(uv * vec2(70.0, 38.0)) * 0.5;
	float patina = smoothstep(0.0, 0.16, edge);
	vec3 vellum = mix(vec3(0.46, 0.34, 0.20), vec3(0.76, 0.67, 0.50), patina) * (0.92 + fiber * 0.14);
	vec3 ink_dark = vec3(0.09, 0.055, 0.028);
	vec3 gold_leaf = vec3(0.74, 0.56, 0.22);
	vec3 crimson_ink = vec3(0.54, 0.10, 0.08);

	// Map field inside double illuminated cartographic border
	vec2 map_uv = clamp((uv - vec2(0.055, 0.075)) / vec2(0.89, 0.85), vec2(0.0), vec2(1.0));
	bool in_frame = (edge_x > 0.055 && edge_y > 0.075);

	vec3 col = vellum;
	float gold_mask = 0.0;

	if (in_frame && use_world_maps) {
		vec4 hm = texture(heightmap_tex, map_uv);
		vec4 pol = texture(polity_tex, map_uv);
		vec4 rv = texture(river_tex, map_uv);
		float h = decode_h(hm);
		float land = hm.a;
		float elev_l = clamp((h - 0.25) / 0.75, 0.0, 1.0);

		vec2 tx = vec2(1.0 / 1024.0, 1.0 / 512.0);
		float hR = decode_h(texture(heightmap_tex, map_uv + vec2(tx.x, 0.0)));
		float hD = decode_h(texture(heightmap_tex, map_uv + vec2(0.0, tx.y)));
		float slope = clamp(length(vec2(hR - h, hD - h)) * 38.0, 0.0, 1.0);

		// Sea parchment tint with delicate engraved wave-hatch lines
		float sea_waves = smoothstep(0.65, 0.92, sin(map_uv.y * 260.0 + sin(map_uv.x * 90.0) * 1.4)) * 0.12;
		vec3 sea_col = mix(vec3(0.63, 0.67, 0.64), vec3(0.54, 0.59, 0.58), sea_waves);

		// Land tinted softly by polity heraldry + elevation contours + mountain hachures
		vec3 land_col = mix(vellum, pol.rgb * 0.52 + vec3(0.32, 0.28, 0.20), 0.28);
		float c_phase = fract(elev_l * 16.0);
		float contour = (1.0 - smoothstep(0.0, 0.07, min(c_phase, 1.0 - c_phase))) * smoothstep(0.06, 0.20, elev_l);
		float hachure = smoothstep(0.14, 0.42, slope) * (0.5 + 0.5 * sin(map_uv.x * 1100.0 + map_uv.y * 620.0)) * 0.34;
		float coast_ink = smoothstep(0.22, 0.62, rv.b) * 0.78;
		float border_ink = smoothstep(0.28, 0.84, rv.g);
		float river_ink = smoothstep(0.20, 0.64, rv.r);

		land_col = mix(land_col, ink_dark, clamp(contour * 0.34 + hachure + coast_ink * 0.65, 0.0, 0.82));
		land_col = mix(land_col, (pol.a > 0.9) ? crimson_ink : ink_dark, border_ink * 0.82);
		land_col = mix(land_col, vec3(0.18, 0.28, 0.36), river_ink * 0.76);
		col = mix(sea_col, land_col, smoothstep(0.25, 0.65, land));

		// Subtle rhumb-line navigation grid
		float grid_x = 1.0 - smoothstep(0.0, 0.008, abs(fract(map_uv.x * 12.0) - 0.5));
		float grid_y = 1.0 - smoothstep(0.0, 0.012, abs(fract(map_uv.y * 6.0) - 0.5));
		col = mix(col, ink_dark, max(grid_x, grid_y) * 0.14);
	}

	// Blend crisp 2048px heraldic compass rose, border cartouche & Garamov Domain seals from overlay texture
	vec4 ov = texture(parchment_overlay, uv);
	col = mix(col, ov.rgb, ov.a);

	// Double illuminated brass-gold border rule
	float outer_rule = smoothstep(0.022, 0.026, edge) * (1.0 - smoothstep(0.036, 0.040, edge));
	float inner_rule = smoothstep(0.050, 0.053, edge) * (1.0 - smoothstep(0.057, 0.060, edge));
	gold_mask = clamp(outer_rule + inner_rule * 0.85, 0.0, 1.0);
	col = mix(col, gold_leaf, gold_mask * 0.88);
	col = mix(col, ink_dark, smoothstep(0.040, 0.043, edge) * (1.0 - smoothstep(0.047, 0.050, edge)) * 0.85);

	ALBEDO = col;
	ROUGHNESS = mix(clamp(0.86 + (0.5 - fiber) * 0.08, 0.85, 0.94), 0.34, gold_mask);
	METALLIC = mix(0.0, 0.68, gold_mask);
	SPECULAR = mix(0.24, 0.62, gold_mask);
	SSS_STRENGTH = 0.24 * (1.0 - gold_mask);
	SSS_TRANSMITTANCE_COLOR = vec4(0.86, 0.64, 0.36, 1.0);
	BACKLIGHT = vec3(0.24, 0.16, 0.08) * (1.0 - gold_mask);
}
