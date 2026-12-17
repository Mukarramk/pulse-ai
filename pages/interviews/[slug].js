import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function InterviewArticle({ frontmatter, content }) {
  const description = frontmatter.excerpt || `A PulseAI conversation with ${frontmatter.interviewee || 'an industry voice'}.`
  return (
    <SiteChrome active="/interviews">
      <Head>
        <title>{frontmatter.title} — The PulseAI Interview</title>
        <meta name="description" content={description} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={frontmatter.title} />
        <meta property="og:description" content={description} />
        <link rel="canonical" href={`https://www.pulseaibrief.com/interviews/${frontmatter.slug}`} />
        {frontmatter.image ? <meta property="og:image" content={frontmatter.image} /> : null}
      </Head>
      <article className="article-shell interview-article">
        <Link href="/interviews" className="back-link">← Back to Interviews</Link>
        <p className="eyebrow interview-kicker">{frontmatter.series || 'The PulseAI Interview'}</p>
        <h1 className="article-title">{frontmatter.title}</h1>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        <div className="interview-byline">
          <div><span>In conversation with</span><strong>{frontmatter.interviewee || 'Guest'}</strong>{frontmatter.role ? <small>{frontmatter.role}</small> : null}</div>
          <div><span>Interview by</span><strong>{frontmatter.interviewer || 'PulseAI Editorial Desk'}</strong>{frontmatter.date ? <small>{formatDate(frontmatter.date)}</small> : null}</div>
        </div>
        {frontmatter.image ? <img className="interview-hero-image" src={frontmatter.image} alt={frontmatter.imageAlt || `Portrait or subject image for ${frontmatter.interviewee || frontmatter.title}`} /> : null}
        <div className="article-body interview-body"><ReactMarkdown>{content}</ReactMarkdown></div>
        <p className="interview-note">This conversation has been edited for clarity and length. Views expressed are those of the interviewee.</p>
        <div className="card-footer" style={{ marginTop: '36px' }}><Link href="/interviews" className="read-more">Explore more PulseAI conversations →</Link></div>
      </article>
    </SiteChrome>
  )
}

export async function getStaticPaths() {
  const dir = path.join(process.cwd(), 'posts', 'interviews')
  if (!fs.existsSync(dir)) return { paths: [], fallback: false }
  const paths = fs.readdirSync(dir)
    .filter(name => name.endsWith('.md') && name !== 'README.md' && !name.startsWith('_'))
    .map(name => ({ params: { slug: name.replace(/\.md$/, '') } }))
  return { paths, fallback: false }
}

export async function getStaticProps({ params }) {
  const filePath = path.join(process.cwd(), 'posts', 'interviews', `${params.slug}.md`)
  const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
  return { props: { frontmatter: JSON.parse(JSON.stringify({ ...data, slug: params.slug })), content } }
}
