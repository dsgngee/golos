/** Spielt eine Aufnahme ab, löst bei `ended` oder `error` auf. */
export function playClip(url: string): Promise<void> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    const done = () => resolve();
    audio.addEventListener('ended', done, { once: true });
    audio.addEventListener('error', done, { once: true });
    audio.play().catch(done);
  });
}
