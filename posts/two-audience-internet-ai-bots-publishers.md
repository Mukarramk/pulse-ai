---
title: "The Two-Audience Internet: When Machines Become the Web's Biggest Consumers"
seoTitle: "The Two-Audience Internet: How AI Bots Are Changing the Web | PulseAI"
seoDescription: "Bots now account for 60% of HTML requests on Cloudflare's network, as AI crawlers and agents reshape how publishers reach readers."
date: "2026-12-20"
dateModified: "2026-12-20"
author: "PulseAI Editorial Desk"
excerpt: "AI bots are changing how the internet is accessed, searched and monetised. The bigger question is whether the businesses and creators producing its information will continue to benefit from the value they create."
category: "AI & Internet"
image: "/images/two-audience-internet-machine-consumers.png"
imageAlt: "Commuters using phones and laptops on a train, connected by glowing data streams to rows of server racks."
imageCaption: "The web increasingly serves two audiences: people browsing directly and machines retrieving information on their behalf."
---

For most of the internet's history, a website had a fairly simple idea of what a visitor looked like.

Someone typed a search query, clicked a result, arrived at a page, read an article, watched a video or bought something. The website recorded the visit. The publisher had an opportunity to earn through advertising, subscriptions, commerce or a direct relationship with that reader.

That arrangement was never perfect. Search engines controlled visibility, advertising platforms controlled much of the revenue, and publishers constantly competed for attention. But there was an identifiable exchange: create useful information, attract an audience and find a way to monetise that attention.

That relationship is beginning to change.

A growing share of internet activity now comes from automated systems rather than people. Some are conventional search crawlers. Others collect information for AI training. A newer category consists of [AI agents that retrieve information, compare options and carry out tasks on behalf of human users](/deep-dives/age-of-ai-agents).

The distinction matters.

A search crawler might visit a website to index a page. An AI-training crawler might collect its content for model development. An AI agent might retrieve information about a product, compare it with several alternatives and return a recommendation to someone who never visits the original websites.

In all three cases, a machine consumes information. But the purpose, the commercial implications and the value returned to the original publisher can be very different.

Cloudflare's **2026 Radar Year in Review**, published in December, brought the scale of this shift into sharper focus. The company's analysis found that bots accounted for roughly three in five HTML requests observed across its network during 2026.

The numbers need context. Cloudflare's measurements represent activity across its own network, not a universal census of every website on the internet. Nor does every automated request represent an AI agent. Search indexing, security systems, monitoring tools and other automated services are also part of the picture.

Nevertheless, the direction is difficult to ignore.

The internet is developing two audiences: human visitors and machine consumers.

And the economic relationship between those audiences and the people creating the information they consume remains unresolved.

## 1. The numbers behind the machine shift

The headline statistic is attention-grabbing, but the more interesting story is what sits behind it.

Cloudflare reported that, on websites with steady traffic, human requests across all content types grew by 27% during 2026. Automated requests grew by 94%.

This is not a story about people abandoning the web. Human activity continued to grow. The change is that automated activity grew considerably faster.

The composition of that automated traffic is changing too.

Cloudflare's analysis of verified bots—automated systems that identify themselves to its network—shows how the balance is shifting. By November, search crawlers accounted for approximately 19% of verified bot requests, with AI-training crawlers close behind at around 18%. Google's share of verified bot traffic fell from 37% in January to 26% in November as other operators gained ground.

There was another notable development. Among requests from AI agents acting on behalf of users, Anthropic's Claude overtook ChatGPT in September and averaged half of those requests in the fourth quarter.

These figures measure different things. The three-in-five figure concerns HTML requests across Cloudflare's network. The crawler percentages refer to verified bot requests. The Claude figure refers specifically to requests from AI agents. They should not be treated as interchangeable measures of the internet as a whole.

But together, they point to a more complex web: human browsing, search discovery, AI training and agent-driven activity increasingly operating alongside one another.

That creates a new tension.

Search engines historically crawled websites to help people discover them. AI-training systems collect information to improve models. AI agents retrieve information to answer questions or complete tasks.

These activities can involve the same website, but they do not necessarily provide the same benefit to its owner.

A publisher might welcome a search crawler because it helps readers discover an article. It might have a different opinion about a system collecting thousands of pages for model training. And it might welcome an AI agent that sends a paying customer to its website, while questioning an agent that extracts the information and keeps the user entirely within another platform.

The word "bot" is becoming too broad to explain what is happening.

To understand the new internet, we need to understand who or what is visiting, why it is there and what happens after it leaves.

## 2. Not all bots are created equal

It is tempting to treat automated traffic as one category. That would be a mistake.

The word "bot" is now as unhelpful as calling every visitor "user". A search crawler that helps a reader find your article and an AI agent that summarises your article without sending that reader to your website are both automated visitors. Their impact on a publisher's business, however, can be very different.

The useful question is not simply whether a website should block bots. It is which machines deserve which kind of access, and on what terms.

Three broad groups are worth distinguishing.

**Search crawlers**

These systems discover and index webpages. Their purpose is to help search engines organise information and make it discoverable through search results.

They are part of the infrastructure that has supported the web's discovery model for decades. Their value to publishers has traditionally come through visibility and the possibility of a reader clicking through.

**AI-training crawlers**

These systems collect information that may be used to train or improve AI models. Their activity raises questions about content ownership, licensing, consent and compensation.

A publisher may want its reporting to appear in search results while objecting to its use in training a commercial AI system without an agreed arrangement.

**AI agents and retrieval systems**

This is arguably the most consequential development.

An AI agent can search for information, retrieve content from multiple sources, compare results and use that information to perform a task.

Imagine someone asking an AI assistant to find a reliable project-management platform for a small business.

The agent might retrieve pricing pages, product documentation, reviews and comparisons from several websites. It could synthesise the findings into one recommendation.

The user receives the benefit of the research. The websites have supplied the information. But the user may never visit most of those websites.

This is a different kind of internet interaction.

It is not necessarily harmful. An agent can introduce a business to a customer who would otherwise never have found it. It can also make information more accessible and reduce the time people spend searching.

The problem is that the economic benefits are not automatically distributed among the sources that made the answer possible.

| Type of automated visitor | Primary purpose | Potential value to publishers |
|---|---|---|
| Search crawlers | Discover and index webpages | Search visibility and potential referral traffic |
| AI-training crawlers | Collect material for model development | Possible licensing or compensation, but not necessarily direct traffic |
| AI agents and retrieval systems | Retrieve information to answer questions or complete tasks | Potential discovery, referrals or commercial use; value may not return to the source |

*The economic relationship between publishers and automated traffic depends on what the machine does with the information—not simply on whether it visits.*

## 3. From searching the web to sending agents

The traditional search journey was built around a sequence of human decisions.

A person searches. A search engine displays links. The person chooses which links to open. Websites compete to provide the most relevant answer and persuade the visitor to stay.

AI assistants are changing that journey.

Instead of presenting a list of links and asking the user to investigate, an assistant can interpret the request, retrieve information, compare sources and present a synthesised response.

Agentic systems take this further. They can potentially move beyond answering questions to carrying out actions: checking availability, comparing prices, filling in forms or completing parts of a transaction. The economics and operational trade-offs behind these workflows are explored in our [analysis of AI agent unit economics](/deep-dives/ai-agent-unit-economics).

Consider the difference between two people planning a holiday.

The first searches for hotels, opens several booking websites, compares reviews and checks prices.

The second asks an AI agent to find suitable hotels within a budget, compare cancellation policies and shortlist the best options. This kind of delegated computer interaction is also the subject of our coverage of [OpenAI's Skydive and computer-use AI](/blog/openai-skydive-ai-computer-use).

The second user may receive a more efficient experience. But the websites supplying the information may receive fewer direct visits.

This is the distinction between the internet as a destination and the internet as an information infrastructure.

For years, businesses built websites to attract people. Increasingly, they may also need to build websites and information systems that machines can understand, retrieve and use.

That creates new opportunities, but it changes the competition.

A company may no longer compete only for a position on a search results page. It may compete to be included in an AI-generated recommendation.

And appearing in that recommendation does not necessarily guarantee a visit, a sale or even an identifiable referral.

## 4. The publisher's dilemma: traffic without readers

This is where the technology story becomes an economic one.

Independent publishers, specialist websites and media organisations invest money and time in journalism, research, analysis and original reporting. Their business models often depend on readers arriving at their websites.

Those readers create opportunities for advertising, subscriptions, memberships and commercial relationships.

But what happens when information is consumed without the reader arriving?

An AI assistant might summarise a detailed investigation. A product-comparison agent might extract specifications from several review websites. A research assistant might synthesise information from specialist publications.

The user receives an answer. The original publisher may receive no corresponding visit.

This is not an entirely new problem. Search engines have long displayed snippets and answers that sometimes reduce the need to click through to a website. Social platforms have also created environments in which publishers depend on distribution systems they do not control.

AI introduces another layer: the possibility that an entire task can be completed using information retrieved from multiple sources, with the final result presented through one interface.

The pressure on publishers is already worth examining through real business results.

Reach plc, one of the UK's major publishing groups, reported that Google referral volumes fell by 55% year-on-year in the first half of 2026. Its on-platform page views declined by 40%, while digital revenue fell by 11.4%.

Reach's numbers do not prove AI killed its traffic. The company attributed the audience pressure mainly to changes at Google. Search algorithm changes, audience behaviour and wider platform distribution dynamics all matter.

But the figures show what can happen when a publisher's business is heavily exposed to a single distribution channel.

For a publisher, the concern is not simply whether an AI system uses its content.

It is whether the system's use of that content creates value for the publisher, or gradually weakens the relationship between the publisher and its audience.

The distinction is critical.

A publisher can benefit from being cited by an AI assistant if that citation brings readers to its website. It can potentially benefit from licensing agreements. It may gain new audiences through agent-driven discovery.

But if information is repeatedly consumed without attribution, traffic or compensation, the economics become harder to sustain.

## 5. Who owns the information consumed by AI?

This question is becoming one of the defining commercial and legal debates of the AI era.

Publishers invest money and time in creating information. Journalists conduct interviews. Researchers collect evidence. Writers develop analysis. Specialist websites maintain product databases and technical documentation.

AI systems can make that information easier to find and use.

But access to information and permission to use it commercially are not necessarily the same thing.

There are several separate questions:

- Can an AI crawler access a webpage?
- Can the content be used for model training?
- Can an AI system retrieve it to answer a user's question?
- Must the source be attributed?
- Can the publisher restrict certain uses?
- Should commercial use require a licence or payment?

These questions should not be collapsed into one debate about whether AI companies should be allowed to crawl the web.

A publisher may want its work indexed by search engines and discoverable through AI systems while maintaining different conditions for training or large-scale commercial reuse.

Technical mechanisms are beginning to offer more granular ways to express these preferences.

Google, for example, now documents separate controls for different uses of web content. Its Google-Extended token relates to the use of content for training and grounding in certain Google generative AI products outside Search. A separate Search generative AI control addresses whether content can be used in features such as AI Overviews and AI Mode. A noindex rule has a different and much broader effect: it tells Google not to index a page in Search.

These controls are not interchangeable, and they apply within Google's systems. They do not amount to a universal switch for controlling every AI company's use of a website.

Cloudflare is also developing ways for content owners to manage and potentially monetise automated access. Its Pay Per Crawl and Pay Per Use initiatives point towards a model in which publishers can set conditions for access or downstream use. These programmes are still developing, however; they should be seen as early experiments rather than an established industry-wide payment system.

Technical controls alone do not settle the larger questions.

A website can communicate preferences, but whether those preferences are respected, legally enforceable or commercially practical depends on the system, jurisdiction and arrangement involved.

There is also a difficult question of power.

Large media organisations may have the resources to negotiate licensing agreements with technology companies. Independent publishers and specialist creators may not.

If access to valuable information increasingly depends on commercial negotiations, smaller publishers risk being disadvantaged.

The open web could become a place where access is technically possible but commercially unequal.

## 6. The search for a new internet business model

If the old relationship between content creation and audience discovery is changing, what replaces it?

There is no single answer yet. Several possible models are emerging.

**Content licensing**

AI companies could pay publishers for permission to use particular collections of content. This can provide a direct commercial relationship, although negotiating power and financial benefits may be unevenly distributed.

**Paid machine access**

Websites could establish commercial access arrangements for automated systems that retrieve content at scale. In theory, access could be priced according to usage or the value of the information.

The challenge is developing standards that are transparent, enforceable and practical for both sides.

**Attribution and referral models**

AI systems could provide more meaningful links and attribution to the sources behind their answers. If users have a reason to visit the original source, publishers may retain some of the benefits of discovery.

Attribution alone, however, does not guarantee meaningful traffic or revenue.

**Subscriptions and direct relationships**

Publishers could place greater emphasis on memberships, newsletters, premium research and communities.

The underlying idea is to build a relationship with readers that does not depend entirely on search engines or AI platforms.

**Agent-driven commerce**

AI agents could become intermediaries in transactions. A recommendation might lead directly to a purchase, booking or subscription.

This could create new opportunities for publishers and businesses, provided the original sources and commercial participants receive a fair share of the resulting value.

None of these models has yet established itself as the universal solution.

The likely future is a mixture of approaches, with different arrangements for different kinds of content and industries.

## 7. What happens to independent publishers?

The changing internet presents a particularly important challenge for independent publishers.

Large media organisations have established brands, direct audiences, subscription businesses and legal resources. Smaller publishers often depend more heavily on search discovery and advertising.

That makes them vulnerable to changes in how information is distributed.

But the response should not simply be to block every AI crawler.

There are several strategic priorities worth considering.

**Build a recognisable editorial identity.**

If an AI system can summarise generic information, publishers need to offer something that is difficult to reproduce through aggregation alone: original reporting, distinctive analysis, expert perspectives and trusted editorial judgement.

**Develop direct audiences.**

Newsletters, memberships and returning readers create relationships that are less dependent on external platforms.

**Make content understandable to machines.**

Clear structure, accurate metadata, original research, properly maintained pages and transparent sourcing can improve discoverability across search and AI systems.

**Understand access permissions.**

Publishers should know which automated systems access their websites and establish policies for different categories of crawling and content use.

**Measure more than page views.**

Referral quality, returning audiences, subscriptions, brand visibility and conversions may become increasingly important indicators.

For independent publishers, the opportunity is not to become another source of generic AI-readable information.

It is to become a source that readers and machines have a reason to trust.

## 8. Will the internet become a marketplace for information?

There is a possibility that the next phase of the internet will look very different from the one we know.

Today, most websites make information available through pages, links and standard access mechanisms. Commercial arrangements generally happen through advertising, subscriptions, transactions or licensing agreements.

An agentic internet could introduce more explicit relationships between content owners and automated consumers.

Some information may remain freely accessible. Some may require subscriptions. Some may be licensed for specific uses. Other material may be made available through commercial APIs or machine-readable feeds.

This could create a more sustainable economic relationship between information creators and AI companies.

But there is a risk.

If access becomes fragmented across commercial agreements, independent creators and smaller businesses may struggle to participate. The open web could become less open, and information access could become increasingly determined by the resources of the organisations seeking it.

There is also a question of accountability. As businesses give agents access to systems and workflows, [enterprise AI agent governance](/blog/ai-agent-enterprise-governance) becomes essential.

If an AI agent makes a recommendation using information from several sources, how should those sources be acknowledged? Who is responsible when the information is inaccurate? What happens when a system presents outdated information as current?

These are not merely technical questions. They concern trust, competition and the future organisation of the internet.

## PulseAI's perspective: The web needs a new value exchange

The internet does not have to choose between human readers and machine visitors.

AI agents can make information more accessible. They can help people discover businesses, compare products and navigate an increasingly complex digital world.

Publishers can benefit from these developments too, if AI-driven discovery creates new audiences and commercial opportunities.

But a sustainable internet cannot depend indefinitely on one-sided value extraction.

The most important signal is not simply that bots now account for a majority of HTML requests on Cloudflare's network. It is that different types of automated traffic are serving increasingly different purposes—and creating different economic outcomes.

A search crawler may help a publisher reach a reader. A training crawler may collect material for model development. An AI agent may use a publisher's reporting to answer a question without sending anyone to the source.

Treating all three as the same kind of visitor makes it harder to develop a sensible response. Blocking every bot is not a strategy. Neither is allowing every system unrestricted access.

The more useful question is: which machines deserve which kind of access, on what terms, and with what responsibilities?

That does not mean every automated request should carry a price tag. Nor does it mean every AI-generated answer must become a licensing transaction.

It means the industry needs clearer expectations around access, attribution, compensation and accountability.

The next generation of the internet will not be defined only by how intelligently machines can retrieve information.

It will also be defined by whether the people who create that information can continue to make a living doing so.

For decades, the web was built around attracting human attention.

Now it must confront a different question: **How do we create a fair internet when machines can consume the information without necessarily bringing the audience with them?**

That is the challenge of the two-audience internet. And it is a challenge the technology industry can no longer afford to ignore.

---

*PulseAI examines the technologies reshaping business, society and the digital economy. This feature is an original editorial analysis based on publicly available research and industry developments.*

**PulseAI Editorial Desk**

## Sources and further reading

- [Cloudflare Radar: 2026 Year in Review](https://blog.cloudflare.com/radar-2026-year-in-review/) — network traffic and bot composition data.
- [Reach plc: Half Year Results 2026](https://www.lse.co.uk/rns/reach-plc-half-year-report-k5e3wuj0wc7irxi.html) — referral, page-view and digital revenue figures.
- [Google Search Central: Controls for generative AI use](https://developers.google.com/search/docs/fundamentals/gen-ai-controls) — distinctions between Search generative AI controls, Google-Extended and noindex.
- [Cloudflare: Pay Per Use](https://blog.cloudflare.com/pay-per-use/) — the beta programme for paid downstream use of publisher content.
