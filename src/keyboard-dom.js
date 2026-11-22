(() => {
  const original = { element: document.activeElement, x: scrollX, y: scrollY };
  let marker = null;
  const identities = new WeakMap();
  let nextIdentity = 1;
  const identify = node => {
    if (!identities.has(node)) identities.set(node, nextIdentity++);
    return identities.get(node);
  };
  const selector = node => {
    const parts = [];
    for (let current = node; current; current = current.parentElement) {
      if (current.id && document.querySelectorAll(`#${CSS.escape(current.id)}`).length === 1) {
        parts.unshift(`#${CSS.escape(current.id)}`); break;
      }
      const index = current.parentElement ? Array.from(current.parentElement.children).indexOf(current) + 1 : 1;
      parts.unshift(`${current.tagName.toLowerCase()}:nth-child(${index})`);
    }
    return parts.join(' > ');
  };
  const styles = node => {
    const computed = getComputedStyle(node);
    return Object.fromEntries([
      'outlineStyle', 'outlineWidth', 'outlineColor', 'outlineOffset', 'boxShadow',
      'borderTopWidth', 'borderTopColor', 'borderRightWidth', 'borderRightColor',
      'borderBottomWidth', 'borderBottomColor', 'borderLeftWidth', 'borderLeftColor',
      'backgroundColor', 'color', 'textDecorationLine'
    ].map(key => [key, computed[key]]));
  };
  const describe = node => ({
    key: identify(node), selector: selector(node), tag: node.tagName.toLowerCase(),
    text: (node.getAttribute('aria-label') || Array.from(node.labels || []).map(label => label.textContent).join(' ') || node.textContent || node.getAttribute('title') || '').trim().slice(0, 120),
    html: `${node.outerHTML.split('>')[0].slice(0, 500)}>`, tabIndex: node.tabIndex,
    styles: styles(node)
  });
  return action => {
    if (action === 'start-forward' || action === 'start-reverse') {
      marker?.remove();
      marker = document.createElement('span');
      marker.tabIndex = action === 'start-forward' ? 0 : 1;
      marker.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
      if (action === 'start-forward') document.body.append(marker);
      else document.body.prepend(marker);
      marker.focus({ preventScroll: true });
      return null;
    }
    if (action === 'finish-start') { marker?.remove(); marker = null; return null; }
    if (action === 'reset') {
      const root = document.body || document.documentElement;
      const previous = root.getAttribute('tabindex');
      try { root.setAttribute('tabindex', '-1'); root.focus({ preventScroll: true }); }
      finally {
        if (previous === null) root.removeAttribute('tabindex');
        else root.setAttribute('tabindex', previous);
      }
      window.scrollTo(0, 0);
      return null;
    }
    if (action === 'restore') {
      marker?.remove(); marker = null;
      if (original.element instanceof HTMLElement && original.element.isConnected && (![document.body, document.documentElement].includes(original.element) || original.element.tabIndex >= 0)) {
        original.element.focus({ preventScroll: true });
      } else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      window.scrollTo(original.x, original.y);
      return document.activeElement === original.element && Math.abs(scrollX - original.x) < 1 && Math.abs(scrollY - original.y) < 1;
    }
    if (action === 'inventory') {
      const items = [];
      let truncated = false;
      for (const node of document.querySelectorAll('a[href], area[href], button, input, select, textarea, summary, [tabindex], [contenteditable], iframe')) {
        if (node.tabIndex < 0 || node.matches(':disabled') || node.closest('[inert], [hidden]') || !node.getClientRects().length || getComputedStyle(node).visibility !== 'visible') continue;
        if (items.length === 200) { truncated = true; break; }
        items.push({ ...describe(node), domOrder: items.length + 1 });
      }
      return { items, truncated };
    }
    const node = document.activeElement;
    if (!node || !document.hasFocus() || ([document.body, document.documentElement].includes(node) && node.tabIndex < 0)) return { kind: 'document-boundary' };
    const rect = node.getBoundingClientRect();
    const left = Math.max(0, rect.left), top = Math.max(0, rect.top);
    const right = Math.min(innerWidth, rect.right), bottom = Math.min(innerHeight, rect.bottom);
    const inViewport = right > left && bottom > top;
    const covering = inViewport ? document.elementFromPoint((left + right) / 2, (top + bottom) / 2) : null;
    let hidden = false;
    for (let current = node; current; current = current.parentElement) {
      const computed = getComputedStyle(current);
      if (computed.visibility !== 'visible' || computed.display === 'none' || Number(computed.opacity) === 0) hidden = true;
    }
    return { ...describe(node), kind: node.matches('iframe, object, embed') || node.shadowRoot ? 'embedded-boundary' : 'element',
      focusVisible: node.matches(':focus-visible'),
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      inViewport, hidden,
      coveredAtCenter: Boolean(covering && covering !== node && !node.contains(covering) && !covering.contains(node))
    };
  };
})()
