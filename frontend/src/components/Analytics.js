import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card } from './ui/card';
import { Button } from './ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [optimalTimes, setOptimalTimes] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const [analyticsResponse, optimalTimesResponse, remindersResponse, responsesResponse] = await Promise.all([
        axios.get(`${API}/analytics/response-times`),
        axios.get(`${API}/ml/optimal-times`),
        axios.get(`${API}/reminders`),
        axios.get(`${API}/responses`)
      ]);
      
      setAnalytics(analyticsResponse.data);
      setOptimalTimes(optimalTimesResponse.data);
      setReminders(remindersResponse.data);
      setResponses(responsesResponse.data);
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatResponseTime = (milliseconds) => {
    if (milliseconds < 1000) return `${milliseconds}ms`;
    if (milliseconds < 60000) return `${(milliseconds / 1000).toFixed(1)}s`;
    return `${(milliseconds / 60000).toFixed(1)}m`;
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

  const getResponseActionColor = (action) => {
    switch (action) {
      case 'clicked': return 'text-green-600 bg-green-50';
      case 'dismissed': return 'text-yellow-600 bg-yellow-50';
      case 'ignored': return 'text-red-600 bg-red-50';
      default: return 'text-slate-600 bg-slate-50';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="analytics-loading">
        <div className="spinner"></div>
        <span className="ml-2 text-slate-600">Loading analytics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn" data-testid="analytics">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-slate-800">Analytics & Insights</h1>
        <p className="text-slate-600">Understand your task completion patterns and reminder effectiveness</p>
      </div>

      {/* Response Time Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="card p-6">
          <h2 className="text-xl font-semibold mb-4 text-slate-800">Response Time Analysis</h2>
          
          {analytics?.total_responses > 0 ? (
            <div className="space-y-4" data-testid="response-time-stats">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-indigo-50 rounded-lg">
                  <div className="text-2xl font-bold text-indigo-600">
                    {formatResponseTime(analytics.average_response_time)}
                  </div>
                  <div className="text-sm text-slate-600">Average Response</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {analytics.total_responses}
                  </div>
                  <div className="text-sm text-slate-600">Total Responses</div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-lg font-bold text-blue-600">
                    {formatResponseTime(analytics.fastest_response)}
                  </div>
                  <div className="text-sm text-slate-600">Fastest Response</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-lg font-bold text-purple-600">
                    {formatResponseTime(analytics.slowest_response)}
                  </div>
                  <div className="text-sm text-slate-600">Slowest Response</div>
                </div>
              </div>

              {/* Response Distribution */}
              <div className="mt-6">
                <h3 className="font-medium text-slate-700 mb-3">Response by Action Type</h3>
                <div className="space-y-2">
                  {Object.entries(analytics.response_distribution || {}).map(([action, avgTime]) => (
                    <div key={action} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getResponseActionColor(action)}`}>
                        {action}
                      </span>
                      <span className="font-medium text-slate-700">
                        {formatResponseTime(avgTime)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <p>No response data yet. Interact with some reminders to see analytics!</p>
            </div>
          )}
        </Card>

        {/* ML Predictions */}
        <Card className="card p-6">
          <h2 className="text-xl font-semibold mb-4 text-slate-800">AI Predictions</h2>
          
          <div className="space-y-4" data-testid="optimal-times-section">
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-lg">
              <h3 className="font-medium text-slate-800 mb-3">🎯 Optimal Reminder Times</h3>
              
              {optimalTimes?.length > 0 ? (
                <div className="space-y-3">
                  {optimalTimes.map((time, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white/80 rounded-lg">
                      <div>
                        <div className="font-medium text-slate-800">
                          {getDayName(time.day_of_week)}
                        </div>
                        <div className="text-sm text-slate-600">
                          {formatTime(time.hour)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-indigo-600">
                          {Math.round(time.confidence_score * 100)}% confidence
                        </div>
                        <div className="w-20 bg-slate-200 rounded-full h-2 mt-1">
                          <div 
                            className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${time.confidence_score * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-slate-500">
                  <p className="text-sm">Learning your patterns... Complete more tasks to improve predictions!</p>
                </div>
              )}
            </div>
            
            <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg">
              <h3 className="font-medium text-slate-800 mb-2">🧠 Learning Progress</h3>
              <p className="text-sm text-slate-600 mb-3">
                The AI has analyzed {responses.length} interactions to optimize your reminder timing.
              </p>
              <div className="w-full bg-slate-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-green-400 to-blue-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((responses.length / 20) * 100, 100)}%` }}
                ></div>
              </div>
              <div className="text-xs text-slate-500 mt-2">
                {responses.length}/20 interactions for full optimization
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-slate-800">Recent Activity</h2>
          <Button
            onClick={fetchAnalyticsData}
            className="btn-secondary"
            data-testid="refresh-analytics-btn"
          >
            🔄 Refresh Data
          </Button>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Reminders */}
          <div>
            <h3 className="font-medium text-slate-700 mb-3">Latest Reminders</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto" data-testid="recent-reminders-list">
              {reminders.slice(0, 5).map(reminder => (
                <div key={reminder.id} className="p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-slate-700">
                      {reminder.message || 'Task Reminder'}
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      reminder.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                      reminder.status === 'responded' ? 'bg-green-100 text-green-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {reminder.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {new Date(reminder.reminder_time).toLocaleString()}
                  </div>
                </div>
              ))}
              {reminders.length === 0 && (
                <div className="text-center py-4 text-slate-500">
                  <p className="text-sm">No reminders yet.</p>
                </div>
              )}
            </div>
          </div>
          
          {/* Recent Responses */}
          <div>
            <h3 className="font-medium text-slate-700 mb-3">Latest User Responses</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto" data-testid="recent-responses-list">
              {responses.slice(0, 5).map(response => (
                <div key={response.id} className="p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getResponseActionColor(response.action)}`}>
                      {response.action}
                    </span>
                    <div className="text-sm font-medium text-slate-700">
                      {formatResponseTime(response.response_time_ms)}
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {new Date(response.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
              {responses.length === 0 && (
                <div className="text-center py-4 text-slate-500">
                  <p className="text-sm">No responses logged yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Analytics;