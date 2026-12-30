import { Quote } from 'lucide-react';
import { useCopy } from '../hooks/useCopy';

// Only include quotes approved for publication with a link to their public source.
const reviews: ReadonlyArray<{quote: string; author: string; url: `https://${string}`}> = [];

export function Reviews() {
  const t = useCopy();
  if (!reviews.length) return null;
  return <section className="py-10" aria-labelledby="reviews-title">
    <h2 id="reviews-title" className="font-headline text-headline-lg">{t('What clients say')}</h2>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {reviews.map(review => <figure key={review.url} className="rounded-xl bg-pure-white p-6 border border-border-subtle">
        <Quote className="text-mint-deep" aria-hidden/>
        <blockquote className="my-4">{review.quote}</blockquote>
        <figcaption>{review.author} · <a className="text-mint-deep underline" href={review.url} target="_blank" rel="noopener noreferrer">{t('Read original review')}</a></figcaption>
      </figure>)}
    </div>
  </section>;
}
