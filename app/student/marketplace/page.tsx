import { MarketplaceStore } from '@/components/marketplace/marketplace-store';

export const dynamic = 'force-dynamic';

export default function StudentMarketplacePage() {
  return (
    <MarketplaceStore
      eyebrow="Student portal"
      title="School shop"
      description="Order books, uniforms and stationery. The school office confirms payment when you collect."
    />
  );
}
