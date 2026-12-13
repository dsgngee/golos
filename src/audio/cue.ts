type AudioCtxCtor = typeof AudioContext;

let ctx: AudioContext | null = null;

/**
 * Kurzes, leises Signal «jetzt sind Sie dran» für die passive Wiederholung: ein weicher Sinuston und, wo das Gerät es
 * kann, ein kurzer Vibrationsimpuls. Wirkt auch bei ausgeschaltetem Bildschirm, wo man den Ring nicht sieht.
 * Fehlt die Audio-API, bleibt es still.
 */
export function turnCue(): void {
  if (typeof window === 'undefined') return;
  try {
    navigator.vibrate?.(25);
  } catch {
    // Vibration ist ein Bonus.
  }
  const Ctor: AudioCtxCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtxCtor }).webkitAudioContext;
  if (!Ctor) return;
  try {
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.08, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.22);
  } catch {
    // Ohne Ton geht es auch: Ring und Text zeigen die Phase.
  }
}
