import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card } from './ui/card';
import { Button } from './ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [optimalTimes, setOptimalTimes] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsResponse, optimalTimesResponse] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/ml/optimal-times`)
      ]);
      
      setStats(statsResponse.data);
      setOptimalTimes(optimalTimesResponse.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (hour) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:00 ${period}`;
  };

  const getDayName = (dayIndex) => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return days[dayIndex];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="dashboard-loading">
        <div className="spinner"></div>
        <span className="ml-2 text-slate-600">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn" data-testid="dashboard">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
          Welcome to RemindEasy
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Your intelligent task reminder system that learns from your behavior to optimize notification timing.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="card p-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-indigo-600 mb-2" data-testid="total-tasks-count">
              {stats?.total_tasks || 0}
            </div>
            <div className="text-sm font-medium text-slate-600">Total Tasks</div>
          </div>
        </Card>

        <Card className="card p-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-2" data-testid="completed-tasks-count">
              {stats?.completed_tasks || 0}
            </div>
            <div className="text-sm font-medium text-slate-600">Completed</div>
          </div>
        </Card>

        <Card className="card p-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-orange-600 mb-2" data-testid="pending-tasks-count">
              {stats?.pending_tasks || 0}
            </div>
            <div className="text-sm font-medium text-slate-600">Pending</div>
          </div>
        </Card>

        <Card className="card p-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2" data-testid="completion-rate">
              {Math.round(stats?.completion_rate || 0)}%
            </div>
            <div className="text-sm font-medium text-slate-600">Completion Rate</div>
          </div>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Tasks */}
        <Card className="card p-6">
          <h2 className="text-xl font-semibold mb-4 text-slate-800">Recent Tasks</h2>
          <div className="space-y-3" data-testid="recent-tasks-list">
            {stats?.recent_tasks?.length > 0 ? (
              stats.recent_tasks.map(task => (
                <div key={task.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex-1">
                    <h3 className="font-medium text-slate-800">{task.title}</h3>
                    <p className="text-sm text-slate-500">
                      Due: {new Date(task.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  <div className={`status-${task.status}`}>
                    {task.status}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500">
                <p>No tasks yet. Create your first task to get started!</p>
              </div>
            )}
          </div>
        </Card>

        {/* AI Insights */}
        <Card className="card p-6">
          <h2 className="text-xl font-semibold mb-4 text-slate-800">AI Insights</h2>
          <div className="space-y-4" data-testid="optimal-times-list">
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-lg">
              <h3 className="font-medium text-slate-800 mb-2">🎯 Optimal Reminder Times</h3>
              {optimalTimes?.length > 0 ? (
                <div className="space-y-2">
                  {optimalTimes.slice(0, 3).map((time, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">
                        {getDayName(time.day_of_week)} at {formatTime(time.hour)}
                      </span>
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-slate-200 rounded-full h-2">
                          <div 
                            className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${time.confidence_score * 100}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-slate-500">
                          {Math.round(time.confidence_score * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600">
                  Complete a few tasks to see personalized insights!
                </p>
              )}
            </div>

            <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg">
              <h3 className="font-medium text-slate-800 mb-2">📊 Response Analytics</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-lg font-bold text-green-600">
                    {stats?.total_reminders || 0}
                  </div>
                  <div className="text-xs text-slate-600">Total Reminders</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600">
                    {stats?.total_responses || 0}
                  </div>
                  <div className="text-xs text-slate-600">Responses Logged</div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="card p-6 text-center">
        <h2 className="text-xl font-semibold mb-4 text-slate-800">Quick Actions</h2>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button 
            className="btn-primary"
            onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'tasks' }))}
            data-testid="create-task-btn"
          >
            ➕ Create New Task
          </Button>
          <Button 
            className="btn-secondary"
            onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'analytics' }))}
            data-testid="view-analytics-btn"
          >
            📊 View Analytics
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;