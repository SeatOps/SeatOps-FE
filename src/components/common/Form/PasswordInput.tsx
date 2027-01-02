import { useState } from 'react';
import eyeIcon from '../../../assets/eye.svg';
import eyeOffIcon from '../../../assets/eye-off.svg';
import Input, { type InputProps } from './Input';

type PasswordInputProps = Omit<InputProps, 'type' | 'rightElement'>;

export default function PasswordInput({ disabled, ...props }: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <Input
      {...props}
      type={isVisible ? 'text' : 'password'}
      disabled={disabled}
      rightElement={
        <button
          type="button"
          disabled={disabled}
          aria-label={isVisible ? '비밀번호 숨기기' : '비밀번호 보기'}
          onClick={() => setIsVisible((visible) => !visible)}
          className="flex size-8 items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-fg-secondary enabled:cursor-pointer disabled:cursor-not-allowed"
        >
          <img
            src={isVisible ? eyeOffIcon : eyeIcon}
            alt=""
            className="h-[15px] w-[22px] object-contain"
          />
        </button>
      }
    />
  );
}
