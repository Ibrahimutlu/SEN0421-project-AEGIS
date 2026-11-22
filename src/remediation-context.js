(() => args => {
  const maxSnippet = 2000;
  const sampleNodes = new Map();
  const unique = selector => {
    try { const found = document.querySelectorAll(selector); return found.length === 1 ? found[0] : null; }
    catch { return null; }
  };
  args.sampleSelectors.forEach((selector, index) => { const node = unique(selector); if (node) sampleNodes.set(node, index); });
  const reservedIds = new Set();
  let fieldIndex = 1;
  const excerpt = (value, limit) => {
    const text = value.replace(/\s+/g, ' ').trim();
    return text.length > limit ? text.slice(0, limit - 1) + '…' : text;
  };
  const opening = node => {
    const html = node.outerHTML;
    let quote = null;
    for (let index = 0; index < Math.min(html.length, maxSnippet); index++) {
      const character = html[index];
      if (quote) { if (character === quote) quote = null; }
      else if (character === '"' || character === "'") quote = character;
      else if (character === '>') return html.slice(0, index + 1);
    }
    return null;
  };
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const changed = (node, name, value) => {
    const attributes = [];
    let found = false;
    for (const attribute of node.attributes) {
      if (!/^[^\s"'<>/=]+$/.test(attribute.name)) return null;
      const replacement = attribute.name === name ? value : attribute.value;
      if (attribute.name === name) found = true;
      if (replacement !== null) attributes.push(`${attribute.name}="${escape(replacement)}"`);
    }
    if (!found && value !== null) attributes.push(`${name}="${escape(value)}"`);
    const result = `<${node.localName}${attributes.length ? ' ' + attributes.join(' ') : ''}>`;
    return result.length <= maxSnippet ? result : null;
  };
  return args.requests.map(request => {
    const selector = request.target.length === 1 && typeof request.target[0] === 'string' ? request.target[0] : null;
    if (!selector) return { resolved: false, reason: 'Frame or shadow traversal is outside the main-document preview scope.' };
    const node = unique(selector);
    if (!node || node.namespaceURI !== 'http://www.w3.org/1999/xhtml' || node.getRootNode() !== document) {
      return { resolved: false, reason: 'The reported selector did not resolve to one main-document HTML element.' };
    }
    const before = opening(node);
    if (!before) return { resolved: false, reason: 'The opening-tag preview exceeded the snippet limit.' };
    const context = { resolved: true, selector, tag: node.tagName.toLowerCase(), before, after: null,
      editSelector: selector, family: null, placeholders: [], mechanical: null,
      text: node.matches('html, body') ? '' : excerpt(node.textContent || '', 160),
      nearbyText: node.matches('html, body') ? '' : excerpt(node.parentElement?.textContent || '', 180),
      inputType: node.getAttribute('type'), role: node.getAttribute('role'), language: node.getAttribute('lang'),
      sampleIndex: sampleNodes.get(node) ?? null, computedColor: getComputedStyle(node).color };
    const template = (family, attribute, token) => {
      context.family = family; context.placeholders = [token]; context.after = changed(node, attribute, token);
    };
    if (['html-has-lang', 'html-lang-valid'].includes(request.ruleId) && node.matches('html')) {
      template('language', 'lang', '{{REVIEWED_LANGUAGE_TAG}}');
      const raw = node.getAttribute('lang');
      if (request.ruleId === 'html-lang-valid' && document.contentType === 'text/html' && !node.hasAttribute('xml:lang') && raw && /^[a-z]{2}_[a-z]{2}$/i.test(raw)) {
        try {
          const canonical = Intl.getCanonicalLocales(raw.replace('_', '-'))[0];
          if (canonical.toLowerCase() === raw.replace('_', '-').toLowerCase() && Intl.DateTimeFormat.supportedLocalesOf([canonical]).length) {
            context.after = changed(node, 'lang', canonical); context.placeholders = [];
            context.family = 'language-format'; context.mechanical = { attribute: 'lang', before: raw, after: canonical };
          }
        } catch {}
      }
    } else if (['image-alt', 'input-image-alt'].includes(request.ruleId) && node.matches('img, input[type="image"]')) {
      template('image-alternative', 'alt', '{{REVIEWED_IMAGE_ALTERNATIVE}}');
    } else if (['button-name', 'link-name', 'input-button-name'].includes(request.ruleId) && node.matches('button, a, input')) {
      template('control-name', 'aria-label', '{{REVIEWED_CONTROL_PURPOSE}}');
    } else if (['label', 'label-title-only', 'select-name'].includes(request.ruleId) && node.matches('input:not([type="hidden"]), select, textarea')) {
      let id = node.id && unique(`#${CSS.escape(node.id)}`) === node ? node.id : null;
      if (!id) {
        do { id = `sds09-field-${fieldIndex++}`; } while (document.getElementById(id) || reservedIds.has(id));
        reservedIds.add(id);
      }
      const proposedField = changed(node, 'id', id);
      context.family = 'field-label'; context.placeholders = ['{{REVIEWED_FIELD_LABEL}}'];
      context.after = proposedField ? `<label for="${escape(id)}">{{REVIEWED_FIELD_LABEL}}</label>\n${proposedField}` : null;
    } else if (request.ruleId === 'aria-roles' && node.hasAttribute('role')) {
      template('role', 'role', '{{REVIEWED_ROLE}}');
    } else if (request.ruleId === 'aria-required-attr' && node.getAttribute('role') === 'checkbox' && !node.hasAttribute('aria-checked')) {
      template('checked-state', 'aria-checked', '{{CURRENT_CHECKED_STATE}}');
    } else if (request.ruleId === 'aria-valid-attr-value' && node.hasAttribute('aria-expanded')) {
      template('expanded-state', 'aria-expanded', '{{CURRENT_EXPANDED_STATE}}');
    } else if (request.ruleId === 'color-contrast') context.family = 'contrast';
    return context;
  });
})()
