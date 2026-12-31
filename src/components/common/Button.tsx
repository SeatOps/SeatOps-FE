import { type ComponentProps } from 'react';

const buttonColors = {
  primary: [
    'border border-green-80 bg-gray-0 text-green-80',
    'enabled:hover:not-active:border-transparent enabled:hover:not-active:bg-green-80 enabled:hover:not-active:text-gray-0',
    'enabled:active:border-transparent enabled:active:bg-green-80 enabled:active:text-gray-0',
  ].join(' '),
  secondary: [
    'border border-gray-30 bg-gray-0 text-gray-60',
    'enabled:hover:not-active:border-transparent enabled:hover:not-active:bg-gray-10',
    'enabled:active:border-transparent enabled:active:bg-gray-30',
  ].join(' '),
  grayFill: [
    'bg-gray-60 text-gray-0',
    'enabled:hover:not-active:bg-gray-70',
    'enabled:active:bg-gray-80',
  ].join(' '),
} as const;

const disabledColors = 'disabled:border-transparent disabled:bg-gray-30 disabled:text-gray-0';

const buttonSizes = {
  s: 'h-[32px] typo-md-bold',
  m: 'h-[40px] typo-md-bold',
  l: 'h-[52px] typo-md-bold',
  xl: 'h-[60px] typo-lg-bold',
  phoneBottom: 'h-[98px] typo-lg-bold',
} as const;

const buttonRadius = {
  0: 'rounded-[0px]',
  5: 'rounded-[5px]',
  10: 'rounded-[10px]',
  50: 'rounded-[50px]',
} as const;

interface ButtonProps extends ComponentProps<'button'> {
  color: keyof typeof buttonColors;
  variant: keyof typeof buttonSizes;
  radius: keyof typeof buttonRadius;
}

function Button({ color, variant, radius, className = 'w-full', children, ...props }: ButtonProps) {
  return (
    <button
      className={`flex items-center justify-center ${buttonRadius[radius]} ${buttonColors[color]} ${disabledColors} ${buttonSizes[variant]} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
