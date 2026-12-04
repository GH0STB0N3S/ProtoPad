/**
 * router.js — ProtoPad
 * Controls which view is active. Views do not navigate directly —
 * they call router.navigate() or router.back().
 * State changes from navigation are written to store before the view renders.
 *
 * Depends on: config, store, dom
 * May be imported by: views (read-only: router.currentRoute())
 */

const router = (() => {
  const { el, clearChildren } = dom;

  // ── State ────────────────────────────────────────────────────────────────────
  let _currentRoute = { name: 'start', params: {} };
  let _rootEl = null;
  let _viewRegistry = {}; // { [routeName]: renderFn }

  // ── Registration ─────────────────────────────────────────────────────────────
  /**
   * registerView(name, renderFn) → void
   * renderFn(params) → HTMLElement
   */
  function registerView(name, renderFn) {
    if (typeof name !== 'string' || !name) throw new Error('registerView: name required');
    if (typeof renderFn !== 'function') throw new Error('registerView: renderFn must be function');
    _viewRegistry[name] = renderFn;
  }

  // ── Navigation ───────────────────────────────────────────────────────────────
  /**
   * navigate(name, params?) → void
   * Transitions to named route. Renders the registered view into _rootEl.
   */
  function navigate(name, params = {}) {
    if (!_viewRegistry[name]) {
      console.warn('[router] Unknown route:', name);
      return;
    }
    _currentRoute = { name, params: Object.assign({}, params) };
    _render();
  }

  /**
   * back() → void
   * Returns to start. Views use this for their back button.
   */
  function back() {
    navigate('start');
  }

  /**
   * currentRoute() → { name, params }
   * Returns a copy — callers must not mutate.
   */
  function currentRoute() {
    return Object.assign({}, _currentRoute, {
      params: Object.assign({}, _currentRoute.params),
    });
  }

  // ── Rendering ────────────────────────────────────────────────────────────────
  function _render() {
    if (!_rootEl) {
      console.warn('[router] No root element set — call router.mount(el) first');
      return;
    }
    const renderFn = _viewRegistry[_currentRoute.name];
    if (!renderFn) return;

    const viewNode = renderFn(_currentRoute.params);
    clearChildren(_rootEl);
    _rootEl.appendChild(viewNode);
  }

  /**
   * mount(rootElement) → void
   * Set the DOM node that views are rendered into, then start.
   */
  function mount(rootElement) {
    _rootEl = rootElement;
    _render();
  }

  return Object.freeze({
    registerView,
    navigate,
    back,
    currentRoute,
    mount,
  });
})();
