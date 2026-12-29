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
    const volume = { calm: 0.6, pull: 0.42, disco: 0.58, workout: 0.23 + level * 0.23 };
    this.track?.gain.setTargetAtTime(volume[mode], t, 0.08);
  }

  /** Seconds since the track began. */
  get time() {
    return this.track ? this.c.currentTime - this.track.at : 0;
  }

  /** A tape that runs down: the music starts, slows to a growl and stops. */
  chew(name) {
    if (!this.c) return;
    const t = this.c.currentTime,
      clip = this.playClip(name, 1); // it starts quietly
    this.track?.gain.setTargetAtTime(0.1, t, 0.05);
    if (!clip) return;
    const rate = clip.source.playbackRate;
    rate.setValueAtTime(1, t + 0.8);
    rate.linearRampToValueAtTime(0.15, t + 2.3);
    clip.source.stop(t + 2.4);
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
    return { name, source, gain: channel.gain, at: this.c.currentTime };
  }
}
