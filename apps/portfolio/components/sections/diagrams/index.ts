import type { JSX } from 'react';
import { Bookify, bookifyAriaLabel } from './Bookify';
import { Codeswot, codeswotAriaLabel } from './Codeswot';
import { ZenDial, zenDialAriaLabel } from './ZenDial';
import { Zapbook, zapbookAriaLabel } from './Zapbook';

export const DIAGRAMS: Record<string, { Component: () => JSX.Element; ariaLabel: string }> = {
  bookify: { Component: Bookify, ariaLabel: bookifyAriaLabel },
  codeswot: { Component: Codeswot, ariaLabel: codeswotAriaLabel },
  zendial: { Component: ZenDial, ariaLabel: zenDialAriaLabel },
  zapbook: { Component: Zapbook, ariaLabel: zapbookAriaLabel },
};
