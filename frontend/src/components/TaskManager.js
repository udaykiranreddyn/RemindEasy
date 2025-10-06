import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { format } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TaskManager = ({ onReminderCreate }) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    deadline: new Date(),
    priority: 'medium'
  });
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('09:00');

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/tasks`);
      setTasks(response.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      // Combine selected date and time
      const deadline = new Date(selectedDate);
      const [hours, minutes] = selectedTime.split(':');
      deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      const taskData = {
        ...newTask,
        deadline: deadline.toISOString()
      };

      const response = await axios.post(`${API}/tasks`, taskData);
      setTasks(prev => [response.data, ...prev]);
      
      // Create a reminder for 1 hour before deadline
      const reminderTime = new Date(deadline.getTime() - 60 * 60 * 1000);
      if (reminderTime > new Date()) {
        const reminderData = {
          task_id: response.data.id,
          reminder_time: reminderTime.toISOString(),
          message: `Reminder: ${response.data.title} is due soon!`
        };
        
        const reminderResponse = await axios.post(`${API}/reminders`, reminderData);
        onReminderCreate(reminderResponse.data);
      }

      // Reset form
      setNewTask({ title: '', description: '', deadline: new Date(), priority: 'medium' });
      setSelectedDate(new Date());
      setSelectedTime('09:00');
      setShowCreateForm(false);
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      const response = await axios.patch(`${API}/tasks/${taskId}/complete`);
      setTasks(prev => prev.map(task => 
        task.id === taskId ? response.data : task
      ));
    } catch (error) {
      console.error('Error completing task:', error);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await axios.delete(`${API}/tasks/${taskId}`);
      setTasks(prev => prev.filter(task => task.id !== taskId));
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const isOverdue = (deadline) => {
    return new Date(deadline) < new Date();
  };

  const getTaskStatus = (task) => {
    if (task.status === 'completed') return 'completed';
    if (isOverdue(task.deadline)) return 'overdue';
    return 'pending';
  };

  const priorityColors = {
    high: 'border-red-500 bg-red-50',
    medium: 'border-yellow-500 bg-yellow-50',
    low: 'border-green-500 bg-green-50'
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="tasks-loading">
        <div className="spinner"></div>
        <span className="ml-2 text-slate-600">Loading tasks...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="task-manager">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Task Manager</h1>
          <p className="text-slate-600 mt-1">Create and manage your tasks with smart reminders</p>
        </div>
        <Button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="btn-primary"
          data-testid="toggle-create-task-btn"
        >
          {showCreateForm ? 'Cancel' : '➕ New Task'}
        </Button>
      </div>

      {/* Create Task Form */}
      {showCreateForm && (
        <Card className="card p-6 animate-slideInUp" data-testid="create-task-form">
          <h2 className="text-xl font-semibold mb-4 text-slate-800">Create New Task</h2>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Task Title *</label>
                <Input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask(prev => ({ ...prev, title: e.target.value }))}
                  className="form-input"
                  required
                  placeholder="Enter task title"
                  data-testid="task-title-input"
                />
              </div>
              <div>
                <label className="form-label">Priority</label>
                <Select 
                  value={newTask.priority} 
                  onValueChange={(value) => setNewTask(prev => ({ ...prev, priority: value }))}
                >
                  <SelectTrigger className="form-input" data-testid="task-priority-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High Priority</SelectItem>
                    <SelectItem value="medium">Medium Priority</SelectItem>
                    <SelectItem value="low">Low Priority</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="form-label">Description</label>
              <Textarea
                value={newTask.description}
                onChange={(e) => setNewTask(prev => ({ ...prev, description: e.target.value }))}
                className="form-input form-textarea"
                placeholder="Task description (optional)"
                data-testid="task-description-input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Due Date</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal form-input"
                      data-testid="date-picker-trigger"
                    >
                      {format(selectedDate, 'PPP')}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      initialFocus
                      data-testid="date-picker-calendar"
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <label className="form-label">Due Time</label>
                <Input
                  type="time"
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className="form-input"
                  data-testid="task-time-input"
                />
              </div>
            </div>

            <div className="flex space-x-4">
              <Button type="submit" className="btn-primary" data-testid="create-task-submit-btn">
                Create Task
              </Button>
              <Button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="btn-secondary"
                data-testid="cancel-create-task-btn"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Tasks List */}
      <div className="space-y-4" data-testid="tasks-list">
        <h2 className="text-xl font-semibold text-slate-800">Your Tasks ({tasks.length})</h2>
        
        {tasks.length === 0 ? (
          <Card className="card p-8 text-center">
            <div className="text-slate-500">
              <h3 className="text-lg font-medium mb-2">No tasks yet!</h3>
              <p className="mb-4">Create your first task to get started with RemindEasy.</p>
              <Button
                onClick={() => setShowCreateForm(true)}
                className="btn-primary"
                data-testid="create-first-task-btn"
              >
                Create Your First Task
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4">
            {tasks.map(task => {
              const taskStatus = getTaskStatus(task);
              return (
                <Card key={task.id} className={`card p-6 border-l-4 ${priorityColors[task.priority] || 'border-slate-300'}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className={`text-lg font-semibold ${
                          task.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-800'
                        }`}>
                          {task.title}
                        </h3>
                        <span className={`status-${taskStatus}`}>
                          {taskStatus}
                        </span>
                        <span className={`priority-${task.priority} px-2 py-1 rounded-full text-xs font-medium`}>
                          {task.priority}
                        </span>
                      </div>
                      
                      {task.description && (
                        <p className="text-slate-600 mb-3">{task.description}</p>
                      )}
                      
                      <div className="flex items-center space-x-4 text-sm text-slate-500">
                        <span>📅 Due: {new Date(task.deadline).toLocaleString()}</span>
                        <span>📝 Created: {new Date(task.created_at).toLocaleDateString()}</span>
                        {task.completed_at && (
                          <span>✅ Completed: {new Date(task.completed_at).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex space-x-2 ml-4">
                      {task.status !== 'completed' && (
                        <Button
                          onClick={() => handleCompleteTask(task.id)}
                          className="btn-secondary text-green-600 hover:bg-green-50"
                          data-testid={`complete-task-${task.id}-btn`}
                        >
                          ✓ Complete
                        </Button>
                      )}
                      <Button
                        onClick={() => handleDeleteTask(task.id)}
                        className="btn-secondary text-red-600 hover:bg-red-50"
                        data-testid={`delete-task-${task.id}-btn`}
                      >
                        🗑️ Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskManager;