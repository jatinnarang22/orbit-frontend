import './App.css';
import './styles/drag-drop.css';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import Navbar from './components/Navbar';
import TaskForm from './components/TaskForm';

function App() {
  // State declarations at the top - all hooks must be called in the same order
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  
  // Filter tasks based on search query
  const filteredTasks = useMemo(() => 
    tasks.filter(task => 
      task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [tasks, searchQuery]
  );

  // Filter tasks into their respective columns
  const todoTasks = useMemo(() => 
    filteredTasks.filter(task => task.status === 'todo'),
    [filteredTasks]
  );
  
  const inProgressTasks = useMemo(() => 
    filteredTasks.filter(task => task.status === 'in-progress'),
    [filteredTasks]
  );
  
  const doneTasks = useMemo(() => 
    filteredTasks.filter(task => task.status === 'done'),
    [filteredTasks]
  );
  
  // Define columns for the Kanban board with proper droppableId mapping
  const columns = useMemo(() => [
    { id: 'todo', title: 'To Do', tasks: todoTasks },
    { id: 'in-progress', title: 'In Progress', tasks: inProgressTasks },
    { id: 'done', title: 'Done', tasks: doneTasks },
  ], [todoTasks, inProgressTasks, doneTasks]);
  
  // Map column IDs to status values
  const statusMap = useMemo(() => ({
    'todo': 'todo',
    'in-progress': 'in-progress',
    'done': 'done'
  }), []);

  // Fetch tasks from the backend
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      console.log('Fetching tasks from backend...');
      const response = await fetch('http://localhost:3001/api/tasks');
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`Failed to fetch tasks: ${response.status} ${response.statusText}`);
      }
      const data = await response.json();
      console.log('Tasks received from backend:', data);
      
      // Log the status of each task for debugging
      if (Array.isArray(data)) {
        console.log('Task status counts:', 
          data.reduce((acc, task) => {
            acc[task.status] = (acc[task.status] || 0) + 1;
            return acc;
          }, {})
        );
      }
      
      setTasks(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch tasks on component mount
  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Handle creating a new task
  const handleCreateTask = useCallback(async (taskData) => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:3001/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create task');
      }

      await fetchTasks(); // Refresh the task list
    } catch (err) {
      setError(err.message);
    }
  }, [fetchTasks]);

  // Handle drag start
  const handleDragStart = useCallback((result) => {
    console.log('Drag started:', result);
    setIsDragging(true);
    setDraggedTaskId(result.draggableId);
    setDragOverColumn(result.source.droppableId);
  }, []);

  const handleDragUpdate = useCallback((update) => {
    if (update.destination) {
      setDragOverColumn(update.destination.droppableId);
    }
  }, []);

  // Handle drag end event with optimistic updates
  const handleDragEnd = useCallback(async (result) => {
    if (!result.destination) {
      setIsDragging(false);
      return;
    }

    console.log('Drag result:', result);
    const { destination, source, draggableId } = result;
    
    // Reset drag states
    setIsDragging(false);
    setDragOverColumn(null);
    setDraggedTaskId(null);

    // If the item was dropped back into the same position
    if (destination.droppableId === source.droppableId && 
        destination.index === source.index) {
      console.log('Same position');
      return;
    }

    // Find the task that was moved
    const taskToUpdate = tasks.find(task => task._id === draggableId);
    if (!taskToUpdate) {
      console.error('Task not found:', draggableId);
      return;
    }

    // Create a new task object with updated status
    const updatedTask = {
      ...taskToUpdate,
      status: destination.droppableId,
      updatedAt: new Date().toISOString()
    };

    // Optimistic update
    setTasks(prevTasks => 
      prevTasks.map(task => 
        task._id === draggableId ? updatedTask : task
      )
    );

    // Show loading state
    setIsUpdating(true);

    try {
      // Update task on the server
      const response = await fetch(`http://localhost:3001/api/tasks/${draggableId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: destination.droppableId
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update task status');
      }

      // Refresh tasks from the server to ensure consistency
      await fetchTasks();
    } catch (err) {
      console.error('Error updating task status:', err);
      setError(err.message);
      
      // Revert optimistic update on error
      setTasks(prevTasks => 
        prevTasks.map(task => 
          task._id === draggableId ? taskToUpdate : task
        )
      );
    } finally {
      setIsUpdating(false);
    }
  }, [tasks, fetchTasks]);

  // Handle search
  const handleSearch = (query) => {
    setSearchQuery(query.toLowerCase());
  };

  // Debug logging for development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Tasks by status:', {
        todo: todoTasks.length,
        inProgress: inProgressTasks.length,
        done: doneTasks.length
      });
      
      console.log('Column tasks:', {
        todo: todoTasks.map(t => t._id),
        inProgress: inProgressTasks.map(t => t._id),
        done: doneTasks.map(t => t._id)
      });
      
      console.log('Status map:', statusMap);
    }
  }, [todoTasks, inProgressTasks, doneTasks, statusMap]);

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

  // Check if a task is overdue
  const isOverdue = (dueDate) => {
    if (!dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day
    const taskDueDate = new Date(dueDate);
    taskDueDate.setHours(0, 0, 0, 0); // Reset time to start of day
    return taskDueDate < today;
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

      <DragDropContext 
        onBeforeDragStart={handleDragStart}
        onDragStart={handleDragStart}
        onDragUpdate={handleDragUpdate}
        onDragEnd={handleDragEnd}
      >
        <div className={`kanban-board ${isDragging ? 'is-dragging' : ''} ${isUpdating ? 'updating' : ''}`}>
          {isUpdating && <div className="update-overlay">Updating...</div>}
          {columns.map((column) => {
            console.log(`Rendering column ${column.id} with ${column.tasks.length} tasks`);
            return (
              <Droppable 
                key={column.id}
                droppableId={column.id}
                type="TASK"
                direction="vertical"
              >
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`kanban-column ${snapshot.isDraggingOver ? 'drag-over' : ''}`}
                  >
                    <h2 data-count={column.tasks.length}>
                      {column.title}
                    </h2>
                    <div className="tasks-container">
                      {column.tasks.map((task, index) => (
                        <Draggable
                          key={task._id}
                          draggableId={task._id}
                          index={index}
                          isDragDisabled={isUpdating}
                        >
                          {(provided, snapshot) => {
                            const style = {
                              ...provided.draggableProps.style,
                              opacity: snapshot.isDragging ? 0.8 : 1,
                              transform: snapshot.isDragging
                                ? `${provided.draggableProps.style?.transform} rotate(2deg)`
                                : 'none',
                              zIndex: snapshot.isDragging ? 999 : 'auto',
                              boxShadow: snapshot.isDragging ? '0 5px 15px rgba(0,0,0,0.2)' : '0 1px 3px rgba(0,0,0,0.1)',
                              transition: snapshot.isDragging ? 'none' : 'all 0.2s ease-in-out',
                              cursor: isUpdating ? 'not-allowed' : 'grab',
                              position: 'relative'
                            };
                            
                            return (
                              <div
                                ref={provided.innerRef}
                                className={`task-card ${snapshot.isDragging ? 'dragging' : ''} ${task._id === draggedTaskId ? 'being-dragged' : ''}`}
                                {...provided.draggableProps}
                                style={style}
                              >
                                <div className="drag-handle" {...provided.dragHandleProps}>
                                  <span>⋮⋮</span>
                                </div>
                                <h3>{task.title}</h3>
                                {task.description && <p className="task-description">{task.description}</p>}
                                <div className="task-meta">
                                  {task.dueDate && (
                                    <span className={`due-date ${isOverdue(task.dueDate) ? 'overdue' : ''}`}>
                                      {formatDate(task.dueDate)}
                                    </span>
                                  )}
                                  <span className={`priority ${task.priority}`}>
                                    {task.priority}
                                  </span>
                                </div>
                              </div>
                            );
                          }}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}

export default App;
