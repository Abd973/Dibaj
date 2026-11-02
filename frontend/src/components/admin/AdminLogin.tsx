import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../../lib/api';

interface AdminLoginProps {
  onSuccess: (email: string) => void;
}

export default function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formId = useId();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.login(email.trim(), password);
      onSuccess(email.trim());
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="admin-card admin-login" aria-labelledby="admin-login-title">
      <h2 id="admin-login-title" className="admin-card__title">
        تسجيل الدخول
      </h2>
      <p className="admin-muted">هذه الصفحة مخصصة للبائع فقط.</p>

      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="field__label" htmlFor={`${formId}-email`}>
            البريد الإلكتروني
          </label>
          <input
            id={`${formId}-email`}
            className="field__input"
            type="email"
            dir="ltr"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor={`${formId}-password`}>
            كلمة المرور
          </label>
          <input
            id={`${formId}-password`}
            className="field__input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'جارٍ الدخول…' : 'دخول'}
        </button>
      </form>
    </section>
  );
}
