import { useEffect } from 'react';

/**
 * Injects a route-scoped <style data-print-page="true"> element into document.head
 * (for dynamic @page rules like A4 landscape vs portrait) and removes it on unmount.
 */
export function usePrintPageStyle(css: string) {
  useEffect(() => {
    const selector = 'style[data-print-page="true"]';
    let styleEl = document.head.querySelector<HTMLStyleElement>(selector);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.setAttribute('data-print-page', 'true');
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = css;

    return () => {
      if (styleEl && styleEl.parentNode) {
        styleEl.parentNode.removeChild(styleEl);
      }
    };
  }, [css]);
}
