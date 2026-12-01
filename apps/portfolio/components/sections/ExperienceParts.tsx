import { highlightFigures } from '@/lib/experience';

export const NowBadge = () => (
  <span className="rounded-full bg-brand/[0.12] px-[9px] py-[3px] font-mono text-xs font-medium tracking-[0.04em] text-brand">
    now
  </span>
);

export const HighlightedText = ({ text }: { text: string }) => (
  <>
    {highlightFigures(text).map((segment, index) =>
      segment.strong ? (
        <strong key={index} className="font-semibold text-ink">
          {segment.text}
        </strong>
      ) : (
        <span key={index}>{segment.text}</span>
      ),
    )}
  </>
);
