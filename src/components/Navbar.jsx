import React, { useState } from 'react';
import { FiSearch, FiPlus, FiUser, FiLogOut } from 'react-icons/fi';

const Navbar = ({ onSearch, onCreateTask }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <h1>Orbit</h1>
      </div>
      
      <div className="navbar-search">
        <form onSubmit={handleSearch}>
          <div className="search-container">
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </form>
      </div>

      <div className="navbar-actions">
        <button className="btn btn-primary" onClick={onCreateTask}>
          <FiPlus className="btn-icon" /> New Task
        </button>
        <div className="user-menu">
          <button className="user-btn">
            <FiUser className="user-icon" />
          </button>
          <button className="logout-btn">
            <FiLogOut className="logout-icon" />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
