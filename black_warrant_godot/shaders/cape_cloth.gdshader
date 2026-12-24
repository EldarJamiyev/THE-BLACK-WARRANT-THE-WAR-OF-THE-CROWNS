shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec4 cloth_color : source_color = vec4(0.11, 0.11, 0.13, 1.0);
uniform vec4 trim_color : source_color = vec4(0.58, 0.14, 0.15, 1.0);
uniform vec4 gold_hem : source_color = vec4(0.76, 0.60, 0.28, 1.0);
uniform float wind_strength : hint_range(0.0, 0.4) = 0.12;
uniform float wind_speed : hint_range(0.5, 6.0) = 2.4;

varying vec2 v_uv;

void vertex() {
	v_uv = UV;
	// Pin top shoulder seam (UV.y == 0), billow smoothly toward hem (UV.y == 1)
	float pin = smoothstep(0.05, 0.95, UV.y);
	float wave1 = sin(TIME * wind_speed + UV.x * 5.2 + UV.y * 3.8);
	float wave2 = cos(TIME * (wind_speed * 1.37) - UV.x * 3.4 + UV.y * 5.5);
	VERTEX.z += (wave1 * 0.65 + wave2 * 0.35) * wind_strength * pin;
	VERTEX.x += sin(TIME * wind_speed * 0.8 + UV.y * 4.0) * wind_strength * 0.32 * pin;
}

void fragment() {
	// Heavy northern wool weave texture + crimson inner lining / gold hem band
	float weave = sin(v_uv.x * 160.0) * sin(v_uv.y * 220.0) * 0.03;
	vec3 col = FRONT_FACING ? cloth_color.rgb : trim_color.rgb;
	// Ornate crimson & hammered-brass hem along bottom 10% of cloak
	float hem_crimson = smoothstep(0.86, 0.88, v_uv.y);
	float hem_gold = smoothstep(0.845, 0.86, v_uv.y) * (1.0 - smoothstep(0.875, 0.89, v_uv.y));
	float side_gold = (1.0 - smoothstep(0.02, 0.045, min(v_uv.x, 1.0 - v_uv.x))) * 0.65;
	col = mix(col, trim_color.rgb, hem_crimson * 0.85);
	col = mix(col, gold_hem.rgb, max(hem_gold, side_gold * 0.5));
	col *= (0.94 + weave);

	ALBEDO = col;
	ROUGHNESS = mix(0.88, 0.36, max(hem_gold, side_gold * 0.5));
	METALLIC = mix(0.02, 0.72, max(hem_gold, side_gold * 0.5));
}
