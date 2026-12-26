module.exports = [
  // Independent reporting: prioritize original reporting over repeated company announcements.
  { title: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", allowedFeedHosts: ["theverge.com"], kind: "reporting" },
  { title: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", allowedFeedHosts: ["techcrunch.com"], kind: "reporting" },
  { title: "MIT Technology Review AI", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", allowedFeedHosts: ["technologyreview.com"], kind: "reporting" },
  { title: "Ars Technica AI", url: "https://arstechnica.com/ai/feed/", allowedFeedHosts: ["arstechnica.com"], kind: "reporting" },
  { title: "WIRED AI", url: "https://www.wired.com/feed/tag/ai/latest/rss", allowedFeedHosts: ["wired.com"], kind: "reporting" },
  { title: "The Decoder", url: "https://the-decoder.com/feed/", allowedFeedHosts: ["the-decoder.com"], kind: "reporting" },
  { title: "IEEE Spectrum AI", url: "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss", allowedFeedHosts: ["spectrum.ieee.org"], kind: "reporting" },
  { title: "ZDNET AI", url: "https://www.zdnet.com/topic/artificial-intelligence/rss.xml", allowedFeedHosts: ["zdnet.com"], kind: "reporting" },
  { title: "MIT News AI", url: "https://news.mit.edu/rss/topic/artificial-intelligence2", allowedFeedHosts: ["news.mit.edu"], kind: "primary" },

  // Primary sources: useful for announcements, but company claims must remain attributed.
  { title: "OpenAI News", url: "https://openai.com/news/rss.xml", allowedFeedHosts: ["openai.com"], kind: "primary" },
  { title: "Anthropic News", url: "https://raw.githubusercontent.com/Olshansk/rss-feeds/refs/heads/main/feeds/feed_anthropic_news.xml", allowedFeedHosts: ["raw.githubusercontent.com"], allowedFeedContentTypes: ["text/plain"], kind: "primary", articleHosts: ["anthropic.com"] },
  { title: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml", allowedFeedHosts: ["huggingface.co"], kind: "primary" },
  { title: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", allowedFeedHosts: ["deepmind.google"], kind: "primary" },
  { title: "Google AI Blog", url: "https://blog.google/innovation-and-ai/technology/ai/rss/", allowedFeedHosts: ["blog.google"], kind: "primary" },
  { title: "Google Research", url: "https://research.google/blog/rss/", allowedFeedHosts: ["research.google"], kind: "research" },
  { title: "Microsoft Research", url: "https://www.microsoft.com/en-us/research/feed/", allowedFeedHosts: ["microsoft.com"], kind: "research" },
  { title: "NVIDIA Blog", url: "https://blogs.nvidia.com/feed/", allowedFeedHosts: ["blogs.nvidia.com"], kind: "primary" },
  { title: "AWS Machine Learning Blog", url: "https://aws.amazon.com/blogs/machine-learning/feed/", allowedFeedHosts: ["aws.amazon.com"], kind: "primary" },
  { title: "Mistral AI News", url: "https://mistral.ai/news/rss", allowedFeedHosts: ["mistral.ai"], kind: "primary" },

  // Research discovery: papers require careful interpretation and should not be treated as peer-reviewed by default.
  { title: "arXiv AI", url: "https://rss.arxiv.org/rss/cs.AI", allowedFeedHosts: ["rss.arxiv.org"], kind: "research" }
]
