'use client';

import { useEffect } from 'react';

export const RevealObserver = () => {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (entry.target instanceof HTMLElement) entry.target.dataset.visible = '';
          observer.unobserve(entry.target);
        }),
      { threshold: 0.08, rootMargin: '0px 0px -60px 0px' },
    );
    document.querySelectorAll('[data-reveal]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return null;
};
