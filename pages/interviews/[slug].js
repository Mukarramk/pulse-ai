import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function InterviewArticle({ frontmatter, content }) {
  const description = frontmatter.excerpt || `A PulseAI 7 Questions conversation with ${frontmatter.interviewee || 'an industry voice'}.`
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: frontmatter.title,
    description,
    datePublished: frontmatter.date,
    author: { '@type': 'Organization', name: 'PulseAI' },
    publisher: { '@type': 'Organization', name: 'PulseAI', url: 'https://www.pulseaibrief.com' },
    image: frontmatter.image || undefined,
    mainEntityOfPage: `https://www.pulseaibrief.com/interviews/${frontmatter.slug}`
  }
  return (
    <SiteChrome active="/interviews">
      <Head>
        <title>{`${frontmatter.title} — 7 Questions | PulseAI`}</title>
        <meta name="description" content={description} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={frontmatter.title} />
        <meta property="og:description" content={description} />
        <link rel="canonical" href={`https://www.pulseaibrief.com/interviews/${frontmatter.slug}`} />
        {frontmatter.image ? <meta property="og:image" content={frontmatter.image} /> : null}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      </Head>
      <article className="article-shell interview-article">
        <Link href="/interviews" className="back-link">← Back to 7 Questions archive</Link>
        <p className="eyebrow interview-kicker">PulseAI original interview · 7 Questions</p>
        <h1 className="article-title">{frontmatter.title}</h1>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        <div className="interview-byline">
          <div><span>In conversation with</span><strong>{frontmatter.interviewee || 'Guest'}</strong>{frontmatter.role ? <small>{frontmatter.role}</small> : null}</div>
          <div><span>Interview by</span><strong>{frontmatter.interviewer || 'PulseAI Editorial Desk'}</strong>{frontmatter.date ? <small>{formatDate(frontmatter.date)}</small> : null}</div>
        </div>
        {frontmatter.image ? <img className="interview-hero-image" src={frontmatter.image} alt={frontmatter.imageAlt || `Portrait or subject image for ${frontmatter.interviewee || frontmatter.title}`} /> : null}
        {frontmatter.bio ? <section className="interview-guest-bio"><h2>About {frontmatter.interviewee || 'the guest'}</h2><p>{frontmatter.bio}</p></section> : null}
        <div className="interview-body"><ReactMarkdown>{content}</ReactMarkdown></div>
        <p className="interview-note">This conversation has been edited for clarity and length. Views expressed are those of the interviewee.</p>
        <div className="card-footer" style={{ marginTop: '36px' }}><Link href="/interviews" className="read-more">Explore the 7 Questions archive →</Link></div>
      </article>
    </SiteChrome>
  )
}

export async function getStaticPaths() {
  const dir = path.join(process.cwd(), 'posts', 'interviews')
  if (!fs.existsSync(dir)) return { paths: [], fallback: false }
  const paths = fs.readdirSync(dir).filter(name => name.endsWith('.md') && name !== 'README.md' && !name.startsWith('_')).filter(name => matter(fs.readFileSync(path.join(dir, name), 'utf8')).data.approved === true).map(name => ({ params: { slug: name.replace(/\.md$/, '') } }))
  return { paths, fallback: false }
}

export async function getStaticProps({ params }) {
  const filePath = path.join(process.cwd(), 'posts', 'interviews', `${params.slug}.md`)
  if (!fs.existsSync(filePath)) return { notFound: true }
  const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
  if (data.approved !== true) return { notFound: true }
  return { props: { frontmatter: JSON.parse(JSON.stringify({ ...data, slug: params.slug })), content } }
}
