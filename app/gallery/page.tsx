import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { GalleryPublic } from '@/components/gallery/gallery-public';
import { PageHero } from '@/components/public/page-hero';

export default function GalleryPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Student life"
          title="School Gallery"
          subtitle="Explore moments of learning, growth and achievement at Habsan Achievers Academy."
          breadcrumb={[{ href: '/', label: 'Home' }, { label: 'Gallery' }]}
          image="/school-cultural-day-celebration-nigeria.jpg"
        />

        <section className="py-12 md:py-16">
          <div className="container">
            <GalleryPublic />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
