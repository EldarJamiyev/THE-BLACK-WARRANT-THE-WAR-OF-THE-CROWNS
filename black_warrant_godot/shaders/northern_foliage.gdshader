shader_type spatial;
render_mode cull_disabled, depth_draw_opaque, diffuse_burley, specular_schlick_ggx;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_enable;
uniform vec4 tint_color : source_color = vec4(0.76, 0.86, 0.72, 1.0);
uniform float near_scissor : hint_range(0.05, 0.8) = 0.40;
uniform float far_scissor : hint_range(0.02, 0.35) = 0.08;
uniform float fade_distance : hint_range(30.0, 300.0) = 135.0;
uniform float roughness_val : hint_range(0.5, 1.0) = 0.88;

varying float v_cam_dist;

void vertex() {
	vec3 world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_cam_dist = length(CAMERA_POSITION_WORLD - world_pos);
}

void fragment() {
	vec4 tex = texture(albedo_tex, UV);
	float dist_f = clamp(v_cam_dist / fade_distance, 0.0, 1.0);
	// Mipmap alpha-coverage compensation: prevents box-filtered mipmaps from eroding conifer needles into bare sticks!
	float alpha_boost = mix(1.0, 2.35, dist_f);
	ALPHA = clamp(tex.a * alpha_boost, 0.0, 1.0);
	ALPHA_SCISSOR_THRESHOLD = mix(near_scissor, far_scissor, dist_f);
	ALBEDO = tex.rgb * tint_color.rgb * mix(1.0, 0.82, dist_f);
	ROUGHNESS = roughness_val;
	METALLIC = 0.0;
	BACKLIGHT = vec3(0.16, 0.24, 0.12);
}
