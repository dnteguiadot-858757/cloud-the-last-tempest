class_name PixelArtFactory
extends RefCounted
## Générateur procédural de sprites et textures Pixel Art nets (filtrage Nearest).
## Permet au prototype Phase 1 d'être immédiatement jouable et visuellement cohérent
## sans dépendance externe, tout en préparant le remplacement par des planches Aseprite.

const CLOUD_SIZE := 32
const OUTLINE := Color("#4e6288")
const CLOUD_SHADOW := Color("#c4d7f0")
const CLOUD_BASE := Color("#f2f8ff")
const CLOUD_HIGHLIGHT := Color("#ffffff")
const EYE_DARK := Color("#192038")
const EYE_SHINE := Color("#ffffff")
const CHEEK := Color("#f7b7d2")


static func create_cloud_sprite_frames() -> SpriteFrames:
	return create_hero_sprite_frames(&"cloud")


static func create_hero_sprite_frames(hero_type: StringName = &"cloud") -> SpriteFrames:
	var frames := SpriteFrames.new()
	if frames.has_animation(&"default"):
		frames.remove_animation(&"default")

	_add_anim(frames, &"idle", 6.0, true, [
		_draw_hero_frame(hero_type, 0, 0, 1.0, 1.0, "normal", 0),
		_draw_hero_frame(hero_type, 0, -1, 1.02, 0.98, "normal", 1),
		_draw_hero_frame(hero_type, 0, -1, 1.0, 1.0, "normal", 2),
		_draw_hero_frame(hero_type, 0, 0, 0.98, 1.02, "blink", 3),
	])
	_add_anim(frames, &"move", 10.0, true, [
		_draw_hero_frame(hero_type, 1, 0, 1.06, 0.94, "focus", 0, true),
		_draw_hero_frame(hero_type, 1, -1, 1.03, 0.97, "focus", 1, true),
		_draw_hero_frame(hero_type, 1, 0, 1.08, 0.92, "focus", 2, true),
		_draw_hero_frame(hero_type, 1, -1, 1.02, 0.98, "focus", 3, true),
	])
	_add_anim(frames, &"accelerate", 12.0, false, [
		_draw_hero_frame(hero_type, 2, 0, 1.14, 0.88, "focus", 0, true),
		_draw_hero_frame(hero_type, 2, -1, 1.10, 0.92, "focus", 1, true),
	])
	_add_anim(frames, &"jump", 10.0, false, [
		_draw_hero_frame(hero_type, 0, -1, 0.84, 1.18, "wide", 0),
		_draw_hero_frame(hero_type, 0, -2, 0.90, 1.10, "wide", 1),
	])
	_add_anim(frames, &"double_jump", 14.0, false, [
		_draw_hero_frame(hero_type, 0, -1, 1.14, 0.88, "wide", 0, false, true),
		_draw_hero_frame(hero_type, 0, -2, 0.92, 1.12, "wide", 1, false, true),
		_draw_hero_frame(hero_type, 0, -1, 1.00, 1.00, "normal", 2, false, false),
	])
	_add_anim(frames, &"fall", 8.0, true, [
		_draw_hero_frame(hero_type, 0, 1, 0.90, 1.12, "normal", 0),
		_draw_hero_frame(hero_type, 0, 1, 0.88, 1.14, "normal", 1),
	])
	_add_anim(frames, &"glide", 8.0, true, [
		_draw_hero_frame(hero_type, 0, -1, 1.28, 0.74, "calm", 0),
		_draw_hero_frame(hero_type, 0, 0, 1.32, 0.72, "calm", 1),
		_draw_hero_frame(hero_type, 0, -1, 1.26, 0.76, "calm", 2),
	])
	_add_anim(frames, &"dodge", 14.0, false, [
		_draw_hero_frame(hero_type, 2, 0, 1.22, 0.76, "squint", 0, true),
		_draw_hero_frame(hero_type, 2, 0, 1.18, 0.80, "squint", 1, true),
	])
	_add_anim(frames, &"attack", 14.0, false, [
		_draw_hero_frame(hero_type, 2, 0, 1.16, 0.88, "focus", 0, true),
		_draw_hero_frame(hero_type, 3, 0, 1.20, 0.86, "wide", 1, true),
		_draw_hero_frame(hero_type, 1, 0, 1.02, 0.98, "normal", 2),
	])
	_add_anim(frames, &"attack_charged", 12.0, false, [
		_draw_hero_frame(hero_type, -1, 0, 0.84, 1.14, "squint", 0),
		_draw_hero_frame(hero_type, 3, -1, 1.26, 0.82, "wide", 1, true, true),
		_draw_hero_frame(hero_type, 1, 0, 1.04, 0.96, "normal", 2),
	])
	_add_anim(frames, &"hurt", 10.0, false, [
		_draw_hero_frame(hero_type, -1, 0, 0.82, 1.15, "hurt", 0),
		_draw_hero_frame(hero_type, 0, 1, 1.10, 0.88, "hurt", 1),
	])
	_add_anim(frames, &"victory", 8.0, true, [
		_draw_hero_frame(hero_type, 0, -2, 0.95, 1.08, "happy", 0),
		_draw_hero_frame(hero_type, 0, -3, 1.00, 1.02, "happy", 1),
		_draw_hero_frame(hero_type, 0, -1, 1.04, 0.96, "happy", 2),
	])
	_add_anim(frames, &"defeat", 6.0, false, [
		_draw_hero_frame(hero_type, 0, 1, 0.92, 0.92, "hurt", 0),
		_draw_hero_frame(hero_type, 0, 3, 0.78, 0.78, "blink", 1),
		_draw_hero_frame(hero_type, 0, 5, 0.60, 0.55, "blink", 2),
	])
	_add_anim(frames, &"transform", 12.0, false, [
		_draw_hero_frame(hero_type, 0, 0, 0.85, 0.85, "squint", 0),
		_draw_hero_frame(hero_type, 0, -2, 1.18, 1.16, "wide", 1, false, true),
		_draw_hero_frame(hero_type, 0, -1, 1.08, 1.06, "wide", 2, false, true),
		_draw_hero_frame(hero_type, 0, 0, 1.00, 1.00, "normal", 3),
	])

	return frames


static func _draw_hero_frame(
	hero_type: StringName,
	offset_x: int,
	offset_y: int,
	sx: float,
	sy: float,
	eye_mood: String,
	phase: int,
	trail_wisps: bool = false,
	vapor_ring: bool = false
) -> Image:
	if hero_type == &"wizard_hat":
		return _draw_wizard_hat_frame(offset_x, offset_y, sx, sy, eye_mood, phase)
	if hero_type == &"star":
		return _draw_star_frame(offset_x, offset_y, sx, sy, eye_mood, phase)
	return _draw_cloud_frame(offset_x, offset_y, sx, sy, eye_mood, phase, trail_wisps, vapor_ring)


static func _draw_wizard_hat_frame(offset_x: int, offset_y: int, sx: float, sy: float, eye_mood: String, phase: int) -> Image:
	var img := Image.create(CLOUD_SIZE, CLOUD_SIZE, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var cx := 16.0 + float(offset_x)
	var cy := 18.0 + float(offset_y)
	var tip_bend := (-2.2 if phase % 2 == 0 else -0.6) - float(offset_x) * 0.8
	var mask := PackedByteArray()
	var part := PackedByteArray()
	mask.resize(CLOUD_SIZE * CLOUD_SIZE)
	part.resize(CLOUD_SIZE * CLOUD_SIZE)
	for y in CLOUD_SIZE:
		for x in CLOUD_SIZE:
			var rx := (float(x) - cx) / sx
			var ry := (float(y) - cy) / sy
			if (rx * rx) / (11.2 * 11.2) + ((ry - 2.0) * (ry - 2.0)) / (3.3 * 3.3) <= 1.0:
				mask[y * CLOUD_SIZE + x] = 1
				part[y * CLOUD_SIZE + x] = 4 if ry > 2.2 else 3
			elif ry >= -12.5 and ry <= 1.5:
				var t := (ry + 12.5) / 14.0
				var center := tip_bend * (1.0 - t) * (1.0 - t)
				if absf(rx - center) <= 1.0 + t * 5.8:
					mask[y * CLOUD_SIZE + x] = 1
					part[y * CLOUD_SIZE + x] = 2 if (ry >= -1.2 and ry <= 1.4) else 1
	for y in CLOUD_SIZE:
		for x in CLOUD_SIZE:
			var idx := y * CLOUD_SIZE + x
			if mask[idx] == 1:
				var p := part[idx]
				if p == 2:
					img.set_pixel(x, y, Color("#fff099") if absf(float(x) - cx) < 2.0 else Color("#e8a838"))
				elif p == 4:
					img.set_pixel(x, y, Color("#1d1638"))
				elif p == 3:
					img.set_pixel(x, y, Color("#866ee0") if float(x) < cx - 2.0 else Color("#5a44a8"))
				else:
					img.set_pixel(x, y, Color("#866ee0") if float(x) < cx - 1.0 else (Color("#3c2c73") if float(x) > cx + 2.0 else Color("#5a44a8")))
			elif _has_neighbor_mask(mask, x, y, CLOUD_SIZE):
				img.set_pixel(x, y, Color("#1d1638"))
	var ey := int(roundf(cy + 2.0))
	var ex_l := int(roundf(cx - 2.2))
	var ex_r := int(roundf(cx + 2.8))
	var eye_col := Color("#fff275")
	if eye_mood == "blink":
		_safe_px(img, ex_l, ey + 1, eye_col)
		_safe_px(img, ex_r, ey + 1, eye_col)
	else:
		_safe_px(img, ex_l, ey, eye_col)
		_safe_px(img, ex_l, ey + 1, eye_col)
		_safe_px(img, ex_r, ey, eye_col)
		_safe_px(img, ex_r, ey + 1, eye_col)
	return img


static func _draw_star_frame(offset_x: int, offset_y: int, sx: float, sy: float, eye_mood: String, phase: int) -> Image:
	var img := Image.create(CLOUD_SIZE, CLOUD_SIZE, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var cx := 16.0 + float(offset_x)
	var cy := 16.5 + float(offset_y)
	var mask := PackedByteArray()
	mask.resize(CLOUD_SIZE * CLOUD_SIZE)
	var rot := (0.0 if phase % 2 == 0 else 0.04) - PI * 0.5
	var sector := TAU / 5.0
	for y in CLOUD_SIZE:
		for x in CLOUD_SIZE:
			var dx := (float(x) - cx) / sx
			var dy := (float(y) - cy) / sy
			var dist := Vector2(dx, dy).length()
			var ang := fposmod(atan2(dy, dx) - rot, TAU)
			var local := absf(fposmod(ang, sector) - sector * 0.5) / (sector * 0.5)
			if dist <= 5.4 + 5.2 * (1.0 - local):
				mask[y * CLOUD_SIZE + x] = 1
	for y in CLOUD_SIZE:
		for x in CLOUD_SIZE:
			if mask[y * CLOUD_SIZE + x] == 1:
				var rel_y := float(y) - cy
				img.set_pixel(x, y, Color("#fff7b2") if rel_y < -2.2 * sy else (Color("#e08b28") if rel_y > 2.8 * sy else Color("#ffd447")))
			elif _has_neighbor_mask(mask, x, y, CLOUD_SIZE):
				img.set_pixel(x, y, Color("#734219"))
	var ey := int(roundf(cy - 0.5))
	var ex_l := int(roundf(cx - 2.0))
	var ex_r := int(roundf(cx + 2.8))
	if eye_mood == "blink":
		_safe_px(img, ex_l, ey + 1, EYE_DARK)
		_safe_px(img, ex_r, ey + 1, EYE_DARK)
	else:
		for dy in [0, 1, 2]:
			_safe_px(img, ex_l, ey + dy, EYE_DARK)
			_safe_px(img, ex_r, ey + dy, EYE_DARK)
		_safe_px(img, ex_l, ey, EYE_SHINE)
		_safe_px(img, ex_r, ey, EYE_SHINE)
	return img


static func _add_anim(
	frames: SpriteFrames,
	anim_name: StringName,
	fps: float,
	loop: bool,
	images: Array
) -> void:
	frames.add_animation(anim_name)
	frames.set_animation_speed(anim_name, fps)
	frames.set_animation_loop(anim_name, loop)
	for img in images:
		frames.add_frame(anim_name, ImageTexture.create_from_image(img))


static func _draw_cloud_frame(
	offset_x: int,
	offset_y: int,
	sx: float,
	sy: float,
	eye_mood: String,
	phase: int,
	trail_wisps: bool = false,
	vapor_ring: bool = false
) -> Image:
	var img := Image.create(CLOUD_SIZE, CLOUD_SIZE, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))

	var cx := 16.0 + float(offset_x)
	var cy := 17.0 + float(offset_y)

	# Lobe principaux formant la silhouette arrondie du petit nuage
	var lobes := [
		[cx - 4.8 * sx, cy + 1.0 * sy, 4.6 * sx, 4.4 * sy],
		[cx + 4.8 * sx, cy + 1.0 * sy, 4.6 * sx, 4.4 * sy],
		[cx - 1.8 * sx, cy - 3.2 * sy, 5.2 * sx, 4.8 * sy],
		[cx + 2.4 * sx, cy - 2.3 * sy, 4.4 * sx, 4.2 * sy],
		[cx, cy + 1.4 * sy, 6.2 * sx, 4.6 * sy],
	]

	# Petits flocons sous le nuage qui ondulent doucement
	var puff_shift := -1.0 if (phase % 2 == 0) else 1.0
	lobes.append([cx - 3.2 * sx, cy + (4.2 + puff_shift * 0.4) * sy, 2.5 * sx, 2.2 * sy])
	lobes.append([cx + 3.2 * sx, cy + (4.2 - puff_shift * 0.4) * sy, 2.5 * sx, 2.2 * sy])

	# Masque de remplissage
	var body_mask := PackedByteArray()
	body_mask.resize(CLOUD_SIZE * CLOUD_SIZE)
	for y in CLOUD_SIZE:
		for x in CLOUD_SIZE:
			var inside := false
			for lobe in lobes:
				var dx := (float(x) - lobe[0]) / maxf(0.5, lobe[2])
				var dy := (float(y) - lobe[1]) / maxf(0.5, lobe[3])
				if dx * dx + dy * dy <= 1.0:
					inside = true
					break
			body_mask[y * CLOUD_SIZE + x] = 1 if inside else 0

	# Contour 1px pixel-perfect + ombrage en volume
	for y in CLOUD_SIZE:
		for x in CLOUD_SIZE:
			var idx := y * CLOUD_SIZE + x
			if body_mask[idx] == 1:
				var rel_y := float(y) - cy
				var col := CLOUD_BASE
				if rel_y < -2.6 * sy:
					col = CLOUD_HIGHLIGHT
				elif rel_y > 2.2 * sy:
					col = CLOUD_SHADOW
				img.set_pixel(x, y, col)
			else:
				if _has_neighbor_mask(body_mask, x, y, CLOUD_SIZE):
					img.set_pixel(x, y, OUTLINE)

	# Traînées de vapeur lors du mouvement / esquive
	if trail_wisps:
		var tx := int(roundf(cx - 10.0 * sx))
		var ty := int(roundf(cy + 1.0))
		_safe_px(img, tx, ty - 1, CLOUD_SHADOW)
		_safe_px(img, tx - 1, ty, CLOUD_HIGHLIGHT)
		_safe_px(img, tx - 3, ty + 2, CLOUD_SHADOW)

	# Anneau de vapeur pour le double saut / transformation
	if vapor_ring:
		var ry := int(roundf(cy + 8.5))
		for rx in range(int(cx) - 5, int(cx) + 6):
			if abs(rx - int(cx)) >= 2:
				_safe_px(img, rx, ry, CLOUD_HIGHLIGHT if (rx + phase) % 2 == 0 else CLOUD_SHADOW)

	# Yeux expressifs
	var ex_left := int(roundf(cx - 2.0 + float(offset_x) * 0.4))
	var ex_right := int(roundf(cx + 3.0 + float(offset_x) * 0.4))
	var ey := int(roundf(cy - 0.5))

	match eye_mood:
		"blink":
			for dx in [-1, 0]:
				_safe_px(img, ex_left + dx, ey + 1, EYE_DARK)
				_safe_px(img, ex_right + dx, ey + 1, EYE_DARK)
		"happy":
			_safe_px(img, ex_left - 1, ey + 1, EYE_DARK)
			_safe_px(img, ex_left, ey, EYE_DARK)
			_safe_px(img, ex_left + 1, ey + 1, EYE_DARK)
			_safe_px(img, ex_right - 1, ey + 1, EYE_DARK)
			_safe_px(img, ex_right, ey, EYE_DARK)
			_safe_px(img, ex_right + 1, ey + 1, EYE_DARK)
			_safe_px(img, ex_left - 2, ey + 2, CHEEK)
			_safe_px(img, ex_right + 2, ey + 2, CHEEK)
		"hurt":
			_safe_px(img, ex_left - 1, ey, EYE_DARK)
			_safe_px(img, ex_left, ey + 1, EYE_DARK)
			_safe_px(img, ex_left - 1, ey + 2, EYE_DARK)
			_safe_px(img, ex_right + 1, ey, EYE_DARK)
			_safe_px(img, ex_right, ey + 1, EYE_DARK)
			_safe_px(img, ex_right + 1, ey + 2, EYE_DARK)
		"squint":
			_safe_px(img, ex_left - 1, ey + 1, EYE_DARK)
			_safe_px(img, ex_left, ey + 1, EYE_DARK)
			_safe_px(img, ex_right, ey + 1, EYE_DARK)
			_safe_px(img, ex_right + 1, ey + 1, EYE_DARK)
		"wide":
			for dy in [0, 1, 2]:
				for dx in [0, 1]:
					_safe_px(img, ex_left + dx, ey + dy - 1, EYE_DARK)
					_safe_px(img, ex_right + dx, ey + dy - 1, EYE_DARK)
			_safe_px(img, ex_left, ey - 1, EYE_SHINE)
			_safe_px(img, ex_right, ey - 1, EYE_SHINE)
		_:
			for dy in [0, 1, 2]:
				_safe_px(img, ex_left, ey + dy, EYE_DARK)
				_safe_px(img, ex_right, ey + dy, EYE_DARK)
			_safe_px(img, ex_left, ey, EYE_SHINE)
			_safe_px(img, ex_right, ey, EYE_SHINE)
			_safe_px(img, ex_left - 2, ey + 2, CHEEK)
			_safe_px(img, ex_right + 2, ey + 2, CHEEK)

	return img


static func _has_neighbor_mask(mask: PackedByteArray, x: int, y: int, size: int) -> bool:
	for ox in [-1, 0, 1]:
		for oy in [-1, 0, 1]:
			if ox == 0 and oy == 0:
				continue
			var nx := x + ox
			var ny := y + oy
			if nx >= 0 and ny >= 0 and nx < size and ny < size:
				if mask[ny * size + nx] == 1:
					return true
	return false


static func _safe_px(img: Image, x: int, y: int, col: Color) -> void:
	if x >= 0 and y >= 0 and x < img.get_width() and y < img.get_height():
		img.set_pixel(x, y, col)


static func create_soft_pixel_texture(size: int = 4, color: Color = Color.WHITE) -> ImageTexture:
	var img := Image.create(size, size, false, Image.FORMAT_RGBA8)
	img.fill(color)
	return ImageTexture.create_from_image(img)


static func create_platform_texture(width: int, height: int, _palette: WorldPaletteData) -> ImageTexture:
	var img := Image.create(width, height, false, Image.FORMAT_RGBA8)
	var brick_fill := Color("#5c1d45")
	var brick_top := Color("#7d295c")
	var brick_dark := Color("#38112b")
	var grass_edge := Color("#b8f244")
	var grass_top := Color("#6bc938")
	img.fill(brick_fill)

	var brick_h := mini(height, 24)
	for y in range(4, brick_h):
		var row := int(floor(float(y) / 5.0))
		var is_mortar := (y - 4) % 5 == 0
		var off := (row % 2) * 5
		for x in width:
			if is_mortar or (x + off) % 10 == 0:
				img.set_pixel(x, y, brick_dark)
			elif (y - 4) % 5 == 1:
				img.set_pixel(x, y, brick_top)

	if height > 26:
		for y in range(24, height):
			for x in range(2, width - 2):
				img.set_pixel(x, y, Color("#9898ad") if y < 26 else (Color("#454557") if (y - 24) % 10 < 2 else Color("#6e6e82")))

	for x in width:
		img.set_pixel(x, 0, grass_edge)
		if height > 1:
			img.set_pixel(x, 1, grass_edge)
		if height > 2:
			img.set_pixel(x, 2, grass_top)
		if height > 3:
			img.set_pixel(x, 3, grass_top)

	return ImageTexture.create_from_image(img)


static func create_sky_gradient_texture(width: int, height: int, palette: WorldPaletteData) -> ImageTexture:
	var img := Image.create(width, height, false, Image.FORMAT_RGBA8)
	for y in height:
		var t := float(y) / float(max(1, height - 1))
		var col: Color
		if t < 0.55:
			col = palette.sky_top.lerp(palette.sky_mid, t / 0.55)
		else:
			col = palette.sky_mid.lerp(palette.sky_horizon, (t - 0.55) / 0.45)
		for x in width:
			img.set_pixel(x, y, col)

	# Étoiles douces et astre lumineux
	for i in 36:
		var sx := (i * 73 + 19) % width
		var sy := (i * 41 + 7) % mini(height, 90)
		var sky_px := img.get_pixel(sx, sy)
		var star_col := Color(1.0, 0.97, 0.78) if i % 3 == 0 else Color(0.82, 0.92, 1.0)
		img.set_pixel(sx, sy, sky_px.lerp(star_col, 0.55 if i % 3 == 0 else 0.35))

	var sun_cx := 365
	var sun_cy := 58
	for y in range(maxi(0, sun_cy - 22), mini(height, sun_cy + 23)):
		for x in range(maxi(0, sun_cx - 22), mini(width, sun_cx + 23)):
			var d := Vector2(float(x - sun_cx), float(y - sun_cy)).length()
			if d <= 10.5:
				img.set_pixel(x, y, Color("#fff5b8"))
			elif d <= 20.0:
				var base := img.get_pixel(x, y)
				img.set_pixel(x, y, base.lerp(Color("#fff0aa"), 0.24))
	return ImageTexture.create_from_image(img)


static func create_stone_platform_texture(width: int, height: int, palette: WorldPaletteData) -> ImageTexture:
	var img := Image.create(width, height, false, Image.FORMAT_RGBA8)
	var stone := Color("#68627a")
	var light := Color("#938ca6")
	var dark := Color("#413b50")
	img.fill(stone)
	for x in width:
		img.set_pixel(x, 0, light)
		if height > 1:
			img.set_pixel(x, 1, light)
		if height > 2:
			img.set_pixel(x, height - 1, dark)
		if x % 11 >= 2 and x % 11 <= 6 and height > 2:
			img.set_pixel(x, 0, palette.ground_edge)
			img.set_pixel(x, 1, palette.ground_top)
	for y in range(3, height - 1):
		var brick_row := int(floor(float(y) / 6.0))
		for x in width:
			if y % 6 == 3 or (x + (6 if brick_row % 2 == 1 else 0)) % 12 == 0:
				img.set_pixel(x, y, dark)
	return ImageTexture.create_from_image(img)


static func create_bridge_texture(width: int, height: int) -> ImageTexture:
	var img := Image.create(width, height, false, Image.FORMAT_RGBA8)
	img.fill(Color("#7c523c"))
	for x in width:
		img.set_pixel(x, 0, Color("#a67553"))
		if height > 1:
			img.set_pixel(x, 1, Color("#a67553"))
		if height > 2:
			img.set_pixel(x, height - 1, Color("#4d3122"))
		if x % 8 == 0:
			for y in height:
				img.set_pixel(x, y, Color("#4d3122"))
	return ImageTexture.create_from_image(img)


static func create_tree_texture(scale_factor: float = 1.0, glow_color: Color = Color("#7fe896")) -> ImageTexture:
	var w := int(roundf(44.0 * scale_factor))
	var h := int(roundf(64.0 * scale_factor))
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var tw := maxi(4, int(roundf(7.0 * scale_factor)))
	var tx := w / 2 - tw / 2
	for y in range(int(h * 0.42), h):
		for x in range(tx, tx + tw):
			img.set_pixel(x, y, Color("#6e4d3f") if x < tx + tw / 2 else Color("#4f362d"))
	var blobs := [
		[w * 0.5, h * 0.25, w * 0.34],
		[w * 0.3, h * 0.36, w * 0.25],
		[w * 0.7, h * 0.36, w * 0.25],
		[w * 0.5, h * 0.40, w * 0.28],
	]
	for y in h:
		for x in w:
			for b in blobs:
				var dist := Vector2(float(x) - b[0], float(y) - b[1]).length()
				if dist <= b[2]:
					var col := Color("#2f7550")
					if float(y) < b[1] - b[2] * 0.35:
						col = glow_color
					elif float(y) > b[1] + b[2] * 0.35:
						col = Color("#1c4738")
					img.set_pixel(x, y, col)
					break
	return ImageTexture.create_from_image(img)


static func create_arch_texture() -> ImageTexture:
	var img := Image.create(48, 56, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	for y in range(10, 56):
		for x in range(4, 14):
			img.set_pixel(x, y, Color("#68627a") if x > 4 and x < 13 else Color("#413b50"))
		for x in range(34, 44):
			img.set_pixel(x, y, Color("#68627a") if x > 34 and x < 43 else Color("#413b50"))
	for y in range(6, 16):
		for x in range(2, 46):
			img.set_pixel(x, y, Color("#938ca6") if y <= 8 else Color("#68627a"))
	for y in range(9, 13):
		for x in range(22, 26):
			img.set_pixel(x, y, Color("#7fe8ff"))
	return ImageTexture.create_from_image(img)


static func create_parallax_peaks_texture(width: int, height: int, fill_color: Color, ridge_highlight: Color) -> ImageTexture:
	var img := Image.create(width, height, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	for x in width:
		var h1 := sin(float(x) * 0.032) * 22.0 + cos(float(x) * 0.075) * 11.0
		var top_y := clampi(int(float(height) * 0.48 + h1), 6, height - 8)
		img.set_pixel(x, top_y, ridge_highlight)
		for y in range(top_y + 1, height):
			img.set_pixel(x, y, fill_color)
	return ImageTexture.create_from_image(img)
