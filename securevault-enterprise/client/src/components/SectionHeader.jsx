import React from 'react';

export default function SectionHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="section-title">
      <div>
        {eyebrow ? <div className="badge-row"><span className="badge">{eyebrow}</span></div> : null}
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="hero-actions">{actions}</div> : null}
    </div>
  );
}
