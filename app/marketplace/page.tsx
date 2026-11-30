import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MarketplaceStore } from '@/components/marketplace/marketplace-store';

export const dynamic = 'force-dynamic';

export default function MarketplacePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
        <MarketplaceStore
          eyebrow="School shop"
          title="Marketplace"
          description="Uniforms, textbooks and stationery sold by the school. Place an order and collect it from the school office."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
