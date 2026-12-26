import { useEffect, useState } from 'react';
import { ApiError } from '../../lib/api';
import {
  disablePush,
  enablePush,
  pushState,
  PUSH_DENIED,
  PUSH_UNSUPPORTED,
  type PushState,
} from '../../lib/push';

function actionError(cause: unknown): string {
  if (cause instanceof ApiError) {
    return cause.message;
  }
  if (cause instanceof Error) {
    if (cause.message === PUSH_DENIED) {
      return 'لم يتم منح إذن الإشعارات. يمكنك السماح بها من إعدادات الموقع في المتصفح ثم المحاولة مرة أخرى.';
    }
    if (cause.message === PUSH_UNSUPPORTED) {
      return 'هذا المتصفح لا يدعم إشعارات الويب.';
    }
  }
  return 'تعذر تغيير إعداد الإشعارات. يرجى المحاولة مرة أخرى.';
}

/**
 * Enables new-order web-push notifications on this phone/browser. Each admin
 * does this once per device; the server then notifies every subscribed device.
 */
export default function PushToggle() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    pushState()
      .then((value) => {
        if (!cancelled) setState(value);
      })
      .catch(() => {
        if (!cancelled) setState('unsupported');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function toggle() {
    if (busy || state === null) {
      return;
    }

    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      if (state === 'subscribed') {
        await disablePush();
        setState(await pushState());
        setMessage('تم إيقاف إشعارات الطلبات على هذا الجهاز.');
      } else {
        await enablePush();
        setState('subscribed');
        setMessage('تم تفعيل إشعارات الطلبات على هذا الجهاز.');
      }
    } catch (cause) {
      setError(actionError(cause));
      // A refused permission cannot be retried from the page; reflect it now.
      setState(await pushState().catch((): PushState => 'unsupported'));
    } finally {
      setBusy(false);
    }
  }

  if (state === null) {
    return null;
  }

  if (state === 'unsupported') {
    return (
      <p className="admin-muted">
        إشعارات الطلبات غير مدعومة في هذا المتصفح. افتح لوحة التحكم من Chrome على أندرويد
        لتفعيلها.
      </p>
    );
  }

  return (
    <div className="push-toggle">
      <div className="push-toggle__text">
        <p className="push-toggle__title">إشعارات الطلبات الجديدة</p>
        <p className="admin-muted">
          {state === 'subscribed'
            ? 'مفعّلة على هذا الجهاز. سيصلك إشعار بكل طلب جديد.'
            : state === 'denied'
              ? 'الإشعارات مرفوضة لهذا الموقع من إعدادات المتصفح.'
              : 'فعّلها لتصلك إشعارات الطلبات على هذا الجهاز.'}
        </p>
      </div>

      {state === 'denied' ? (
        <p className="admin-muted">اسمح بالإشعارات من إعدادات الموقع في المتصفح ثم أعد تحميل الصفحة.</p>
      ) : (
        <button
          type="button"
          className={state === 'subscribed' ? 'btn btn--outline' : 'btn btn--primary'}
          onClick={toggle}
          disabled={busy}
        >
          {busy
            ? 'جارٍ الحفظ…'
            : state === 'subscribed'
              ? 'إيقاف الإشعارات'
              : 'تفعيل الإشعارات'}
        </button>
      )}

      {message && (
        <p className="admin-success" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
