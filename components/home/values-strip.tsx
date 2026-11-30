import { GraduationCap, ShieldCheck, BookOpen, Trophy } from "lucide-react"

const values = [
  { icon: GraduationCap, label: "Excellence" },
  { icon: ShieldCheck, label: "Discipline" },
  { icon: BookOpen, label: "Knowledge" },
  { icon: Trophy, label: "Character" },
]

export function ValuesStrip() {
  return (
    <section aria-label="Our core values" className="relative z-10 bg-forest text-white">
      <div className="mx-auto max-w-7xl px-2 py-6 sm:px-6 md:py-7">
        <ul className="grid grid-cols-2 divide-white/10 md:grid-cols-4 md:divide-x">
          {values.map((value) => (
            <li key={value.label} className="flex items-center justify-center gap-3 px-2 py-3 md:py-1">
              <value.icon className="h-7 w-7 shrink-0 text-gold" strokeWidth={1.6} aria-hidden="true" />
              <span className="font-heading text-[15px] font-medium tracking-wide md:text-lg">{value.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
