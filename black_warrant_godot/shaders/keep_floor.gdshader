shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D normal_tex : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D rough_tex : filter_linear_mipmap, repeat_enable;
uniform bool use_pbr_maps = false;
uniform float tile_scale : hint_range(0.1, 2.0) = 0.34;
uniform float grout_darken : hint_range(0.0, 1.0) = 0.44;

varying vec3 v_world_pos;

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 uv = v_world_pos.xz * tile_scale;
	vec3 col = vec3(0.075, 0.080, 0.088);
	float r_val = 0.84;

	if (use_pbr_maps) {
		vec3 raw = texture(albedo_tex, uv).rgb;
		float luma = dot(raw, vec3(0.299, 0.587, 0.114));
		// Compress bright mortar/grout contrast by ~45% so dark armor and royal carpet command focus
		float grout_mask = smoothstep(0.12, 0.36, luma);
		vec3 compressed = mix(raw, raw * (1.0 - grout_darken), grout_mask);
		// Deep cool-charcoal northern slate grading
		float c_luma = dot(compressed, vec3(0.299, 0.587, 0.114));
		col = mix(compressed, vec3(c_luma), 0.42) * vec3(0.23, 0.25, 0.28);
		NORMAL_MAP = texture(normal_tex, uv).rgb;
		NORMAL_MAP_DEPTH = 0.95;
		r_val = texture(rough_tex, uv).r;
	}

	// Analytic contact AO darkening along Keep outer walls, colonnade bases & War Table footprint (zero SSAO stall!)
	float wall_x = smoothstep(8.2, 11.4, abs(v_world_pos.x));
	float wall_z = smoothstep(12.2, 15.2, abs(v_world_pos.z));
	float table_ao = exp(-pow(v_world_pos.x * 0.42, 2.0) - pow((v_world_pos.z + 2.2) * 0.72, 2.0)) * 0.38;
	float col_ao = 0.0;
	for (int cz = -1; cz <= 1; cz++) {
		float dz = abs(abs(v_world_pos.z) - (cz == 0 ? 3.5 : 10.0));
		float dx = abs(abs(v_world_pos.x) - 7.2);
		col_ao = max(col_ao, exp(-(dx * dx + dz * dz) * 1.15) * 0.48);
	}
	float contact_ao = clamp(1.0 - max(max(wall_x, wall_z) * 0.44, max(table_ao, col_ao)), 0.42, 1.0);
	float hearth_glaze = exp(-pow(v_world_pos.x * 0.28, 2.0) - pow((v_world_pos.z + 13.0) * 0.32, 2.0)) * 0.28;

	ALBEDO = col;
	ROUGHNESS = clamp(0.78 + r_val * 0.16 - hearth_glaze * 0.42, 0.36, 0.94);
	METALLIC = 0.02;
	SPECULAR = mix(0.28, 0.56, hearth_glaze);
	AO = contact_ao;
}
