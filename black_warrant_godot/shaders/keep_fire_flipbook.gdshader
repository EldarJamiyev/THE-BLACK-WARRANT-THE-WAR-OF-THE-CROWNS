shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, unshaded;

// 4x4 animated tapered fire-tongue billboard (blend_mix prevents additive peach/white blowout under AgX).
uniform sampler2D flipbook_tex : source_color, filter_linear_mipmap, repeat_disable;
uniform int h_frames = 4;
uniform int v_frames = 4;
uniform float anim_fps : hint_range(4.0, 32.0) = 15.0;
uniform float intensity : hint_range(0.4, 2.5) = 1.25;
uniform float shimmer_amp : hint_range(0.0, 0.08) = 0.028;

varying vec4 v_col;
varying float v_seed;

void vertex() {
	v_col = COLOR;
	v_seed = INSTANCE_CUSTOM.x * 16.0 + INSTANCE_CUSTOM.y * 7.0;
	// Y-axis cylindrical billboard so flame tongues stay upright and face camera naturally
	vec3 world_pos = MODEL_MATRIX[3].xyz;
	vec3 to_cam = CAMERA_POSITION_WORLD - world_pos;
	to_cam.y = 0.0;
	vec3 fwd = length(to_cam) > 0.001 ? normalize(to_cam) : vec3(0.0, 0.0, 1.0);
	vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
	vec3 up = vec3(0.0, 1.0, 0.0);
	float sx = length(MODEL_MATRIX[0].xyz);
	float sy = length(MODEL_MATRIX[1].xyz);
	mat4 bb = mat4(
		vec4(right * sx, 0.0),
		vec4(up * sy, 0.0),
		vec4(fwd * sx, 0.0),
		MODEL_MATRIX[3]
	);
	MODELVIEW_MATRIX = VIEW_MATRIX * bb;
}

void fragment() {
	int total = max(1, h_frames * v_frames);
	float frame_f = mod(TIME * anim_fps + v_seed, float(total));
	int f0 = int(floor(frame_f));
	int f1 = (f0 + 1) % total;
	float blend_t = fract(frame_f);

	vec2 uv_wobble = UV;
	uv_wobble.x += sin(UV.y * 10.0 - TIME * 12.0 + v_seed) * shimmer_amp * (1.0 - UV.y);
	uv_wobble = clamp(uv_wobble, vec2(0.02), vec2(0.98));

	vec2 cell = vec2(1.0 / float(h_frames), 1.0 / float(v_frames));
	vec2 uv0 = (vec2(float(f0 % h_frames), float(f0 / h_frames)) + uv_wobble) * cell;
	vec2 uv1 = (vec2(float(f1 % h_frames), float(f1 / h_frames)) + uv_wobble) * cell;
	vec4 sample_col = mix(texture(flipbook_tex, uv0), texture(flipbook_tex, uv1), blend_t);

	// Analytic tapered teardrop silhouette + radial feather so quad borders NEVER show!
	float v_up = 1.0 - UV.y; // 0=base, 1=tip
	float taper_w = max(0.04, sin(pow(clamp(v_up, 0.0, 1.0), 0.72) * 3.14159) * 0.44 * (1.0 - v_up * 0.35));
	float dx = abs(UV.x - 0.5) / taper_w;
	float tear_mask = clamp(1.0 - dx * dx, 0.0, 1.0) * smoothstep(0.0, 0.16, v_up) * smoothstep(1.0, 0.74, v_up);
	float core_hot = clamp((1.0 - dx * 1.4) * smoothstep(0.08, 0.45, v_up) * (1.0 - smoothstep(0.45, 0.88, v_up)), 0.0, 1.0);

	vec3 fire_rgb = mix(vec3(0.92, 0.24, 0.03), vec3(1.0, 0.82, 0.36), core_hot);
	vec3 final_col = mix(sample_col.rgb, fire_rgb, 0.55) * v_col.rgb * intensity;
	float alpha = sample_col.a * v_col.a * tear_mask;

	ALBEDO = final_col;
	ALPHA = clamp(alpha, 0.0, 0.92);
}
