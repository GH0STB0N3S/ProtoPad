/**
 * freepad/view.js — ProtoPad FreePad
 * Main view for FreePad documents.
 * Pure render function: receives doc, returns DOM.
 * Mounts penInput and drawCanvas on the active draw layer.
 * Manages layer panel open/close, toolbar tab switching, and touch lock.
 *
 * Depends on: config, store, dom, router, touchLock, freePadLayers,
 *             penInput, drawCanvas
 * Registered in: router as 'freepad'
 */

const freePadView = (() => {
  const { el } = dom;

  // ── Tool definitions per layer type ──────────────────────────────────────────
  // Each tab: { id, label, tools: [{ id, icon, label, action }] }
  function _getToolTabs(layerType) {
    const common = [
      { id: 'lock', icon: '🔒', label: 'Touch Lock', action: 'toggleLock' },
      { id: 'undo', icon: '↩️', label: 'Undo',       action: 'undo' },
    ];

    const byType = {
      draw: [
        { id: 'pen',    icon: '✏️',  label: 'Pen',     action: 'toolPen' },
        { id: 'eraser', icon: '⬜',  label: 'Eraser',  action: 'toolEraser' },
        { id: 'color',  icon: null,  label: 'Color',   action: 'pickColor', isColorSwatch: true },
        ...common,
      ],
      image: [
        { id: 'import', icon: '📁',  label: 'Import',  action: 'importFile' },
        { id: 'crop',   icon: '✂️',  label: 'Crop',    action: 'cropImage' },
        ...common,
      ],
      doc: [
        { id: 'import', icon: '📁',  label: 'Import',  action: 'importFile' },
        ...common,
      ],
      docx:  [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      pdf:   [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      sheet: [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      xlsx:  [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      model3d: [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      dxf:     [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      audio:   [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      video:   [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      json:    [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      xml:     [{ id: 'import', icon: '📁', label: 'Import', action: 'importFile' }, ...common],
      fpad:    [...common],
    };

    return byType[layerType] || common;
  }

  // ── Layer panel helpers ───────────────────────────────────────────────────────
  function _renderLayerItem(layer, isActive, callbacks) {
    const typeDef = config.FREEPAD_LAYER_TYPES.find(t => t.type === layer.type);
    const icon = typeDef ? typeDef.icon : '📄';

    const visBtn = el('button', {
      class:   'freepad__layer-ctrl-btn' + (layer.isVisible ? ' freepad__layer-ctrl-btn--on' : ''),
      title:   layer.isVisible ? 'Hide layer' : 'Show layer',
      'on:click': (e) => { e.stopPropagation(); callbacks.onToggleVisible(layer.id); },
    }, layer.isVisible ? '👁' : '👁‍🗨');

    const lockBtn = el('button', {
      class:   'freepad__layer-ctrl-btn' + (layer.isLocked ? ' freepad__layer-ctrl-btn--on' : ''),
      title:   layer.isLocked ? 'Unlock layer' : 'Lock layer',
      'on:click': (e) => { e.stopPropagation(); callbacks.onToggleLock(layer.id); },
    }, layer.isLocked ? '🔒' : '🔓');

    return el('div', {
      class:   'freepad__layer-item' + (isActive ? ' freepad__layer-item--active' : ''),
      'data-layer-id': layer.id,
      'on:click': () => callbacks.onSelect(layer.id),
    },
      el('span', { class: 'freepad__layer-icon' }, icon),
      el('span', { class: 'freepad__layer-name' }, layer.name),
      el('div',  { class: 'freepad__layer-controls' }, visBtn, lockBtn),
    );
  }

  // ── Main render ──────────────────────────────────────────────────────────────
  /**
   * render(params) → HTMLElement
   * params: { docId }
   */
  function render(params) {
    const doc = store.getDoc(params.docId);
    if (!doc) {
      return el('div', { class: 'freepad' },
        el('p', {}, 'Document not found.'),
      );
    }

    // ── Mutable UI state (not in store — ephemeral view state) ───────────────
    let _layers       = (doc.layers || []).slice();
    let _activeId     = _layers.length ? _layers[_layers.length - 1].id : null;
    let _isPanelOpen  = true;
    let _activeColor  = '#000000';
    let _activeDrawCanvas = null;
    let _activeTool   = 'pen';

    // ── Save layers back to store ────────────────────────────────────────────
    function _persistLayers(newLayers) {
      _layers = newLayers;
      store.updateDoc(doc.id, { layers: newLayers });
    }

    // ── Undo ─────────────────────────────────────────────────────────────────
    function _undo() {
      if (_activeDrawCanvas) _activeDrawCanvas.undo();
    }

    // Register touchLock undo callback
    touchLock.setUndoCallback(_undo);

    // ── Build the root element first so we can re-render into it ─────────────
    const root = el('div', { class: 'freepad' });

    // ── Re-render helpers ────────────────────────────────────────────────────
    function _rerenderLayerList() {
      const list = root.querySelector('.freepad__layer-list');
      if (!list) return;
      dom.clearChildren(list);
      const reversed = _layers.slice().reverse(); // top of panel = top layer
      for (const layer of reversed) {
        list.appendChild(_renderLayerItem(layer, layer.id === _activeId, {
          onSelect:        (id) => { _activeId = id; _rerenderAll(); },
          onToggleVisible: (id) => { _persistLayers(freePadLayers.setLayerVisibility(_layers, id, !_layers.find(l => l.id === id).isVisible)); _rerenderLayerList(); },
          onToggleLock:    (id) => { _persistLayers(freePadLayers.setLayerLocked(_layers, id, !_layers.find(l => l.id === id).isLocked)); _rerenderLayerList(); },
        }));
      }
    }

    function _rerenderToolbar() {
      const toolsRow = root.querySelector('.freepad__toolbar-tools');
      if (!toolsRow) return;
      dom.clearChildren(toolsRow);

      const activeLayer = freePadLayers.getActiveLayer(_layers, _activeId);
      const tools = activeLayer ? _getToolTabs(activeLayer.type) : [];

      for (const tool of tools) {
        if (tool.isColorSwatch) {
          const swatch = el('input', {
            type:   'color',
            class:  'freepad__tool-color',
            value:  _activeColor,
            title:  'Pen color',
            'on:input': (e) => {
              _activeColor = e.target.value;
              if (_activeDrawCanvas) _activeDrawCanvas.setColor(_activeColor);
            },
          });
          toolsRow.appendChild(swatch);
        } else {
          const btn = el('button', {
            class:   'freepad__tool-btn' + (_activeTool === tool.id ? ' freepad__tool-btn--active' : ''),
            title:   tool.label,
            'on:click': () => _handleToolAction(tool.action),
          }, tool.icon || tool.label);
          toolsRow.appendChild(btn);
        }
      }
    }

    function _handleToolAction(action) {
      switch (action) {
        case 'toggleLock': {
          const wasLocked = touchLock.isLocked();
          touchLock.toggle();
          _rerenderLockIndicator();
          _rerenderToolbar();
          break;
        }
        case 'undo':
          _undo();
          break;
        case 'toolPen':
          _activeTool = 'pen';
          _rerenderToolbar();
          break;
        case 'toolEraser':
          _activeTool = 'eraser';
          _rerenderToolbar();
          break;
        case 'importFile':
          _openFileImport();
          break;
        default:
          break;
      }
    }

    function _rerenderLockIndicator() {
      const indicator = root.querySelector('.freepad__lock-indicator');
      if (!indicator) return;
      indicator.classList.toggle('freepad__lock-indicator--visible', touchLock.isLocked());
      dom.clearChildren(indicator);
      indicator.appendChild(document.createTextNode(touchLock.isLocked() ? '🔒 Touch locked — pen active' : ''));
    }

    function _rerenderCanvas() {
      const area = root.querySelector('.freepad__canvas-area');
      if (!area) return;
      // Unmount previous draw canvas if any
      if (_activeDrawCanvas) {
        _activeDrawCanvas.unmount();
        _activeDrawCanvas = null;
      }
      dom.clearChildren(area);

      const activeLayer = freePadLayers.getActiveLayer(_layers, _activeId);
      if (!activeLayer) return;

      if (activeLayer.type === 'draw') {
        _activeDrawCanvas = drawCanvas.mount(area, {
          strokes: activeLayer.content.strokes || [],
          color:   _activeColor,
          onStrokesChange: (newStrokes) => {
            _persistLayers(
              freePadLayers.updateLayerContent(_layers, activeLayer.id, { strokes: newStrokes })
            );
          },
        });
      }
      // Other layer types rendered here as the module grows
    }

    function _rerenderAll() {
      _rerenderLayerList();
      _rerenderToolbar();
      _rerenderCanvas();
      _rerenderLockIndicator();
      // Panel open/close class
      root.classList.toggle('freepad--panel-open', _isPanelOpen);
    }

    // ── File import ──────────────────────────────────────────────────────────
    function _openFileImport() {
      const extensions = config.FREEPAD_LAYER_TYPES
        .flatMap(t => t.extensions)
        .map(e => '.' + e)
        .join(',');

      const input = el('input', {
        type:     'file',
        accept:   extensions,
        style:    'display:none',
        'on:change': (e) => {
          const file = e.target.files[0];
          if (!file) return;
          _importFile(file);
          document.body.removeChild(input);
        },
      });
      document.body.appendChild(input);
      input.click();
    }

    function _importFile(file) {
      const ext = file.name.split('.').pop().toLowerCase();
      const typeDef = config.FREEPAD_LAYER_TYPES.find(t => t.extensions.includes(ext));
      if (!typeDef) {
        console.warn('[FreePad] Unsupported file type:', ext);
        return;
      }

      const newLayer = freePadLayers.createLayer(typeDef.type, file.name);
      const reader = new FileReader();

      reader.onload = (e) => {
        const isText = ['doc', 'json', 'xml'].includes(typeDef.type) || ext === 'txt' || ext === 'md' || ext === 'html';
        const updated = freePadLayers.updateLayerContent(
          [newLayer],
          newLayer.id,
          isText
            ? { text: e.target.result }
            : { dataUrl: e.target.result, fileName: file.name }
        );
        const updatedLayer = updated[0];
        const newLayers = _layers.concat([updatedLayer]);
        _activeId = updatedLayer.id;
        _persistLayers(newLayers);
        _rerenderAll();
      };

      if (['doc', 'json', 'xml'].includes(typeDef.type) || ['txt', 'md', 'html', 'csv', 'tsv'].includes(ext)) {
        reader.readAsText(file);
      } else {
        reader.readAsDataURL(file);
      }
    }

    // ── Build DOM ────────────────────────────────────────────────────────────
    // 1. Topbar
    const topbar = el('header', { class: 'freepad__topbar' },
      el('button', {
        class:   'freepad__topbar-btn',
        title:   'Back',
        'on:click': () => router.back(),
      }, '←'),
      el('span',  { class: 'freepad__topbar-title' }, doc.title || 'Untitled FreePad'),
      el('button', {
        class:   'freepad__topbar-btn',
        title:   'Add layer',
        'on:click': () => {
          const newLayer = freePadLayers.createLayer('draw');
          const newLayers = _layers.concat([newLayer]);
          _activeId = newLayer.id;
          _persistLayers(newLayers);
          _rerenderAll();
        },
      }, '+'),
    );

    // 2. Toolbar
    const toolbar = el('div', { class: 'freepad__toolbar' },
      el('div', { class: 'freepad__toolbar-tabs' }),
      el('div', { class: 'freepad__toolbar-tools' }),
    );

    // 3. Canvas area
    const canvasArea = el('div', { class: 'freepad__canvas-area' });

    // 4. Layer panel
    const layerList = el('div', { class: 'freepad__layer-list' });

    const layerPanel = el('aside', { class: 'freepad__layer-panel' },
      el('div', { class: 'freepad__layer-panel-header' },
        el('span', {}, 'Layers'),
        el('button', {
          class: 'freepad__layer-add-btn',
          title: 'Add draw layer',
          'on:click': () => {
            const newLayer = freePadLayers.createLayer('draw');
            const newLayers = _layers.concat([newLayer]);
            _activeId = newLayer.id;
            _persistLayers(newLayers);
            _rerenderAll();
          },
        }, '+'),
      ),
      layerList,
    );

    // 5. Lock indicator (overlay)
    const lockIndicator = el('div', { class: 'freepad__lock-indicator' });
    canvasArea.appendChild(lockIndicator);

    // 6. Panel toggle tab
    const panelTab = el('button', {
      class:   'freepad__layer-tab',
      title:   'Toggle layer panel',
      'on:click': () => {
        _isPanelOpen = !_isPanelOpen;
        root.classList.toggle('freepad--panel-open', _isPanelOpen);
        dom.clearChildren(panelTab);
        panelTab.appendChild(document.createTextNode(_isPanelOpen ? '›' : '‹'));
      },
    }, '›');

    root.appendChild(topbar);
    root.appendChild(toolbar);
    root.appendChild(canvasArea);
    root.appendChild(layerPanel);
    root.appendChild(panelTab);

    // ── If doc has no layers yet, create an initial draw layer ───────────────
    if (_layers.length === 0) {
      const initialLayer = freePadLayers.createLayer('draw', 'Drawing');
      _layers = [initialLayer];
      _activeId = initialLayer.id;
      _persistLayers(_layers);
    }

    // Initial render
    _rerenderAll();

    return root;
  }

  return Object.freeze({ render });
})();
