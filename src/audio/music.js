// The scene can change while a track is decoding. Only the current cue gets a player.
export class Music {
  mode = "calm";
  level = 0;

  set(mode, level = 0) {
    this.mode = mode;
    this.level = level;
    if (!this.c) return;
    const t = this.c.currentTime;
    if (this.track && this.track.name !== mode) {
      this.track.gain.setTargetAtTime(0, t, 0.075);
      this.track.source.stop(t + 0.5);
      this.track = null;
    }
    this.track ??= this.playClip(mode, 0, 1, true);
    // Turning up the heat mid-set keeps the riff on its beat.
    const volume = { calm: 0.92, pull: 0.42, disco: 0.58, workout: 0.23 + level * 0.23 };
    this.track?.gain.setTargetAtTime(volume[mode], t, 0.08);
  }

  loadClips() {
    this.clips = new Map();
    for (const [name, data] of Object.entries(globalThis.REPKA_AUDIO ?? {})) {
      const bytes = Uint8Array.fromBase64
        ? Uint8Array.fromBase64(data)
        : Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
      this.c
        .decodeAudioData(bytes.buffer)
        .then((buffer) => {
          this.clips.set(name, buffer);
          if (name === this.mode) this.set(name, this.level);
        })
        .catch(() => console.warn("Could not decode audio", name));
    }
  }

  playClip(name, volume, rate = 1, loop = false) {
    const buffer = this.clips?.get(name);
    if (!buffer || (!loop && !this.volume)) return;
    const source = this.c.createBufferSource(),
      channel = this.c.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    channel.gain.value = volume;
    source.connect(channel).connect(this.master);
    source.start();
    return { name, source, gain: channel.gain };
  }
}
