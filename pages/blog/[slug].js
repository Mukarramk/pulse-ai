import { webpCopy } from '../../lib/images'
import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ShareBar, RelatedReads } from '../../components/ShareAndRelated'
import { getRelated } from '../../lib/related'
import SignupBox from '../../components/SignupBox'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function BlogPost({ frontmatter, content, slug, related }) {
  const seoTitle = frontmatter.seoTitle || `${frontmatter.title} — PulseAI Blog`
  const seoDescription = frontmatter.seoDescription || frontmatter.excerpt || 'An original article published on the PulseAI Blog.'
  const canonicalUrl = `https://www.pulseaibrief.com/blog/${slug}`
  const imageUrl = frontmatter.image ? `https://www.pulseaibrief.com${frontmatter.image}` : null
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: frontmatter.title,
    description: seoDescription,
    image: imageUrl ? [imageUrl] : undefined,
    datePublished: frontmatter.date,
    dateModified: frontmatter.dateModified || frontmatter.date,
    author: { '@type': 'Organization', name: frontmatter.author || 'PulseAI' },
    publisher: { '@type': 'Organization', name: 'PulseAI', url: 'https://www.pulseaibrief.com/' },
    mainEntityOfPage: canonicalUrl,
    articleSection: frontmatter.category || 'PulseAI Blog',
    inLanguage: 'en',
  }
  return (
    <SiteChrome active="/blog">
      <Head>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        {imageUrl ? <meta property="og:image" content={imageUrl} /> : null}
        {imageUrl ? <meta property="og:image:alt" content={frontmatter.imageAlt || `Story thumbnail for: ${frontmatter.title}`} /> : null}
        <meta name="twitter:card" content={imageUrl ? 'summary_large_image' : 'summary'} />
        <meta name="twitter:title" content={seoTitle} />
        <meta name="twitter:description" content={seoDescription} />
        {imageUrl ? <meta name="twitter:image" content={imageUrl} /> : null}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c') }} />
      </Head>
      <article className="article-shell">
        <Link href="/blog" className="back-link">← Back to the Blog</Link>
        <div className="category-badge" style={{ marginTop: '22px' }}>PulseAI Blog</div>
        <h1 className="article-title">{frontmatter.title}</h1>
        <p className="meta" style={{ fontSize: '14px', marginBottom: '24px' }}>
          {formatDate(frontmatter.date)}{frontmatter.author ? ` · By ${frontmatter.author}` : ''}
        </p>
        {frontmatter.excerpt ? <p className="page-lede">{frontmatter.excerpt}</p> : null}
        {frontmatter.image ? (
          <figure style={{ margin: '28px 0 32px' }}>
            <picture>
              {webpCopy(frontmatter.image) ? <source srcSet={webpCopy(frontmatter.image)} type="image/webp" /> : null}
              <img
                src={frontmatter.image}
                alt={frontmatter.imageAlt || `Story thumbnail for: ${frontmatter.title}`}
                width="1344"
                height="756"
                fetchPriority="high"
                style={{ display: 'block', width: '100%', height: 'auto', borderRadius: '4px' }}
              />
            </picture>
            {frontmatter.imageCaption ? <figcaption className="meta" style={{ marginTop: '10px' }}>{frontmatter.imageCaption}</figcaption> : null}
          </figure>
        ) : null}
        <div className="article-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown></div>
        <ShareBar url={canonicalUrl} title={frontmatter.title} />
        <SignupBox idPrefix="blog" />
        <RelatedReads items={related} />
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
  return { props: { frontmatter: JSON.parse(JSON.stringify(data)), content, slug: params.slug, related: getRelated(`/blog/${params.slug}`) } }
}
