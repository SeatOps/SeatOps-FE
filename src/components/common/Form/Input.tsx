import type { ComponentProps, ReactNode } from 'react';
import { useFormFieldContext, type FormFieldStatus } from './FormField/FormFieldContext';

const sizeStyles = {
  m: 'h-[40px] px-[12px]',
  l: 'h-[52px] px-[16px]',
  xl: 'h-[60px] px-[16px]',
} as const;

const statusStyles: Record<FormFieldStatus, string> = {
  default: 'border-line-strong',
  success: 'border-status-success',
  error: 'border-status-error',
};

export interface InputProps extends Omit<ComponentProps<'input'>, 'size'> {
  size?: keyof typeof sizeStyles;
  status?: FormFieldStatus;
  leftElement?: ReactNode;
  rightElement?: ReactNode;
}

export default function Input({
  id,
  size = 'l',
  status,
  leftElement,
  rightElement,
  disabled,
  readOnly,
  className = '',
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...inputProps
}: InputProps) {
  const field = useFormFieldContext();
  const inputStatus = field?.status ?? status ?? 'default';
  const isInvalid = ariaInvalid ?? (inputStatus === 'error' ? true : undefined);
  const descriptionIds = `${ariaDescribedBy ?? ''} ${field?.messageId ?? ''}`.trim() || undefined;
  const isInactive = disabled || readOnly;

  const wrapperClassName = `
    interaction flex w-full min-w-0 items-center gap-2 rounded-sm border
    ${sizeStyles[size]}
    ${field?.layout === 'horizontal' ? 'desktop:col-span-3' : ''}
    ${
      isInactive
        ? 'border-line-strong bg-surface-muted text-fg-default'
        : `bg-surface-panel text-fg-secondary ${statusStyles[inputStatus]}`
    }
    ${!isInactive && inputStatus === 'default' ? 'can-hover:border-fg-default' : ''}
    ${
      disabled
        ? 'cursor-not-allowed'
        : 'focus-within:border-fg-secondary focus-within:ring-1 focus-within:ring-inset focus-within:ring-fg-secondary'
    }
  `;

  const inputClassName = `
    h-full min-w-0 flex-1 bg-transparent text-inherit outline-none
    typo-field-value placeholder:typo-field-placeholder
    placeholder:text-gray-30 disabled:cursor-not-allowed
    ${className}
  `;

  return (
    <div className={wrapperClassName}>
      {leftElement != null && <span className="flex shrink-0 items-center">{leftElement}</span>}

      <input
        {...inputProps}
        id={field?.id ?? id}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={isInvalid}
        aria-describedby={descriptionIds}
        className={inputClassName}
      />

      {rightElement != null && <span className="flex shrink-0 items-center">{rightElement}</span>}
    </div>
  );
}
