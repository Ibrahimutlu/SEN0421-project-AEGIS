(() => {
  const items = [];
  let truncated = false;
  for (const node of document.querySelectorAll('img, input[type="image"]')) {
    const style = getComputedStyle(node);
    if (style.visibility !== 'visible' || !node.getClientRects().length || node.closest('[hidden]')) continue;
    if (items.length === 100) { truncated = true; break; }
    const parts = [];
    for (let current = node; current; current = current.parentElement) {
      if (current.id) { parts.unshift(`#${CSS.escape(current.id)}`); break; }
      const index = current.parentElement ? Array.from(current.parentElement.children).indexOf(current) + 1 : 1;
      parts.unshift(`${current.tagName.toLowerCase()}:nth-child(${index})`);
    }
    const alt = node.getAttribute('alt');
    const ariaLabel = node.getAttribute('aria-label');
    const labelledBy = node.getAttribute('aria-labelledby');
    const role = node.getAttribute('role');
    const linked = Boolean(node.closest('a[href]')) || node.matches('input[type="image"]');
    const hiddenFromAT = Boolean(node.closest('[aria-hidden="true"]'));
    let observation = alt === null ? 'No alt attribute is declared.' : alt.trim() === '' ? 'An empty or whitespace-only alt attribute is declared; decorative intent is not verified.' : 'Alternative text is present; its meaning has not been verified.';
    if (ariaLabel || labelledBy) observation += ' ARIA naming is also declared; inspect its precedence and referenced text.';
    if (linked) observation += ' This image is in a link or image control; verify its function and the control name.';
    if (hiddenFromAT || role === 'presentation' || role === 'none') observation += ' Hidden or presentational intent is declared; confirm that no essential information or function is lost.';
    items.push({ selector: parts.join(' > '), element: node.tagName.toLowerCase(),
      alt, ariaLabel, labelledBy, role, linked, hiddenFromAT, observation,
      status: 'needs-human-review', purpose: 'not-determined' });
  }
  return { items, truncated };
})()
