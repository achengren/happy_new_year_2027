// Offsets into the stereo field recording. Keep a few milliseconds of air
// before each attack and fade out before the next unrelated explosion.
const shots = [
  [1.09, 1.6, 1.35], [5.09, 1.14, 1.9], [8.87, 1.85, 2.1],
  [12.52, 1.7, 2.2], [6.24, 1.52, 2.3], [11.14, 1.22, 2.5],
];
export function fireworkAudio() {
  let buffer, air, bus, index = 0, last = -1;
  const playing = new Set();
  const data = fetch(new URL("../assets/audio/fireworks.mp3", import.meta.url))
    .then(r => {
      if (!r.ok) throw Error(r.status);
      return r.arrayBuffer();
    }).catch(err => console.warn("Fireworks audio unavailable", err));
  function init(ctx) {
    if (bus) return;
    air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const noise = air.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
    bus = ctx.createDynamicsCompressor();
    bus.threshold.value = -7;
    bus.ratio.value = 5;
    bus.knee.value = 6;
    bus.connect(ctx.destination);
    data.then(bytes => bytes && ctx.decodeAudioData(bytes))
      .then(decoded => { buffer = decoded; })
      .catch(err => console.warn("Fireworks decode failed", err));
  }
  function sample(start, length, gain, pan, delay, rate, lift = false) {
    const ctx = bus.context, t = ctx.currentTime + delay;
    const src = ctx.createBufferSource(), env = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    src.buffer = lift ? air : buffer;
    src.playbackRate.value = rate;
    stereo.pan.value = pan;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + .018);
    env.gain.setValueAtTime(gain, t + length * .57 / rate);
    env.gain.linearRampToValueAtTime(0, t + length / rate);
    if (lift) {
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(450, t);
      filter.frequency.exponentialRampToValueAtTime(2800, t + .6);
      src.connect(filter).connect(env);
    } else src.connect(env);
    env.connect(stereo).connect(bus);
    playing.add(src);
    src.onended = () => playing.delete(src);
    src.start(t, start, length);
  }
  return {
    init,
    lift(x) {
      if (!buffer || playing.size >= 9) return;
      // Sweep filtered air upward as the rocket climbs.
      sample(.02, .71, .039, x - .5, 0, 1.1, true);
    },
    burst(x, scale, type) {
      if (!buffer || bus.context.currentTime - last < .085 || playing.size >= 9) return;
      last = bus.context.currentTime;
      const pan = (x - .5) * 1.25;
      const [start, len, level] = shots[index++ % shots.length];
      sample(start, len, level * scale, pan, .09, 1.14 - scale * .15 + Math.random() * .05);
      if (type === "split" || type === "willow")
        sample(1.79, .92, 1.25, pan * .6, .58, .85 + Math.random() * .25);
      if (type === "willow" && scale < 1.2)
        sample(14.38, 2.42, .72, pan * .5, .96, .91);
    },
    clear() {
      for (const src of playing) src.stop();
      playing.clear();
      index = 0;
      last = -1;
    },
  };
}
