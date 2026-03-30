import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import Database from "better-sqlite3";
import cron from "node-cron";
import { addDays, subDays, isBefore, parseISO, format } from "date-fns";

const __dirname = path.resolve();
const db = new Database("sanctuary.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    deadline TEXT,
    priority TEXT DEFAULT 'Medium',
    category TEXT DEFAULT 'General',
    status TEXT DEFAULT 'Pending',
    image_url TEXT,
    link_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Migration for existing databases
  PRAGMA table_info(tasks);
  -- We can't easily check column existence in a simple script without a lot of logic, 
  -- but SQLite handles multiple ALTER TABLEs if we run them separately.
  -- For better-sqlite3, we can just try to add them.
  try { db.exec('ALTER TABLE tasks ADD COLUMN image_url TEXT'); } catch (e) {}
  try { db.exec('ALTER TABLE tasks ADD COLUMN link_url TEXT'); } catch (e) {}

  CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER,
    datetime TEXT NOT NULL,
    type TEXT DEFAULT 'custom',
    triggered INTEGER DEFAULT 0,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS subtasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER,
    title TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS user_profile (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    timezone TEXT DEFAULT 'UTC'
  );

  INSERT INTO user_profile (id, name, email, avatar_url, bio) 
  SELECT 1, 'Sarah Jenkins', 'sarah.j@example.com', 'https://picsum.photos/seed/sarah/200/200', 'Product Designer & Productivity Enthusiast'
  WHERE NOT EXISTS (SELECT 1 FROM user_profile WHERE id = 1);
`);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" }
  });

  app.use(cors());
  app.use(express.json());

  // User Profile Routes
  app.get("/api/user", (req, res) => {
    const user = db.prepare("SELECT * FROM user_profile WHERE id = 1").get();
    res.json(user);
  });

  app.patch("/api/user", (req, res) => {
    const { name, email, bio, avatar_url } = req.body;
    const updates = [];
    const params = [];
    if (name) { updates.push("name = ?"); params.push(name); }
    if (email) { updates.push("email = ?"); params.push(email); }
    if (bio) { updates.push("bio = ?"); params.push(bio); }
    if (avatar_url) { updates.push("avatar_url = ?"); params.push(avatar_url); }
    
    if (updates.length > 0) {
      params.push(1);
      db.prepare(`UPDATE user_profile SET ${updates.join(", ")} WHERE id = 1`).run(...params);
    }
    
    const updatedUser = db.prepare("SELECT * FROM user_profile WHERE id = 1").get();
    io.emit("user:updated", updatedUser);
    res.json(updatedUser);
  });

  // API Routes
  app.get("/api/tasks", (req, res) => {
    const tasks = db.prepare("SELECT * FROM tasks ORDER BY created_at DESC").all();
    const tasksWithExtras = tasks.map(task => {
      const reminders = db.prepare("SELECT * FROM reminders WHERE task_id = ?").all(task.id);
      const subtasks = db.prepare("SELECT * FROM subtasks WHERE task_id = ?").all(task.id);
      return { ...task, reminders, subtasks };
    });
    res.json(tasksWithExtras);
  });

  app.post("/api/tasks", (req, res) => {
    const { title, description, deadline, priority, category, image_url, link_url, reminders, subtasks } = req.body;
    
    const insertTask = db.prepare(`
      INSERT INTO tasks (title, description, deadline, priority, category, image_url, link_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const info = insertTask.run(title, description, deadline, priority, category, image_url, link_url);
    const taskId = info.lastInsertRowid;

    // Automatic Reminder: 1 day before deadline
    if (deadline) {
      const deadlineDate = parseISO(deadline);
      const defaultReminderDate = subDays(deadlineDate, 1);
      if (!isBefore(defaultReminderDate, new Date())) {
        db.prepare("INSERT INTO reminders (task_id, datetime, type) VALUES (?, ?, ?)").run(
          taskId,
          defaultReminderDate.toISOString(),
          "default"
        );
      }
    }

    // Custom Reminders
    if (reminders && Array.isArray(reminders)) {
      const insertReminder = db.prepare("INSERT INTO reminders (task_id, datetime, type) VALUES (?, ?, ?)");
      reminders.forEach(rem => {
        if (!isBefore(parseISO(rem), new Date())) {
          insertReminder.run(taskId, rem, "custom");
        }
      });
    }

    // Subtasks
    if (subtasks && Array.isArray(subtasks)) {
      const insertSubtask = db.prepare("INSERT INTO subtasks (task_id, title) VALUES (?, ?)");
      subtasks.forEach(st => insertSubtask.run(taskId, st));
    }

    const newTask = db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId);
    io.emit("task:created", newTask);
    res.status(201).json(newTask);
  });

  app.patch("/api/tasks/:id", (req, res) => {
    const { status, priority, title, description, image_url, link_url } = req.body;
    const { id } = req.params;
    
    const updates = [];
    const params = [];
    if (status) { updates.push("status = ?"); params.push(status); }
    if (priority) { updates.push("priority = ?"); params.push(priority); }
    if (title) { updates.push("title = ?"); params.push(title); }
    if (description) { updates.push("description = ?"); params.push(description); }
    if (image_url !== undefined) { updates.push("image_url = ?"); params.push(image_url); }
    if (link_url !== undefined) { updates.push("link_url = ?"); params.push(link_url); }
    
    if (updates.length > 0) {
      params.push(id);
      db.prepare(`UPDATE tasks SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    }
    
    const updatedTask = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
    io.emit("task:updated", updatedTask);
    res.json(updatedTask);
  });

  app.delete("/api/tasks/:id", (req, res) => {
    db.prepare("DELETE FROM tasks WHERE id = ?").run(req.params.id);
    io.emit("task:deleted", req.params.id);
    res.status(204).send();
  });

  // Reminder Checker Cron (every minute)
  cron.schedule("* * * * *", () => {
    const now = new Date().toISOString();
    const dueReminders = db.prepare(`
      SELECT r.*, t.title as task_title 
      FROM reminders r 
      JOIN tasks t ON r.task_id = t.id 
      WHERE r.datetime <= ? AND r.triggered = 0
    `).all(now);

    dueReminders.forEach(rem => {
      io.emit("reminder:triggered", {
        id: rem.id,
        taskId: rem.task_id,
        title: rem.task_title,
        type: rem.type
      });
      db.prepare("UPDATE reminders SET triggered = 1 WHERE id = ?").run(rem.id);
    });
  });

  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  httpServer.listen(3000, "0.0.0.0", () => {
    console.log("Server running on http://localhost:3000");
  });
}

startServer();
