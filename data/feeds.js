module.exports = [
  { title: "The Verge",         url: "https://www.theverge.com/rss/index.xml" },
  { title: "OpenAI News",       url: "https://openai.com/news/rss.xml" },
  { title: "Anthropic News",    url: "https://raw.githubusercontent.com/Olshansk/rss-feeds/refs/heads/main/feeds/feed_anthropic_news.xml" },
  { title: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml" },
  // Extra supply for Money and Policy, which the feeds above rarely cover daily.
  { title: "TechCrunch AI",     url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { title: "TechCrunch Venture", url: "https://techcrunch.com/category/venture/feed/", fundingFeed: true },
  // Funding sources that accept requests from Vercel (TechCrunch answers 403). Money only.
  { title: "Entrackr",          url: "https://entrackr.com/rss", fundingFeed: true, onlyCategory: "Money" },
  { title: "Crunchbase News",   url: "https://news.crunchbase.com/feed/", fundingFeed: true, onlyCategory: "Money" },
  { title: "EU-Startups",       url: "https://www.eu-startups.com/feed/", fundingFeed: true, onlyCategory: "Money" },
  // Extra supply for Models, which often has nothing new over holidays. Models only.
  { title: "Ars Technica AI",   url: "https://arstechnica.com/ai/feed/", onlyCategory: "Models" },
  { title: "MarkTechPost",      url: "https://www.marktechpost.com/feed/", onlyCategory: "Models" },
  { title: "Ars Technica Policy", url: "https://feeds.arstechnica.com/arstechnica/tech-policy" },
  { title: "The Verge Policy",  url: "https://www.theverge.com/rss/policy/index.xml" },
  // Each supplies one category only.
  { title: "Inc42",             url: "https://inc42.com/feed/", fundingFeed: true, onlyCategory: "Money" },
  { title: "MediaNama",         url: "https://www.medianama.com/feed/", onlyCategory: "Policy" },
  { title: "The New Stack",     url: "https://thenewstack.io/feed/", onlyCategory: "Tools" }
]
