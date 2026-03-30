import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { Task, UserProfile } from '../types';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);

  const fetchData = async () => {
    try {
      const [tasksRes, userRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/user')
      ]);
      const tasksData = await tasksRes.json();
      const userData = await userRes.json();
      setTasks(tasksData);
      setUser(userData);
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('task:created', (task: Task) => {
      setTasks(prev => [task, ...prev]);
    });

    newSocket.on('task:updated', (updatedTask: Task) => {
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    });

    newSocket.on('task:deleted', (id: number) => {
      setTasks(prev => prev.filter(t => t.id !== id));
    });

    newSocket.on('user:updated', (updatedUser: UserProfile) => {
      setUser(updatedUser);
    });

    newSocket.on('reminder:triggered', (reminder: any) => {
      // In a real app, we'd use the Web Notification API
      if (Notification.permission === 'granted') {
        new Notification(`Reminder: ${reminder.title}`, {
          body: `Time to focus on your task!`
        });
      } else {
        alert(`Reminder: ${reminder.title}`);
      }
    });

    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      newSocket.close();
    };
  }, []);

  const createTask = async (taskData: Partial<Task>) => {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData)
    });
    return res.json();
  };

  const updateTask = async (id: number, updates: Partial<Task>) => {
    const res = await fetch(`/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return res.json();
  };

  const deleteTask = async (id: number) => {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
  };

  const updateUser = async (updates: Partial<UserProfile>) => {
    const res = await fetch('/api/user', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return res.json();
  };

  return { tasks, user, loading, createTask, updateTask, deleteTask, updateUser };
}
