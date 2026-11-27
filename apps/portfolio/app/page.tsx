import { PortfolioView } from '@/components/layout/PortfolioView';
import { getPortfolio } from '@/lib/db';

export default async function Portfolio() {
  const portfolio = await getPortfolio();
  return <PortfolioView initial={portfolio} initialRenderedAt={new Date().toISOString()} />;
}
