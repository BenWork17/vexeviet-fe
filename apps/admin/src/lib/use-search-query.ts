'use client';

import { useEffect } from 'react';

export const ADMIN_COMMAND_NAV_EVENT = 'vexeviet:admin-command-nav';

export function notifyCommandNavigation(href: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ADMIN_COMMAND_NAV_EVENT, { detail: { href } }));
}

/**
 * Syncs the `?q=` URL parameter into a page's search state on mount, browser
 * history navigation, and same-route jumps triggered from the `Ctrl+K` CommandBar.
 */
export function useSyncUrlQuery(onApply: (q: string) => void): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const applyFromSearch = (search: string) => {
      const q = new URLSearchParams(search).get('q');
      if (q && q.trim()) {
        onApply(q.trim().slice(0, 100));
      }
    };

    applyFromSearch(window.location.search);

    const onPopState = () => applyFromSearch(window.location.search);
    const onCommandNav = (event: Event) => {
      const custom = event as CustomEvent<{ href?: string }>;
      const href = custom.detail?.href;
      if (!href) return;
      try {
        const parsed = new URL(href, window.location.origin);
        if (parsed.pathname === window.location.pathname) {
          applyFromSearch(parsed.search);
        }
      } catch {
        // ignore malformed href
      }
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener(ADMIN_COMMAND_NAV_EVENT, onCommandNav);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener(ADMIN_COMMAND_NAV_EVENT, onCommandNav);
    };
  }, [onApply]);
}
