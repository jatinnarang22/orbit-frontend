import { useState, useEffect } from 'react';
import './App.css';
import Navbar from './components/Navbar';
import TaskForm from './components/TaskForm';

function App() {
  // State to hold all tasks fetched from the backend
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch tasks from the API
  const fetchTasks = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/tasks');
      if (!response.ok) {
        throw new Error('Failed to fetch tasks');
      }
      const data = await response.json();
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch tasks on component mount
  useEffect(() => {
    fetchTasks();
  }, []);

  // Handle task creation
  const handleCreateTask = async (taskData) => {
    try {
      const response = await fetch('http://localhost:3001/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      });

      if (!response.ok) {
        throw new Error('Failed to create task');
      }

      await fetchTasks(); // Refresh the task list
    } catch (err) {
      setError(err.message);
    }
  };

  // Handle search
  const handleSearch = (query) => {
    setSearchQuery(query.toLowerCase());
  };

  // Filter tasks based on search query
  const filteredTasks = tasks.filter(task => 
    task.title.toLowerCase().includes(searchQuery) ||
    task.description.toLowerCase().includes(searchQuery)
  );

  // Filter tasks into their respective columns
  const todoTasks = filteredTasks.filter(task => task.status === 'todo');
  const inProgressTasks = filteredTasks.filter(task => task.status === 'in-progress');
  const doneTasks = filteredTasks.filter(task => task.status === 'done');

  if (loading) {
    return <div className="loading">Loading tasks...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  return (
    <div className="app-container">
      <Navbar 
        onSearch={handleSearch} 
        onCreateTask={() => setIsTaskFormOpen(true)} 
      />
      
      <TaskForm 
        isOpen={isTaskFormOpen} 
        onClose={() => setIsTaskFormOpen(false)} 
        onSubmit={handleCreateTask} 
      />
      <div className="kanban-board">
        {/* To Do Column */}
        <div className="kanban-column">
          <h2>To Do</h2>
          {todoTasks.map(task => (
            <div key={task._id} className="task-card">
              <div className="task-card-header">
                <h3>{task.title}</h3>
                <span className={`priority-tag priority-${task.priority}`}>
                  {task.priority}
                </span>
              </div>
              <p className="task-description">{task.description}</p>
              {task.dueDate && (
                <div className="task-due-date">
                  <span className="due-date-label">Due:</span> {formatDate(task.dueDate)}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* In Progress Column */}
        <div className="kanban-column">
          <h2>In Progress</h2>
          {inProgressTasks.map(task => (
            <div key={task._id} className="task-card">
              <div className="task-card-header">
                <h3>{task.title}</h3>
                <span className={`priority-tag priority-${task.priority}`}>
                  {task.priority}
                </span>
              </div>
              <p className="task-description">{task.description}</p>
              {task.dueDate && (
                <div className="task-due-date">
                  <span className="due-date-label">Due:</span> {formatDate(task.dueDate)}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Done Column */}
        <div className="kanban-column">
          <h2>Done</h2>
          {doneTasks.map(task => (
            <div key={task._id} className="task-card">
              <div className="task-card-header">
                <h3>{task.title}</h3>
                <span className={`priority-tag priority-${task.priority}`}>
                  {task.priority}
                </span>
              </div>
              <p className="task-description">{task.description}</p>
              {task.dueDate && (
                <div className="task-due-date">
                  <span className="due-date-label">Due:</span> {formatDate(task.dueDate)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
