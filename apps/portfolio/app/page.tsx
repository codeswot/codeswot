import { PortfolioView } from '@/components/layout/PortfolioView';
import { getPortfolio } from '@/lib/db';
import { emptyPortfolio } from '@/lib/portfolio';
import { buildStructuredData, serializeJsonLd } from '@/lib/seo';

export default async function Portfolio() {
  const portfolio = await getPortfolio().catch((error: unknown) => {
    if (process.env.NODE_ENV !== 'development') throw error;
    // eslint-disable-next-line no-console
    console.error('[portfolio] backend unreachable, rendering defaults:', error);
    return emptyPortfolio();
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildStructuredData(portfolio)) }}
      />
      <PortfolioView initial={portfolio} initialRenderedAt={new Date().toISOString()} />
    </>
  );
}
