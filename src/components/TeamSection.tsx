import { useRef } from 'react';
import type { TeamMember } from '../data/consultancy';
import { useInViewOnce } from '../hooks/useMotion';
import {
  AnimatedCounter,
  AnimatedHeading,
  AnimatedParagraph,
  AnimatedScriptText,
  AnimatedSectionLabel,
  LineStretch,
  MaskedLine,
} from './Motion';

interface TeamSectionProps {
  members: TeamMember[];
}

const EASE_OUT_CUBIC_BEZIER = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function TeamSection({ members }: TeamSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const entered = useInViewOnce(sectionRef, 0.18);

  if (members.length === 0) return null;

  return (
    <section
      id="team"
      ref={sectionRef}
      aria-labelledby="team-heading"
      className="bg-off-white py-16 md:py-24 px-5 md:px-8 border-y border-border-subtle mb-10 md:mb-14"
    >
      <div className="max-w-7xl mx-auto">
        {/* Cinematic Editorial Experience Block */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-12 md:pb-14 border-b border-border-subtle">
          {/* Left: Eyebrow, 15+ Counter & Cormorant Garamond Headline */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Uppercase section label */}
            <AnimatedSectionLabel active={entered} delayMs={40} durationMs={480}>
              <span className="inline-block font-body font-medium text-label-sm uppercase tracking-[0.16em] text-mint-deep">
                BUILT ON EXPERIENCE. DEFINED BY TRUST.
              </span>
            </AnimatedSectionLabel>

            {/* 2 & 3. Animated 0->15+ Counter + Masked Headline */}
            <h2 className="font-headline font-medium text-headline-lg text-charcoal flex flex-wrap items-baseline gap-x-3.5 gap-y-2">
              <span className="inline-flex items-baseline bg-charcoal text-mint-primary px-4 py-1.5 rounded-md font-headline font-medium text-experience-counter leading-none">
                <AnimatedCounter
                  target={15}
                  suffix="+"
                  active={entered}
                  delayMs={120}
                  durationMs={1800}
                />
              </span>

              <span className="inline-block">
                <MaskedLine active={entered} delayMs={260} durationMs={820}>
                  Years of Financial Expertise.
                </MaskedLine>
              </span>
            </h2>

            {/* 7. Thin mint green decorative line stretching left to right */}
            <div className="pt-2 max-w-md" aria-hidden="true">
              <LineStretch
                active={entered}
                delayMs={900}
                durationMs={900}
                className="h-[2px] w-full bg-mint-primary"
              />
            </div>
          </div>

          {/* Right: Masked Two-Line Editorial Subhead + Great Vibes Signature + Paragraph */}
          <div className="lg:col-span-5 space-y-4">
            <h3 className="font-headline font-medium text-headline-md text-charcoal">
              <AnimatedHeading
                lines={['A Legacy of Knowledge.', 'A Vision for Your']}
                active={entered}
                baseDelayMs={420}
                staggerMs={140}
                durationMs={800}
              />
              <AnimatedScriptText
                active={entered}
                delayMs={740}
                durationMs={1150}
                className="text-section-script text-script-green inline-block"
              >
                Prosperity.
              </AnimatedScriptText>
            </h3>

            {/* 6. Supporting paragraph fade-in */}
            <AnimatedParagraph
              active={entered}
              delayMs={880}
              durationMs={600}
              className="font-body text-body-md text-text-secondary"
            >
              Established in 2018, SA Services is built upon over 15 years of professional industry
              experience, bringing together financial knowledge, trusted guidance and comprehensive
              solutions to support lasting financial success.
            </AnimatedParagraph>
          </div>
        </div>

        {/* Section 07: Our Team Editorial Heading */}
        <div className="pt-12 md:pt-14 mb-8 md:mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <AnimatedSectionLabel active={entered} delayMs={620} durationMs={480}>
              <span className="inline-block font-body font-medium text-label-sm uppercase tracking-[0.16em] text-mint-deep">
                OUR PEOPLE
              </span>
            </AnimatedSectionLabel>
            <h2
              id="team-heading"
              className="font-headline font-medium text-headline-lg text-charcoal"
            >
              <AnimatedHeading
                lines={['The Expertise Behind', 'Your Financial']}
                active={entered}
                baseDelayMs={700}
                staggerMs={130}
                durationMs={800}
              />
              <AnimatedScriptText
                active={entered}
                delayMs={960}
                durationMs={1150}
                className="text-section-script text-script-green inline-block"
              >
                Success.
              </AnimatedScriptText>
            </h2>
          </div>
          <AnimatedParagraph
            active={entered}
            delayMs={900}
            durationMs={600}
            className="font-body text-body-sm md:text-body-md text-text-secondary max-w-md"
          >
            Meet the people behind our commitment to transparent, personalised financial solutions.
          </AnimatedParagraph>
        </div>

        {/* Team Members Grid (4 across desktop, 2x2 tablet/mobile) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 md:gap-8">
          {members.map((member, index) => (
            <article
              key={member.number}
              style={{
                transitionDuration: '600ms',
                transitionDelay: entered ? `${950 + index * 150}ms` : '0ms',
                transitionTimingFunction: EASE_OUT_CUBIC_BEZIER,
              }}
              className={`group transition-all ${
                entered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              <div
                style={{
                  transitionDuration: '750ms',
                  transitionDelay: entered ? `${950 + index * 150}ms` : '0ms',
                  transitionTimingFunction: EASE_OUT_CUBIC_BEZIER,
                  clipPath: entered
                    ? 'inset(0% 0% 0% 0% round 6px)'
                    : 'inset(0% 0% 14% 0% round 6px)',
                  transform: entered ? 'scale(1)' : 'scale(1.04)',
                }}
                className="aspect-[4/5] w-full overflow-hidden rounded-sm border border-border-subtle bg-pure-white transition-all"
              >
                {member.photoUrl ? (
                  <img
                    src={member.photoUrl}
                    alt={member.photoAlt}
                    loading="lazy"
                    className="w-full h-full object-cover object-top grayscale contrast-105 group-hover:grayscale-0 group-hover:scale-[1.04] transition-all duration-500 ease-out block"
                  />
                ) : (
                  <div
                    role="img"
                    aria-label={member.photoAlt}
                    className="w-full h-full bg-gradient-to-b from-[#EFEFEF] to-[#E2E2E2] flex flex-col items-center justify-end p-5 group-hover:from-[#E5F8EE] group-hover:to-[#D4F3E2] group-hover:scale-[1.04] transition-all duration-500 ease-out"
                  >
                    <svg
                      viewBox="0 0 160 190"
                      className="w-3/4 h-auto text-charcoal/25 group-hover:text-mint-deep/50 transition-colors duration-500"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <circle cx="80" cy="58" r="30" />
                      <path d="M24 176c0-32 25-56 56-56s56 24 56 56v14H24v-14z" />
                    </svg>
                  </div>
                )}
              </div>

              <div className="pt-4 space-y-1">
                <h3 className="font-headline font-medium text-team-name text-charcoal">
                  <span className="font-body text-label-md text-text-secondary font-medium mr-1.5 tabular-nums">
                    {member.number} —
                  </span>
                  <span>{member.name}</span>
                </h3>

                <div aria-hidden="true" className="pt-1.5">
                  <span className="block h-[2px] w-10 bg-mint-primary transition-all duration-300 group-hover:w-16" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
