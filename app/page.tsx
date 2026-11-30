import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { HeroSection } from "@/components/home/hero-section"
import { ValuesStrip } from "@/components/home/values-strip"
import { AboutIntroSection } from "@/components/home/about-intro-section"
import { DivisionsSection } from "@/components/home/divisions-section"
import { WhyChooseSection } from "@/components/home/why-choose-section"
import { StatsSection } from "@/components/home/stats-section"
import { PrincipalMessageSection } from "@/components/home/principal-message-section"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { LatestNewsSection } from "@/components/home/latest-news-section"
import { CTASection } from "@/components/home/cta-section"

export const dynamic = "force-dynamic"

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <ValuesStrip />
        <AboutIntroSection />
        <DivisionsSection />
        <WhyChooseSection />
        <StatsSection />
        <PrincipalMessageSection />
        <TestimonialsSection />
        <LatestNewsSection />
        <CTASection />
      </main>
      <SiteFooter />
    </div>
  )
}
