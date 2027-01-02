import { useRequiredFormFieldContext, type FormFieldStatus } from './FormFieldContext';

const messageStyles: Record<FormFieldStatus, string> = {
  default: 'typo-field-helper text-fg-default',
  success: 'typo-field-success text-status-success',
  error: 'typo-field-error text-status-error',
};

export default function FormFieldMessage() {
  const { message, messageId, status, layout } = useRequiredFormFieldContext();

  if (!messageId) return null;

  const messageClassName = `
    mt-[5px] px-[10px]
    ${messageStyles[status]}
    ${layout === 'horizontal' ? 'desktop:col-span-3 desktop:col-start-2 desktop:row-start-2' : ''}
  `;

  return (
    <p id={messageId} className={messageClassName}>
      {message}
    </p>
  );
}
