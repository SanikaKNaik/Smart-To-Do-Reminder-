import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTasks } from './hooks/useTasks';
import { Button } from './components/Button';
import { TaskCard } from './components/TaskCard';
import { Task, UserProfile } from './types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, parseISO } from 'date-fns';
import { cn } from './lib/utils';

type Screen = 'dashboard' | 'tasks' | 'calendar' | 'profile' | 'newTask' | 'focus' | 'editProfile';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');
  const { tasks, user, loading, createTask, updateTask, deleteTask, updateUser } = useTasks();
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const [timer, setTimer] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());

  useEffect(() => {
    let interval: any;
    if (isTimerRunning && timer > 0) {
      interval = setInterval(() => setTimer(prev => prev - 1), 1000);
    } else if (timer === 0) {
      setIsTimerRunning(false);
      alert("Focus session complete!");
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timer]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleQuickAdd = async () => {
    if (!newTaskTitle.trim()) return;
    await createTask({ title: newTaskTitle });
    setNewTaskTitle('');
  };

  const renderDashboard = () => (
    <div className="space-y-12">
      <section>
        <h1 className="font-headline text-4xl font-extrabold tracking-tight mb-8">Good morning, {user?.name.split(' ')[0] || 'Sarah'}.</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-container-lowest p-8 rounded-xl shadow-sm border-l-4 border-error/20 flex flex-col justify-between h-48">
            <div>
              <span className="text-error font-bold font-headline text-sm tracking-widest">URGENT</span>
              <p className="text-4xl font-extrabold mt-2 text-on-surface">
                {tasks.filter(t => t.priority === 'High' && t.status !== 'Completed').length.toString().padStart(2, '0')}
              </p>
            </div>
            <p className="text-on-surface-variant font-medium">Critical tasks need attention</p>
          </div>
          <div className="bg-primary p-8 rounded-xl shadow-sm text-on-primary flex flex-col justify-between h-48">
            <div className="flex justify-between items-start">
              <span className="material-symbols-outlined text-3xl">calendar_month</span>
              <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold">TODAY</span>
            </div>
            <div>
              <p className="text-4xl font-extrabold">{tasks.length}</p>
              <p className="opacity-80 font-medium">Tasks on your horizon</p>
            </div>
          </div>
          <div className="bg-surface-container-lowest p-8 rounded-xl shadow-sm flex items-center justify-center relative overflow-hidden h-48">
            <div className="absolute inset-0 bg-gradient-to-br from-tertiary-container/30 to-transparent"></div>
            <div className="text-center z-10">
              <p className="text-on-surface-variant font-bold text-xs tracking-widest uppercase mb-2">Focus Score</p>
              <p className="text-5xl font-extrabold text-tertiary">84</p>
              <p className="text-on-surface-variant text-sm mt-1">Keep the streak!</p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="bg-surface-container-high rounded-full p-2 pl-8 flex items-center shadow-inner group focus-within:ring-2 ring-primary/20 transition-all">
          <span className="material-symbols-outlined text-on-surface-variant mr-4">add_circle</span>
          <input 
            className="bg-transparent border-none focus:ring-0 w-full font-body text-lg text-on-surface placeholder:text-on-surface-variant/60" 
            placeholder="Capture a thought or task..." 
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
          />
          <Button onClick={handleQuickAdd}>Add</Button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8">
          <div className="flex justify-between items-end mb-8">
            <h2 className="font-headline text-2xl font-extrabold tracking-tight">Critical Path</h2>
            <button onClick={() => setCurrentScreen('tasks')} className="text-primary font-bold text-sm hover:underline">View all</button>
          </div>
          <div className="space-y-6">
            {tasks.map(task => (
              <TaskCard 
                key={task.id} 
                task={task} 
                showTimeRemaining={true}
                onComplete={() => updateTask(task.id, { status: task.status === 'Completed' ? 'Pending' : 'Completed' })}
                onClick={() => {
                  setFocusTask(task);
                  setCurrentScreen('focus');
                }}
              />
            ))}
            {tasks.length === 0 && (
              <div className="text-center py-12 bg-surface-container-low rounded-xl border-2 border-dashed border-outline-variant/20">
                <p className="text-on-surface-variant">No tasks in your sanctuary yet.</p>
                <Button variant="ghost" onClick={() => setCurrentScreen('newTask')} className="mt-4">Create your first task</Button>
              </div>
            )}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-12">
          <div>
            <h3 className="font-headline text-lg font-extrabold mb-6">Coming Up Next</h3>
            <div className="space-y-4">
              {tasks.filter(t => t.status !== 'Completed').slice(0, 3).map(task => (
                <div key={task.id} className="flex items-start gap-4 p-4 rounded-lg bg-surface-container-low border-l-2 border-primary/20">
                  <div className="pt-1">
                    <div className="w-2 h-2 rounded-full bg-primary"></div>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-on-surface">{task.title}</p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {task.deadline ? format(new Date(task.deadline), 'EEEE, h:mm A') : 'No deadline'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTasks = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="font-headline text-4xl font-extrabold tracking-tight text-on-surface mb-2">Today's Focus</h1>
          <p className="font-body text-on-surface-variant">You have {tasks.filter(t => t.status !== 'Completed').length} tasks remaining for today.</p>
        </div>
        <Button onClick={() => setCurrentScreen('newTask')} size="sm">New Task</Button>
      </div>
      <div className="space-y-6">
        {tasks.map(task => (
          <TaskCard 
            key={task.id} 
            task={task} 
            showTimeRemaining={true}
            onComplete={() => updateTask(task.id, { status: task.status === 'Completed' ? 'Pending' : 'Completed' })}
            onClick={() => {
              setFocusTask(task);
              setCurrentScreen('focus');
            }}
          />
        ))}
      </div>
    </div>
  );

  const renderCalendar = () => {
    const start = startOfMonth(calendarDate);
    const end = endOfMonth(calendarDate);
    const days = eachDayOfInterval({ start, end });
    
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline text-3xl font-extrabold tracking-tight">{format(calendarDate, 'MMMM yyyy')}</h2>
            <p className="text-on-surface-variant text-sm">You have {tasks.length} tasks this month</p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setCalendarDate(subMonths(calendarDate, 1))}>
              <span className="material-symbols-outlined">chevron_left</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setCalendarDate(addMonths(calendarDate, 1))}>
              <span className="material-symbols-outlined">chevron_right</span>
            </Button>
            <Button size="sm" onClick={() => setCurrentScreen('newTask')}>
              <span className="material-symbols-outlined">add</span>
            </Button>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
          <div className="grid grid-cols-7 mb-4">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-center font-label text-[10px] font-bold text-outline uppercase tracking-widest pb-4">{d}</div>
            ))}
            {days.map(day => {
              const dayTasks = tasks.filter(t => t.deadline && isSameDay(parseISO(t.deadline), day));
              return (
                <div key={day.toString()} className="aspect-square flex flex-col items-center justify-center hover:bg-surface-container-low rounded-full cursor-pointer group relative">
                  <span className={cn(
                    "font-body text-on-surface",
                    isSameDay(day, new Date()) && "text-primary font-bold"
                  )}>{format(day, 'd')}</span>
                  <div className="flex gap-0.5 mt-1">
                    {dayTasks.slice(0, 3).map(t => (
                      <div key={t.id} className={cn(
                        "w-1 h-1 rounded-full",
                        t.priority === 'High' ? "bg-error" : t.priority === 'Medium' ? "bg-primary" : "bg-tertiary"
                      )}></div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-headline text-xl font-bold">Tasks for {format(calendarDate, 'MMMM')}</h3>
          {tasks.filter(t => t.deadline && isSameDay(parseISO(t.deadline), calendarDate)).map(task => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      </div>
    );
  };

  const renderProfile = () => (
    <div className="max-w-2xl mx-auto space-y-12">
      <div className="flex flex-col items-center text-center space-y-6">
        <div className="relative">
          <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-primary/10 shadow-xl">
            <img 
              src={user?.avatar_url || "https://picsum.photos/seed/sarah/200/200"} 
              alt="Profile" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <Button 
            variant="primary" 
            size="sm" 
            className="absolute bottom-0 right-0 p-2 min-w-0"
            onClick={() => setCurrentScreen('editProfile')}
          >
            <span className="material-symbols-outlined text-sm">edit</span>
          </Button>
        </div>
        <div>
          <h1 className="text-3xl font-extrabold font-headline">{user?.name || 'Sarah Jenkins'}</h1>
          <p className="text-on-surface-variant font-medium">{user?.email || 'sarah.j@example.com'}</p>
        </div>
        <p className="text-on-surface-variant max-w-md leading-relaxed">
          {user?.bio || 'Product Designer & Productivity Enthusiast. Dedicated to building a digital sanctuary for focused work.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">analytics</span>
            Sanctuary Stats
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant text-sm">Tasks Completed</span>
              <span className="font-bold">{tasks.filter(t => t.status === 'Completed').length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant text-sm">Active Streak</span>
              <span className="font-bold">12 Days</span>
            </div>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">settings</span>
            Preferences
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant text-sm">Timezone</span>
              <span className="font-bold">{user?.timezone || 'UTC'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant text-sm">Reminders</span>
              <span className="font-bold">Enabled</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderEditProfile = () => {
    const [name, setName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [bio, setBio] = useState(user?.bio || '');
    const [avatar, setAvatar] = useState(user?.avatar_url || '');

    const handleSave = async () => {
      await updateUser({ name, email, bio, avatar_url: avatar });
      setCurrentScreen('profile');
    };

    return (
      <div className="max-w-2xl mx-auto space-y-10">
        <div className="flex justify-between items-center">
          <Button variant="ghost" onClick={() => setCurrentScreen('profile')}>
            <span className="material-symbols-outlined">close</span>
          </Button>
          <h1 className="font-headline font-bold text-xl">Edit Profile</h1>
          <Button onClick={handleSave}>Save</Button>
        </div>
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-2">Full Name</label>
            <input 
              className="w-full bg-surface-container-highest border-none rounded-xl px-6 py-4 font-body text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" 
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-2">Email Address</label>
            <input 
              className="w-full bg-surface-container-highest border-none rounded-xl px-6 py-4 font-body text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-2">Avatar URL</label>
            <input 
              className="w-full bg-surface-container-highest border-none rounded-xl px-6 py-4 font-body text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" 
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-2">Bio</label>
            <textarea 
              className="w-full bg-surface-container-highest border-none rounded-xl px-6 py-4 font-body text-on-surface focus:ring-2 focus:ring-primary/20 outline-none resize-none" 
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderNewTask = () => {
    const [title, setTitle] = useState('');
    const [desc, setDesc] = useState('');
    const [deadline, setDeadline] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [linkUrl, setLinkUrl] = useState('');
    const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
    const [customReminders, setCustomReminders] = useState<string[]>([]);

    const handleSubmit = async () => {
      if (!title) return;
      await createTask({ 
        title, 
        description: desc, 
        deadline, 
        priority, 
        image_url: imageUrl,
        link_url: linkUrl,
        reminders: customReminders 
      });
      setCurrentScreen('tasks');
    };

    const addReminder = () => {
      setCustomReminders([...customReminders, '']);
    };

    const updateReminder = (index: number, val: string) => {
      const newRems = [...customReminders];
      newRems[index] = val;
      setCustomReminders(newRems);
    };

    return (
      <div className="max-w-2xl mx-auto space-y-10">
        <div className="flex justify-between items-center">
          <Button variant="ghost" onClick={() => setCurrentScreen('dashboard')}>
            <span className="material-symbols-outlined">close</span>
          </Button>
          <h1 className="font-headline font-bold text-xl">New Task</h1>
          <Button onClick={handleSubmit}>Save</Button>
        </div>
        <section className="space-y-6">
          <input 
            className="w-full bg-surface-container-highest border-none rounded-xl px-6 py-5 text-xl font-headline font-semibold text-on-surface placeholder:text-on-surface-variant focus:ring-2 focus:ring-primary-fixed-dim outline-none transition-all" 
            placeholder="What needs to be done?" 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea 
            className="w-full bg-surface-container-highest border-none rounded-xl px-6 py-5 text-on-surface placeholder:text-on-surface-variant focus:ring-2 focus:ring-primary-fixed-dim outline-none transition-all resize-none" 
            placeholder="Add a description..." 
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-2">Image URL (Optional)</label>
              <input 
                className="w-full bg-surface-container-highest border-none rounded-xl px-6 py-4 font-body text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" 
                placeholder="https://example.com/image.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-2">Link (Optional)</label>
              <input 
                className="w-full bg-surface-container-highest border-none rounded-xl px-6 py-4 font-body text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" 
                placeholder="https://example.com"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
            </div>
          </div>
        </section>
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-surface-container-lowest p-6 rounded-lg space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <span className="material-symbols-outlined">calendar_today</span>
              <span className="font-headline font-bold text-sm uppercase">Deadline</span>
            </div>
            <input 
              className="w-full bg-surface-container border-none rounded-full px-4 py-3 text-sm font-semibold" 
              type="datetime-local" 
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
          <div className="bg-surface-container-lowest p-6 rounded-lg space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <span className="material-symbols-outlined">flag</span>
              <span className="font-headline font-bold text-sm uppercase">Priority</span>
            </div>
            <div className="flex gap-2">
              {(['Low', 'Medium', 'High'] as const).map(p => (
                <button 
                  key={p}
                  onClick={() => setPriority(p)}
                  className={cn(
                    "flex-1 px-4 py-3 rounded-full text-xs font-bold transition-all",
                    priority === p ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant"
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="md:col-span-2 bg-surface-container-lowest p-6 rounded-lg space-y-6">
            <div className="flex items-center gap-3 text-primary">
              <span className="material-symbols-outlined">notifications_active</span>
              <span className="font-headline font-bold text-sm uppercase">Reminders</span>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl">
                <div className="space-y-1">
                  <p className="font-semibold text-sm">Default Reminder</p>
                  <p className="text-xs text-on-surface-variant">1 day before deadline</p>
                </div>
                <div className="w-11 h-6 bg-primary rounded-full relative">
                  <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                </div>
              </div>
              {customReminders.map((rem, idx) => (
                <input 
                  key={idx}
                  type="datetime-local"
                  className="w-full bg-surface-container border-none rounded-full px-4 py-3 text-sm font-semibold"
                  value={rem}
                  onChange={(e) => updateReminder(idx, e.target.value)}
                />
              ))}
              <button 
                onClick={addReminder}
                className="w-full flex items-center justify-center gap-2 py-4 border-2 border-dashed border-outline-variant rounded-xl text-on-surface-variant font-bold text-sm hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined">add</span>
                Add Custom Reminder
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  };

  const renderFocus = () => (
    <div className="max-w-2xl mx-auto text-center space-y-12">
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={() => setCurrentScreen('dashboard')}>
          <span className="material-symbols-outlined">arrow_back</span>
        </Button>
        <h1 className="font-headline font-bold text-xl">Focus Mode</h1>
        <div className="w-10"></div>
      </div>
      
      <div className="space-y-4">
        <h2 className="text-3xl font-extrabold">{focusTask?.title || "Deep Focus"}</h2>
        <p className="text-on-surface-variant">{focusTask?.description || "Time to get things done."}</p>
      </div>

      <div className="relative flex items-center justify-center">
        <div className="w-64 h-64 rounded-full border-8 border-primary/10 flex items-center justify-center">
          <span className="text-6xl font-black font-headline text-primary">{formatTime(timer)}</span>
        </div>
        <div className="focus-orb scale-150 opacity-10"></div>
      </div>

      <div className="flex justify-center gap-6">
        <Button 
          size="lg" 
          onClick={() => setIsTimerRunning(!isTimerRunning)}
          variant={isTimerRunning ? 'secondary' : 'primary'}
        >
          {isTimerRunning ? 'Pause' : 'Start Focus'}
        </Button>
        <Button size="lg" variant="ghost" onClick={() => setTimer(25 * 60)}>Reset</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-xl flex justify-between items-center px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-surface-container-highest">
            <img 
              src={user?.avatar_url || "https://picsum.photos/seed/sarah/100/100"} 
              alt="Profile" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="text-xl font-extrabold text-slate-900 font-headline tracking-tight">Sanctuary</span>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setCurrentScreen('profile')}
            className="p-1 rounded-full hover:bg-slate-100/50 transition-colors"
          >
            <span className="material-symbols-outlined text-slate-500">account_circle</span>
          </button>
          <button className="p-2 rounded-full hover:bg-slate-100/50 transition-colors text-slate-500 relative">
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full"></span>
          </button>
        </div>
      </header>

      <main className="pt-24 px-6 max-w-5xl mx-auto relative">
        <div className="focus-orb top-20 -left-20"></div>
        <div className="focus-orb bottom-40 -right-20"></div>
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentScreen === 'dashboard' && renderDashboard()}
            {currentScreen === 'tasks' && renderTasks()}
            {currentScreen === 'calendar' && renderCalendar()}
            {currentScreen === 'profile' && renderProfile()}
            {currentScreen === 'editProfile' && renderEditProfile()}
            {currentScreen === 'newTask' && renderNewTask()}
            {currentScreen === 'focus' && renderFocus()}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-8 pt-4 bg-white/80 backdrop-blur-2xl rounded-t-[3rem] z-50 shadow-[0_-8px_24px_rgba(45,47,51,0.04)]">
        {[
          { id: 'dashboard', icon: 'home_max', label: 'Home' },
          { id: 'tasks', icon: 'format_list_bulleted', label: 'Tasks' },
          { id: 'calendar', icon: 'calendar_today', label: 'Calendar' },
          { id: 'profile', icon: 'person', label: 'Profile' },
        ].map(item => (
          <button 
            key={item.id}
            onClick={() => setCurrentScreen(item.id as Screen)}
            className={cn(
              "flex flex-col items-center justify-center px-5 py-2 transition-all active:scale-90",
              (currentScreen === item.id || (item.id === 'profile' && currentScreen === 'editProfile')) ? "bg-indigo-50 text-indigo-700 rounded-full" : "text-slate-400"
            )}
          >
            <span className={cn("material-symbols-outlined", (currentScreen === item.id || (item.id === 'profile' && currentScreen === 'editProfile')) && "fill-[1]")}>
              {item.icon}
            </span>
            <span className="font-body text-[11px] font-semibold tracking-wide">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
