extends Node
## Gestionnaire audio modulaire (Autoload: AudioManager).
## Inclut un pool de lecteurs SFX et des effets sonores procéduraux rétro pour le prototype Phase 1.

const SFX_POOL_SIZE := 10
const SAMPLE_RATE := 22050

var _sfx_pool: Array[AudioStreamPlayer] = []
var _sfx_cursor: int = 0
var _music_player_a: AudioStreamPlayer
var _music_player_b: AudioStreamPlayer
var _sfx_cache: Dictionary = {}


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for i in SFX_POOL_SIZE:
		var player := AudioStreamPlayer.new()
		player.volume_db = -8.0
		add_child(player)
		_sfx_pool.append(player)

	_music_player_a = AudioStreamPlayer.new()
	_music_player_b = AudioStreamPlayer.new()
	add_child(_music_player_a)
	add_child(_music_player_b)

	_build_prototype_sfx()


func play_sfx(sfx_id: StringName, pitch_jitter: float = 0.06, volume_offset_db: float = 0.0) -> void:
	if not _sfx_cache.has(sfx_id):
		return
	var player := _sfx_pool[_sfx_cursor]
	_sfx_cursor = (_sfx_cursor + 1) % SFX_POOL_SIZE
	player.stream = _sfx_cache[sfx_id]
	player.pitch_scale = randf_range(1.0 - pitch_jitter, 1.0 + pitch_jitter)
	player.volume_db = -8.0 + volume_offset_db
	player.play()


func _build_prototype_sfx() -> void:
	_sfx_cache[&"jump"] = _synth_tone(320.0, 560.0, 0.11, 0.25, "sine")
	_sfx_cache[&"double_jump"] = _synth_tone(460.0, 820.0, 0.13, 0.24, "triangle")
	_sfx_cache[&"land"] = _synth_tone(150.0, 80.0, 0.07, 0.16, "triangle")
	_sfx_cache[&"dodge"] = _synth_tone(640.0, 220.0, 0.14, 0.22, "noise_mix")
	_sfx_cache[&"transform"] = _synth_tone(380.0, 960.0, 0.20, 0.22, "sine")


func _synth_tone(
	freq_start: float,
	freq_end: float,
	duration: float,
	amplitude: float,
	wave: String
) -> AudioStreamWAV:
	var frame_count := int(SAMPLE_RATE * duration)
	var data := PackedByteArray()
	data.resize(frame_count * 2)

	var phase := 0.0
	for i in frame_count:
		var t := float(i) / float(max(1, frame_count - 1))
		var freq := lerpf(freq_start, freq_end, t)
		phase += TAU * freq / float(SAMPLE_RATE)

		var raw := 0.0
		match wave:
			"triangle":
				raw = 2.0 * absf(2.0 * (phase / TAU - floorf(phase / TAU + 0.5))) - 1.0
			"noise_mix":
				raw = 0.55 * sin(phase) + 0.45 * randf_range(-1.0, 1.0)
			_:
				raw = sin(phase)

		var env := (1.0 - t) * minf(1.0, t * 12.0)
		var sample := clampf(raw * amplitude * env, -1.0, 1.0)
		var pcm := int(sample * 32767.0)
		data[i * 2] = pcm & 0xFF
		data[i * 2 + 1] = (pcm >> 8) & 0xFF

	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = SAMPLE_RATE
	stream.stereo = false
	stream.data = data
	return stream
