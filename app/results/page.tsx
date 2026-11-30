import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { AdvancedResultChecker } from "@/components/results/advanced-result-checker"
import { PageHero } from "@/components/public/page-hero"

export default function ResultsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 bg-cream">
        <PageHero
          eyebrow="Results portal"
          title="Check Your Results"
          subtitle="Enter your admission number and result PIN to view your end-of-term result, class statistics and a printable report card."
          breadcrumb={[{ href: '/', label: 'Home' }, { label: 'Results' }]}
        />
        <div className="container max-w-5xl py-10 sm:py-12">
          <AdvancedResultChecker />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
