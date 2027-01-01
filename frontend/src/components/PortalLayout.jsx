import React from 'react';

function Icon({ name, iconMarkup }) {
  return <span className="icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{__html: iconMarkup[name] || iconMarkup.home}} />
  </span>;
}

function Brand({ logoSrc }) {
  return <div className="logo brand-logo">
    <img src={logoSrc} alt="Spicarts" width="258" height="57"/>
    <span className="brand-hrms">H R M S</span>
  </div>;
}

function Sidebar({ role, page, name, navigation, iconMarkup, logoSrc }) {
  const icon = key => <Icon name={key} iconMarkup={iconMarkup}/>;
  const staffIcon = r => r === 'Employee' ? 'user' : r === 'HR' ? 'shield' : 'users';
  const active = p => page === p || (p === 'attendance' && ['display-barcode','scan-barcode','scanner-test','attendance-granted','calendar','holidays'].includes(page));
  const initials = name.split(' ').map(x => x[0]).slice(0, 2).join('');
  return <aside className="sidebar">
    <Brand logoSrc={logoSrc} />
    <div className="portal-switcher">
      <button type="button" id="role-switch" className="workrole" data-act="toggle-portal-switch"
        aria-label={'Switch portal, current portal: ' + role} aria-expanded="false" aria-controls="portal-switch-menu">
        <span className="role-icon">{icon(staffIcon(role))}</span>
        <div className="portal-select-copy"><span className="portal-select-label">Preview portal</span><strong className="portal-select-current">{role}</strong></div>{icon('chevron')}
      </button>
      <div id="portal-switch-menu" className="portal-switch-menu" role="group" aria-label="Select portal" hidden>
        {['Employee','Manager','HR'].map(r => <button key={r} type="button" className={'portal-option' + (r === role ? ' current' : '')}
          data-act={'switch-portal:' + r} aria-current={r === role ? 'true' : undefined}>
          {icon(staffIcon(r))}<span>{r}</span>{r === role && icon('check')}
        </button>)}
      </div>
    </div>
    <div className="nav-group"><div className="nav-label">Workspace</div>
      {navigation.map(([route, label, i]) => <button key={route} className={'nav-btn ' + (active(route) ? 'active' : '')} data-act={'go:' + route}>{icon(i)}<span>{label}</span></button>)}
    </div>
    <div className="side-bottom account-footer">
      <button type="button" className={'sidebar-account ' + (page === 'settings' ? 'account-current' : '')} data-act="profile-menu" aria-label="Open profile menu" aria-expanded="false">
        <span className="avatar">{initials}</span><span className="sidebar-account-copy"><b>{name}</b><small>{role} portal</small></span>{icon('chevron')}
      </button>
    </div>
  </aside>;
}

function TopBar({ title, iconMarkup }) {
  const icon = key => <Icon name={key} iconMarkup={iconMarkup}/>;
  return <header className="topbar">
    <div className="crumb">
      <button type="button" className="iconbtn mobile-toggle" data-act="toggle-nav" aria-label="Open navigation">{icon('menu')}</button>
      <small>Workspace</small>{icon('right')}<b>{title}</b>
    </div>
    <div className="top-right">
      <span className="preview-chip">Design preview</span>
      <div className="searchbar">{icon('search')}<input id="global-search" placeholder="Find a screen..." aria-label="Find screen"/><span className="keyboard">Enter</span></div>
      <button className="iconbtn notification" data-act="notifications" aria-label="Notifications">{icon('bell')}</button>
    </div>
  </header>;
}

export default function PortalLayout({ dashboard, screenHtml, ...props }) {
  return <div className="layout">
    <Sidebar {...props}/>
    <div className="overlay" data-act="close-nav"/>
    <main className="main"><TopBar {...props}/>
      {dashboard ? <div className="workspace">{dashboard}</div>
        : <div className="workspace" dangerouslySetInnerHTML={{__html: screenHtml}} />}
    </main>
  </div>;
}

export function AuthLayout({ html }) {
  // Every auth template has a single auth-layout wrapper.
  const template = document.createElement('template');
  template.innerHTML = html;
  return <div className="auth-layout" dangerouslySetInnerHTML={{__html: template.content.firstElementChild.innerHTML}}/>;
}
