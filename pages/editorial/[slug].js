import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import { publisher, absoluteUrl } from '../../lib/schema'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'
import { Cormorant_Garamond, Petit_Formal_Script } from 'next/font/google'

const editorialDisplay = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], display: 'swap', variable: '--font-editorial-display' })
const editorialScript = Petit_Formal_Script({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--font-editorial-script' })

export default function EditorialArticle({ frontmatter, content, slug, previous, next }) {
  const canonical = `https://www.pulseaibrief.com/editorial/${slug}`
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: frontmatter.title,
    description: frontmatter.excerpt,
    datePublished: frontmatter.date,
    dateModified: frontmatter.dateModified || frontmatter.date,
    image: [absoluteUrl(frontmatter.image)],
    author: { '@type': 'Person', name: 'Vanita Ghumnani', jobTitle: 'Editor-in-Chief' },
    publisher: publisher(),
    mainEntityOfPage: canonical,
  }

  return (
    <SiteChrome active="/editorial">
      <Head>
        <title>{`${frontmatter.title} — PulseAI Brief Editorial`}</title>
        <meta name="description" content={frontmatter.excerpt || 'The monthly Editor’s Editorial from PulseAI Brief.'} />
        <meta name="author" content="Vanita Ghumnani" />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={frontmatter.title} />
        {frontmatter.excerpt ? <meta property="og:description" content={frontmatter.excerpt} /> : null}
        <meta property="article:published_time" content={frontmatter.date} />
        <meta property="article:author" content="Vanita Ghumnani" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      </Head>
      <article className={`editorial-article-shell ${editorialDisplay.variable} ${editorialScript.variable} ${frontmatter.letterFormat ? "editorial-letter" : ""}`}>
        <Link href="/editorial" className="editorial-back-link">← All editorial letters</Link>
        <header className="editorial-article-header">
          <p className="editorial-kicker">PulseAI Brief · The editorial letter</p>
          {!frontmatter.letterFormat ? <h1>{frontmatter.title}</h1> : null}
          {!frontmatter.letterFormat && frontmatter.subtitle ? <p className="editorial-article-subtitle">{frontmatter.subtitle}</p> : null}
          <div className="editorial-article-meta">
            <span>{formatDate(frontmatter.date)}</span><span aria-hidden="true">·</span><span>By Vanita Ghumnani</span>
          </div>
        </header>
        <div className="editorial-article-body"><ReactMarkdown>{content}</ReactMarkdown></div>
        <footer className="editorial-article-footer">
          <div className="editorial-footer-rule" />
          <p className="editorial-kicker">The Editor-in-Chief</p>
          <h2>Vanita Ghumnani</h2>
          <p>Editor-in-Chief, PulseAI Brief</p>
          <Link href="/editorial" className="editorial-read-link">Explore the editorial archive <span aria-hidden="true">↗</span></Link>
          <nav className="editorial-edition-navigation" aria-label="Editorial edition navigation">
            {previous ? <Link href={`/editorial/${previous.slug}`}>← Previous edition<span>{previous.title}</span></Link> : <span />}
            {next ? <Link href={`/editorial/${next.slug}`}>Next edition →<span>{next.title}</span></Link> : <span />}
          </nav>
          <div className="editorial-social-share" aria-label="Share this editorial">
            <span>Share this letter</span>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(canonical)}&text=${encodeURIComponent(frontmatter.title)}`} target="_blank" rel="noopener noreferrer">X</a>
            <a href={`mailto:?subject=${encodeURIComponent(frontmatter.title)}&body=${encodeURIComponent(canonical)}`}>Email</a>
          </div>
        </footer>
      </article>
    </SiteChrome>
  )
}

export async function getStaticPaths() {
  const editorialDir = path.join(process.cwd(), 'posts', 'editorials')
  const filenames = fs.existsSync(editorialDir) ? fs.readdirSync(editorialDir).filter(filename => filename.endsWith('.md')) : []
  return {
    paths: filenames.map(filename => ({ params: { slug: filename.replace(/\.md$/, '') } })),
    fallback: 'blocking',
  }
}

export async function getStaticProps({ params }) {
  if (!/^[a-z0-9][a-z0-9-_]*$/i.test(params.slug)) return { notFound: true }
  const filePath = path.join(process.cwd(), 'posts', 'editorials', `${params.slug}.md`)
  if (!fs.existsSync(filePath)) return { notFound: true }
  const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
  if (data.status === 'draft') return { notFound: true }
  const filenames = fs.readdirSync(path.dirname(filePath)).filter(filename => filename.endsWith('.md'))
  const editions = filenames.map(filename => {
    const parsed = matter(fs.readFileSync(path.join(path.dirname(filePath), filename), 'utf8'))
    return { slug: filename.replace(/\.md$/, ''), title: parsed.data.title, date: parsed.data.date, status: parsed.data.status }
  }).filter(edition => edition.status !== 'draft').sort((a, b) => new Date(b.date) - new Date(a.date))
  const index = editions.findIndex(edition => edition.slug === params.slug)
  const previous = index >= 0 && index < editions.length - 1 ? editions[index + 1] : null
  const next = index > 0 ? editions[index - 1] : null
  return { props: { frontmatter: JSON.parse(JSON.stringify(data)), content, slug: params.slug, previous, next } }
}
