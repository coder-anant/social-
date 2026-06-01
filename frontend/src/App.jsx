import React, { useState, useEffect } from 'react';
import Auth from './Auth';
import Feed from './Feed';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  // Hydrate user state from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (err) {
        console.error('Failed to parse authenticated user:', err);
        // Clear corrupt state
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
  }, []);

  // Sync theme with HTML attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleAuthSuccess = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <>
      {user ? (
        <Feed 
          user={user} 
          onLogout={handleLogout} 
          theme={theme} 
          toggleTheme={toggleTheme} 
        />
      ) : (
        <Auth 
          onAuthSuccess={handleAuthSuccess} 
          theme={theme} 
          toggleTheme={toggleTheme} 
        />
      )}
    </>
  );
}

export default App;
