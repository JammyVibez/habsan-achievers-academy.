import { Star } from 'lucide-react';

const testimonials = [
  {
    name: 'Mrs. Aisha Mohammed',
    role: 'Parent',
    content:
      'HABSAN ACHIEVERS ACADEMY has been a blessing to our family. My children have grown academically and morally. The teachers are dedicated and caring.',
    rating: 5,
  },
  {
    name: 'Mr. Chukwudi Okafor',
    role: 'Parent',
    content:
      'The quality of education here is exceptional. My daughter improved significantly in her studies and gained confidence. I highly recommend this school.',
    rating: 5,
  },
  {
    name: 'Mrs. Fatima Bello',
    role: 'Parent',
    content:
      "A wonderful school with excellent facilities and a safe environment. The staff truly care about each child's development and success.",
    rating: 5,
  },
];

export function TestimonialsSection() {
  return (
    <section className="bg-cream py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <p className="eyebrow eyebrow-rule">The Habsan community</p>
          <h2 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
            What parents say about us
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <figure
              key={testimonial.name}
              className="flex h-full flex-col border border-forest/10 bg-white p-6 md:p-7"
            >
              <div className="mb-4 flex gap-1" aria-label={`${testimonial.rating} out of 5 stars`}>
                {Array.from({ length: testimonial.rating }).map((_, index) => (
                  <Star key={index} className="h-4 w-4 fill-gold text-gold" aria-hidden="true" />
                ))}
              </div>
              <blockquote className="flex-1 text-[15px] leading-relaxed text-forest/75">
                &ldquo;{testimonial.content}&rdquo;
              </blockquote>
              <figcaption className="mt-6 border-t border-forest/10 pt-4">
                <p className="font-heading text-base font-semibold text-forest">{testimonial.name}</p>
                <p className="text-xs uppercase tracking-[0.14em] text-forest/45">{testimonial.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
