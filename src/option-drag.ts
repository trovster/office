import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** Speed up the existing mouse gesture while Option/Alt is held. */
export function bindOptionDrag(controls: OrbitControls, canvas: HTMLCanvasElement) {
  const rotateSpeed = controls.rotateSpeed, panSpeed = controls.panSpeed;
  const reset = () => { controls.rotateSpeed = rotateSpeed; controls.panSpeed = panSpeed; };
  const update = (event: PointerEvent) => {
    const multiplier = event.pointerType === 'mouse' && event.altKey ? 2.5 : 1;
    controls.rotateSpeed = rotateSpeed * multiplier;
    controls.panSpeed = panSpeed * multiplier;
  };
  // Capture runs before OrbitControls reads the speed for this pointer move.
  canvas.addEventListener('pointerdown', update, true);
  canvas.addEventListener('pointermove', update, true);
  canvas.addEventListener('pointerup', reset, true);
  canvas.addEventListener('pointercancel', reset, true);
  window.addEventListener('blur', reset);
  return () => {
    reset();
    canvas.removeEventListener('pointerdown', update, true);
    canvas.removeEventListener('pointermove', update, true);
    canvas.removeEventListener('pointerup', reset, true);
    canvas.removeEventListener('pointercancel', reset, true);
    window.removeEventListener('blur', reset);
  };
}
