import { type ComponentProps } from 'react';

const colorStyles = {
  primary: `
    border border-brand-primary bg-transparent text-brand-primary
    can-hover:not-active:border-transparent
    can-hover:not-active:bg-brand-primary
    can-hover:not-active:text-fg-inverse
    [@media(hover:hover)]:pressed:border-transparent
    [@media(hover:hover)]:pressed:bg-green-90
    [@media(hover:hover)]:pressed:text-fg-inverse
    keyboard-focus:outline-green-90
  `,
  secondary: `
    border border-line-default bg-transparent text-fg-default
    can-hover:not-active:border-transparent
    can-hover:not-active:bg-surface-muted
    [@media(hover:hover)]:pressed:border-transparent
    [@media(hover:hover)]:pressed:bg-gray-30
    keyboard-focus:outline-gray-60
  `,
  grayFill: `
    bg-gray-60 text-fg-inverse
    can-hover:not-active:bg-gray-70
    [@media(hover:hover)]:pressed:bg-gray-80
    keyboard-focus:outline-gray-90
  `,
} as const;

// 디자이너 상의 필요
// [@media(hover:none)]:pressed:bg-surface-muted
const interactionStyles = `
  interaction keyboard-focus:outline-2 keyboard-focus:-outline-offset-2
  [@media(hover:none)]:pressed:transition-none
`;

const disabledStyles = 'disabled:border-transparent disabled:bg-gray-30 disabled:text-fg-inverse';

const sizeStyles = {
  s: 'h-[32px] px-3 text-m',
  m: 'h-[40px] px-4 text-m wide:text-mmm',
  largeRound: 'h-[40px] px-4 text-m desktop:text-l wide:h-[52px] wide:text-ll',
  l: 'h-[52px] px-5 text-m',
  xl: 'h-[60px] px-6 text-l',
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
  isLoading?: boolean;
}

function Button({
  color,
  variant,
  radius,
  isLoading = false,
  className = 'w-full',
  children,
  ...props
}: ButtonProps) {
  const buttonClassName =
    `flex items-center justify-center font-bold leading-default tracking-default ${interactionStyles} ${radiusStyles[radius]} ${colorStyles[color]} ${sizeStyles[variant]} ${isLoading ? 'relative' : disabledStyles} ${className}`.trim();

  return (
    <button {...props} className={buttonClassName} disabled={props.disabled || isLoading}>
      {isLoading ? (
        <>
          <span className="flex items-center justify-center opacity-0">{children}</span>
          <span
            aria-hidden="true"
            className="absolute inset-0 m-auto size-[20px] animate-spin rounded-full border-2 border-current border-r-transparent [animation-duration:0.8s]"
          />
        </>
      ) : (
        children
      )}
    </button>
  );
}

export default Button;
