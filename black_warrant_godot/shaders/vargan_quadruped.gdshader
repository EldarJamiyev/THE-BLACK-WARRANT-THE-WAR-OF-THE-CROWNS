shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_burley, specular_schlick_ggx;

// Preserves Vargan's canonical wolf fur/eye textures while adding procedural quadruped chest breathing,
// ear perk/twitch, expressive tail wag, resting hearth-rug settle, and diagonal quadruped trot stride.
uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_enable;
uniform bool has_albedo_tex = false;
uniform vec4 tint_color : source_color = vec4(0.46, 0.44, 0.43, 1.0);
uniform float roughness_val : hint_range(0.1, 1.0) = 0.80;
uniform float metallic_val : hint_range(0.0, 1.0) = 0.02;
uniform float breath_phase = 0.0;
uniform float trot_phase = 0.0;
uniform float trot_blend : hint_range(0.0, 1.0) = 0.0;
uniform float tail_wag : hint_range(0.0, 1.0) = 0.25;
uniform float ear_twitch : hint_range(0.0, 1.0) = 0.0;
uniform float rest_blend : hint_range(0.0, 1.0) = 0.0;
uniform float head_yaw : hint_range(-0.65, 0.65) = 0.0;

void vertex() {
	vec3 v = VERTEX;

	// 1. Hearth-rug resting settle: gently lowers body & tucks legs while keeping paws grounded on rug
	float torso_h = smoothstep(0.12, 0.62, v.y);
	v.y -= rest_blend * torso_h * 0.24;
	float leg_fold = (1.0 - smoothstep(0.05, 0.45, v.y)) * smoothstep(0.02, 0.14, v.y);
	v.z += rest_blend * leg_fold * sign(v.z) * 0.06;

	// 2. Organic chest & ribcage breathing expansion (z in [-0.15..0.52], y in [0.42..0.84])
	float chest_z = smoothstep(-0.22, 0.10, v.z) * (1.0 - smoothstep(0.38, 0.66, v.z));
	float chest_y = smoothstep(0.36, 0.56, v.y) * (1.0 - smoothstep(0.76, 0.94, v.y));
	float breath = sin(breath_phase) * 0.018 * (1.0 + rest_blend * 0.35);
	v.x += sign(v.x) * breath * chest_z * chest_y;
	v.y += breath * 0.65 * chest_z * chest_y;

	// 3. Head/neck attentive turn toward Eldar (+Z front half above shoulders)
	float head_mask = smoothstep(0.45, 0.72, v.z) * smoothstep(0.48, 0.78, v.y);
	if (head_mask > 0.001) {
		float ang = head_yaw * head_mask;
		vec2 rel = vec2(v.x, v.z - 0.52);
		float ca = cos(ang);
		float sa = sin(ang);
		v.x = rel.x * ca + rel.y * sa;
		v.z = 0.52 - rel.x * sa + rel.y * ca;
	}

	// 4. Ear perk & alert twitch at upper crown (z > 0.56, y > 0.88)
	float ear_mask = smoothstep(0.54, 0.74, v.z) * smoothstep(0.86, 0.98, v.y);
	v.y += ear_mask * ear_twitch * 0.018;
	v.x += ear_mask * sign(v.x) * sin(breath_phase * 3.2) * ear_twitch * 0.012;

	// 5. Expressive highland-wolf tail sway (-Z rear extremity)
	float tail_mask = smoothstep(-0.36, -0.78, v.z);
	float wag_speed = mix(2.4, 7.8, tail_wag);
	float wag_amp = mix(0.025, 0.11, tail_wag);
	v.x += sin(TIME * wag_speed) * wag_amp * tail_mask;
	v.y += (0.04 * tail_wag - 0.03 * rest_blend) * tail_mask;

	// 6. Quadruped diagonal trot leg swing (FL+RR vs FR+RL) & shoulder bob when trotting
	if (trot_blend > 0.005) {
		float leg_mask = (1.0 - smoothstep(0.32, 0.54, v.y)) * smoothstep(0.0, 0.06, v.y);
		float is_front = step(0.0, v.z);
		float is_right = step(0.0, v.x);
		float diag_sign = (abs(is_front - is_right) < 0.5) ? 1.0 : -1.0;
		float stride = sin(trot_phase * diag_sign + (diag_sign < 0.0 ? 3.14159 : 0.0));
		float lift = max(0.0, cos(trot_phase + (diag_sign < 0.0 ? 3.14159 : 0.0)));
		v.z += stride * 0.16 * leg_mask * trot_blend;
		v.y += lift * 0.075 * leg_mask * trot_blend;
		v.y += abs(sin(trot_phase)) * 0.032 * torso_h * trot_blend;
	}

	VERTEX = v;
}

void fragment() {
	vec3 base = has_albedo_tex ? (texture(albedo_tex, UV).rgb * tint_color.rgb) : tint_color.rgb;
	ALBEDO = base;
	ROUGHNESS = roughness_val;
	METALLIC = metallic_val;
	SPECULAR = 0.34;
}
