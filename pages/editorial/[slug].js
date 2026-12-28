import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function EditorialArticle({ frontmatter, content }) {
  return (
    <SiteChrome active="/editorial">
      <Head>
        <title>{`${frontmatter.title} — PulseAI Editorial`}</title>
        <meta name="description" content={frontmatter.excerpt || 'The monthly Editor’s Editorial from PulseAI.'} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={frontmatter.title} />
        {frontmatter.excerpt ? <meta property="og:description" content={frontmatter.excerpt} /> : null}
      </Head>
      <article className="article-shell">
        <Link href="/editorial" className="back-link">← Editorial archive</Link>
        <div className="category-badge" style={{ marginTop: '22px' }}>Editor’s Editorial</div>
        <h1 className="article-title">{frontmatter.title}</h1>
        <p className="meta" style={{ fontSize: '14px', marginBottom: '24px' }}>
          {formatDate(frontmatter.date)}{frontmatter.author ? ` · By ${frontmatter.author}` : ''}
        </p>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        <div className="article-body"><ReactMarkdown>{content}</ReactMarkdown></div>
        <div className="card-footer" style={{ marginTop: '36px' }}>
          <Link href="/editorial" className="read-more">Back to all editorials →</Link>
        </div>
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
  return { props: { frontmatter: JSON.parse(JSON.stringify(data)), content } }
}
