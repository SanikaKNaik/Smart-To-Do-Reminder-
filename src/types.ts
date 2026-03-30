export interface Task {
  id: number;
  title: string;
  description: string;
  deadline: string;
  priority: 'Low' | 'Medium' | 'High';
  category: string;
  status: 'Pending' | 'Completed' | 'In Progress';
  image_url?: string;
  link_url?: string;
  created_at: string;
  reminders?: Reminder[];
  subtasks?: Subtask[];
}

export interface Reminder {
  id: number;
  task_id: number;
  datetime: string;
  type: 'default' | 'custom';
  triggered: number;
}

export interface Subtask {
  id: number;
  task_id: number;
  title: string;
  completed: number;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  avatar_url: string;
  bio: string;
  timezone: string;
}
