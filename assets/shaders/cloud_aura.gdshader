shader_type canvas_item;

uniform vec4 element_tint : source_color = vec4(0.97, 0.98, 1.0, 1.0);
uniform float tint_strength : hint_range(0.0, 1.0) = 0.0;
uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;
uniform float aura_pulse : hint_range(0.0, 1.0) = 0.0;

void fragment() {
	vec4 tex = texture(TEXTURE, UV);
	if (tex.a <= 0.01) {
		discard;
	}

	// Teinte les zones claires de vapeur sans écraser les yeux sombres
	float luminance = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
	float mask = smoothstep(0.42, 0.92, luminance);
	vec3 tinted = mix(tex.rgb, tex.rgb * element_tint.rgb * 1.12, tint_strength * mask);

	// Légère luminescence lors d'une transformation ou d'un vol plané
	float pulse = (sin(TIME * 7.0) * 0.5 + 0.5) * aura_pulse * mask * 0.25;
	tinted += element_tint.rgb * pulse;

	// Flash blanc (impact ou changement d'élément)
	vec3 final_rgb = mix(tinted, vec3(1.0), flash_amount);
	COLOR = vec4(final_rgb, tex.a);
}
