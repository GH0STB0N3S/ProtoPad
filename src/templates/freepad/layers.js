/**
 * freepad/layers.js — ProtoPad FreePad
 * Layer state management for FreePad documents.
 * Layers are stored inside the doc object in store.
 * This module provides pure functions for creating, ordering, and querying layers.
 * It does NOT touch the DOM. It does NOT call store directly.
 * The view passes the doc in; this module returns the new layer array.
 *
 * Layer schema:
 * {
 *   id:         string,    // unique within this doc
 *   type:       string,    // one of config.FREEPAD_LAYER_TYPES[n].type
 *   name:       string,    // user-editable label
 *   isVisible:  boolean,
 *   isLocked:   boolean,
 *   content:    any,       // type-specific data (strokes, imageDataUrl, etc.)
 *   order:      number,    // render order, lowest = bottom
 * }
 *
 * Depends on: config
 * May be imported by: freepad view only
 */

const freePadLayers = (() => {
  function _makeId() {
    return 'lyr_' + Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  /**
   * createLayer(type, name?) → layer
   * Returns a new layer object. Does not mutate anything.
   */
  function createLayer(type, name = '') {
    const typeDef = config.FREEPAD_LAYER_TYPES.find(t => t.type === type);
    if (!typeDef) throw new Error(`createLayer: unknown type "${type}"`);

    return {
      id:        _makeId(),
      type,
      name:      name || typeDef.label,
      isVisible: true,
      isLocked:  false,
      content:   _defaultContent(type),
      order:     0,
    };
  }

  /**
   * _defaultContent(type) → any
   * Returns the empty content structure for a layer type.
   */
  function _defaultContent(type) {
    switch (type) {
      case 'draw':  return { strokes: [] };
      case 'image': return { dataUrl: null, naturalWidth: 0, naturalHeight: 0 };
      case 'doc':
      case 'docx':
      case 'pdf':   return { text: '' };
      case 'sheet':
      case 'xlsx':  return { grid: [] };
      case 'model3d':
      case 'dxf':   return { dataUrl: null, fileName: '' };
      case 'audio':
      case 'video': return { dataUrl: null, fileName: '' };
      case 'json':
      case 'xml':   return { text: '' };
      case 'fpad':  return { docId: null };
      default:      return {};
    }
  }

  /**
   * reorderLayers(layers, fromIndex, toIndex) → layer[]
   * Returns a new array with the layer moved. Does not mutate input.
   */
  function reorderLayers(layers, fromIndex, toIndex) {
    if (fromIndex === toIndex) return layers;
    const result = layers.slice();
    const [moved] = result.splice(fromIndex, 1);
    result.splice(toIndex, 0, moved);
    return result.map((layer, index) => Object.assign({}, layer, { order: index }));
  }

  /**
   * setLayerVisibility(layers, id, isVisible) → layer[]
   * Returns a new array with the named layer's visibility changed.
   */
  function setLayerVisibility(layers, id, isVisible) {
    return layers.map(layer =>
      layer.id === id ? Object.assign({}, layer, { isVisible }) : layer
    );
  }

  /**
   * setLayerLocked(layers, id, isLocked) → layer[]
   */
  function setLayerLocked(layers, id, isLocked) {
    return layers.map(layer =>
      layer.id === id ? Object.assign({}, layer, { isLocked }) : layer
    );
  }

  /**
   * updateLayerContent(layers, id, content) → layer[]
   * Returns a new array with the named layer's content replaced.
   */
  function updateLayerContent(layers, id, content) {
    return layers.map(layer =>
      layer.id === id ? Object.assign({}, layer, { content }) : layer
    );
  }

  /**
   * removeLayer(layers, id) → layer[]
   */
  function removeLayer(layers, id) {
    return layers.filter(layer => layer.id !== id);
  }

  /**
   * getActiveLayer(layers, activeId) → layer | null
   */
  function getActiveLayer(layers, activeId) {
    return layers.find(layer => layer.id === activeId) || null;
  }

  /**
   * canMergeLayers(layerA, layerB) → boolean
   * Returns true when two layers can be non-destructively merged.
   * Rules: draw+draw, image+draw, doc+doc.
   */
  function canMergeLayers(layerA, layerB) {
    if (!layerA || !layerB) return false;
    const mergeable = new Set([
      'draw+draw',
      'image+draw',
      'draw+image',
      'doc+doc',
    ]);
    return mergeable.has(`${layerA.type}+${layerB.type}`);
  }

  return Object.freeze({
    createLayer,
    reorderLayers,
    setLayerVisibility,
    setLayerLocked,
    updateLayerContent,
    removeLayer,
    getActiveLayer,
    canMergeLayers,
  });
})();
