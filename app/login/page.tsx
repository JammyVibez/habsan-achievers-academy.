import { LoginForm } from "@/components/auth/login-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { getCurrentUser } from "@/lib/current-user"
import { redirect } from "next/navigation"
import { SchoolLogo } from "@/components/brand/school-logo"
import { ArrowLeft, ShieldCheck } from "lucide-react"

export default async function LoginPage() {
  const user = await getCurrentUser()
  if (user) {
    if (user.role === 'student' && user.passwordMustChange) {
      redirect('/student/onboarding')
    }
    redirect(`/${user.role}`)
  }

  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1.05fr_1fr]">
      {/* Institutional panel */}
      <div className="relative hidden overflow-hidden bg-forest-deep px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/nigerian-students-in-classroom-learning.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/85 to-forest-deep/60" />

        <div className="relative">
          <span className="inline-flex rounded-sm bg-white/95 p-1.5">
            <SchoolLogo size={44} priority />
          </span>
        </div>

        <div className="relative max-w-md">
          <p className="border-l-2 border-gold pl-3 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-soft">
            Knowledge &middot; Discipline &middot; Excellence
          </p>
          <h1 className="mt-5 font-heading text-[38px] font-semibold leading-[1.1] tracking-tight text-white">
            Shaping minds.
            <br />
            Building futures.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/65">
            One portal for administrators, teachers and students of Habsan Achievers Academy — records, results,
            attendance and school communication in one secure place.
          </p>
        </div>

        <p className="relative text-[11px] uppercase tracking-[0.18em] text-white/35">
          Habsan Achievers Academy &middot; Gajiri
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/" className="inline-flex rounded-sm bg-white p-1.5 ring-1 ring-forest/10">
              <SchoolLogo size={48} priority showWordmark />
            </Link>
          </div>

          <Card className="border-forest/10">
            <CardHeader className="gap-1.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Portal access</p>
              <CardTitle className="font-heading text-2xl text-forest">Welcome back</CardTitle>
              <CardDescription>Sign in with your school email or admission number.</CardDescription>
            </CardHeader>
            <CardContent>
              <LoginForm />
            </CardContent>
          </Card>

          <p className="mt-5 flex items-start gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest/60" aria-hidden="true" />
            Access is restricted to registered members of the school community. Contact the school office if you cannot
            sign in.
          </p>

          <div className="mt-6 border-t border-forest/10 pt-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-forest/70 transition-colors hover:text-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to website
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
