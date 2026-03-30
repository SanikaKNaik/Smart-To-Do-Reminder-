import React from 'react';
import { Task } from '../types';
import { cn } from '../lib/utils';
import { format, parseISO, isPast, formatDistanceToNow } from 'date-fns';

interface TaskCardProps {
  task: Task;
  onClick?: () => void;
  onComplete?: (e: React.MouseEvent) => void;
  showTimeRemaining?: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onClick, onComplete, showTimeRemaining }) => {
  const isOverdue = task.deadline && isPast(parseISO(task.deadline)) && task.status !== 'Completed';
  const timeRemaining = task.deadline ? formatDistanceToNow(parseISO(task.deadline), { addSuffix: true }) : null;
  
  return (
    <div 
      onClick={onClick}
      className="group bg-surface-container-lowest rounded-lg p-6 flex items-center gap-6 transition-all hover:translate-y-[-2px] hover:shadow-md cursor-pointer"
    >
      <button 
        onClick={(e) => {
          e.stopPropagation();
          onComplete?.(e);
        }}
        className={cn(
          "w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors shrink-0",
          task.status === 'Completed' 
            ? "bg-tertiary border-tertiary text-on-tertiary" 
            : isOverdue 
              ? "border-error/30 text-transparent hover:text-error/50" 
              : "border-primary/30 text-transparent hover:text-primary/50"
        )}
      >
        <span className="material-symbols-outlined text-lg">check</span>
      </button>
      
      <div className="flex-grow min-w-0">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className={cn(
              "text-lg font-bold leading-tight truncate",
              task.status === 'Completed' ? "line-through opacity-50" : "text-on-surface"
            )}>
              {task.title}
            </h3>
            {task.description && (
              <p className="text-xs text-on-surface-variant mt-1 line-clamp-1">{task.description}</p>
            )}
          </div>
          {task.link_url && (
            <a 
              href={task.link_url} 
              target="_blank" 
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="p-2 rounded-full bg-surface-container hover:bg-surface-container-high text-primary transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-lg">link</span>
            </a>
          )}
        </div>
        
        {task.image_url && (
          <div className="mt-3 rounded-lg overflow-hidden h-32 w-full bg-surface-container-low">
            <img 
              src={task.image_url} 
              alt={task.title} 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3">
          {task.deadline && (
            <div className="flex flex-col">
              <span className={cn(
                "flex items-center text-xs font-bold px-2 py-0.5 rounded-full w-fit",
                isOverdue ? "text-error bg-error/10" : "text-primary bg-primary/10"
              )}>
                <span className="material-symbols-outlined text-xs mr-1">
                  {isOverdue ? 'alarm' : 'schedule'}
                </span>
                {format(parseISO(task.deadline), 'MMM d, h:mm a')}
              </span>
              {showTimeRemaining && !isOverdue && task.status !== 'Completed' && (
                <span className="text-[10px] font-bold text-primary mt-1 px-2 py-0.5 bg-primary/5 rounded-full w-fit">
                  {timeRemaining} left
                </span>
              )}
              {isOverdue && task.status !== 'Completed' && (
                <span className="text-[10px] font-bold text-error mt-1 px-2 py-0.5 bg-error/5 rounded-full w-fit">
                  Overdue
                </span>
              )}
            </div>
          )}
          <span className="text-xs text-on-surface-variant font-medium">
            {task.category} • {task.priority}
          </span>
        </div>
      </div>
      
      <span className="material-symbols-outlined text-on-surface-variant/40 shrink-0">more_vert</span>
    </div>
  );
};
