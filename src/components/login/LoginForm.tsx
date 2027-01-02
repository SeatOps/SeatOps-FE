import { useForm, type SubmitHandler } from 'react-hook-form';
import Button from '../common/Button';
import Input from '../common/Form/Input';
import PasswordInput from '../common/Form/PasswordInput';

interface LoginFormValues {
  loginId: string;
  password: string;
}

function LoginForm() {
  const { register, handleSubmit } = useForm<LoginFormValues>({
    defaultValues: { loginId: '', password: '' },
  });

  const onSubmit: SubmitHandler<LoginFormValues> = () => {};

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex w-full flex-col items-center gap-[10px]"
    >
      <div className="flex w-full flex-col gap-[15px] px-[10px] py-[20px]">
        <Input
          id="loginId"
          placeholder="아이디"
          aria-label="아이디"
          autoComplete="username"
          {...register('loginId')}
        />
        <PasswordInput
          id="password"
          placeholder="비밀번호"
          aria-label="비밀번호"
          autoComplete="current-password"
          {...register('password')}
        />
      </div>

      <div className="w-[275px]">
        <Button type="submit" color="primary" variant="l" radius={10}>
          로그인
        </Button>
      </div>
    </form>
  );
}

export default LoginForm;
