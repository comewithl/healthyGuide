import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import styles from './pixel-button.module.css';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
type ButtonSize = 'small' | 'medium' | 'large';

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly fullWidth?: boolean;
  readonly children: ReactNode;
}

export function PixelButton({
  variant = 'primary',
  size = 'medium',
  fullWidth = false,
  children,
  className = '',
  ...props
}: PixelButtonProps) {
  const variantClass = variant !== 'primary' ? styles[variant] : '';
  const sizeClass = size !== 'medium' ? styles[size] : '';
  const widthClass = fullWidth ? styles.fullWidth : '';

  return (
    <button
      className={`${styles.pixelButton} ${variantClass} ${sizeClass} ${widthClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
