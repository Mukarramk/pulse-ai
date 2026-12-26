module.exports = [
  // Independent reporting: prioritize original reporting over repeated company announcements.
  { title: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", kind: "reporting" },
  { title: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", kind: "reporting" },
  { title: "MIT Technology Review AI", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", kind: "reporting" },
  { title: "Ars Technica AI", url: "https://arstechnica.com/ai/feed/", kind: "reporting" },
  { title: "WIRED AI", url: "https://www.wired.com/feed/tag/ai/latest/rss", kind: "reporting" },
  { title: "IEEE Spectrum AI", url: "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss", kind: "reporting" },

  // Primary sources: useful for announcements, but company claims must remain attributed.
  { title: "OpenAI News", url: "https://openai.com/news/rss.xml", kind: "primary" },
  { title: "Anthropic News", url: "https://raw.githubusercontent.com/Olshansk/rss-feeds/refs/heads/main/feeds/feed_anthropic_news.xml", kind: "primary" },
  { title: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml", kind: "primary" },
  { title: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", kind: "primary" },
  { title: "Google AI Blog", url: "https://blog.google/innovation-and-ai/technology/ai/rss/", kind: "primary" },
  { title: "AWS Machine Learning Blog", url: "https://aws.amazon.com/blogs/machine-learning/feed/", kind: "primary" },
  { title: "PIB India Press Releases", url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=1", kind: "primary" },

  // Research discovery: papers require careful interpretation and should not be treated as peer-reviewed by default.
  { title: "arXiv AI", url: "https://rss.arxiv.org/rss/cs.AI", kind: "research" }
]
