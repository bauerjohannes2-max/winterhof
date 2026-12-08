// ============================================================================
// Fliegende Ernte- & Belohnungs-Icons ins HUD (Baustein 3D-4)
// Fliegt per Parabel-Kurve von der 3D-Weltposition exakt in das Ziel-HUD-Element.
// ============================================================================

export function flyIconToTarget(
  svgHtml: string,
  startX: number,
  startY: number,
  targetEl: HTMLElement | null,
  onArrive?: () => void,
  label?: string,
  delayMs = 0
): void {
  if (typeof document === 'undefined') return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    onArrive?.();
    return;
  }

  if (label) {
    const badge = document.createElement('div');
    badge.className = 'fly-label';
    badge.textContent = label;
    badge.style.left = `${Math.round(startX)}px`;
    badge.style.top = `${Math.round(startY - 12)}px`;
    document.body.appendChild(badge);
    window.setTimeout(() => badge.remove(), 820);
  }

  const endRect = targetEl?.getBoundingClientRect();
  const endX = endRect ? endRect.left + endRect.width * 0.35 : startX;
  const endY = endRect ? endRect.top + endRect.height * 0.5 : startY - 90;

  const chip = document.createElement('div');
  chip.className = 'fly-chip';
  chip.innerHTML = svgHtml;
  chip.style.left = `${startX}px`;
  chip.style.top = `${startY}px`;
  chip.style.opacity = delayMs > 0 ? '0' : '1';
  document.body.appendChild(chip);

  const duration = 520;
  const startAt = performance.now() + delayMs;
  const arcY = Math.min(startY, endY) - 46;

  const tick = (now: number): void => {
    if (now < startAt) {
      window.requestAnimationFrame(tick);
      return;
    }
    chip.style.opacity = '1';
    const t = Math.min(1, (now - startAt) / duration);
    const ease = 1 - Math.pow(1 - t, 2.2);
    const inv = 1 - ease;
    const x = inv * startX + ease * endX;
    const y = inv * inv * startY + 2 * inv * ease * arcY + ease * ease * endY;
    const sc = t < 0.2 ? 0.7 + (t / 0.2) * 0.45 : 1.15 - ((t - 0.2) / 0.8) * 0.4;
    chip.style.transform = `translate(-50%, -50%) translate(${x - startX}px, ${y - startY}px) scale(${sc.toFixed(3)})`;
    chip.style.opacity = t > 0.88 ? String(1 - (t - 0.88) / 0.12) : '1';

    if (t < 1) {
      window.requestAnimationFrame(tick);
    } else {
      chip.remove();
      onArrive?.();
    }
  };

  window.requestAnimationFrame(tick);
}
