'use client';

import { useEffect } from 'react';

const SELECTOR = '[data-reveal]:not([data-visible])';

// Reveals [data-reveal] sections as they scroll into view. Also watches the DOM so sections that
// mount or re-mount later (client-side data refresh, dev hot reload) still get revealed instead of
// staying at opacity 0.
export const RevealObserver = () => {
  useEffect(() => {
    const intersection = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (entry.target instanceof HTMLElement) entry.target.dataset.visible = '';
          intersection.unobserve(entry.target);
        }),
      { threshold: 0.08, rootMargin: '0px 0px -60px 0px' },
    );
    const observeAll = () =>
      document.querySelectorAll(SELECTOR).forEach((section) => intersection.observe(section));

    observeAll();
    const mutations = new MutationObserver(observeAll);
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      intersection.disconnect();
    };
  }, []);

  return null;
};
