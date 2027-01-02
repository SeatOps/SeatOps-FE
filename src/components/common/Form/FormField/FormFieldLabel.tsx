import type { ReactNode } from 'react';
import { useRequiredFormFieldContext } from './FormFieldContext';

interface FormFieldLabelProps {
  children: ReactNode;
}

export default function FormFieldLabel({ children }: FormFieldLabelProps) {
  const { id, layout } = useRequiredFormFieldContext();

  const labelClassName = `
    mb-[10px] typo-field-label text-gray-70 ${layout === 'horizontal' ? 'desktop:col-start-1 desktop:row-start-1 desktop:mb-0 desktop:px-[10px]' : ''}
  `;

  return (
    <label htmlFor={id} className={labelClassName}>
      {children}
    </label>
  );
}
