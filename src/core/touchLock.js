/**
 * touchLock.js — ProtoPad
 * Manages the touch lock state used throughout the app.
 * When locked: only two-finger scroll is allowed; single-finger touch is blocked.
 * Pen always works regardless of lock state.
 * Two-finger tap (movement delta < threshold) → fires 'undo' callback.
 *
 * Depends on: config
 * May be imported by: any module that needs to check or toggle the lock
 */

const touchLock = (() => {
  // ── State ────────────────────────────────────────────────────────────────────
  let _isLocked = false;
  let _undoCallback = null;

  // Two-finger tracking for undo-vs-scroll disambiguation
  const _activeTouches = new Map(); // pointerId → { startX, startY }

  // ── Public API ───────────────────────────────────────────────────────────────
  function isLocked() {
    return _isLocked;
  }

  function lock() {
    _isLocked = true;
  }

  function unlock() {
    _isLocked = false;
  }

  function toggle() {
    _isLocked = !_isLocked;
    return _isLocked;
  }

  /**
   * setUndoCallback(fn) → void
   * Register the function to call when a two-finger tap undo is detected.
   * Only one callback at a time — the most recent call wins.
   */
  function setUndoCallback(fn) {
    _undoCallback = typeof fn === 'function' ? fn : null;
  }

  // ── Pointer event handlers ───────────────────────────────────────────────────
  /**
   * handlePointerDown(event) → boolean
   * Returns true if the event should proceed (not blocked).
   * Pen is never blocked. Touch may be blocked when locked.
   */
  function handlePointerDown(event) {
    if (event.pointerType === 'pen' || event.pointerType === 'mouse') {
      return true; // pen and mouse always pass
    }

    // Touch: track for two-finger logic
    _activeTouches.set(event.pointerId, {
      startX: event.clientX,
      startY: event.clientY,
    });

    if (_isLocked) {
      // Block single-finger touch when locked
      if (_activeTouches.size === 1) {
        event.preventDefault();
        return false;
      }
      // Two fingers: allow (scroll and potential undo)
      return true;
    }

    return true;
  }

  /**
   * handlePointerUp(event) → void
   * On two-finger lift when locked and delta < threshold: fire undo.
   */
  function handlePointerUp(event) {
    if (event.pointerType !== 'touch') {
      _activeTouches.delete(event.pointerId);
      return;
    }

    const start = _activeTouches.get(event.pointerId);
    _activeTouches.delete(event.pointerId);

    if (!_isLocked || !start) return;

    // Only evaluate undo when exactly two touches were active
    if (_activeTouches.size !== 1) return; // before this pointer was removed it was 2

    const dx = Math.abs(event.clientX - start.startX);
    const dy = Math.abs(event.clientY - start.startY);
    const delta = Math.sqrt(dx * dx + dy * dy);

    if (delta < config.FREEPAD_TWO_FINGER_UNDO_MAX_DELTA_PX) {
      if (_undoCallback) _undoCallback();
    }
  }

  /**
   * handlePointerCancel(event) → void
   */
  function handlePointerCancel(event) {
    _activeTouches.delete(event.pointerId);
  }

  /**
   * isTouchBlocked(event) → boolean
   * Quick check for use in pointermove — returns true if this touch move
   * should be suppressed (locked + single finger).
   */
  function isTouchBlocked(event) {
    if (!_isLocked) return false;
    if (event.pointerType !== 'touch') return false;
    return _activeTouches.size <= 1;
  }

  return Object.freeze({
    isLocked,
    lock,
    unlock,
    toggle,
    setUndoCallback,
    handlePointerDown,
    handlePointerUp,
    handlePointerCancel,
    isTouchBlocked,
  });
})();
