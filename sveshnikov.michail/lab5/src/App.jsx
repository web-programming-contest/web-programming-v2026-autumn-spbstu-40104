import React, {useContext} from 'react';
import {ThemeContext} from './context/ThemeContext.jsx';
import Header from './components/Header.jsx';
import BookList from './components/BookList.jsx';

function App() {
  const {theme} = useContext(ThemeContext);

  return (
    <div className={`app ${theme}`}>
      <Header />

      <main className="container">
        <BookList />
      </main>
    </div>
  );
}

export default App;
