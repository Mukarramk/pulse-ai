// Which of our own pieces belong to which topic. Used by topic pages and "Keep reading".
// A new blog post, deep dive or review needs `topic:` in its front matter, or a line here
// (tests/internal-links.test.js checks this).
const TOPIC_BY_CATEGORY = { Models: 'models', Tools: 'tools', Money: 'business', Policy: 'policy' }

const TOPIC_NAMES = {
  models: 'AI models and research',
  tools: 'AI tools and applications',
  business: 'AI business and economics',
  policy: 'AI policy and safety',
}

const TOPIC_PIECES = {
  models: [
    '/reviews/chatgpt-vs-claude-vs-gemini-2026',
    '/reviews/gemini-notebook-2026',
    '/blog/openai-skydive-ai-computer-use',
  ],
  tools: [
    '/reviews/best-ai-automation-platforms-2026-zapier-vs-make-vs-n8n',
    '/reviews/best-ai-meeting-assistants-2026-granola-vs-fathom-vs-fireflies-vs-otter',
    '/reviews/best-ai-website-builders-2026-wix-vs-framer-vs-webflow',
    '/reviews/chatgpt-vs-claude-vs-gemini-2026',
    '/reviews/gemini-notebook-2026',
    '/blog/openai-skydive-ai-computer-use',
    '/blog/ai-agents-vs-ai-chatbots',
    '/blog/ai-ready-data-business-guide',
    '/deep-dives/how-to-evaluate-an-ai-tool-before-your-team-buys-it',
    '/deep-dives/age-of-ai-agents',
  ],
  business: [
    '/blog/agentic-ai-reality-check',
    '/blog/two-audience-internet-ai-bots-publishers',
    '/deep-dives/ai-vendor-economics',
    '/deep-dives/ai-agent-unit-economics',
    '/deep-dives/klarna-ai-customer-service-reversal',
    '/deep-dives/commonwealth-bank-ai-job-cuts-reversal',
  ],
  policy: [
    '/blog/ai-agent-enterprise-governance',
    '/blog/google-ai-settlement-childrens-privacy',
    '/blog/google-gemini-code-breach-ai-security-2026',
    '/blog/ai-dependence-anthropic-survey-490000',
    '/deep-dives/ai-chatbots-child-safety-corporate-responsibility',
    '/deep-dives/air-canada-chatbot-refund-ruling',
    '/deep-dives/ai-agent-swarms-future-of-work-accountability',
    '/blog/ai-developments-2027-gemini-security-regulation',
  ],
}

module.exports = { TOPIC_BY_CATEGORY, TOPIC_NAMES, TOPIC_PIECES }
