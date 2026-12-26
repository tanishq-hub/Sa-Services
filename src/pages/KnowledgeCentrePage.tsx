import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Calculator } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { KNOWLEDGE_ARTICLES, type KnowledgeArticle } from '../data/consultancy';

const CATEGORIES = [
  'All',
  'Personal Finance',
  'Home Loans',
  'Business Finance',
  'Credit Score Awareness',
  'Investment Education',
  'Taxation',
  'Financial Planning',
] as const;

export function KnowledgeCentrePage() {
  const { slug } = useParams<{ slug?: string }>();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [articles, setArticles] = useState<KnowledgeArticle[]>(KNOWLEDGE_ARTICLES);

  useEffect(() => {
    let active = true;
    fetch('/api/articles')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.articles) || data.articles.length === 0) {
          return;
        }
        setArticles(data.articles);
      })
      .catch(() => {
        // Fallback silently to bundled editorial articles when API is offline
      });
    return () => {
      active = false;
    };
  }, []);

  if (slug) {
    const article = articles.find((a) => a.slug === slug) ?? articles[0];
    const related = articles.filter((a) => article.relatedSlugs.includes(a.slug));

    return (
      <PageShell
        title={article.title}
        description={article.summary}
        eyebrow={`${article.category} · ${article.readTime}`}
        heading={article.title}
        subtitle={`Published ${article.publishedAt} · Reviewed Financial Information`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <article className="lg:col-span-8 bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-10 space-y-6">
            <Link
              to="/knowledge"
              className="inline-flex items-center gap-1.5 font-body text-label-md text-mint-deep hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Knowledge Articles</span>
            </Link>

            <p className="font-body text-body-lg text-charcoal">{article.summary}</p>

            {article.sections.map((sec) => (
              <section key={sec.heading} className="space-y-2 pt-2 border-t border-border-subtle">
                <h2 className="font-headline text-headline-md text-charcoal">{sec.heading}</h2>
                <p className="font-body text-body-md text-text-secondary">{sec.body}</p>
              </section>
            ))}

            <div className="bg-off-white border border-border-subtle rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-headline text-title-md text-charcoal">
                  Want personalised guidance on this topic?
                </p>
                <p className="font-body text-body-sm text-text-secondary">
                  Educational content is for financial awareness only. Consult an advisor for
                  transaction-specific structuring.
                </p>
              </div>
              <Link
                to="/#contact"
                className="rounded-full bg-charcoal text-pure-white px-5 py-2.5 font-body text-label-md"
              >
                Speak to a Consultant
              </Link>
            </div>
          </article>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-charcoal text-pure-white rounded-2xl p-6 space-y-3">
              <span className="font-headline text-label-md text-mint-primary uppercase tracking-wider">
                Recommended Tool
              </span>
              <p className="font-body text-body-sm text-pure-white/80">
                Run your own numbers with our interactive financial calculator.
              </p>
              <Link
                to={article.calculatorRoute}
                className="w-full rounded-full bg-mint-primary text-charcoal px-5 py-2.5 font-body text-label-md font-medium inline-flex items-center justify-center gap-2"
              >
                <Calculator className="w-4 h-4" />
                <span>{article.calculatorLabel}</span>
              </Link>
            </div>

            {related.length > 0 && (
              <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 space-y-3">
                <h3 className="font-headline text-title-md text-charcoal">Related Articles</h3>
                <div className="divide-y divide-border-subtle">
                  {related.map((item) => (
                    <Link
                      key={item.slug}
                      to={`/knowledge/${item.slug}`}
                      className="block py-3 first:pt-0 last:pb-0 group"
                    >
                      <span className="font-body text-label-sm text-mint-deep">{item.category}</span>
                      <p className="font-headline text-body-md text-charcoal group-hover:text-mint-deep">
                        {item.title}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </PageShell>
    );
  }

  const filtered =
    selectedCategory === 'All'
      ? articles
      : articles.filter((a) => a.category === selectedCategory);

  return (
    <PageShell
      title="Financial Knowledge Centre"
      description="Editorial educational guides across personal finance, home loans, business finance, credit score awareness, investing, taxation, and financial planning."
      eyebrow="Editorial Financial Guides"
      heading="Financial Knowledge Centre"
      subtitle="Clear, practical guides written to help individuals and businesses make informed financial decisions."
    >
      <div className="flex flex-wrap gap-2 mb-8">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-full font-body text-label-md transition-colors cursor-pointer ${
              selectedCategory === category
                ? 'bg-charcoal text-pure-white'
                : 'bg-pure-white border border-border-subtle text-charcoal hover:border-mint-deep'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div key={selectedCategory} className="sa-page-enter bg-pure-white border border-border-subtle rounded-2xl divide-y divide-border-subtle">
        {filtered.map((article, idx) => (
          <div
            key={article.slug}
            style={{ animationDelay: `${idx * 60}ms` }}
            className="sa-step-enter group p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 transition-colors duration-200 hover:bg-off-white/50"
          >
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2.5 font-body text-label-sm">
                <span className="rounded-full bg-mint-light text-mint-deep px-3 py-0.5 font-medium">
                  {article.category}
                </span>
                <span className="text-text-secondary">{article.publishedAt}</span>
                <span className="text-text-secondary">· {article.readTime}</span>
              </div>
              <h2 className="font-headline text-headline-md-mobile md:text-headline-md text-charcoal">
                <Link to={`/knowledge/${article.slug}`} className="hover:text-mint-deep">
                  {article.title}
                </Link>
              </h2>
              <p className="font-body text-body-sm text-text-secondary">{article.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to={article.calculatorRoute}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle hover:border-charcoal px-4 py-2 font-body text-label-md text-charcoal"
              >
                <Calculator className="w-3.5 h-3.5 text-mint-deep" />
                <span>{article.calculatorLabel}</span>
              </Link>
              <Link
                to={`/knowledge/${article.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-charcoal text-pure-white px-5 py-2 font-body text-label-md transition-all duration-200 active:scale-[0.98]"
              >
                <BookOpen className="w-3.5 h-3.5 text-mint-primary" />
                <span>Read Guide</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 sa-ease group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </PageShell>
  );
}
