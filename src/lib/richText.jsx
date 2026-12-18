import React from 'react';

// Renders **bold** segments as highlighted text; everything else stays plain text (no HTML injection).
export function renderRich(text) {
  return String(text || '').split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <span key={i} className="text-white font-medium">{part.slice(2, -2)}</span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}
