// Keyboard + mouse, translated into game verbs. The world never sees a raw
// key code: it asks "is the reel held?", "was hook tapped this frame?".

export function makeInput(canvas, view) {
  const held = new Set();
  const tapped = new Set();
  const mouse = { x: view.w * 0.68, y: view.waterY + 90, down: false, clicked: false, cx: 0, cy: 0 };

  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * view.w,
      y: (event.clientY - rect.top) / rect.height * view.h,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) tapped.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); mouse.down = false; });

  canvas.addEventListener('mousemove', (event) => { const p = toView(event); mouse.x = p.x; mouse.y = p.y; });
  canvas.addEventListener('mousedown', (event) => {
    const p = toView(event);
    mouse.x = p.x; mouse.y = p.y; mouse.cx = p.x; mouse.cy = p.y;
    mouse.down = true; mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('touchstart', (event) => {
    const p = toView(event.touches[0]);
    mouse.x = p.x; mouse.y = p.y; mouse.cx = p.x; mouse.cy = p.y;
    mouse.down = true; mouse.clicked = true;
    event.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', (event) => {
    const p = toView(event.touches[0]); mouse.x = p.x; mouse.y = p.y;
    event.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchend', (event) => { mouse.down = false; event.preventDefault(); }, { passive: false });

  return {
    mouse,
    held: (code) => held.has(code),
    tapped: (code) => tapped.has(code),
    reelHeld: () => held.has('Space') || mouse.down,
    anyTap: () => tapped.size > 0 || mouse.clicked,
    endFrame() { tapped.clear(); mouse.clicked = false; },
  };
}
