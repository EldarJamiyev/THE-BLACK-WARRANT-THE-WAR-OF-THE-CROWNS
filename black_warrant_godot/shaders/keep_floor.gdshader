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

	ALBEDO = col;
	ROUGHNESS = clamp(0.76 + r_val * 0.18, 0.76, 0.94);
	METALLIC = 0.02;
	SPECULAR = 0.26;
}
