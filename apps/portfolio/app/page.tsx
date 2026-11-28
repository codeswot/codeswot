import { PortfolioView } from '@/components/layout/PortfolioView';
import { getPortfolio } from '@/lib/db';
import { buildStructuredData, serializeJsonLd } from '@/lib/seo';

export default async function Portfolio() {
  const portfolio = await getPortfolio();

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
