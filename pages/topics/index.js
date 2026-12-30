import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../../components/SiteChrome'
import { buildCollectionSchema, serializeJsonLd } from '../../lib/collection-schema'

const topics = [
  { slug: 'models', title: 'AI Models & Research', category: 'Models', description: 'The systems, research breakthroughs and capabilities shaping what AI can do—from frontier models to open weights, training and evaluation.', questions: ['What can the newest models reliably do?', 'How are capability, cost and access changing?', 'What does the research actually demonstrate?'] },
  { slug: 'tools', title: 'AI Tools & Applications', category: 'Tools', description: 'The products, agents, developer platforms and workflows turning AI capabilities into practical tools for people and organisations.', questions: ['Which tools solve real problems?', 'How are agents and workflows evolving?', 'What changes for builders and teams?'] },
  { slug: 'business', title: 'AI Business & Economics', category: 'Money', description: 'The commercial forces behind AI: company strategy, investment, pricing, infrastructure costs, competition and the economics of adoption.', questions: ['Where is value being created?', 'What do funding and pricing signals mean?', 'How sustainable are current business models?'] },
  { slug: 'policy', title: 'AI Policy, Safety & Society', category: 'Policy', description: 'The laws, governance choices, safety debates and public-interest questions influencing how AI is developed and deployed.', questions: ['What rules are taking shape?', 'How are safety and accountability being addressed?', 'Who is affected by these decisions?'] },
]

export default function Topics() {
  const collectionSchema = buildCollectionSchema({
    name: 'Explore AI Topics — PulseAI',
    description: 'Explore PulseAI coverage of AI models and research, tools and applications, business and economics, and policy and safety.',
    path: '/topics',
    items: topics.map(topic => ({ name: topic.title, url: `https://www.pulseaibrief.com/topics/${topic.slug}` })),
  })
  return (
    <SiteChrome>
      <Head>
        <title>Explore AI Topics — PulseAI</title>
        <meta name="description" content="Explore PulseAI coverage of AI models and research, tools and applications, business and economics, and policy and safety." />
        <meta property="og:title" content="Explore AI Topics — PulseAI" />
        <meta property="og:description" content="Explore PulseAI coverage of AI models and research, tools and applications, business and economics, and policy and safety." />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }} />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">Explore by subject</p>
        <h1 className="page-title">Follow the parts of AI that matter to you.</h1>
        <p className="page-lede">Explore the major forces shaping artificial intelligence through four connected lenses. Each topic brings together relevant stories from the current PulseAI feed.</p>
      </section>
      <section className="topic-grid" aria-label="Topics">
        {topics.map((topic, index) => (
          <article className="topic-card" key={topic.slug}>
            <span className="topic-number">0{index + 1}</span>
            <p className="eyebrow">{topic.category}</p>
            <h2><Link href={`/topics/${topic.slug}`}>{topic.title}</Link></h2>
            <p>{topic.description}</p>
            <Link className="read-more" href={`/topics/${topic.slug}`}>Explore topic →</Link>
          </article>
        ))}
      </section>
    </SiteChrome>
  )
}
