import React, {useContext} from 'react';
import {ThemeContext} from '../context/ThemeContext.jsx';

function Header() {
  const {theme, toggleTheme} = useContext(ThemeContext);

  return (
    <header className="header">
      <h1 className="logo">BookStore</h1>

      <button
        className="theme-button"
        data-testid="theme-toggle"
        onClick={toggleTheme}
      >
        {theme === 'light' ? '☾ Тёмная тема' : '☀ Светлая тема'}
      </button>
    </header>
  );
}

export default Header;
