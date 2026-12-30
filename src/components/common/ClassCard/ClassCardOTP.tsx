import { useEffect, useState } from 'react';
import copyHoverIcon from '../../../assets/icon/class-code-copy-hover.svg';
import copyIcon from '../../../assets/icon/class-code-copy.svg';
import copiedIcon from '../../../assets/icon/class-code-copied.svg';

interface ClassCardOTPProps {
  code: string;
}

type feedbackMessages = 'copied' | 'error';

function ClassCardOTP({ code }: ClassCardOTPProps) {
  const [feedback, setFeedback] = useState<{
    message: feedbackMessages;
  } | null>(null);

  useEffect(() => {
    if (!feedback) return;

    const timeout = window.setTimeout(() => setFeedback(null), 1500);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback({ message: 'copied' });
    } catch {
      setFeedback({ message: 'error' });
    }
  }

  return (
    <span className="inline-flex">
      <button
        type="button"
        className={`group relative inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gray-10 py-0.5 pr-3 pl-3.5 whitespace-nowrap text-green-80 transition-colors ease-out typo-md-medium focus-visible:outline-2 focus-visible:outline-green-80 ${feedback?.message === 'copied' ? '' : 'hover:text-green-80 focus-visible:text-green-80'}`}
        aria-label={`수업코드 ${code} 복사`}
        onClick={copyCode}
      >
        {code}
        {feedback?.message === 'copied' ? (
          <img src={copiedIcon} width={16} height={16} alt="" />
        ) : (
          <span className="grid shrink-0">
            <img
              className="col-start-1 row-start-1 transition-opacity ease-out group-hover:opacity-0 group-focus-visible:opacity-0"
              src={copyIcon}
              width={16}
              height={16}
              alt=""
            />
            <img
              className="col-start-1 row-start-1 opacity-0 transition-opacity ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
              src={copyHoverIcon}
              width={16}
              height={16}
              alt=""
            />
          </span>
        )}
      </button>
    </span>
  );
}

export default ClassCardOTP;
