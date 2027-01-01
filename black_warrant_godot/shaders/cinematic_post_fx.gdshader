shader_type canvas_item;
// Single-pass CinematicPostFX: 3D Filmic LUT blend, subtle vignette, luma-weighted 35mm grain,
// warm fire halation, and radial gallop + directional melee-swing blur (center reticle stays sharp).

uniform sampler2D screen_tex : hint_screen_texture, repeat_disable, filter_linear;
uniform sampler3D lut_a : filter_linear, repeat_disable;
uniform sampler3D lut_b : filter_linear, repeat_disable;
uniform float lut_blend = 1.0;
uniform float lut_strength = 0.85;
uniform float grade_contrast = 1.0;
uniform float grade_saturation = 1.0;
uniform float vignette_strength = 0.16;
uniform float grain_strength = 0.018;
uniform float halation_strength = 0.08;
uniform float radial_blur_strength = 0.0;
uniform float melee_blur_strength = 0.0;
uniform vec2 melee_blur_dir = vec2(1.0, 0.0);
uniform float time_sec = 0.0;

float hash12(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 to_center = uv - vec2(0.5);
	float dist = length(to_center);
	// Preserve 100% razor-sharp center combat reticle.
	float edge_mask = smoothstep(0.10, 0.46, dist);

	vec3 col = texture(screen_tex, uv).rgb;
	float total_blur = radial_blur_strength + melee_blur_strength;
	if (total_blur > 0.002 && edge_mask > 0.001) {
		vec2 dir_r = (dist > 0.001 ? normalize(to_center) : vec2(0.0)) * radial_blur_strength * 0.014;
		vec2 dir_m = normalize(melee_blur_dir + vec2(0.0001, 0.0)) * melee_blur_strength * 0.012;
		vec2 step_uv = (dir_r + dir_m) * edge_mask;
		vec3 acc = col * 0.40;
		acc += texture(screen_tex, clamp(uv + step_uv * 0.45, vec2(0.001), vec2(0.999))).rgb * 0.20;
		acc += texture(screen_tex, clamp(uv - step_uv * 0.45, vec2(0.001), vec2(0.999))).rgb * 0.20;
		acc += texture(screen_tex, clamp(uv + step_uv, vec2(0.001), vec2(0.999))).rgb * 0.10;
		acc += texture(screen_tex, clamp(uv - step_uv, vec2(0.001), vec2(0.999))).rgb * 0.10;
		col = acc;
	}

	// Subtle warm fire/brazier halation around high-luminance amber lights.
	if (halation_strength > 0.001) {
		vec3 h_tap = texture(screen_tex, clamp(uv + vec2(0.0028, 0.0), vec2(0.001), vec2(0.999))).rgb;
		h_tap += texture(screen_tex, clamp(uv - vec2(0.0028, 0.0), vec2(0.001), vec2(0.999))).rgb;
		h_tap += texture(screen_tex, clamp(uv + vec2(0.0, 0.0042), vec2(0.001), vec2(0.999))).rgb;
		h_tap += texture(screen_tex, clamp(uv - vec2(0.0, 0.0042), vec2(0.001), vec2(0.999))).rgb;
		h_tap *= 0.25;
		float h_luma = dot(h_tap, vec3(0.2126, 0.7152, 0.0722));
		float h_mask = smoothstep(0.76, 1.0, h_luma);
		col += vec3(1.0, 0.48, 0.16) * (h_mask * halation_strength * 0.35);
	}

	// 3D LUT cross-blend (neutral bypass when lut_strength <= 0.001).
	if (lut_strength > 0.001) {
		vec3 lut_uv = clamp(col, vec3(0.0), vec3(1.0));
		lut_uv = (lut_uv * 31.0 + 0.5) / 32.0;
		vec3 ca = texture(lut_a, lut_uv).rgb;
		vec3 cb = texture(lut_b, lut_uv).rgb;
		vec3 graded = mix(ca, cb, clamp(lut_blend, 0.0, 1.0));
		col = mix(col, graded, clamp(lut_strength, 0.0, 1.0));
	}

	if (abs(grade_contrast - 1.0) > 0.001) {
		col = clamp((col - 0.5) * grade_contrast + 0.5, vec3(0.0), vec3(1.0));
	}
	if (abs(grade_saturation - 1.0) > 0.001) {
		float l_sat = dot(col, vec3(0.2126, 0.7152, 0.0722));
		col = clamp(mix(vec3(l_sat), col, grade_saturation), vec3(0.0), vec3(1.0));
	}

	// Luma-weighted subtle 35mm grain (stronger in midtones, invisible in pure black/snow glare).
	if (grain_strength > 0.0005) {
		float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
		float mid_w = clamp(1.0 - abs(luma - 0.45) * 2.0, 0.15, 1.0);
		float n = hash12(FRAGCOORD.xy + vec2(time_sec * 60.0, time_sec * 37.0)) - 0.5;
		col = clamp(col + n * grain_strength * mid_w, vec3(0.0), vec3(1.0));
	}

	// Subtle optical vignette.
	if (vignette_strength > 0.001) {
		float vig = smoothstep(0.32, 0.90, dist);
		col *= 1.0 - vig * vignette_strength;
	}

	COLOR = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}
