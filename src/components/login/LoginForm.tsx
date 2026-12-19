import { useForm, type SubmitHandler } from 'react-hook-form';
import Button from '../common/Button';
import Input from '../common/Form/Input';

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
      <div className="flex w-full flex-col gap-[15px] px-[10px] py-[20px] [&>div]:h-[49.5px] [&>div]:px-[15px] [&>div]:py-[10.5px] [&_input]:typo-ss-medium [&_button]:h-[11.25px] [&_button]:w-[16.5px] [&_button]:cursor-pointer [&_img]:h-full [&_img]:w-full [&_img]:object-contain">
        <Input
          id="loginId"
          placeholder="아이디"
          registration={register('loginId')}
          isDirty={false}
        />
        <Input
          id="password"
          placeholder="비밀번호"
          registration={register('password')}
          isDirty={false}
          showPasswordToggle
        />
      </div>

      <div className="w-[275px]">
        <Button type="submit" color="whiteMint" variant="userInfo" radius={10}>
          <span className="typo-md-bold">로그인</span>
        </Button>
      </div>
    </form>
  );
}

export default LoginForm;
