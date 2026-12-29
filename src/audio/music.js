/** The tracks that are mixed like records: the beats in the loop, and the second its first one falls on. The others start and stop at once. */
const RECORDS = {
    calm: [64, 0.012],
    pull: [64, 0.008],
    talk: [12, 0.008],
    riff: [16, 0.008],
    growl: [76, 0.008],
  },
  /** One song in three parts: the guitars alone while people talk, the riff with drums, and everything at once with the voice. */
  SONG = ["talk", "riff", "growl"],
  BAR = 4,
  /** The least time the bass needs to drain away. A bar that ends sooner is let go. */
  LEAD = 0.4,
  /** Hertz below which a record has nothing left to cut. */
  FLOOR = 10;

// The scene can change while a track is decoding. Only the current cue gets a player.
export class Music {
  mode = "calm";
  level = 0;

  /** The record that should be playing. A workout has two, and the hot one starts at its third step. */
  get cue() {
    if (this.mode !== "workout") return this.mode;
    return this.level > 0.5 ? "growl" : "riff";
  }

  set(mode, level = 0) {
    this.mode = mode;
    this.level = level;
    if (!this.c) return;
    const t = this.c.currentTime,
      { cue } = this;
    if (this.track?.name !== cue) this.unmix();
    if (this.track && this.track.name !== cue && !this.mix(cue)) this.cut();
    this.track ??= this.playClip(cue, 0, 1, true);
    // Turning up the heat mid-set keeps the riff on its beat.
    const volume = { calm: 0.6, talk: 0.28, pull: 0.36, disco: 0.58, workout: 0.23 + level * 0.23 };
    if (!this.track) return;
    // a record that has not come in yet does so at full strength, or its first kick is lost
    if (t < this.track.from) this.track.gain.value = volume[mode];
    else this.track.gain.setTargetAtTime(volume[mode], t, 0.08);
  }

  cut() {
    const t = this.c.currentTime;
    for (const old of [this.track, this.last]) {
      old?.gain.setTargetAtTime(0, t, 0.075);
      old?.source.stop(t + 0.5);
    }
    this.track = this.last = null;
  }

  /** Seconds in a beat of a record, and the second its first beat falls on. */
  beat(name) {
    const [beats, first] = RECORDS[name] ?? [],
      buffer = this.clips?.get(name);
    return beats && buffer && { long: buffer.duration / beats, first };
  }

  /**
   * The way a DJ does it. The bass of the old record drains away until the bar is over, and the new one brings its own on the
   * first beat. For the next bar both run at one tempo, which glides from the old one to the new. Parts of one song need no
   * such bar, and the stops in the growl have to stay empty: there the old one is gone in a beat.
   */
  mix(name) {
    const old = this.track,
      a = this.beat(old.name),
      b = this.beat(name);
    if (!a || !b) return false;
    const t = this.c.currentTime,
      bar = BAR * a.long,
      first = old.at + a.first,
      // a record whose tempo is still gliding has no bars to count yet
      soonest = Math.max(t + LEAD, old.steady ?? 0),
      start = first + Math.ceil((soonest - first) / bar - 1e-4) * bar,
      beats = SONG.includes(old.name) && SONG.includes(name) ? 1 : BAR,
      over = (2 * beats * a.long * b.long) / (a.long + b.long),
      end = start + over,
      slow = b.long / a.long;
    old.source.playbackRate.setValueAtTime(1, start);
    old.source.playbackRate.linearRampToValueAtTime(1 / slow, end);
    old.floor.setValueAtTime(old.floor.value, t);
    old.floor.exponentialRampToValueAtTime(220, start);
    old.floor.exponentialRampToValueAtTime(700, end);
    old.fade.setValueAtTime(1, start);
    old.fade.linearRampToValueAtTime(0, end);
    old.source.stop(end + 0.05);
    const next = this.playClip(name, 0, slow, true, start - b.first / slow);
    next.source.playbackRate.setValueAtTime(slow, start);
    next.source.playbackRate.linearRampToValueAtTime(1, end);
    // from now on it is as if the record had been running at its own tempo all along
    next.at = end - b.first - beats * b.long;
    next.steady = end;
    this.last = old;
    this.track = next;
    return true;
  }

  /** The scene changed its mind before the bar was over: the new record never comes in, and the old one gets its bass back. */
  unmix() {
    const t = this.c.currentTime,
      { track, last } = this;
    if (!last || t >= track.from) return;
    track.source.stop();
    const rate = last.source.playbackRate,
      speed = rate.value;
    rate.cancelScheduledValues(t);
    if (t < last.steady) {
      // it had not reached its own tempo yet, and still has to, or its bars are lost
      rate.setValueAtTime(speed, t);
      rate.linearRampToValueAtTime(1, last.steady);
    }
    last.fade.cancelScheduledValues(t);
    const floor = last.floor.value;
    last.floor.cancelScheduledValues(t);
    last.floor.setValueAtTime(floor, t);
    last.floor.setTargetAtTime(FLOOR, t, 0.1);
    last.source.stop(t + 1e6); // the last call counts, and there is no way to take a stop back
    this.track = last;
    this.last = null;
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
          if (name === this.cue) this.set(this.mode, this.level);
        })
        .catch(() => console.warn("Could not decode audio", name));
    }
  }

  playClip(name, volume, rate = 1, loop = false, from = this.c.currentTime) {
    const buffer = this.clips?.get(name);
    if (!buffer || (!loop && !this.volume)) return;
    const source = this.c.createBufferSource(),
      channel = this.c.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    channel.gain.value = volume;
    channel.connect(this.master);
    source.start(from);
    const clip = { name, source, gain: channel.gain, from, at: from };
    if (!loop) {
      source.connect(channel);
      return clip;
    }
    const floor = this.c.createBiquadFilter(),
      fade = this.c.createGain();
    floor.type = "highpass";
    floor.frequency.value = FLOOR;
    source.connect(floor).connect(fade).connect(channel);
    return { ...clip, floor: floor.frequency, fade: fade.gain };
  }
}
