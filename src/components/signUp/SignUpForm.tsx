import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { sampleSchema, type SampleFormValues } from '../../lib/shcemas/sample';
import FormField from '../common/Form/FormField/FormField';
import FormFieldLabel from '../common/Form/FormField/FormFieldLabel';
import FormFieldMessage from '../common/Form/FormField/FormFieldMessage';
import Input from '../common/Form/Input';
import PasswordInput from '../common/Form/PasswordInput';
import Button from '../common/Button';

function SignUpForm() {
  // 샘플용스키마 사용
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SampleFormValues>({
    defaultValues: { email: '', password: '' },
    resolver: zodResolver(sampleSchema),
    mode: 'onChange',
  });

  const onSubmit: SubmitHandler<SampleFormValues> = () => {};

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FormField
        id="signup-email"
        status={errors.email ? 'error' : 'default'}
        message={errors.email?.message ?? '이메일 주소를 입력해 주세요.'}
      >
        <FormFieldLabel>이메일</FormFieldLabel>
        <div className="flex min-w-0 items-center gap-[14px]">
          <div className="min-w-0 flex-1">
            <Input
              type="email"
              placeholder="이메일 입력"
              autoComplete="email"
              {...register('email')}
            />
          </div>
          <Button
            type="button"
            color="secondary"
            variant="l"
            radius={5}
            className="w-[144px] shrink-0"
          >
            중복확인
          </Button>
        </div>
        <FormFieldMessage />
      </FormField>

      <FormField
        id="signup-password"
        status={errors.password ? 'error' : 'default'}
        message={errors.password?.message ?? '비밀번호는 10자 이상이어야 합니다.'}
      >
        <FormFieldLabel>비밀번호</FormFieldLabel>
        <PasswordInput
          placeholder="비밀번호 입력"
          autoComplete="new-password"
          {...register('password')}
        />
        <FormFieldMessage />
      </FormField>
    </form>
  );
}

export default SignUpForm;
