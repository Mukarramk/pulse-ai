import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function GuestPost({ frontmatter, content }) {
  return (
    <SiteChrome active="/guest-post">
      <Head>
        <title>{`${frontmatter.title} — PulseAI Guest Post`}</title>
        <meta name="description" content={frontmatter.excerpt || 'A selected guest contribution published by PulseAI.'} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={frontmatter.title} />
        {frontmatter.excerpt ? <meta property="og:description" content={frontmatter.excerpt} /> : null}
      </Head>
      <article className="article-shell">
        <Link href="/guest-post" className="back-link">← Back to Guest Post</Link>
        <div className="category-badge" style={{ marginTop: '22px' }}>Guest contribution</div>
        <h1 className="article-title">{frontmatter.title}</h1>
        <p className="meta" style={{ fontSize: '14px', marginBottom: '24px' }}>
          {formatDate(frontmatter.date)}{frontmatter.author ? ` · By ${frontmatter.author}` : ''}
        </p>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        <div className="article-body"><ReactMarkdown>{content}</ReactMarkdown></div>
        <div className="card-footer" style={{ marginTop: '36px' }}>
          <Link href="/guest-post" className="read-more">Explore more Guest Posts →</Link>
        </div>
      </article>
    </SiteChrome>
  )
}

export async function getStaticPaths() {
  const postsDir = path.join(process.cwd(), 'posts', 'guest-posts')
  if (!fs.existsSync(postsDir)) return { paths: [], fallback: false }
  const filenames = fs.readdirSync(postsDir).filter(filename => filename.endsWith('.md'))
  return {
    paths: filenames.map(filename => ({ params: { slug: filename.replace(/\.md$/, '') } })),
    fallback: false,
  }
}

export async function getStaticProps({ params }) {
  const filePath = path.join(process.cwd(), 'posts', 'guest-posts', `${params.slug}.md`)
  if (!fs.existsSync(filePath)) return { notFound: true }
  const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
  return { props: { frontmatter: JSON.parse(JSON.stringify(data)), content } }
}
