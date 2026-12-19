import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function BlogPost({ frontmatter, content }) {
  return (
    <SiteChrome active="/blog">
      <Head>
        <title>{frontmatter.seoTitle || `${frontmatter.title} — PulseAI Blog`}</title>
        <meta name="description" content={frontmatter.seoDescription || frontmatter.excerpt || 'An original article published on the PulseAI Blog.'} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={frontmatter.seoTitle || frontmatter.title} />
        {frontmatter.seoDescription || frontmatter.excerpt ? <meta property="og:description" content={frontmatter.seoDescription || frontmatter.excerpt} /> : null}
      </Head>
      <article className="article-shell">
        <Link href="/blog" className="back-link">← Back to the Blog</Link>
        <div className="category-badge" style={{ marginTop: '22px' }}>PulseAI Blog</div>
        <h1 className="article-title">{frontmatter.title}</h1>
        <p className="meta" style={{ fontSize: '14px', marginBottom: '24px' }}>
          {formatDate(frontmatter.date)}{frontmatter.author ? ` · By ${frontmatter.author}` : ''}
        </p>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        <div className="article-body"><ReactMarkdown>{content}</ReactMarkdown></div>
        <div className="card-footer" style={{ marginTop: '36px' }}>
          <Link href="/blog" className="read-more">Explore more from the PulseAI Blog →</Link>
        </div>
      </article>
    </SiteChrome>
  )
}

export async function getStaticPaths() {
  const postsDir = path.join(process.cwd(), 'posts')
  const filenames = fs.readdirSync(postsDir)
  const paths = filenames.filter(filename => filename.endsWith('.md')).map(filename => ({
    params: { slug: filename.replace('.md', '') }
  }))
  return { paths, fallback: false }
}

export async function getStaticProps({ params }) {
  const filePath = path.join(process.cwd(), 'posts', `${params.slug}.md`)
  const fileContents = fs.readFileSync(filePath, 'utf8')
  const { data, content } = matter(fileContents)
  return { props: { frontmatter: JSON.parse(JSON.stringify(data)), content } }
}
