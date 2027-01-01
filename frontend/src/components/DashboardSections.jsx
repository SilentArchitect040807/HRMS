import React from 'react';

/**
 * Migration bridge for audited v28 dashboard markup.
 * The React dashboard owns top-level sections. Existing card and table markup
 * remains in the legacy component helpers during the migration.
 * Only locally generated, escaped template markup may be passed here.
 */
export default function DashboardSections({ html }) {
  const template = document.createElement('template');
  template.innerHTML = html;
  return <>{Array.from(template.content.children).map((node, index) => {
    const Tag = node.localName;
    if (!['div', 'section', 'article'].includes(Tag)) {
      throw new Error('Unexpected dashboard section: ' + Tag);
    }
    return <Tag key={index} className={node.className}
      dangerouslySetInnerHTML={{ __html: node.innerHTML }} />;
  })}</>;
}
