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
        <ul className="grid grid-cols-4 divide-x divide-white/10">
          {values.map((value) => (
            <li
              key={value.label}
              className="flex flex-col items-center justify-center gap-1.5 px-1 py-2 text-center md:flex-row md:gap-3 md:py-1"
            >
              <value.icon
                className="h-6 w-6 shrink-0 text-gold md:h-7 md:w-7"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <span className="font-heading text-[12px] font-medium tracking-wide md:text-lg">{value.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
