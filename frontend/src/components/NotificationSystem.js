import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { toast, Toaster } from 'sonner';

const NotificationSystem = ({ reminders, onReminderResponse, apiUrl }) => {
  const [activeNotifications, setActiveNotifications] = useState([]);
  const [responseStartTime, setResponseStartTime] = useState({});

  useEffect(() => {
    // Simulate reminder notifications (in a real app, this would come from a background service)
    const checkReminders = () => {
      const now = new Date();
      
      reminders.forEach(reminder => {
        const reminderTime = new Date(reminder.reminder_time);
        if (reminderTime <= now && !activeNotifications.find(n => n.id === reminder.id)) {
          showReminderNotification(reminder);
        }
      });
    };

    const interval = setInterval(checkReminders, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [reminders, activeNotifications]);

  const showReminderNotification = (reminder) => {
    const notification = {
      id: reminder.id,
      title: 'Task Reminder',
      message: reminder.message || 'You have a task due soon!',
      timestamp: new Date(),
      reminder
    };

    setActiveNotifications(prev => [...prev, notification]);
    setResponseStartTime(prev => ({ ...prev, [reminder.id]: Date.now() }));

    // Show toast notification
    toast(notification.message, {
      description: `Reminder for your task`,
      action: {
        label: 'View',
        onClick: () => handleReminderClick(reminder.id, 'clicked')
      },
      duration: 10000
    });

    // Auto-dismiss after 30 seconds if no interaction
    setTimeout(() => {
      if (activeNotifications.find(n => n.id === reminder.id)) {
        handleReminderClick(reminder.id, 'ignored');
      }
    }, 30000);
  };

  const handleReminderClick = async (reminderId, action) => {
    const startTime = responseStartTime[reminderId];
    if (!startTime) return;

    const responseTime = Date.now() - startTime;

    try {
      // Log the user response
      await axios.post(`${apiUrl}/responses`, {
        reminder_id: reminderId,
        response_time_ms: responseTime,
        action: action
      });

      // Remove from active notifications
      setActiveNotifications(prev => prev.filter(n => n.id !== reminderId));
      setResponseStartTime(prev => {
        const newState = { ...prev };
        delete newState[reminderId];
        return newState;
      });

      // Notify parent component
      onReminderResponse(reminderId);

      // Show feedback toast
      if (action === 'clicked') {
        toast.success('Response recorded! This helps improve future reminder timing.');
      } else if (action === 'dismissed') {
        toast.info('Reminder dismissed.');
      }
    } catch (error) {
      console.error('Error logging response:', error);
      toast.error('Failed to log response.');
    }
  };

  const dismissNotification = (reminderId) => {
    handleReminderClick(reminderId, 'dismissed');
  };

  return (
    <div>
      {/* Floating Notifications */}
      <div className="fixed top-4 right-4 z-50 space-y-2" data-testid="notification-container">
        {activeNotifications.map(notification => (
          <Card 
            key={notification.id} 
            className="notification max-w-sm animate-slideInRight"
            data-testid={`notification-${notification.id}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-medium text-slate-800 mb-1">
                  {notification.title}
                </h4>
                <p className="text-sm text-slate-600 mb-3">
                  {notification.message}
                </p>
                <div className="text-xs text-slate-500">
                  {notification.timestamp.toLocaleTimeString()}
                </div>
              </div>
              <Button
                onClick={() => dismissNotification(notification.id)}
                className="ml-2 p-1 text-slate-400 hover:text-slate-600"
                data-testid={`dismiss-notification-${notification.id}-btn`}
              >
                ✕
              </Button>
            </div>
            
            <div className="flex space-x-2 mt-3">
              <Button
                onClick={() => handleReminderClick(notification.id, 'clicked')}
                className="btn-primary text-sm px-3 py-1"
                data-testid={`click-notification-${notification.id}-btn`}
              >
                ✓ Got it!
              </Button>
              <Button
                onClick={() => handleReminderClick(notification.id, 'dismissed')}
                className="btn-secondary text-sm px-3 py-1"
                data-testid={`dismiss-notification-${notification.id}-action-btn`}
              >
                Later
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Demo Notification Trigger (for testing) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed bottom-4 right-4 z-50">
          <Button
            onClick={() => {
              const demoReminder = {
                id: `demo-${Date.now()}`,
                reminder_time: new Date().toISOString(),
                message: 'Demo reminder: This is how reminders work!'
              };
              showReminderNotification(demoReminder);
            }}
            className="btn-secondary text-sm"
            data-testid="demo-notification-btn"
          >
            🔔 Test Notification
          </Button>
        </div>
      )}

      <Toaster position="top-right" />
    </div>
  );
};

export default NotificationSystem;