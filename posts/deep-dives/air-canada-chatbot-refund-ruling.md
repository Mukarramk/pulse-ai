---
title: "Air Canada’s Chatbot Gave Wrong Bereavement-Fare Advice. The Tribunal Held the Airline Responsible."
seoTitle: "Air Canada Chatbot Ruling: The Business Lesson for AI Support | PulseAI"
seoDescription: "In Moffatt v. Air Canada, a Canadian tribunal held the airline responsible for misleading chatbot advice. The case shows why AI answers need accountable owners."
date: "2026-12-19"
dateModified: "2026-12-19"
author: "PulseAI"
excerpt: "A customer followed his airline’s chatbot advice and was denied the refund it had led him to expect. The tribunal’s decision offers a practical warning for every company deploying customer-facing AI."
publicSummary: |
  In February 2024, British Columbia’s Civil Resolution Tribunal found Air Canada liable for negligent misrepresentation after its website chatbot gave a customer incorrect advice about claiming a bereavement fare after travel. The airline argued that the correct policy was available elsewhere on its website, but the tribunal rejected the idea that customers should have to work out which part of a company’s website to trust.

  The order was CAD $812.02 in total: CAD $650.88 in damages, CAD $36.14 in interest and CAD $125 in tribunal fees. The larger lesson for businesses is not that every chatbot error automatically creates liability. It is that a company needs controls, ownership and a reliable correction process for information its automated systems give customers.
series: "On the Job"
seriesEpisode: 2
premium: true
---

A customer-facing AI assistant does not become an independent business just because it can hold a conversation. That was the practical point at the centre of a February 2024 decision involving Air Canada—and it remains a useful warning for companies deploying automated support.

The case began with a bereavement. After his grandmother died, Jake Moffatt used Air Canada’s website chatbot while arranging travel. The chatbot said a passenger who had already travelled could submit a ticket for a reduced bereavement rate within 90 days. Air Canada’s separate bereavement policy said the opposite: requests could not be made after travel had been completed.

Moffatt relied on the chatbot, bought two flights and later sought the reduced fare. Air Canada refused. The dispute went to British Columbia’s Civil Resolution Tribunal.

## The answer that conflicted with the policy

The chatbot’s response was specific. It did not merely point Moffatt towards a general policy page; it said that a passenger who had already travelled could apply for a reduced rate by completing a refund form within 90 days of the ticket issue date.

The tribunal record says Moffatt paid CAD $1,630.36 for the two flights. He had also contacted an Air Canada representative to ask about the likely bereavement fare. The tribunal accepted his evidence that he had been told it would be approximately $380 each way.

The contradiction was visible inside Air Canada’s own digital experience: the chatbot offered one answer, while the linked policy page contained a restriction that made the chatbot’s advice wrong. Air Canada later acknowledged in an email to Moffatt that the chatbot had used “misleading words” and said it had noted the issue so it could update the chatbot.

That acknowledgement matters. The problem was not an obscure edge case discovered years later. The company had received a customer complaint identifying a specific inconsistency between its automated answer and its published policy.

## What the tribunal actually decided

In *Moffatt v. Air Canada*, 2024 BCCRT 149, tribunal member Christopher C. Rivers found that Air Canada had negligently misrepresented the procedure for claiming bereavement fares.

Air Canada argued, among other things, that it should not be held liable for information supplied by its chatbot and that the correct information could be found on another page of its website. The tribunal rejected both points. It described the suggestion that the chatbot was a separate legal entity as a “remarkable submission”, noting that the chatbot was still part of Air Canada’s website. It also found no reason a customer should have to know that one part of the airline’s website was more reliable than another.

The tribunal did not award the entire difference between the full ticket price and the approximate fare Moffatt had expected. It calculated the reasonable total cost of the two flights, including applicable taxes and charges, as CAD $979.48. Against the CAD $1,630.36 actually paid, that produced CAD $650.88 in damages. The final order added CAD $36.14 in pre-judgment interest and CAD $125 in tribunal fees, for a total of **CAD $812.02**.

The distinction is important: CAD $812.02 was the complete order, not the fare difference or the damages component alone.

This was a case-specific decision by British Columbia’s Civil Resolution Tribunal, not a blanket ruling that every incorrect chatbot answer automatically makes a company liable. The tribunal applied the law of negligent misrepresentation to the evidence before it: a misleading representation, reasonable reliance and resulting loss.

## The business failure was bigger than one bad answer

The most revealing part of the case is the gap between the chatbot and the policy it was meant to explain.

A company can publish accurate terms and still give customers a misleading experience if its chatbot retrieves, interprets or repeats outdated information. From the customer’s perspective, the distinction between a policy page and a conversational interface is artificial. Both carry the company’s branding. Both appear to speak for the company.

That creates an operational responsibility. The assistant’s answers need an accountable owner, just as published pricing, refund terms and customer-service scripts do.

The case also exposes a common weakness in AI deployment: teams often test whether a system can produce a plausible answer, but do not test whether that answer remains consistent with the company’s current obligations. A fluent response is not necessarily a correct one. And a link to the right policy does not repair a contradictory instruction delivered in the same interaction.

## Five controls every customer-facing AI service needs

**1. One source of truth.** The assistant should draw from approved, current policy content. If two pages or systems disagree, the answer should not be left to whichever source the model happens to retrieve.

**2. Named business ownership.** Legal, compliance, product and customer-service teams need clear responsibility for the accuracy of customer-facing answers. “The AI said it” is not an ownership model.

**3. Tests built around real customer journeys.** Test refund eligibility, exceptions, deadlines, bereavement, cancellations and other high-consequence scenarios—not just routine questions. Include conflicting policy versions and edge cases.

**4. Safe uncertainty and escalation.** When the assistant cannot establish the applicable rule, it should say so and route the customer to a person. It should not invent a confident answer to keep the conversation moving.

**5. A correction and evidence trail.** Keep records of what the assistant told the customer, which policy version it used and when that content changed. When an error is reported, correct the underlying source, assess affected interactions and confirm that the fix works.

These controls are not simply legal precautions. They protect customer trust and reduce the cost of repeat contacts, manual remediation and disputes.

## What the case does not prove

The decision does not tell us which technical mechanism produced the wrong response. It does not establish whether the chatbot was generative AI, a retrieval system or another form of automated conversation. Nor does it quantify how many other customers may have received similar advice.

Those limits matter. It would be inaccurate to use this case as proof that generative AI is inherently unsafe or that all customer-service automation creates the same legal exposure. The narrower and stronger conclusion is that companies remain responsible for the customer experience they design, including the information delivered through automated interfaces.

## The PulseAI takeaway

Air Canada’s chatbot did not need to make a complicated judgement to cause trouble. It gave a clear instruction about a policy that the company itself did not permit. The tribunal’s response was equally clear: customers should not have to reconcile contradictory answers across different parts of a company’s website.

For leaders, the lesson is to treat an AI assistant as a live customer channel—not a low-maintenance software feature. Its knowledge must be governed, its answers tested, its limits visible and its mistakes owned by people inside the business.

Automation can scale access to information. It cannot outsource accountability.

## Sources

- [*Moffatt v. Air Canada*, 2024 BCCRT 149 — Civil Resolution Tribunal decision (14 February 2024)](https://www.canlii.org/en/bc/bccrt/doc/2024/2024bccrt149/2024bccrt149.html) — primary decision and damages calculation.
- [CBC News — Air Canada chatbot gave passenger wrong information about bereavement fares (15 February 2024)](https://www.cbc.ca/news/business/air-canada-chatbot-1.7116416) — contemporaneous reporting.
- [Kiplinger — Air Canada to pay a partial refund for chatbot error](https://www.kiplinger.com/personal-finance/travel/air-canada-to-pay-a-partial-refund-for-chatbot-error) — secondary explanation of the case.
