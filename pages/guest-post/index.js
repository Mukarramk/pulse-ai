import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../../components/SiteChrome'
import EmailLink from '../../components/EmailLink'
import { formatDate } from '../../lib/format'
import { CONTACT_EMAIL } from '../../lib/site'

export default function GuestPostIndex({ posts }) {
  const subject = 'Guest Post submission for PulseAI'
  const body = 'Hello PulseAI editorial team,\n\nI would like to propose a guest post.\n\nProposed title:\nShort summary:\nAuthor name and brief bio:\nRelevant links:\n\nI confirm this is my original work and has not been published elsewhere.\n'
  return (
    <SiteChrome active="/guest-post">
      <Head>
        <title>Guest Post — Write for PulseAI</title>
        <meta name="description" content="Read published guest contributions and learn how to propose an original article to PulseAI." />
        <meta property="og:title" content="Guest Post — PulseAI" />
        <meta property="og:description" content="Perspectives from independent writers, practitioners and industry experts." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">Independent voices</p>
        <h1 className="page-title">Bring your perspective to the conversation.</h1>
        <p className="page-lede">Guest Post is PulseAI’s home for selected contributions from writers, practitioners, researchers and industry experts. We welcome clear, original thinking that helps readers understand AI and technology in the real world.</p>
      </section>

      <section className="editorial-intro">
        <div>
          <h2>What we are looking for</h2>
          <p>We consider practical insight, informed analysis, lessons from real projects, thoughtful commentary on policy and business, and accessible explanations of important technical ideas.</p>
          <ul>
            <li>Original work with a clear argument or useful takeaway.</li>
            <li>Evidence, examples and links for factual claims.</li>
            <li>Plain, precise writing for curious professionals.</li>
            <li>Transparent disclosure of relevant affiliations or conflicts.</li>
          </ul>
        </div>
      </section>

      <section className="daily-list-section" aria-labelledby="submission-guidelines">
        <div className="section-header">
          <h2 className="section-label" id="submission-guidelines">Submission guidelines</h2>
        </div>
        <div className="article-body">
          <p>Send a short proposal with your working title, a brief summary, your name and a short author biography. Include relevant experience and links to previous work where available. Please do not send confidential information or material you do not have permission to share.</p>
          <p>Submissions are reviewed by the PulseAI editorial team. Sending a proposal does not guarantee acceptance or publication. We may request revisions, verify claims, edit for clarity and length, or decline work that does not meet our standards. We will agree any material changes with the contributor before publication.</p>
          <p>Please submit original work that is not published elsewhere and disclose if the piece has been submitted to another publication. Do not include promotional copy, undisclosed sponsored claims, plagiarism or AI-generated material presented as verified personal experience. Authors remain responsible for the accuracy and rights status of their submissions.</p>
          <p><EmailLink className="page-button" to={CONTACT_EMAIL} subject={subject} body={body}>Propose a Guest Post</EmailLink></p>
          <p className="meta">Email: <EmailLink variant="inline" to={CONTACT_EMAIL} subject={subject} body={body}>{CONTACT_EMAIL}</EmailLink></p>
        </div>
      </section>

      <section className="daily-list-section" style={{ marginTop: '42px' }} aria-labelledby="guest-post-archive">
        <div className="section-header">
          <h2 className="section-label" id="guest-post-archive">Published Guest Posts</h2>
          <span className="section-meta">{posts.length} {posts.length === 1 ? 'article' : 'articles'}</span>
        </div>
        {posts.length ? (
          <div className="grid">
            {posts.map(post => (
              <article className="card" key={post.slug}>
                <div className="category-badge">Guest Post</div>
                <h3 className="card-title"><Link href={`/guest-post/${post.slug}`}>{post.title}</Link></h3>
                <p className="meta">{formatDate(post.date)}{post.author ? ` · By ${post.author}` : ''}</p>
                {post.excerpt ? <p className="summary">{post.excerpt}</p> : null}
                <div className="card-footer"><Link href={`/guest-post/${post.slug}`} className="read-more">Read guest post →</Link></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-publication">
            <h2>Our first guest contributions are being reviewed.</h2>
            <p>There are no guest posts published yet. We will feature selected contributions here after editorial review.</p>
          </div>
        )}
      </section>
    </SiteChrome>
  )
}

export async function getStaticProps() {
  const postsDir = path.join(process.cwd(), 'posts', 'guest-posts')
  if (!fs.existsSync(postsDir)) return { props: { posts: [] } }
  const filenames = fs.readdirSync(postsDir).filter(filename => filename.endsWith('.md'))
  const posts = filenames.map(filename => {
    const { data } = matter(fs.readFileSync(path.join(postsDir, filename), 'utf8'))
    return { slug: filename.replace(/\.md$/, ''), ...data }
  }).sort((a, b) => new Date(b.date) - new Date(a.date))
  return { props: { posts: JSON.parse(JSON.stringify(posts)) } }
}
