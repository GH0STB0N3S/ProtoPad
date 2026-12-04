/**
 * freepad/drawCanvas.js — ProtoPad FreePad
 * SVG-based drawing canvas for the draw layer type.
 * Renders strokes as SVG path elements.
 * All stroke data is in the layer's content.strokes array — this module
 * only renders and captures input; it does not persist.
 *
 * Stroke schema:
 * {
 *   id:      string,
 *   color:   string,   // CSS color value
 *   points:  [{ x, y, strokeWidth }],
 * }
 *
 * Depends on: config, penInput
 * May be imported by: freepad view only
 */

const drawCanvas = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function _makeSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      el.setAttribute(key, value);
    }
    return el;
  }

  function _makeStrokeId() {
    return 'stroke_' + Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  /**
   * pointsToPath(points) → string
   * Converts an array of { x, y } points to a smooth SVG path `d` attribute.
   * Uses quadratic Bézier curves through midpoints for smooth lines.
   */
  function pointsToPath(points) {
    if (points.length < 2) {
      const p = points[0];
      return p ? `M ${p.x} ${p.y} L ${p.x} ${p.y}` : '';
    }
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      d += ` Q ${points[i].x} ${points[i].y} ${midX} ${midY}`;
    }
    const last = points[points.length - 1];
    d += ` L ${last.x} ${last.y}`;
    return d;
  }

  /**
   * mount(container, { strokes, color, onStrokesChange }) → { unmount, undo }
   *
   * container: HTMLElement to append the SVG into
   * strokes:   initial stroke array (not mutated)
   * color:     current pen color CSS string
   * onStrokesChange(newStrokes): called when strokes array changes
   */
  function mount(container, { strokes: initialStrokes, color, onStrokesChange }) {
    let _strokes = initialStrokes ? initialStrokes.slice() : [];
    let _currentStroke = null;
    let _currentPathEl = null;
    let _currentColor = color || '#000000';

    // ── SVG setup ────────────────────────────────────────────────────────────
    const svg = _makeSvgEl('svg', {
      class:               'freepad-draw-canvas',
      'touch-action':      'none',
    });
    // SVG fills its container via CSS
    container.appendChild(svg);

    // Render existing strokes
    _strokes.forEach(stroke => _renderStroke(svg, stroke));

    // ── Render helpers ───────────────────────────────────────────────────────
    function _renderStroke(svgEl, stroke) {
      if (!stroke.points || stroke.points.length === 0) return;
      const d = pointsToPath(stroke.points);
      const meanWidth = stroke.points.reduce((s, p) => s + (p.strokeWidth || config.FREEPAD_DEFAULT_STROKE_WIDTH), 0) / stroke.points.length;

      const path = _makeSvgEl('path', {
        d,
        fill:            'none',
        stroke:          stroke.color || '#000000',
        'stroke-width':  meanWidth,
        'stroke-linecap':'round',
        'stroke-linejoin':'round',
        'data-stroke-id': stroke.id,
      });
      svgEl.appendChild(path);
      return path;
    }

    // ── penInput callbacks ───────────────────────────────────────────────────
    function _onStrokeStart(point) {
      _currentStroke = {
        id:     _makeStrokeId(),
        color:  _currentColor,
        points: [point],
      };
      // Build path element incrementally for live feedback
      _currentPathEl = _makeSvgEl('path', {
        fill:             'none',
        stroke:           _currentColor,
        'stroke-width':   point.strokeWidth || config.FREEPAD_DEFAULT_STROKE_WIDTH,
        'stroke-linecap': 'round',
        'stroke-linejoin':'round',
      });
      svg.appendChild(_currentPathEl);
    }

    function _onStrokePoint(point) {
      if (!_currentStroke || !_currentPathEl) return;
      _currentStroke.points.push(point);
      _currentPathEl.setAttribute('d', pointsToPath(_currentStroke.points));
      // Update stroke width to running average for live feel
      const mean = _currentStroke.points.reduce((s, p) => s + (p.strokeWidth || config.FREEPAD_DEFAULT_STROKE_WIDTH), 0) / _currentStroke.points.length;
      _currentPathEl.setAttribute('stroke-width', mean);
    }

    function _onStrokeEnd() {
      if (!_currentStroke) return;
      if (_currentStroke.points.length > 1) {
        _strokes = _strokes.concat([_currentStroke]);
        if (onStrokesChange) onStrokesChange(_strokes);
      } else {
        // Single point — remove the preview path
        svg.removeChild(_currentPathEl);
      }
      _currentStroke = null;
      _currentPathEl = null;
    }

    // ── penInput mount ───────────────────────────────────────────────────────
    const input = penInput.mount(svg, {
      onStrokeStart: _onStrokeStart,
      onStrokePoint: _onStrokePoint,
      onStrokeEnd:   _onStrokeEnd,
    });

    // ── Undo ─────────────────────────────────────────────────────────────────
    function undo() {
      if (!_strokes.length) return;
      const removed = _strokes[_strokes.length - 1];
      _strokes = _strokes.slice(0, -1);

      const pathEl = svg.querySelector(`[data-stroke-id="${removed.id}"]`);
      if (pathEl) svg.removeChild(pathEl);

      if (onStrokesChange) onStrokesChange(_strokes);
    }

    // ── Color ────────────────────────────────────────────────────────────────
    function setColor(newColor) {
      _currentColor = newColor;
    }

    // ── Unmount ──────────────────────────────────────────────────────────────
    function unmount() {
      input.unmount();
      container.removeChild(svg);
    }

    return Object.freeze({ unmount, undo, setColor, pointsToPath });
  }

  return Object.freeze({ mount, pointsToPath });
})();
