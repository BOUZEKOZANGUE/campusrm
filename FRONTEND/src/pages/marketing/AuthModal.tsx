import { Modal, Icon } from '@/components/ui';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { cn } from '@/utils/cn';

export type AuthMode = 'login' | 'register';

interface AuthModalProps {
  mode: AuthMode | null;
  onClose: () => void;
  onSwitchMode: (mode: AuthMode) => void;
}

/** Sign in / Register, presented as tabs in a single modal instead of separate pages. */
export function AuthModal({ mode, onClose, onSwitchMode }: AuthModalProps) {
  return (
    <Modal isOpen={mode !== null} onClose={onClose}>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
      >
        <Icon name="close" className="h-5 w-5" />
      </button>

      <div className="mb-6 flex gap-6 border-b border-gray-200">
        <button
          type="button"
          onClick={() => onSwitchMode('login')}
          className={cn(
            '-mb-px border-b-2 pb-3 text-sm font-semibold',
            mode === 'login' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-400 hover:text-gray-600'
          )}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => onSwitchMode('register')}
          className={cn(
            '-mb-px border-b-2 pb-3 text-sm font-semibold',
            mode === 'register' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-400 hover:text-gray-600'
          )}
        >
          Register
        </button>
      </div>

      {mode === 'login' ? (
        <LoginPage onSwitchToRegister={() => onSwitchMode('register')} />
      ) : (
        <RegisterPage onSwitchToLogin={() => onSwitchMode('login')} />
      )}
    </Modal>
  );
}
