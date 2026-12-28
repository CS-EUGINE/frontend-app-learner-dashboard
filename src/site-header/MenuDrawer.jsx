/**
 * The mobile menu drawer: below 992px the header's menu button opens every
 * header link in a panel that slides in from the right over a dimmed page.
 * The main menu comes first, then the account menu (signed in) or Register /
 * Sign in (signed out).
 *
 * Part of src/site-header: identical in the learner-dashboard, account,
 * profile and learning forks (see SiteHeader.jsx). The LMS draws the same
 * drawer from its navbar links (the "Mobile menu drawer" styles and script in
 * lms/templates/main.html): change both. Its geometry follows the
 * notifications drawer (260ms slide, navy-black backdrop at 50%).
 *
 * A modal dialog: focus moves to its close button on open and stays inside
 * while it is open; Escape, the backdrop and the close button shut it and give
 * focus back to the menu button. It stays mounted while closed (parked
 * off-screen with visibility: hidden) so both directions animate. A portal on
 * <body>, so nothing in the sticky header can clip it.
 */
import React from 'react';
import ReactDOM from 'react-dom';
import PropTypes from 'prop-types';

const Chevron = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

const itemShape = PropTypes.shape({
  key: PropTypes.string,
  href: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  active: PropTypes.bool,
  onClick: PropTypes.func,
});

const MenuDrawer = ({
  isOpen,
  onClose,
  logo,
  mainItems,
  userItems,
  username,
  authItems,
  labels,
}) => {
  const drawerRef = React.useRef(null);
  const closeRef = React.useRef(null);

  React.useEffect(() => {
    document.documentElement.classList.toggle('cs-drawer-open', isOpen);
    if (isOpen && closeRef.current) { closeRef.current.focus(); }
    return () => document.documentElement.classList.remove('cs-drawer-open');
  }, [isOpen]);

  // A phone and tablet menu: close it if the window grows to the desktop
  // header, where the menu button is gone.
  React.useEffect(() => {
    if (!isOpen || typeof window.matchMedia !== 'function') { return undefined; }
    const desktop = window.matchMedia('(min-width: 992px)');
    const onChange = () => { if (desktop.matches) { onClose(false); } };
    if (desktop.addEventListener) {
      desktop.addEventListener('change', onChange);
      return () => desktop.removeEventListener('change', onChange);
    }
    desktop.addListener(onChange);
    return () => desktop.removeListener(onChange);
  }, [isOpen, onClose]);

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose(true);
      return;
    }
    if (event.key !== 'Tab' || !drawerRef.current) { return; }
    // Keep Tab inside the drawer while it is open (it is modal).
    const stops = drawerRef.current.querySelectorAll('a[href], button');
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === drawerRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  // A link inside the app's own router changes the page without a reload.
  const followed = () => onClose(false);

  if (typeof document === 'undefined') { return null; }
  return ReactDOM.createPortal(
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={`cs-header-drawer${isOpen ? ' is-open' : ''}`} onKeyDown={onKeyDown}>
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div className="cs-header-drawer__backdrop" onClick={() => onClose(true)} />
      <div
        className="cs-header-drawer__panel"
        id="cs-header-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.menu}
        tabIndex={-1}
      >
        <div className="cs-header-drawer__head">
          <a className="cs-header-drawer__logo" href={logo.href} onClick={followed}>
            <img src={logo.src} alt={logo.alt} />
          </a>
          <button
            type="button"
            className="cs-header-drawer__close"
            ref={closeRef}
            aria-label={labels.close}
            onClick={() => onClose(true)}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="cs-header-drawer__body">
          {username && (
            <div className="cs-header-drawer__user">
              <span className="cs-header-drawer__avatar" aria-hidden="true">{username.charAt(0)}</span>
              <span>
                <strong>{username}</strong>
                <small>{labels.signedIn}</small>
              </span>
            </div>
          )}
          <nav aria-label={labels.main}>
            <ul>
              {mainItems.map((item) => (
                <li key={item.key}>
                  <a
                    className="cs-header-drawer__link"
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    onClick={followed}
                  >
                    <span>{item.label}</span><Chevron />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {userItems.length > 0 && (
            <>
              <p className="cs-header-drawer__label" id="cs-header-drawer-account">{labels.account}</p>
              <ul aria-labelledby="cs-header-drawer-account">
                {userItems.map((item) => (
                  <li key={item.label}>
                    <a
                      className="cs-header-drawer__link cs-header-drawer__link--small"
                      href={item.href}
                      // An entry with its own click (Logout, which asks first) leaves the drawer open.
                      onClick={item.onClick || followed}
                      aria-haspopup={item.onClick ? 'dialog' : undefined}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {authItems.length > 0 && (
          <div className="cs-header-drawer__foot">
            {authItems.map((item, index) => (
              <a
                key={item.label}
                className={`cs-header-drawer__btn${index > 0 ? ' cs-header-drawer__btn--ghost' : ''}`}
                href={item.href}
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};

MenuDrawer.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  /** Called with true when focus should go back to the menu button. */
  onClose: PropTypes.func.isRequired,
  logo: PropTypes.shape({ href: PropTypes.string, src: PropTypes.string, alt: PropTypes.string }).isRequired,
  mainItems: PropTypes.arrayOf(itemShape).isRequired,
  userItems: PropTypes.arrayOf(itemShape),
  /** Signed in: shown at the top of the drawer. */
  username: PropTypes.string,
  /** Signed out: Register (filled) then Sign in (outlined). */
  authItems: PropTypes.arrayOf(itemShape),
  labels: PropTypes.shape({
    menu: PropTypes.string,
    close: PropTypes.string,
    main: PropTypes.string,
    signedIn: PropTypes.string,
    account: PropTypes.string,
  }).isRequired,
};

MenuDrawer.defaultProps = {
  userItems: [],
  username: '',
  authItems: [],
};

export default MenuDrawer;
