import { useEffect, useRef, useState } from 'react';

// Checks if the text in incident details is clamped
const useIsClamped = <T extends HTMLElement>(text: string, isExpanded: boolean) => {
  const ref = useRef<T>(null);
  const [isClamped, setIsClamped] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || isExpanded) return;

    const measure = () => setIsClamped(element.scrollHeight > element.clientHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, isExpanded]);

  return { ref, isClamped };
};

export default useIsClamped;
