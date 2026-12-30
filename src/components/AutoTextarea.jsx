import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * Lightweight auto-sizing textarea so long text wraps cleanly without
 * vertical clipping or cramped internal scrollbars on desktop or mobile.
 */
export default function AutoTextarea({
  value,
  onChange,
  onKeyDown,
  rows = 1,
  singleLine = false,
  className = '',
  ...props
}) {
  const ref = useRef(null);

  const syncHeight = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useLayoutEffect(() => {
    syncHeight();
  }, [value, syncHeight]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;

    let lastWidth = el.clientWidth;
    const observer = new ResizeObserver((entries) => {
      const nextWidth = entries[0]?.contentRect?.width ?? el.clientWidth;
      if (nextWidth !== lastWidth) {
        lastWidth = nextWidth;
        syncHeight();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [syncHeight]);

  function handleKeyDown(event) {
    if (singleLine && event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
    onKeyDown?.(event);
  }

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      onChange={onChange}
      onKeyDown={handleKeyDown}
      className={`overflow-hidden resize-none ${className}`}
      {...props}
    />
  );
}
