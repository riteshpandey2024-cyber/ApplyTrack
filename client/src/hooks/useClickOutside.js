import { useEffect } from 'react';

// Calls `onOutside` on a click outside `ref`, or when Escape is pressed, while `active` is true.
export const useClickOutside = (ref, onOutside, active) => {
  useEffect(() => {
    if (!active) return undefined;

    const handlePointerDown = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onOutside();
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onOutside();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [ref, onOutside, active]);
};
