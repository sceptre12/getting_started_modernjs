import { useEffect, useRef, useState } from 'react';

// An object URL for a post's Blob. The key (not the Blob identity, which is
// new on every live read) decides when the URL is replaced.
export function useFileUrl(
  data: Blob | undefined,
  key: string,
): string | undefined {
  const [url, setUrl] = useState<string | undefined>(undefined);
  const dataRef = useRef(data);
  dataRef.current = data;
  const hasData = data !== undefined;

  useEffect(() => {
    const blob = dataRef.current;
    if (!hasData || !blob || typeof URL.createObjectURL !== 'function') {
      setUrl(undefined);
      return undefined;
    }
    const created = URL.createObjectURL(blob);
    setUrl(created);
    return () => {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(created);
      }
    };
  }, [key, hasData]);

  return url;
}
