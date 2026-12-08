export function setupReordering({ list, moveRowBefore, canStart, onCommit, onAnnounce }) {
  let session = null;
  let scrollFrame;
  let suppressClickUntil = 0;
  const animations = new Map();
  const rows = () => [...list.children].filter(row => !row.hidden);
  const ids = () => rows().map(row => row.dataset.id);

  function announce(key) {
    onAnnounce(key, rows().indexOf(session.row), rows().length);
  }

  function shiftRow(next) {
    const before = new Map(rows().map(row => [row, row.getBoundingClientRect().top]));
    for (const animation of animations.values()) animation.cancel();
    animations.clear();
    moveRowBefore(session.row, next);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const row of rows()) {
      if (row === session.row) continue;
      const delta = before.get(row) - row.getBoundingClientRect().top;
      if (Math.abs(delta) > 1) {
        animations.set(row, row.animate([{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }], { duration: 160, easing: 'ease-out' }));
      }
    }
  }

  function preview(y) {
    if (!session?.started) return;
    const others = rows().filter(row => row !== session.row);
    const next = others.find(row => {
      const rect = row.getBoundingClientRect();
      const transform = new DOMMatrix(getComputedStyle(row).transform);
      return y < rect.top - transform.m42 + rect.height / 2;
    }) ?? null;
    if (session.row.nextElementSibling !== next) shiftRow(next);
    if (session.ghost) {
      const top = Math.max(0, Math.min(innerHeight - session.ghost.offsetHeight, y - session.offsetY));
      session.ghost.style.top = `${top}px`;
    }
  }

  function autoScroll() {
    if (!session?.started || session.mode !== 'pointer') return;
    const edge = Math.min(80, innerHeight / 5);
    const y = session.lastY;
    const speed = y < edge ? -Math.ceil(Math.min(1, (edge - y) / edge) * 14)
      : y > innerHeight - edge ? Math.ceil(Math.min(1, (y - innerHeight + edge) / edge) * 14) : 0;
    if (speed) {
      window.scrollBy(0, speed);
      preview(y);
    }
    scrollFrame = requestAnimationFrame(autoScroll);
  }

  function begin() {
    session.started = true;
    session.row.classList.add('is-moving');
    session.handle.setAttribute('aria-pressed', 'true');
    announce('moveStart');
    if (session.mode === 'pointer') {
      const rect = session.row.getBoundingClientRect();
      const ghost = document.createElement('ul');
      ghost.className = 'drag-ghost';
      ghost.style.width = `${rect.width}px`;
      ghost.style.left = `${rect.left}px`;
      ghost.style.top = `${rect.top}px`;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      const clone = session.row.cloneNode(true);
      clone.classList.remove('is-moving', 'is-new');
      clone.removeAttribute('data-id');
      clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      ghost.append(clone);
      document.body.append(ghost);
      session.ghost = ghost;
      session.row.classList.add('drag-source');
      scrollFrame = requestAnimationFrame(autoScroll);
    }
  }

  function finish(cancelled) {
    if (!session) return;
    const current = session;
    cancelAnimationFrame(scrollFrame);
    if (cancelled) {
      for (const id of current.original) {
        const row = rows().find(item => item.dataset.id === id);
        if (row) moveRowBefore(row, null);
      }
    }
    const finalIds = ids();
    if (current.started) announce(cancelled ? 'moveCancel' : 'moveDone');
    session = null;
    if (current.pointerId !== undefined && list.hasPointerCapture(current.pointerId)) list.releasePointerCapture(current.pointerId);
    current.ghost?.remove();
    current.row.classList.remove('is-moving', 'drag-source');
    current.handle.setAttribute('aria-pressed', 'false');
    for (const animation of animations.values()) animation.cancel();
    animations.clear();
    if (current.started && current.mode === 'pointer') suppressClickUntil = performance.now() + 350;
    if (!cancelled && current.started && finalIds.some((id, index) => id !== current.original[index])) onCommit(finalIds);
  }

  list.addEventListener('pointerdown', event => {
    const handle = event.target.closest('.drag-handle');
    if (session || !handle || handle.disabled || !canStart() || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    handle.focus({ preventScroll: true });
    const row = handle.closest('.task-row');
    session = { mode: 'pointer', row, handle, original: ids(), pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastY: event.clientY, offsetY: event.clientY - row.getBoundingClientRect().top, started: false };
    list.setPointerCapture(event.pointerId);
  });

  list.addEventListener('pointermove', event => {
    if (session?.mode !== 'pointer' || session.pointerId !== event.pointerId) return;
    session.lastY = event.clientY;
    if (!session.started && Math.hypot(event.clientX - session.startX, event.clientY - session.startY) >= 6) begin();
    if (session.started) {
      event.preventDefault();
      preview(event.clientY);
    }
  });

  list.addEventListener('pointerup', event => {
    if (session?.pointerId === event.pointerId) finish(false);
  });
  list.addEventListener('pointercancel', event => {
    if (session?.pointerId === event.pointerId) finish(true);
  });
  list.addEventListener('lostpointercapture', event => {
    if (session?.pointerId === event.pointerId) finish(true);
  });
  document.addEventListener('keydown', event => {
    suppressClickUntil = 0;
    if (event.key === 'Escape' && session) {
      event.preventDefault();
      event.stopImmediatePropagation();
      finish(true);
    }
  }, true);
  document.addEventListener('pointerdown', () => { suppressClickUntil = 0; }, true);
  list.addEventListener('keydown', event => {
    const handle = event.target.closest('.drag-handle');
    if (!handle || handle.disabled || !canStart() || session?.mode === 'pointer') return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (session) finish(false);
      else {
        session = { mode: 'keyboard', row: handle.closest('.task-row'), handle, original: ids(), started: false };
        begin();
      }
      return;
    }
    if (!session || !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const current = rows();
    const index = current.indexOf(session.row);
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? current.length - 1
      : Math.max(0, Math.min(current.length - 1, index + (event.key === 'ArrowUp' ? -1 : 1)));
    if (target === index) return;
    const others = current.filter(row => row !== session.row);
    shiftRow(others[target] ?? null);
    session.handle.focus({ preventScroll: true });
    session.row.scrollIntoView({ block: 'nearest' });
    announce('movePreview');
  });
  list.addEventListener('focusout', () => {
    queueMicrotask(() => {
      if (session?.mode === 'keyboard' && document.activeElement !== session.handle) finish(true);
    });
  });
  document.addEventListener('click', event => {
    if (performance.now() < suppressClickUntil && event.target.closest('.task-list')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('blur', () => finish(true));
  window.addEventListener('resize', () => finish(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(true); });

  return { cancel: () => finish(true) };
}
