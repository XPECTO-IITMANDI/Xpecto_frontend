import { useEffect } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Reopens the registration form after signing in. The login redirect returns to a URL with
 * `?register=<id>`; once `ready`, the parameter is removed and `open(id)` is called.
 */
export default function useResumeRegistration(ready, open) {
  const [params, setParams] = useSearchParams();
  const id = params.get('register');
  useEffect(() => {
    if (!id || !ready) return;
    setParams({}, { replace: true });
    open(id);
  }, [id, ready]); // eslint-disable-line react-hooks/exhaustive-deps
}
