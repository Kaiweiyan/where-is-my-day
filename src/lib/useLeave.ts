import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';

/**
 * Leave the current screen: go back in history when we got here from inside the app,
 * otherwise (opened directly, e.g. after a reload) replace with `fallback`.
 */
export function useLeave() {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(
    (fallback: string) => {
      if (location.key !== 'default') navigate(-1);
      else navigate(fallback, { replace: true });
    },
    [navigate, location.key],
  );
}
