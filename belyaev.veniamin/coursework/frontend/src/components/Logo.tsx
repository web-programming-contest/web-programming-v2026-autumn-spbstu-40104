import {Link} from 'react-router-dom';

export function Logo() {
  return (
    <Link className="logo" to="/" aria-label="Gadget Hub — на главную">
      <img
        className="logo-mark"
        src="/assets/logo.svg"
        alt=""
        width="40"
        height="40"
      />
      <span className="logo-text">
        <span className="logo-title">Gadget</span>
        <span className="logo-accent">Hub</span>
      </span>
    </Link>
  );
}
