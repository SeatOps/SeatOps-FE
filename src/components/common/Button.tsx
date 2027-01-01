import { type ComponentProps } from 'react';

const colorStyles = {
  primary:
    'border border-brand-primary bg-surface-panel text-brand-primary can-hover:not-active:border-transparent can-hover:not-active:bg-brand-primary can-hover:not-active:text-fg-inverse pressed:border-transparent pressed:bg-brand-primary pressed:text-fg-inverse',
  secondary:
    'border border-line-default bg-surface-panel text-fg-default can-hover:not-active:border-transparent can-hover:not-active:bg-surface-muted pressed:border-transparent pressed:bg-gray-30',
  grayFill: 'bg-gray-60 text-fg-inverse can-hover:not-active:bg-gray-70 pressed:bg-gray-80',
} as const;

const disabledStyles = 'disabled:border-transparent disabled:bg-gray-30 disabled:text-fg-inverse';

const sizeStyles = {
  s: 'h-[32px] text-m',
  m: 'h-[40px] text-m',
  l: 'h-[52px] text-m',
  xl: 'h-[60px] text-l',
  phoneBottom: 'h-[98px] text-l',
} as const;

const radiusStyles = {
  0: 'rounded-none',
  5: 'rounded-sm',
  10: 'rounded-md',
  50: 'rounded-2xl',
} as const;

interface ButtonProps extends ComponentProps<'button'> {
  color: keyof typeof colorStyles;
  variant: keyof typeof sizeStyles;
  radius: keyof typeof radiusStyles;
}

function Button({ color, variant, radius, className = 'w-full', children, ...props }: ButtonProps) {
  const buttonClassName =
    `flex items-center justify-center font-bold leading-default tracking-default interaction ${radiusStyles[radius]} ${colorStyles[color]} ${disabledStyles} ${sizeStyles[variant]} ${className}`.trim();

  return (
    <button className={buttonClassName} {...props}>
      {children}
    </button>
  );
}

export default Button;
