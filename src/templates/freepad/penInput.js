/**
 * freepad/penInput.js — ProtoPad FreePad
 * Handles all pointer input for the draw canvas.
 * pen, mouse, and touch paths are explicit and separate.
 * Never draws on touch unless explicitly in touch-draw mode.
 * Pen pressure maps to stroke weight.
 *
 * Depends on: config, touchLock
 * May be imported by: freepad view only
 *
 * Usage:
 *   const input = penInput.mount(canvasEl, { onStroke, onUndoGesture });
 *   input.unmount(); // removes all listeners
 */

const penInput = (() => {
  /**
   * mount(canvas, callbacks) → { unmount }
   *
   * callbacks:
   *   onStrokeStart(point)  — called when a new stroke begins
   *   onStrokePoint(point)  — called for each subsequent point
   *   onStrokeEnd()         — called when stroke lifts
   *
   * point: { x, y, pressure, pointerType }
   */
  function mount(canvas, callbacks) {
    const { onStrokeStart, onStrokePoint, onStrokeEnd } = callbacks;
    let _isDrawing = false;
    let _drawingPointerId = null;

    function _pressureToWidth(pressure) {
      // Map 0–1 pressure to MIN–MAX stroke width
      const min = config.FREEPAD_MIN_STROKE_WIDTH;
      const max = config.FREEPAD_MAX_STROKE_WIDTH;
      const def = config.FREEPAD_DEFAULT_STROKE_WIDTH;
      // pressure of 0 means hardware doesn't report it — use default
      if (!pressure) return def;
      return min + (max - min) * Math.max(0, Math.min(1, pressure));
    }

    function _makePoint(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x:           event.clientX - rect.left,
        y:           event.clientY - rect.top,
        pressure:    event.pressure || 0,
        strokeWidth: _pressureToWidth(event.pressure),
        pointerType: event.pointerType,
      };
    }

    function _shouldDraw(event) {
      if (event.pointerType === 'pen') return true;
      if (event.pointerType === 'mouse' && event.buttons === 1) return true;
      // Touch never draws (touchLock manages touch interaction)
      return false;
    }

    // ── Event handlers ───────────────────────────────────────────────────────
    function _onPointerDown(event) {
      // Always let touchLock handle touch first
      if (event.pointerType === 'touch') {
        touchLock.handlePointerDown(event);
        return;
      }

      if (!_shouldDraw(event)) return;

      canvas.setPointerCapture(event.pointerId);
      _isDrawing = true;
      _drawingPointerId = event.pointerId;

      if (onStrokeStart) onStrokeStart(_makePoint(event));
    }

    function _onPointerMove(event) {
      if (event.pointerType === 'touch') {
        if (touchLock.isTouchBlocked(event)) event.preventDefault();
        return;
      }
      if (!_isDrawing || event.pointerId !== _drawingPointerId) return;
      if (onStrokePoint) onStrokePoint(_makePoint(event));
    }

    function _onPointerUp(event) {
      if (event.pointerType === 'touch') {
        touchLock.handlePointerUp(event);
        return;
      }
      if (!_isDrawing || event.pointerId !== _drawingPointerId) return;
      _isDrawing = false;
      _drawingPointerId = null;
      if (onStrokeEnd) onStrokeEnd();
    }

    function _onPointerCancel(event) {
      if (event.pointerType === 'touch') {
        touchLock.handlePointerCancel(event);
        return;
      }
      if (!_isDrawing || event.pointerId !== _drawingPointerId) return;
      _isDrawing = false;
      _drawingPointerId = null;
      if (onStrokeEnd) onStrokeEnd();
    }

    // ── Mount ────────────────────────────────────────────────────────────────
    canvas.addEventListener('pointerdown',   _onPointerDown);
    canvas.addEventListener('pointermove',   _onPointerMove);
    canvas.addEventListener('pointerup',     _onPointerUp);
    canvas.addEventListener('pointercancel', _onPointerCancel);

    // Prevent context menu on pen long-press
    canvas.addEventListener('contextmenu', event => event.preventDefault());

    function unmount() {
      canvas.removeEventListener('pointerdown',   _onPointerDown);
      canvas.removeEventListener('pointermove',   _onPointerMove);
      canvas.removeEventListener('pointerup',     _onPointerUp);
      canvas.removeEventListener('pointercancel', _onPointerCancel);
    }

    return Object.freeze({ unmount });
  }

  return Object.freeze({ mount });
})();
