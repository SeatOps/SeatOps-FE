import { createContext, useContext } from 'react';

export type FormFieldStatus = 'default' | 'success' | 'error';
export type FormFieldLayout = 'vertical' | 'horizontal';

interface FormFieldContextValue {
  id: string;
  status: FormFieldStatus;
  layout: FormFieldLayout;
  message?: string;
  messageId?: string;
}

export const FormFieldContext = createContext<FormFieldContextValue | null>(null);

export function useFormFieldContext() {
  return useContext(FormFieldContext);
}

export function useRequiredFormFieldContext() {
  const field = useFormFieldContext();

  if (!field) {
    throw new Error('FormField 내부에서 사용해야 합니다.');
  }

  return field;
}
