shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_enable;
uniform bool has_albedo_tex = false;
uniform sampler2D vat_pos_tex : filter_nearest, repeat_disable;
uniform bool has_vat_tex = false;
uniform vec3 vat_delta_min = vec3(-0.6, -1.2, -0.6);
uniform vec3 vat_delta_max = vec3(0.6, 1.2, 0.6);
uniform float vat_tex_height = 88.0;

// Per-archetype cultural PBR armor/surcoat/roughness profile (zero glossy red clones!)
uniform vec3 culture_base_tint = vec3(0.28, 0.29, 0.31);
uniform vec3 culture_trim_tint = vec3(0.42, 0.34, 0.24);
uniform float culture_roughness_bias = 0.0;
uniform float culture_metallic_bias = 0.0;

// Clip metadata encoded as vec2(start_row, frame_count)
// Clips: 0=idle, 1=walk, 2=run, 3=charge, 4=attack, 5=shield_raise, 6=death
uniform vec2 clip_idle = vec2(0.0, 12.0);
uniform vec2 clip_walk = vec2(12.0, 12.0);
uniform vec2 clip_run = vec2(24.0, 12.0);
uniform vec2 clip_charge = vec2(36.0, 12.0);
uniform vec2 clip_attack = vec2(48.0, 14.0);
uniform vec2 clip_shield = vec2(62.0, 10.0);
uniform vec2 clip_death = vec2(72.0, 16.0);

varying vec4 v_inst_col;
varying float v_flash;
varying float v_rough_var;
varying float v_local_y;

void vertex() {
	v_inst_col = COLOR;
	v_local_y = VERTEX.y;
	// INSTANCE_CUSTOM: x=phase, y=clip_id (0..6), z=anim_speed, w=flash_amount
	float phase = INSTANCE_CUSTOM.x;
	float clip_f = floor(INSTANCE_CUSTOM.y + 0.5);
	float anim_speed = INSTANCE_CUSTOM.z;
	v_flash = INSTANCE_CUSTOM.w;
	v_rough_var = fract(phase * 1.6180339) * 0.14;

	vec2 clip_meta = clip_idle;
	bool is_death = false;
	if (clip_f > 5.5) {
		clip_meta = clip_death;
		is_death = true;
	} else if (clip_f > 4.5) {
		clip_meta = clip_shield;
	} else if (clip_f > 3.5) {
		clip_meta = clip_attack;
	} else if (clip_f > 2.5) {
		clip_meta = clip_charge;
	} else if (clip_f > 1.5) {
		clip_meta = clip_run;
	} else if (clip_f > 0.5) {
		clip_meta = clip_walk;
	}

	if (has_vat_tex) {
		float f_cnt = max(1.0, clip_meta.y);
		float frame_idx = is_death
			? clamp(phase * f_cnt, 0.0, f_cnt - 1.0)
			: mod(TIME * max(0.5, anim_speed) + phase * f_cnt, f_cnt);
		float row_f = clip_meta.x + frame_idx;
		float v_coord = (row_f + 0.5) / max(1.0, vat_tex_height);
		vec3 enc = texture(vat_pos_tex, vec2(UV2.x, v_coord)).rgb;
		VERTEX += mix(vat_delta_min, vat_delta_max, enc);
	} else {
		float h_factor = clamp(VERTEX.y / 1.85, 0.0, 1.0);
		float t = TIME * max(0.5, anim_speed) + phase * 6.28318;
		if (is_death) {
			float tmp_y = VERTEX.y;
			VERTEX.y = max(0.05, VERTEX.z * 0.25 + 0.08);
			VERTEX.z = tmp_y;
		} else {
			VERTEX.y += abs(sin(t)) * 0.06 * clamp(anim_speed * 0.14, 0.0, 1.0);
			VERTEX.x += sin(t) * 0.055 * h_factor;
		}
	}
}

void fragment() {
	vec3 tex_rgb = has_albedo_tex ? texture(albedo_tex, UV).rgb : vec3(0.32, 0.30, 0.28);
	float luma = dot(tex_rgb, vec3(0.299, 0.587, 0.114));
	// Blend cultural armor/surcoat & trim (torso/shoulder trim separates silhouettes cleanly)
	float trim_mask = smoothstep(1.12, 1.48, v_local_y) * (1.0 - smoothstep(1.62, 1.82, v_local_y)) * 0.65;
	vec3 arch_col = mix(culture_base_tint, culture_trim_tint, trim_mask);
	vec3 inst_mix = mix(arch_col, v_inst_col.rgb, 0.35);
	vec3 tinted = mix(tex_rgb, tex_rgb * inst_mix * 1.60 + inst_mix * 0.13, 0.52);

	float metal_est = clamp(smoothstep(0.34, 0.62, luma) * 0.54 + culture_metallic_bias, 0.08, 0.62);
	ALBEDO = mix(tinted, vec3(0.95, 0.88, 0.74), clamp(v_flash, 0.0, 1.0));
	METALLIC = metal_est;
	ROUGHNESS = clamp(0.50 + v_rough_var + culture_roughness_bias + (1.0 - metal_est) * 0.24, 0.42, 0.94);
}
