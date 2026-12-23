// Fast tap input: reacts on press, counts every finger, and still works from a keyboard.
import { reducedMotion } from './motion';

const MAX_FLOATERS = 16;
let floaters = 0;

type TapHandler = (x: number, y: number) => void;

export function tapProps(onTap: TapHandler) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button === 0) onTap(e.clientX, e.clientY);
    },
    // A click with detail 0 comes from a keyboard or assistive tech, not a pointer.
    onClick: (e: MouseEvent) => {
      if (e.detail !== 0) return;
      const box = (e.currentTarget as Element).getBoundingClientRect();
      onTap(box.x + box.width / 2, box.y + box.height / 2);
    },
    onContextMenu: (e: Event) => e.preventDefault(),
  };
}

/** A "+5" that drifts up from the tap and disappears. */
export function floatText(text: string, x: number, y: number, kind: 'money' | 'rp') {
  if (floaters >= MAX_FLOATERS) return;
  floaters++;
  const el = document.createElement('span');
  el.className = `floater floater-${kind}`;
  el.textContent = text;
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${x + (Math.random() - 0.5) * 30}px`;
  el.style.top = `${y - 20}px`;
  document.body.append(el);
  const animation = el.animate(
    reducedMotion()
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { transform: 'translate(-50%, -50%) scale(0.8)', opacity: 1 },
          { transform: 'translate(-50%, -110px) scale(1.1)', opacity: 0 },
        ],
    { duration: 800, easing: 'ease-out' },
  );
  const done = () => {
    el.remove();
    floaters--;
  };
  animation.onfinish = done;
  animation.oncancel = done;
}
