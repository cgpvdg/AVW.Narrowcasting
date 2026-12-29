export function startCountdown(element, durationMs, video = null) {
 const started = performance.now();
 let frame;
 function update() {
  const elapsed = performance.now() - started;
  let remaining = Math.max(0, durationMs - elapsed);
  let total = durationMs;
  if (video && Number.isFinite(video.duration) && video.duration > 0) {
   remaining = Math.min(remaining, Math.max(0, video.duration - video.currentTime) * 1000);
   total = Math.min(durationMs, video.duration * 1000);
  }
  const fraction = Math.min(1, remaining / total);
  element.querySelector('.countdown-fill').style.transform = `scaleX(${fraction})`;
  element.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
  element.setAttribute('aria-valuetext', `${Math.ceil(remaining / 1000)} seconden tot de volgende pagina`);
  frame = requestAnimationFrame(update);
 }
 update();
 return () => cancelAnimationFrame(frame);
}
