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
  source.start();
  return {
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
    update(volume: number, driving: boolean, speed: number, nearby: number) {
      const now = ctx.currentTime;
      mix.gain.setTargetAtTime(volume, now, 0.04);
      wind.gain.setTargetAtTime(0.085 + speed * 0.006, now, 0.2);
      motor.gain.setTargetAtTime(driving ? 0.044 : nearby * 0.006, now, 0.1);
      for (const { osc, ratio } of voices)
        osc.frequency.setTargetAtTime(
          (driving ? 44 + speed * 3.5 : 68) * ratio,
          now,
          0.09,
        );
    },
  };
}
