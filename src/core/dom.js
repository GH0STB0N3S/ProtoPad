/**
 * dom.js — ProtoPad
 * DOM creation helpers. All DOM construction goes through el().
 * Never use innerHTML with user data. Never use string templates with user input.
 *
 * Depends on: nothing
 * May be imported by: all view modules
 */

const dom = (() => {
  /**
   * el(tag, attrs, ...children) → HTMLElement
   *
   * attrs keys:
   *   - 'class'      → className
   *   - 'data-*'     → dataset entries
   *   - 'on:event'   → addEventListener (attached once; never re-attached)
   *   - anything else → element property or setAttribute
   *
   * children: string (textContent) | HTMLElement | null/undefined (skipped)
   */
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);

    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined) continue;

      if (key === 'class') {
        node.className = value;
      } else if (key.startsWith('data-')) {
        node.dataset[key.slice(5)] = value;
      } else if (key.startsWith('on:')) {
        const eventName = key.slice(3);
        node.addEventListener(eventName, value);
      } else if (key in node) {
        node[key] = value;
      } else {
        node.setAttribute(key, value);
      }
    }

    for (const child of children) {
      if (child === null || child === undefined) continue;
      if (typeof child === 'string') {
        node.appendChild(document.createTextNode(child));
      } else {
        node.appendChild(child);
      }
    }

    return node;
  }

  /**
   * $(selector, root?) → HTMLElement | null
   * Shorthand for querySelector.
   */
  function $(selector, root = document) {
    return root.querySelector(selector);
  }

  /**
   * $$(selector, root?) → HTMLElement[]
   * Shorthand for querySelectorAll, returns a plain array.
   */
  function $$(selector, root = document) {
    return Array.from(root.querySelectorAll(selector));
  }

  /**
   * clearChildren(node) → void
   * Removes all child nodes without using innerHTML.
   */
  function clearChildren(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  /**
   * replaceChildren(node, ...newChildren) → void
   * Clears and repopulates in one operation.
   */
  function replaceChildren(node, ...newChildren) {
    clearChildren(node);
    for (const child of newChildren) {
      if (child) node.appendChild(child);
    }
  }

  return Object.freeze({ el, $, $$, clearChildren, replaceChildren });
})();
