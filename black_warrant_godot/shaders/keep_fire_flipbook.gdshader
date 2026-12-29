shader_type spatial;
render_mode blend_add, depth_draw_never, cull_disabled, unshaded;

// 4x4 animated fire flipbook billboard for Keep3D hearths, watch braziers, torches & candles.
uniform sampler2D flipbook_tex : source_color, filter_linear_mipmap, repeat_disable;
uniform int h_frames = 4;
uniform int v_frames = 4;
uniform float anim_fps : hint_range(4.0, 32.0) = 16.0;
uniform float intensity : hint_range(0.4, 3.5) = 1.65;
uniform float shimmer_amp : hint_range(0.0, 0.08) = 0.025;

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
	uv_wobble.x += sin(UV.y * 9.0 - TIME * 11.0 + v_seed) * shimmer_amp * (1.0 - UV.y);
	uv_wobble = clamp(uv_wobble, vec2(0.01), vec2(0.99));

	vec2 cell = vec2(1.0 / float(h_frames), 1.0 / float(v_frames));
	vec2 uv0 = (vec2(float(f0 % h_frames), float(f0 / h_frames)) + uv_wobble) * cell;
	vec2 uv1 = (vec2(float(f1 % h_frames), float(f1 / h_frames)) + uv_wobble) * cell;

	vec4 s0 = texture(flipbook_tex, uv0);
	vec4 s1 = texture(flipbook_tex, uv1);
	vec4 sample_col = mix(s0, s1, blend_t);

	// Soft radial edge feather to eliminate any quad clipping
	vec2 centered = UV - vec2(0.5, 0.56);
	float edge_fade = smoothstep(0.52, 0.18, length(centered * vec2(1.15, 0.92)));
	float alpha = sample_col.a * v_col.a * edge_fade;

	ALBEDO = sample_col.rgb * v_col.rgb * intensity;
	ALPHA = clamp(alpha, 0.0, 1.0);
}
