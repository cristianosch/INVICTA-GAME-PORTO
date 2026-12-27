// Synthesised engine harmonics and filtered wind, started by a user gesture.
export function sound() {
  const ctx = new AudioContext();
  const mix = ctx.createGain(),
    motor = ctx.createGain(),
    wind = ctx.createGain();
  mix.gain.value = motor.gain.value = 0;
  mix.connect(ctx.destination);
  motor.connect(mix);
  wind.connect(mix);
  const voices = [1, 2.02, 3].map((ratio) => {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.connect(motor);
    osc.start();
    return { osc, ratio };
  });
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  source.buffer = noise;
  source.loop = true;
  filter.frequency.value = 680;
  source.connect(filter).connect(wind);
  const wash = ctx.createGain(),
    spray = ctx.createBiquadFilter();
  spray.type = "bandpass";
  spray.Q.value = 0.63;
  wash.gain.value = 0;
  source.connect(spray).connect(wash).connect(mix);
  source.start();
  const emergency = ctx.createOscillator(),
    siren = ctx.createGain(),
    sweep = ctx.createOscillator(),
    depth = ctx.createGain();
  emergency.frequency.value = 780;
  emergency.type = "triangle";
  sweep.frequency.value = 0.95;
  depth.gain.value = 238;
  siren.gain.value = 0;
  sweep.connect(depth).connect(emergency.frequency);
  emergency.connect(siren).connect(mix);
  sweep.start();
  emergency.start();
  return {
    thump(strength: number, metal = false) {
      const t = ctx.currentTime,
        duration = metal ? 0.36 : 0.14;
      const tone = ctx.createOscillator(),
        burst = ctx.createBufferSource(),
        eq = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      tone.frequency.setValueAtTime(metal ? 130 : 175, t);
      tone.frequency.exponentialRampToValueAtTime(42, t + duration);
      burst.buffer = noise;
      eq.frequency.value = metal ? 2300 : 820;
      burst.connect(eq).connect(gain);
      tone.connect(gain);
      gain.connect(mix);
      gain.gain.setValueAtTime(0.42 * strength, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      tone.start();
      burst.start(t, 0.3);
      tone.stop(t + duration);
      burst.stop(t + duration);
    },
    horn() {
      const now = ctx.currentTime;
      for (const frequency of [349, 440]) {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.frequency.value = frequency;
        osc.type = "triangle";
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
        osc.connect(gain).connect(mix);
        osc.start();
        osc.stop(now + 0.53);
      }
    },
    resume: () => ctx.resume(),
    update(
      volume: number,
      driving: boolean,
      speed: number,
      nearby: number,
      afloat = false,
      impact = 0,
      proximity = 0,
    ) {
      const now = ctx.currentTime;
      siren.gain.setTargetAtTime(0.17 * proximity ** 2, now, 0.13);
      spray.frequency.setTargetAtTime(
        380 + speed * 125 + 100 * Math.sin(now * 3),
        now,
        0.1,
      );
      wash.gain.setTargetAtTime(
        afloat ? (0.07 + 0.033 * speed) * (0.83 + 0.17 * Math.sin(now * 4)) : 0,
        now,
        0.13,
      );
      if (afloat && impact > 0.14) {
        const thud = ctx.createOscillator(),
          gain = ctx.createGain();
        thud.frequency.setValueAtTime(130, now);
        thud.frequency.exponentialRampToValueAtTime(36, now + 0.22);
        gain.gain.setValueAtTime(Math.min(0.45, 0.09 * impact), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.33);
        thud.connect(gain).connect(mix);
        thud.start();
        thud.stop(now + 0.34);
        wash.gain.setValueAtTime(Math.min(0.7, 0.18 * impact), now);
        wash.gain.setTargetAtTime(0.09, now + 0.02, 0.25);
      }
      mix.gain.setTargetAtTime(volume, now, 0.04);
      wind.gain.setTargetAtTime(0.085 + speed * 0.006, now, 0.2);
      motor.gain.setTargetAtTime(
        driving ? 0.044 : afloat ? 0 : nearby * 0.006,
        now,
        0.1,
      );
      for (const { osc, ratio } of voices)
        osc.frequency.setTargetAtTime(
          (afloat ? 31 + speed * 4 : driving ? 44 + speed * 3.5 : 68) * ratio,
          now,
          0.09,
        );
    },
  };
}
