shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec4 cloth_color : source_color = vec4(0.11, 0.11, 0.13, 1.0);
uniform vec4 trim_color : source_color = vec4(0.50, 0.12, 0.13, 1.0);
uniform vec4 gold_hem : source_color = vec4(0.74, 0.58, 0.27, 1.0);
uniform sampler2D fabric_normal : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D fabric_rough : filter_linear_mipmap, repeat_enable;
uniform bool use_fabric_maps = false;
uniform float wind_strength : hint_range(0.0, 0.4) = 0.055;
uniform float wind_speed : hint_range(0.5, 6.0) = 1.85;

varying vec2 v_uv;

void vertex() {
	v_uv = UV;
	// Smooth cubic shoulder pin & broad low-frequency wave eliminating harsh vertical crease ridges
	float pin = pow(smoothstep(0.06, 0.95, UV.y), 1.35);
	float ph1 = TIME * wind_speed + UV.x * 2.1 + UV.y * 2.6;
	float ph2 = TIME * (wind_speed * 1.28) - UV.x * 1.5 + UV.y * 3.4;
	float disp_z = (sin(ph1) * 0.68 + cos(ph2) * 0.32) * wind_strength * pin;
	float disp_x = sin(TIME * wind_speed * 0.75 + UV.y * 2.8) * wind_strength * 0.22 * pin;
	VERTEX.z += disp_z;
	VERTEX.x += disp_x;

	// Analytical smooth normal update matching the displaced wool drape
	float dz_du = (cos(ph1) * 2.1 * 0.68 + sin(ph2) * 1.5 * 0.32) * wind_strength * pin;
	float dz_dv = (cos(ph1) * 2.6 * 0.68 - sin(ph2) * 3.4 * 0.32) * wind_strength * pin;
	NORMAL = normalize(vec3(-dz_du * 0.55, -dz_dv * 0.30, -1.0));
}

void fragment() {
	vec2 f_uv = v_uv * vec2(3.5, 6.0);
	float weave = sin(v_uv.x * 160.0) * sin(v_uv.y * 220.0) * 0.022;
	vec3 col = FRONT_FACING ? cloth_color.rgb : trim_color.rgb;
	float hem_crimson = smoothstep(0.86, 0.885, v_uv.y);
	float hem_gold = smoothstep(0.845, 0.86, v_uv.y) * (1.0 - smoothstep(0.875, 0.892, v_uv.y));
	float side_gold = (1.0 - smoothstep(0.02, 0.048, min(v_uv.x, 1.0 - v_uv.x))) * 0.65;
	col = mix(col, trim_color.rgb, hem_crimson * 0.85);
	col = mix(col, gold_hem.rgb, max(hem_gold, side_gold * 0.5));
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
