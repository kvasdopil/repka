import { bytes } from "../engine/bytes.js";

/**
 * The tracks that are mixed like records: how many beats they have, the second the first one falls on, and how many of them are
 * an opening that is not repeated. The others start and stop at once.
 */
const RECORDS = {
    calm: [64, 0.012],
    pull: [64, 0.008],
    talk: [12, 0.008],
    workout: [64, 0.008, 8],
  },
  /** Two parts of one song: the guitars alone while people talk, and the rest of it. */
  SONG = ["talk", "workout"],
  BAR = 4,
  /** The least time the bass needs to drain away. A bar that ends sooner is let go. */
  LEAD = 0.4,
  /** Unpacked it takes 28 MB, as much as a third of all the music, and most people never find it. It waits as it came until `unpack`. */
  RARE = "disco",
  /** Hertz below which a record has nothing left to cut. */
  FLOOR = 10;

// The scene can change while a track is decoding. Only the current mode gets a player.
export class Music {
  mode = "calm";
  level = 0;

  set(mode, level = 0) {
    this.mode = mode;
    this.level = level;
    if (!this.c) return;
    const t = this.c.currentTime;
    if (this.track?.name !== mode) this.unmix();
    if (this.track && this.track.name !== mode && !this.mix(mode)) this.cut();
    this.track ??= this.playClip(mode, 0, 1, true);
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
   * first beat. For the next bar both run at one tempo, which glides from the old one to the new. Two parts of one song need no
   * such bar: there the old one waits for half a bar at most and is gone in a beat.
   */
  mix(name) {
    const old = this.track,
      a = this.beat(old.name),
      b = this.beat(name);
    if (!a || !b) return false;
    const t = this.c.currentTime,
      close = SONG.includes(old.name) && SONG.includes(name),
      bar = (close ? BAR / 2 : BAR) * a.long,
      first = old.at + a.first,
      // a record whose tempo is still gliding has no bars to count yet
      soonest = Math.max(t + LEAD, old.steady ?? 0),
      start = first + Math.ceil((soonest - first) / bar - 1e-4) * bar,
      beats = close ? 1 : BAR,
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

  /** The player loses its power: the music slows to a growl, and then there is nothing until the next `set`. */
  rundown(over = 0.9) {
    if (this.track) this.unmix();
    // in the middle of a mix there are two of them, and both run off the same power
    const playing = [this.track, this.last].filter(Boolean);
    this.mode = "none";
    this.track = this.last = null;
    for (const { source, gain } of playing) {
      const t = this.c.currentTime,
        rate = source.playbackRate,
        speed = rate.value;
      rate.cancelScheduledValues(t);
      rate.setValueAtTime(speed, t);
      rate.linearRampToValueAtTime(0.12 * speed, t + over);
      gain.setTargetAtTime(0, t + over * 0.75, over * 0.1);
      source.stop(t + over * 1.4);
    }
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
      clip = this.playClip(name, 1, 1, true); // it starts quietly
    this.track?.gain.setTargetAtTime(0.1, t, 0.05);
    if (!clip) return;
    const rate = clip.source.playbackRate;
    rate.setValueAtTime(1, t + 0.8);
    rate.linearRampToValueAtTime(0.15, t + 2.3);
    clip.source.stop(t + 2.4);
  }

  /** The clips are still on their way when the tale begins: whatever has come is decoded now, and the rest when it comes. */
  loadClips() {
    this.clips = new Map();
    this.packed = new Map();
    this.takeClips();
    addEventListener("repka-audio", () => this.takeClips());
  }

  takeClips() {
    const come = globalThis.REPKA_AUDIO ?? {};
    for (const [name, data] of Object.entries(come)) {
      delete come[name];
      const file = bytes(data);
      if (name === RARE && name !== this.mode) this.packed.set(name, file);
      else
        void this.decode(name, file).then(() => {
          if (name === this.mode) this.set(this.mode, this.level);
        });
    }
  }

  /** Takes the bytes of the file away for good. */
  async decode(name, file) {
    try {
      this.clips.set(name, await this.c.decodeAudioData(file.buffer));
    } catch {
      console.warn("Could not decode audio", name);
    }
  }

  /** Resolves when a rare record can be played, or when it is clear that it cannot; `pack` gives the memory back after the show. */
  async unpack(name) {
    const file = this.packed?.get(name);
    if (file && !this.clips.has(name)) await this.decode(name, file.slice());
  }
  pack(name) {
    this.clips?.delete(name);
  }

  playClip(name, volume, rate = 1, loop = false, from = undefined) {
    // after a reload the tale goes on before the first touch, and until then there is neither a clock nor a clip
    const buffer = this.clips?.get(name);
    if (!buffer || (!loop && !this.volume)) return;
    from ??= this.c.currentTime;
    const source = this.c.createBufferSource(),
      channel = this.c.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    channel.gain.value = volume;
    channel.connect(loop ? this.master : this.effects); // whatever is played once is an effect
    const [beats, , opening] = RECORDS[name] ?? [];
    if (opening) {
      source.loopStart = (opening * buffer.duration) / beats;
      source.loopEnd = buffer.duration;
    }
    // what begins hot has no time for an opening
    source.start(from, this.level > 0.5 ? source.loopStart : 0);
    const clip = { name, source, channel, gain: channel.gain, from, at: from };
    if (!RECORDS[name]) {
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
