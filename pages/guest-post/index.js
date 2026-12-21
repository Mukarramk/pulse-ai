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

      <main className="guest-page">
        <section className="guest-hero" aria-labelledby="guest-page-title">
          <div className="guest-hero-copy">
            <p className="guest-kicker">Independent voices · Guest contributions</p>
            <h1 id="guest-page-title">Bring your perspective to the conversation.</h1>
            <p className="guest-hero-lede">PulseAI welcomes original thinking from writers, practitioners, researchers and industry experts who can help readers understand AI and technology in the real world.</p>
            <a className="guest-primary-cta" href="#guest-submission">Explore how to contribute <span aria-hidden="true">↓</span></a>
          </div>
          <aside className="guest-hero-note">
            <span className="guest-note-mark" aria-hidden="true">“</span>
            <p>Good technology journalism starts with informed questions, real experience and ideas worth examining.</p>
            <span className="guest-note-rule" />
            <span className="guest-note-caption">THE PULSEAI CONTRIBUTOR DESK</span>
          </aside>
        </section>

        <section className="guest-section guest-looking" aria-labelledby="guest-looking-title">
          <div className="guest-section-heading">
            <p className="guest-kicker">Who should contribute</p>
            <h2 id="guest-looking-title">What we are looking for</h2>
            <p>We consider practical insight, informed analysis, lessons from real projects, thoughtful commentary on policy and business, and accessible explanations of important technical ideas.</p>
          </div>
          <div className="guest-principles">
            <article className="guest-principle">
              <span className="guest-principle-number">01</span>
              <h3>Original thinking</h3>
              <p>Work with a clear argument, fresh perspective or useful takeaway.</p>
            </article>
            <article className="guest-principle">
              <span className="guest-principle-number">02</span>
              <h3>Evidence and context</h3>
              <p>Support factual claims with evidence, examples and relevant links.</p>
            </article>
            <article className="guest-principle">
              <span className="guest-principle-number">03</span>
              <h3>Clarity for readers</h3>
              <p>Write plainly and precisely for curious, informed professionals.</p>
            </article>
            <article className="guest-principle">
              <span className="guest-principle-number">04</span>
              <h3>Editorial transparency</h3>
              <p>Disclose relevant affiliations, interests and potential conflicts.</p>
            </article>
          </div>
        </section>

        <section className="guest-submission" id="guest-submission" aria-labelledby="guest-submission-title">
          <div className="guest-submission-heading">
            <p className="guest-kicker">The submission process</p>
            <h2 id="guest-submission-title">Have an idea? Start with a proposal.</h2>
            <p>You do not need to send a complete article first. Tell our editorial team what you want to explore and why it matters.</p>
            <EmailLink className="guest-submit-cta" to={CONTACT_EMAIL} subject={subject} body={body}>Propose a Guest Post <span aria-hidden="true">↗</span></EmailLink>
            <p className="guest-email-line">Write to <EmailLink variant="inline" to={CONTACT_EMAIL} subject={subject} body={body}>{CONTACT_EMAIL}</EmailLink></p>
          </div>
          <div className="guest-submission-details">
            <h3>Please include</h3>
            <ol>
              <li><span>01</span><div><strong>Your proposed title</strong><p>A working headline that captures the central idea.</p></div></li>
              <li><span>02</span><div><strong>A short summary</strong><p>Explain the argument, evidence or experience you plan to bring.</p></div></li>
              <li><span>03</span><div><strong>Your author biography</strong><p>Your name, relevant experience and links to previous work, if available.</p></div></li>
            </ol>
          </div>
        </section>

        <section className="guest-editorial-note" aria-label="Editorial review policy">
          <div className="guest-editorial-icon" aria-hidden="true">✳</div>
          <div>
            <h2>Every contribution goes through editorial review.</h2>
            <p>Sending a proposal does not guarantee acceptance or publication. We may request revisions, verify claims, edit for clarity and length, or decline work that does not meet our standards. Material changes will be agreed with the contributor before publication.</p>
            <p>Please submit original work that is not published elsewhere and disclose if it has been submitted to another publication. Do not send confidential information, promotional copy, undisclosed sponsored claims, plagiarism or material you do not have permission to share. Authors remain responsible for accuracy and rights.</p>
          </div>
        </section>

        <section className="guest-archive" aria-labelledby="guest-post-archive">
          <div className="guest-archive-heading">
            <div>
              <p className="guest-kicker">The contributor community</p>
              <h2 id="guest-post-archive">Published Guest Posts</h2>
            </div>
            <span className="guest-archive-count">{posts.length} {posts.length === 1 ? 'article' : 'articles'}</span>
          </div>
          {posts.length ? (
            <div className="guest-archive-grid">
              {posts.map(post => (
                <article className="guest-archive-card" key={post.slug}>
                  <div className="guest-archive-label">Guest Post</div>
                  <h3><Link href={`/guest-post/${post.slug}`}>{post.title}</Link></h3>
                  <p className="guest-archive-meta">{formatDate(post.date)}{post.author ? ` · By ${post.author}` : ''}</p>
                  {post.excerpt ? <p className="guest-archive-excerpt">{post.excerpt}</p> : null}
                  <Link href={`/guest-post/${post.slug}`} className="guest-archive-link">Read guest post <span aria-hidden="true">→</span></Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="guest-archive-empty">
              <span className="guest-empty-index">01 / THE ARCHIVE</span>
              <h3>Our first guest contributions are being reviewed.</h3>
              <p>There are no guest posts published yet. Selected contributions will appear here after editorial review.</p>
            </div>
          )}
        </section>
      </main>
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
