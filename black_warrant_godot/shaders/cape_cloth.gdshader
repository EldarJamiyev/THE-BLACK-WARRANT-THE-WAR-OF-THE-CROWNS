shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec4 cloth_color : source_color = vec4(0.10, 0.105, 0.125, 1.0);
uniform vec4 trim_color : source_color = vec4(0.46, 0.11, 0.12, 1.0);
uniform vec4 gold_hem : source_color = vec4(0.74, 0.58, 0.27, 1.0);
uniform sampler2D fabric_normal : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D fabric_rough : filter_linear_mipmap, repeat_enable;
uniform bool use_fabric_maps = false;
uniform float wind_strength : hint_range(0.0, 0.35) = 0.14;
uniform float wind_speed : hint_range(0.5, 6.0) = 2.15;
uniform float move_sway : hint_range(0.0, 1.0) = 0.0;
uniform float mounted_clamp : hint_range(0.0, 1.0) = 0.0;

varying vec2 v_uv;

void vertex() {
	v_uv = UV;
	float pin = pow(smoothstep(0.06, 0.96, UV.y), 1.45);
	float idle_grav = (1.0 - smoothstep(0.02, 0.28, move_sway)) * pin;
	float walk_trail = clamp(pin * (move_sway * 0.14 + mounted_clamp * 0.26), 0.0, 0.32);
	float ph1 = TIME * (wind_speed + move_sway * 2.2) + UV.x * 3.8 + UV.y * 4.2;
	float ph2 = TIME * (wind_speed * 1.42) - UV.x * 2.6 + UV.y * 5.1;
	float amp = min(wind_strength * (1.0 + move_sway * 1.15), 0.22);
	float disp_z = clamp((sin(ph1) * 0.65 + cos(ph2) * 0.35) * amp * pin - walk_trail + idle_grav * 0.04, -0.34, 0.22);
	float disp_x = clamp(sin(TIME * (wind_speed * 0.95 + move_sway * 1.5) + UV.y * 3.4) * amp * 0.38 * pin, -0.10, 0.10);
	VERTEX.z += disp_z;
	VERTEX.y += mounted_clamp * pin * 0.38 - idle_grav * 0.02 * (1.0 - mounted_clamp);
	VERTEX.x += disp_x;
	float pleat_dx = cos(UV.x * 15.7079) * 0.22 * pin;
	float dz_du = (cos(ph1) * 3.2 * 0.65 + sin(ph2) * 2.1 * 0.35) * amp * pin + pleat_dx;
	float dz_dv = (cos(ph1) * 3.4 * 0.65 - sin(ph2) * 4.2 * 0.35) * amp * pin;
	NORMAL = normalize(vec3(-dz_du * 0.55, -dz_dv * 0.25, -1.0));
}

void fragment() {
	vec2 f_uv = v_uv * vec2(3.5, 5.5);
	float weave = sin(v_uv.x * 150.0) * sin(v_uv.y * 210.0) * 0.018;
	float pleat_ao = 0.86 + 0.14 * cos(v_uv.x * 15.7079) * smoothstep(0.1, 0.85, v_uv.y);
	vec3 col = FRONT_FACING ? cloth_color.rgb : mix(cloth_color.rgb, trim_color.rgb, 0.62);
	float hem_crimson = smoothstep(0.87, 0.905, v_uv.y);
	float hem_gold = smoothstep(0.855, 0.872, v_uv.y) * (1.0 - smoothstep(0.888, 0.904, v_uv.y));
	float side_gold = (1.0 - smoothstep(0.02, 0.045, min(v_uv.x, 1.0 - v_uv.x))) * 0.48;
	float gold_m = max(hem_gold, side_gold * 0.45);
	col = mix(col, trim_color.rgb, hem_crimson * 0.78);
	col = mix(col, gold_hem.rgb, max(hem_gold, side_gold * 0.42));
	col *= (0.94 + weave) * pleat_ao;
	if (use_fabric_maps) {
		NORMAL_MAP = texture(fabric_normal, f_uv).rgb;
		NORMAL_MAP_DEPTH = 0.72;
	}
	float r_map = use_fabric_maps ? texture(fabric_rough, f_uv).r : 0.90;
	ALBEDO = col;
	ROUGHNESS = mix(clamp(0.86 + r_map * 0.10, 0.86, 0.96), 0.38, gold_m);
	METALLIC = mix(0.02, 0.56, gold_m);
	SSS_STRENGTH = 0.18 * (1.0 - gold_m);
	SSS_TRANSMITTANCE_COLOR = vec4(0.45, 0.30, 0.28, 1.0);
	BACKLIGHT = mix(vec3(0.14, 0.12, 0.11), vec3(0.0), gold_m);
	AO = clamp(pleat_ao, 0.50, 1.0);
}
