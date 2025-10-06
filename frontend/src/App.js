import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import Dashboard from './components/Dashboard';
import TaskManager from './components/TaskManager';
import Analytics from './components/Analytics';
import NotificationSystem from './components/NotificationSystem';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [activeReminders, setActiveReminders] = useState([]);
  const [currentView, setCurrentView] = useState('dashboard');

  // Fetch reminders from backend periodically
  useEffect(() => {
    const fetchReminders = async () => {
      try {
        const response = await axios.get(`${API}/reminders`);
        setActiveReminders(response.data);
      } catch (error) {
        console.error('Error fetching reminders:', error);
      }
    };

    // Fetch immediately and then every 30 seconds
    fetchReminders();
    const interval = setInterval(fetchReminders, 30000);
    
    return () => clearInterval(interval);
  }, []);

  // Global notification state
  const addReminder = (reminder) => {
    setActiveReminders(prev => [...prev, reminder]);
  };

  const removeReminder = (reminderId) => {
    setActiveReminders(prev => prev.filter(r => r.id !== reminderId));
  };

  return (
    <div className="App">
      <BrowserRouter>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
          {/* Navigation Header */}
          <header className="bg-white/80 backdrop-blur-xl shadow-sm border-b border-white/20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center space-x-4">
                  <div className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    RemindEasy
                  </div>
                  <div className="text-sm text-slate-500">
                    Smart Task Reminders
                  </div>
                </div>
                
                <nav className="flex space-x-8">
                  <button
                    onClick={() => setCurrentView('dashboard')}
                    className={`px-4 py-2 rounded-full transition-all duration-200 ${
                      currentView === 'dashboard'
                        ? 'bg-indigo-100 text-indigo-700 shadow-md'
                        : 'text-slate-600 hover:text-indigo-600 hover:bg-indigo-50'
                    }`}
                    data-testid="dashboard-nav-btn"
                  >
                    Dashboard
                  </button>
                  <button
                    onClick={() => setCurrentView('tasks')}
                    className={`px-4 py-2 rounded-full transition-all duration-200 ${
                      currentView === 'tasks'
                        ? 'bg-indigo-100 text-indigo-700 shadow-md'
                        : 'text-slate-600 hover:text-indigo-600 hover:bg-indigo-50'
                    }`}
                    data-testid="tasks-nav-btn"
                  >
                    Tasks
                  </button>
                  <button
                    onClick={() => setCurrentView('analytics')}
                    className={`px-4 py-2 rounded-full transition-all duration-200 ${
                      currentView === 'analytics'
                        ? 'bg-indigo-100 text-indigo-700 shadow-md'
                        : 'text-slate-600 hover:text-indigo-600 hover:bg-indigo-50'
                    }`}
                    data-testid="analytics-nav-btn"
                  >
                    Analytics
                  </button>
                </nav>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Routes>
              <Route path="/" element={
                <div>
                  {currentView === 'dashboard' && <Dashboard />}
                  {currentView === 'tasks' && <TaskManager onReminderCreate={addReminder} />}
                  {currentView === 'analytics' && <Analytics />}
                </div>
              } />
            </Routes>
          </main>

          {/* Notification System */}
          <NotificationSystem 
            reminders={activeReminders}
            onReminderResponse={removeReminder}
            apiUrl={API}
          />
        </div>
      </BrowserRouter>
    </div>
  );
}

export default App;
