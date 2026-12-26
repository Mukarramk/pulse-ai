module.exports = [
  // Independent reporting: prioritize original reporting over repeated company announcements.
  { title: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", kind: "reporting" },
  { title: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", kind: "reporting" },
  { title: "MIT Technology Review AI", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", kind: "reporting" },
  { title: "Ars Technica AI", url: "https://arstechnica.com/ai/feed/", kind: "reporting" },
  { title: "WIRED AI", url: "https://www.wired.com/feed/tag/ai/latest/rss", kind: "reporting" },
  { title: "The Decoder", url: "https://the-decoder.com/feed/", kind: "reporting" },
  { title: "IEEE Spectrum AI", url: "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss", kind: "reporting" },
  { title: "ZDNET AI", url: "https://www.zdnet.com/topic/artificial-intelligence/rss.xml", kind: "reporting" },
  { title: "MIT News AI", url: "https://news.mit.edu/rss/topic/artificial-intelligence2", kind: "primary" },

  // Primary sources: useful for announcements, but company claims must remain attributed.
  { title: "OpenAI News", url: "https://openai.com/news/rss.xml", kind: "primary" },
  { title: "Anthropic News", url: "https://raw.githubusercontent.com/Olshansk/rss-feeds/refs/heads/main/feeds/feed_anthropic_news.xml", kind: "primary", articleHosts: ["anthropic.com"] },
  { title: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml", kind: "primary" },
  { title: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", kind: "primary" },
  { title: "Google AI Blog", url: "https://blog.google/innovation-and-ai/technology/ai/rss/", kind: "primary" },
  { title: "Google Research", url: "https://research.google/blog/rss/", kind: "research" },
  { title: "Microsoft Research", url: "https://www.microsoft.com/en-us/research/feed/", kind: "research" },
  { title: "NVIDIA Blog", url: "https://blogs.nvidia.com/feed/", kind: "primary" },
  { title: "AWS Machine Learning Blog", url: "https://aws.amazon.com/blogs/machine-learning/feed/", kind: "primary" },
  { title: "Mistral AI News", url: "https://mistral.ai/news/rss", kind: "primary" },

  // Research discovery: papers require careful interpretation and should not be treated as peer-reviewed by default.
  { title: "arXiv AI", url: "https://rss.arxiv.org/rss/cs.AI", kind: "research" }
]
