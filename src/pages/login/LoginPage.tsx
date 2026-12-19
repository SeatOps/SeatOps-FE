import { Link } from 'react-router-dom';
import LoginForm from '../../components/login/LoginForm';

function LoginPage() {
  return (
    <div className="flex h-full w-full items-center justify-center px-4">
      <section className="flex h-[420px] w-full max-w-[480px] flex-col items-center justify-center rounded-[20px] border border-gray-30 bg-gray-0">
        <div className="flex w-[294.75px] flex-col items-center gap-[10px]">
          <h1 className="typo-mmm-semibold text-green-80">로그인</h1>
          <LoginForm />
          <nav
            aria-label="계정 관련 링크"
            className="flex items-center justify-center gap-[8px] typo-ss-medium text-gray-60"
          >
            <Link to="/idfind">
              아이디 찾기
            </Link>
            <span aria-hidden="true" className="h-[10.5px] w-px bg-gray-60" />
            <Link to="/passwordfind">
              비밀번호 찾기
            </Link>
            <span aria-hidden="true" className="h-[10.5px] w-px bg-gray-60" />
            <Link to="/signup">
              회원가입
            </Link>
          </nav>
        </div>
      </section>
    </div>
  );
}

export default LoginPage;
