import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Logo } from '@/components/core/Logo'
import { Button } from '@/components/ui/button'
import {
  CloudCheckIcon,
  CodeIcon,
  FileDownloadIcon,
  StarIcon,
  type AppIcon
} from '@/components/ui/icons'
import { formatStarCount, GITHUB_REPO_URL } from '@/lib/github'
import { cn } from '@/lib/utils'
import { LazyComponentsDemo } from './LazyComponentsDemo'
import { LandingNav } from './LandingNav'
import { atsExtractedText, designs } from './landingData'
import styles from './landing.module.css'
import { StartActions } from './StartActions'
import { ThemedImage } from './ThemedImage'

const gutter = 'px-[max(1.25rem,4.4vw)]'
const wrap = cn('mx-auto max-w-[97.5rem]', gutter)
const band = 'py-[clamp(4.5rem,9vw,9.375rem)]'
const card =
  'flex min-w-0 flex-col overflow-hidden rounded-[clamp(1.5rem,2.4vw,2.25rem)] bg-app-surface'
const cardGap = 'gap-[clamp(0.75rem,1.4vw,1.375rem)]'
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring'
const plainLink = cn(
  'rounded-app-small text-slate-400 transition-colors hover:text-white',
  focusRing
)

export function LandingPage({ githubStars }: { githubStars: number | null }) {
  return (
    <div className="overflow-x-clip bg-app-background text-base text-white">
      <div className={styles.hero}>
        <LandingHeader githubStars={githubStars} />
        <Hero />
      </div>
      <main>
        <HowItWorks />
        <AiEditing />
        <Components />
        <HiringFilters />
        <Designs />
        <OrderAndLibrary />
        <Facts />
        <section className={cn(wrap, 'pb-[clamp(4.5rem,9vw,9.375rem)]')}>
          <h2 className="mb-[1.875rem] max-w-[11em] text-[clamp(2.5rem,5.7vw,5.5rem)] font-semibold leading-[1.04] tracking-[-0.035em] [text-wrap:balance]">
            Ready to make yours? It&apos;s free.
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <StartActions />
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  )
}

function LandingHeader({ githubStars }: { githubStars: number | null }) {
  return (
    <header className={cn(wrap, 'relative z-10')}>
      <nav
        aria-label="Main"
        className="flex h-16 items-center gap-2 text-sm font-medium sm:gap-4 md:h-[4.5rem] lg:gap-[1.625rem]"
      >
        <Link
          href="/"
          aria-label="Paper Crane home"
          className={cn('mr-auto rounded-app-small', focusRing)}
        >
          <Logo scale={0.875} className="max-sm:!text-lg" />
        </Link>
        <LandingNav className={cn(plainLink, 'hidden lg:inline')} />
        <GithubBadge stars={githubStars} />
        <Link href="/login" className={cn(plainLink, 'hidden sm:inline')}>
          Sign in
        </Link>
        <StartActions compact />
      </nav>
    </header>
  )
}

function GithubBadge({ stars }: { stars: number | null }) {
  const starLabel =
    stars === null ? '' : `, ${stars} ${stars === 1 ? 'star' : 'stars'}`

  return (
    <Button asChild variant="secondary">
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noreferrer"
        aria-label={`Paper Crane on GitHub${starLabel}`}
      >
        <GithubMark />
        {stars !== null && (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <StarIcon className="!size-[0.8125rem]" />
            {formatStarCount(stars)}
          </span>
        )}
      </a>
    </Button>
  )
}

function GithubMark() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}

function Hero() {
  return (
    <section>
      <div
        className={cn(wrap, 'relative z-[2] pt-[clamp(1.5rem,2.9vw,3.25rem)]')}
      >
        <h1 className="max-w-[12.6em] text-[clamp(2.625rem,5.7vw,5.5rem)] font-semibold leading-[1.04] tracking-[-0.035em] [text-wrap:balance]">
          Beautiful resumes that get past the hiring filters.
        </h1>
        <Lead className="mb-[1.125rem] mt-[1.375rem] md:mb-6">
          Fill in your details or let AI help you write them. Pick a design and
          download a polished PDF.
        </Lead>
        <div className="flex flex-wrap gap-2.5">
          <StartActions />
        </div>
      </div>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.plane}>
          <ThemedImage
            name="screen"
            alt=""
            width={4320}
            height={2700}
            sizes="(max-width: 767px) 215vw, 130vw"
            priority
          />
          <ThemedImage
            name="screen-blur"
            alt=""
            width={960}
            height={600}
            sizes="960px"
            priority
            className={styles.far}
          />
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section id="how-it-works" className={cn(wrap, band)}>
      <SectionHead title="How it works" />
      <ol className={cn('grid md:grid-cols-3', cardGap)}>
        <Step
          title="1. Fill in your details"
          text="Add your work history, education, skills, and more. Your resume updates on screen while you type."
        >
          <ThemedImage
            name="form"
            alt="A job in the Paper Crane form"
            width={1320}
            height={1000}
            sizes="(max-width: 767px) 100vw, 33vw"
            className="w-full"
          />
        </Step>
        <Step
          title="2. Improve it with AI"
          text="Ask AI to write, shorten, or tailor any part of it. You can skip this step."
        >
          <p className="mb-3.5 ml-auto mr-[7%] mt-[clamp(1.125rem,1.8vw,1.75rem)] w-fit max-w-[86%] rounded-[1.25rem] bg-white px-4 py-[0.6875rem] text-[0.9375rem] text-app-background">
            Shorten my dashboard bullet.
          </p>
          <ThemedImage
            name="bullet"
            alt="The shorter bullet in the Paper Crane form"
            width={1486}
            height={430}
            sizes="(max-width: 767px) 100vw, 33vw"
            className="w-full px-[3%] max-md:pb-[1.375rem]"
          />
        </Step>
        <Step title="3. Download it" text="Get a PDF that’s ready to send.">
          <ThemedImage
            name="preview"
            alt="The Paper Crane preview, with zoom, print and download buttons above the resume"
            width={1200}
            height={912}
            sizes="(max-width: 767px) 100vw, 33vw"
            className="w-full"
          />
        </Step>
      </ol>
    </section>
  )
}

function Step({
  title,
  text,
  children
}: {
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <li className={card}>
      <div className="p-[clamp(1.375rem,2.3vw,2.25rem)]">
        <h3 className="mb-2 text-[clamp(1.3125rem,1.8vw,1.75rem)] font-semibold leading-tight tracking-[-0.02em]">
          {title}
        </h3>
        <p className="text-slate-400">{text}</p>
      </div>
      <div className="mt-auto max-h-[clamp(14rem,58vw,27rem)] overflow-hidden bg-app-surfaceElevated md:h-[clamp(14.375rem,20vw,20rem)]">
        {children}
      </div>
    </li>
  )
}

function AiEditing() {
  return (
    <section
      id="ai"
      className={cn(
        wrap,
        'grid scroll-mt-20 items-center gap-x-[7vw] gap-y-[1.625rem] md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]'
      )}
    >
      <div>
        <Title className="mb-[1.125rem]">Edit your resume by asking.</Title>
        <Lead>
          Tell AI what to change, and your resume updates. Changes save right
          away, so read it over before you send it.
        </Lead>
        <p className="mt-[1.375rem] text-[0.9375rem] text-slate-400">
          Works with Claude today. Sign in, then connect it from your profile
          menu.
        </p>
      </div>
      <figure className="grid gap-2.5">
        <p className="ml-auto max-w-[88%] rounded-app-card bg-white px-[1.125rem] py-3.5 text-app-background">
          Add PostgreSQL to my engineering skills and shorten my dashboard
          bullet.
        </p>
        <p className="mr-auto max-w-[88%] rounded-app-card bg-app-surface px-[1.125rem] py-3.5">
          Done. I added PostgreSQL and shortened the bullet to “Shipped a
          dashboard used by 400 analysts.”
        </p>
        <div className="relative aspect-[350/230] overflow-hidden rounded-app-card ring-1 ring-app-border md:aspect-auto md:h-[clamp(16.25rem,24vw,23.75rem)]">
          <div className="absolute left-[-10%] top-0 w-[132%] -translate-y-[16%] md:left-[-6%] md:w-[112%] md:-translate-y-[3%]">
            <Image
              src="/landing/resume-after-ai.webp"
              alt="The resume after the change, with the new bullet and skill highlighted"
              width={1654}
              height={1286}
              sizes="(max-width: 767px) 132vw, 55vw"
              className="w-full"
            />
            <Highlight className="left-[13.5%] top-[48.9%] w-[32.4%]" />
            <Highlight className="left-[39.1%] top-[57.1%] w-[9.5%]" />
          </div>
        </div>
        <figcaption className="text-[0.8125rem] text-slate-400">
          Example conversation with sample data
        </figcaption>
      </figure>
    </section>
  )
}

function Highlight({ className }: { className: string }) {
  return (
    <span
      className={cn(
        'absolute h-[3%] rounded-[0.375rem] bg-yellow-300/60 mix-blend-multiply',
        className
      )}
    />
  )
}

function Components() {
  return (
    <section id="components" className={cn(wrap, band, 'pb-0')}>
      <SectionHead title="Save it once. Use it in any resume.">
        Save a job, school, skill, project, or award as a component. Then add it
        to any resume without typing it again. Changing it in one resume
        doesn&apos;t change the others.
      </SectionHead>
      <LazyComponentsDemo />
    </section>
  )
}

function HiringFilters() {
  const figure = cn(card, 'p-[clamp(1.125rem,2vw,2rem)]')
  const caption = 'mb-4 text-[1.0625rem] font-semibold'

  return (
    <section id="ats" className={cn(wrap, band)}>
      <SectionHead title="Designed for recruiters. Readable by software.">
        Many companies use software to scan resumes before a person sees them.
        Here&apos;s a resume as a recruiter sees it, and as that software reads
        it.
      </SectionHead>
      <div
        className={cn(
          'grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)]',
          cardGap
        )}
      >
        <figure className={figure}>
          <figcaption className={caption}>What a recruiter sees</figcaption>
          <Image
            src="/landing/resume.webp"
            alt="A one-page resume for a fictional software engineer"
            width={1240}
            height={1753}
            sizes="(max-width: 767px) 100vw, 33vw"
            className="aspect-[1654/1640] w-full rounded-app-inner object-cover object-top ring-1 ring-app-border"
          />
        </figure>
        <figure className={figure}>
          <figcaption className={caption}>What the software reads</figcaption>
          <pre
            tabIndex={0}
            role="region"
            aria-label="What the software reads"
            className="flex-1 overflow-x-auto rounded-app-inner bg-app-surfaceElevated p-5 font-mono text-[0.6875rem] leading-[1.75] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:text-[clamp(0.59375rem,0.78vw,0.78125rem)]"
          >
            {atsExtractedText}
          </pre>
        </figure>
      </div>
      <p className="mt-4 text-sm text-slate-400">
        A real example, made with the first design. Results can vary with the
        design you pick and the software a company uses.
      </p>
    </section>
  )
}

function Designs() {
  return (
    <section
      id="designs"
      className="scroll-mt-20 pb-[clamp(3.125rem,6vw,6.25rem)]"
    >
      <div className={wrap}>
        <SectionHead title={`${designs.length} professional designs`}>
          Pick one you like. You can switch anytime without retyping anything.
        </SectionHead>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label={`The same resume in all ${designs.length} designs`}
        className={cn(
          gutter,
          'flex snap-x snap-proximity scroll-px-[max(1.25rem,4.4vw)] gap-[1.125rem] overflow-x-auto pb-[2.125rem] pt-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'
        )}
      >
        {designs.map(({ id, ...image }) => (
          <Image
            key={id}
            {...image}
            alt={`Design ${id}`}
            sizes="385px"
            className="h-[clamp(20.3125rem,32.5vw,30.9375rem)] w-auto max-w-none shrink-0 snap-start rounded-app-inner shadow-[0_18px_34px_-22px_rgb(0_0_0/0.5)] ring-1 ring-app-border"
          />
        ))}
      </div>
    </section>
  )
}

function OrderAndLibrary() {
  const text = 'p-[clamp(1.5rem,2.8vw,2.875rem)]'
  const title = 'mb-3 text-[clamp(1.75rem,2.7vw,2.625rem)] leading-[1.04]'
  const picture = 'mt-auto h-[clamp(18.75rem,31vw,29.375rem)] overflow-hidden'

  return (
    <section
      className={cn(
        wrap,
        'grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]',
        cardGap
      )}
    >
      <div className={card}>
        <div className={text}>
          <Title className={title}>Put it in your order.</Title>
          <Lead>
            Move sections and entries up or down, and rename the headings.
          </Lead>
        </div>
        <div
          className={cn(
            picture,
            'bg-app-surfaceElevated pt-[clamp(1.25rem,2.4vw,2.25rem)]'
          )}
        >
          <ThemedImage
            name="order"
            alt="The Section order window, with Work Experience, Skills, Projects, Education and Awards"
            width={960}
            height={1194}
            sizes="340px"
            className="mx-auto mt-1.5 w-[min(74%,21.25rem)] rounded-[9.6%/7.7%] shadow-app-pop"
          />
        </div>
      </div>
      <div className={card}>
        <div className={text}>
          <Title className={title}>Save more than one.</Title>
          <Lead>
            Sign in to keep a different resume for each kind of job. Find them
            quickly with search and tags.
          </Lead>
        </div>
        <div className={picture}>
          <ThemedImage
            name="list"
            alt="Six saved resumes in Paper Crane, some with colored tags"
            width={1548}
            height={921}
            sizes="(max-width: 767px) 190vw, 70vw"
            className="ml-[clamp(1.5rem,2.8vw,2.875rem)] w-[190%] max-w-none rounded-tl-[1.25rem] ring-1 ring-app-border md:w-[128%]"
          />
        </div>
      </div>
    </section>
  )
}

function Facts() {
  return (
    <section
      className={cn(
        wrap,
        band,
        'grid gap-x-[5vw] gap-y-[1.625rem] md:grid-cols-3'
      )}
    >
      <Fact icon={CloudCheckIcon} title="Saved to your account">
        Sign in and your resumes are there on any device.
      </Fact>
      <Fact icon={CodeIcon} title="Free and open source">
        Everything is free, and the code is on GitHub.
      </Fact>
      <Fact icon={FileDownloadIcon} title="Take it anywhere">
        Download a PDF, the LaTeX source, or a JSON file you can import again.
      </Fact>
    </section>
  )
}

function Fact({
  icon: Icon,
  title,
  children
}: {
  icon: AppIcon
  title: string
  children: ReactNode
}) {
  return (
    <div>
      <span className="mb-5 grid size-[3.75rem] place-items-center rounded-[1.25rem] bg-app-control">
        <Icon size={32} />
      </span>
      <h2 className="mb-2 text-xl font-semibold leading-tight tracking-[-0.02em]">
        {title}
      </h2>
      <p className="text-[0.9375rem] text-slate-400">{children}</p>
    </div>
  )
}

function LandingFooter() {
  return (
    <footer
      className={cn(
        wrap,
        'flex flex-wrap gap-x-[1.625rem] gap-y-2.5 py-7 text-sm text-slate-400'
      )}
    >
      <span className="mr-auto">© {new Date().getFullYear()} Paper Crane</span>
      <Link href="/generator" className={plainLink}>
        Resume builder
      </Link>
      <Link href="/resumes" className={plainLink}>
        Resume library
      </Link>
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noreferrer"
        className={plainLink}
      >
        GitHub
      </a>
      <Link href="/login" className={plainLink}>
        Sign in
      </Link>
    </footer>
  )
}

function SectionHead({
  title,
  children
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="mb-[clamp(1.875rem,4vw,3.75rem)] grid items-end gap-x-[4vw] gap-y-[1.625rem] md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <Title>{title}</Title>
      {children && <Lead>{children}</Lead>}
    </div>
  )
}

function Title({
  className,
  children
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <h2
      className={cn(
        'text-[clamp(2rem,3.7vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.035em] [text-wrap:balance]',
        className
      )}
    >
      {children}
    </h2>
  )
}

function Lead({
  className,
  children
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <p
      className={cn(
        'max-w-[27em] text-[clamp(1.0625rem,1.35vw,1.25rem)] leading-normal text-slate-400',
        className
      )}
    >
      {children}
    </p>
  )
}
