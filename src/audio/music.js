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

  /** The player loses its power: the music slows to a growl, and then there is nothing until the next `set`. */
  rundown(over = 0.9) {
    const { source, gain } = this.track ?? {};
    this.mode = "none";
    this.track = null;
    if (!source) return;
    const t = this.c.currentTime;
    source.playbackRate.setValueAtTime(1, t);
    source.playbackRate.linearRampToValueAtTime(0.12, t + over);
    gain.setTargetAtTime(0, t + over * 0.75, over * 0.1);
    source.stop(t + over * 1.4);
  }

  /** What plays now comes out of a small box, without lows and highs, until `open` lets it out into the yard. */
  small() {
    if (!this.track) return;
    const { source, channel } = this.track,
      [low, high] = [
        ["highpass", 620],
        ["lowpass", 2300],
      ].map(([type, f]) => {
        const b = this.c.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        return b;
      });
    source.disconnect();
    source.connect(low).connect(high).connect(channel);
    channel.gain.cancelScheduledValues(0);
    channel.gain.value = 0.46;
    this.track.box = { low: low.frequency, high: high.frequency };
  }

  open(over = 0.35) {
    const box = this.track?.box;
    if (!box) return;
    const t = this.c.currentTime;
    for (const [f, to] of [
      [box.low, 10],
      [box.high, 20000],
    ]) {
      f.setValueAtTime(f.value, t);
      f.exponentialRampToValueAtTime(to, t + over);
    }
    this.track.box = null;
    this.set(this.mode, this.level); // as loud as it should be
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
    return { name, source, channel, gain: channel.gain, at: this.c.currentTime };
  }
}
