import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function EditorialArticle({ frontmatter, content, slug }) {
  const canonical = `https://www.pulseaibrief.com/editorial/${slug}`
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: frontmatter.title,
    description: frontmatter.excerpt,
    datePublished: frontmatter.date,
    dateModified: frontmatter.date,
    author: { '@type': 'Person', name: 'Vanita Ghumnani', jobTitle: 'Editor-in-Chief' },
    publisher: { '@type': 'Organization', name: 'PulseAI Brief', url: 'https://www.pulseaibrief.com/' },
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
        <meta property="og:url" content={canonical} />
        <meta property="article:published_time" content={frontmatter.date} />
        <meta property="article:author" content="Vanita Ghumnani" />
        <link rel="canonical" href={canonical} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      </Head>
      <article className="editorial-article-shell">
        <Link href="/editorial" className="editorial-back-link">← All editorial letters</Link>
        <header className="editorial-article-header">
          <p className="editorial-kicker">PulseAI Brief · The editorial letter</p>
          <h1>{frontmatter.title}</h1>
          <p className="editorial-article-subtitle">{frontmatter.subtitle}</p>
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
  return { props: { frontmatter: JSON.parse(JSON.stringify(data)), content, slug: params.slug } }
}
