/**
 * The question Logout asks before it signs the user out.
 *
 * Part of src/site-header: identical in the learner-dashboard, account,
 * profile and learning forks (see SiteHeader.jsx). The LMS asks the same
 * question on its own pages (lms/templates/logout_dialog.html): the words,
 * the look and the behaviour must stay the same in both.
 *
 * A native <dialog>, so the browser makes the page behind it inert, keeps it
 * above everything (the menu drawer included) and closes it on Escape. Focus
 * starts on "Stay signed in". SiteHeader decides where focus goes when it
 * closes. A portal on <body>, like the menu drawer.
 */
import React from 'react';
import ReactDOM from 'react-dom';
import PropTypes from 'prop-types';

/** False in a browser with no <dialog>: Logout then signs out at once. */
export const canAskToLogOut = () => (
  typeof window !== 'undefined'
  && Boolean(window.HTMLDialogElement)
  && typeof window.HTMLDialogElement.prototype.showModal === 'function'
);

const LogoutDialog = ({
  isOpen,
  onClose,
  logoutHref,
  labels,
}) => {
  const dialogRef = React.useRef(null);
  const stayRef = React.useRef(null);
  const leaveRef = React.useRef(null);

  // A layout effect, so it is open before the click that asked is over: a plain
  // effect can run late enough for a quick second tap to reach the page behind.
  React.useLayoutEffect(() => {
    if (!isOpen || dialogRef.current.open) { return; }
    dialogRef.current.showModal();
    stayRef.current.focus();
  }, [isOpen]);

  // Every way out ends in the dialog's own close event, which calls onClose.
  const close = () => dialogRef.current.close();

  // The page behind is inert; this keeps Tab from leaving for the browser's bar.
  const onKeyDown = (event) => {
    if (event.key !== 'Tab') { return; }
    event.preventDefault();
    (document.activeElement === stayRef.current ? leaveRef : stayRef).current.focus();
  };

  return ReactDOM.createPortal(
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      className="cs-logout"
      ref={dialogRef}
      aria-labelledby="cs-logout-title"
      aria-describedby="cs-logout-text"
      onClose={onClose}
      onKeyDown={onKeyDown}
      // The dialog has no padding of its own, so a click on it is on the backdrop.
      onClick={(event) => { if (event.target === dialogRef.current) { close(); } }}
    >
      <div className="cs-logout__body">
        <h2 className="cs-logout__title" id="cs-logout-title">{labels.title}</h2>
        <p className="cs-logout__text" id="cs-logout-text">{labels.text}</p>
        <div className="cs-logout__actions">
          <button type="button" className="cs-logout__btn" ref={stayRef} onClick={close}>{labels.stay}</button>
          <a className="cs-logout__btn cs-logout__btn--leave" ref={leaveRef} href={logoutHref}>{labels.leave}</a>
        </div>
      </div>
    </dialog>,
    document.body,
  );
};

LogoutDialog.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  /** Called once it has closed, however it was closed. */
  onClose: PropTypes.func.isRequired,
  logoutHref: PropTypes.string.isRequired,
  labels: PropTypes.shape({
    title: PropTypes.string,
    text: PropTypes.string,
    stay: PropTypes.string,
    leave: PropTypes.string,
  }).isRequired,
};

export default LogoutDialog;
