import type { ReactNode } from 'react';
import { FormFieldContext, type FormFieldLayout, type FormFieldStatus } from './FormFieldContext';

interface FormFieldProps {
  id: string;
  status?: FormFieldStatus;
  layout?: FormFieldLayout;
  message?: string;
  children: ReactNode;
}

export default function FormField({
  id,
  status = 'default',
  layout = 'vertical',
  message,
  children,
}: FormFieldProps) {
  const messageId = message?.trim() ? `${id}-message` : undefined;

  const wrapperClassName = `
    flex w-full flex-col ${layout === 'horizontal' ? 'desktop:grid desktop:grid-cols-4 desktop:items-center' : ''}
  `;

  return (
    <FormFieldContext.Provider value={{ id, status, layout, message, messageId }}>
      <div className={wrapperClassName}>{children}</div>
    </FormFieldContext.Provider>
  );
}
