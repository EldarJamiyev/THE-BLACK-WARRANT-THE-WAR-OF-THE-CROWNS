shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec4 cloth_color : source_color = vec4(0.11, 0.11, 0.13, 1.0);
uniform vec4 trim_color : source_color = vec4(0.50, 0.12, 0.13, 1.0);
uniform vec4 gold_hem : source_color = vec4(0.74, 0.58, 0.27, 1.0);
uniform sampler2D fabric_normal : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D fabric_rough : filter_linear_mipmap, repeat_enable;
uniform bool use_fabric_maps = false;
uniform float wind_strength : hint_range(0.0, 0.4) = 0.042;
uniform float wind_speed : hint_range(0.5, 6.0) = 1.65;
uniform float move_sway : hint_range(0.0, 1.0) = 0.0;

varying vec2 v_uv;

void vertex() {
	v_uv = UV;
	// Natural wool gravity drape (pulls hem smoothly downward instead of rigid plywood projection) + walk lag sway
	float pin = pow(smoothstep(0.05, 0.96, UV.y), 1.45);
	float gravity_drop = pin * (0.14 * (1.0 - move_sway * 0.55));
	float walk_trail = pin * move_sway * 0.16;
	float ph1 = TIME * (wind_speed + move_sway * 2.2) + UV.x * 2.4 + UV.y * 3.1;
	float ph2 = TIME * (wind_speed * 1.32) - UV.x * 1.8 + UV.y * 4.0;
	float amp = wind_strength * (1.0 + move_sway * 1.4);
	float disp_z = (sin(ph1) * 0.65 + cos(ph2) * 0.35) * amp * pin - walk_trail;
	float disp_x = sin(TIME * (wind_speed * 0.85 + move_sway * 1.6) + UV.y * 3.0) * amp * 0.35 * pin;
	VERTEX.y -= gravity_drop;
	VERTEX.z = mix(VERTEX.z, VERTEX.z * 0.45, pin * (1.0 - move_sway * 0.5)) + disp_z;
	VERTEX.x += disp_x;

	float dz_du = (cos(ph1) * 2.4 * 0.65 + sin(ph2) * 1.8 * 0.35) * amp * pin;
	float dz_dv = (cos(ph1) * 3.1 * 0.65 - sin(ph2) * 4.0 * 0.35) * amp * pin;
	NORMAL = normalize(vec3(-dz_du * 0.50, -dz_dv * 0.28, -1.0));
}

void fragment() {
	vec2 f_uv = v_uv * vec2(3.5, 6.0);
	float weave = sin(v_uv.x * 160.0) * sin(v_uv.y * 220.0) * 0.020;
	// Consistent dark wool exterior with crimson lining only on underside (zero jagged crimson/black patch bleed!)
	vec3 col = FRONT_FACING ? cloth_color.rgb : mix(cloth_color.rgb, trim_color.rgb, 0.65);
	float hem_crimson = smoothstep(0.87, 0.90, v_uv.y);
	float hem_gold = smoothstep(0.855, 0.87, v_uv.y) * (1.0 - smoothstep(0.885, 0.902, v_uv.y));
	float side_gold = (1.0 - smoothstep(0.02, 0.045, min(v_uv.x, 1.0 - v_uv.x))) * 0.55;
	col = mix(col, trim_color.rgb, hem_crimson * 0.80);
	col = mix(col, gold_hem.rgb, max(hem_gold, side_gold * 0.45));
	col *= (0.95 + weave);

	if (use_fabric_maps) {
		NORMAL_MAP = texture(fabric_normal, f_uv).rgb;
		NORMAL_MAP_DEPTH = 0.72;
	}
	float r_map = use_fabric_maps ? texture(fabric_rough, f_uv).r : 0.88;
	ALBEDO = col;
	ROUGHNESS = mix(clamp(0.84 + r_map * 0.12, 0.84, 0.96), 0.40, max(hem_gold, side_gold * 0.5));
	METALLIC = mix(0.02, 0.55, max(hem_gold, side_gold * 0.5));
}
