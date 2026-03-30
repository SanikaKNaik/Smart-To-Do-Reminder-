import React from 'react';
import { cn } from '../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'error';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({ 
  className, 
  variant = 'primary', 
  size = 'md', 
  children, 
  ...props 
}) => {
  const variants = {
    primary: 'bg-primary text-on-primary hover:bg-primary-dim shadow-lg shadow-primary/20',
    secondary: 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest',
    ghost: 'bg-transparent text-on-surface hover:bg-surface-container-low',
    error: 'bg-error text-on-error hover:bg-error-dim shadow-lg shadow-error/20'
  };
  
  const sizes = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-6 py-3 text-sm',
    lg: 'px-8 py-4 text-lg'
  };

  return (
    <button 
      className={cn(
        'rounded-full font-bold transition-all active:scale-95 flex items-center justify-center gap-2',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};
