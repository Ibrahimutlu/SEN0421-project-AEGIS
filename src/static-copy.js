(() => policy => {
  let removedElements = 0, removedAttributes = 0;
  for (const node of document.querySelectorAll('script,iframe,frame,frameset,object,embed,base,link,animate,animateMotion,animateTransform,set,foreignObject')) {
    node.remove(); removedElements++;
  }
  for (const node of document.querySelectorAll('meta[http-equiv]')) {
    if (['refresh', 'content-security-policy', 'content-security-policy-report-only'].includes(node.getAttribute('http-equiv').toLowerCase())) {
      node.remove(); removedElements++;
    }
  }
  for (const node of document.querySelectorAll('*')) {
    for (const attribute of [...node.attributes]) {
      const name = attribute.name.toLowerCase();
      let remove = name.startsWith('on') || ['srcdoc', 'action', 'formaction', 'target', 'formtarget', 'ping', 'autofocus', 'autoplay', 'srcset'].includes(name);
      if (['src', 'poster'].includes(name) && !attribute.value.trim().toLowerCase().startsWith('data:image/')) remove = true;
      if (name === 'href' || name === 'xlink:href') {
        try {
          const value = attribute.value.trim();
          const url = new URL(value, 'https://snapshot.invalid/');
          if (!value.startsWith('#') && (!node.matches('a,area') || !['http:', 'https:'].includes(url.protocol))) remove = true;
        } catch { remove = true; }
      }
      if (remove) { node.removeAttribute(attribute.name); removedAttributes++; }
    }
  }
  const csp = document.createElement('meta'); csp.httpEquiv = 'Content-Security-Policy'; csp.content = policy;
  const charset = document.createElement('meta'); charset.setAttribute('charset', 'utf-8');
  document.head.prepend(charset, csp);
  return { html: '<!doctype html>\n' + document.documentElement.outerHTML, removedElements, removedAttributes };
})()
