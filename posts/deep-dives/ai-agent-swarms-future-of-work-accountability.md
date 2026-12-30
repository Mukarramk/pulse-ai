---
title: "Your Next Colleague Might Be an AI. Who Will Be Its Boss?"
seoTitle: "Your Next Colleague Might Be an AI. Who Will Be Its Boss? | PulseAI"
seoDescription: "AI agent teams are changing how organisations delegate work. Explore the management, security and accountability questions businesses must address."
date: "2026-12-30"
dateModified: "2026-12-30"
author: "PulseAI Editorial Desk"
excerpt: "As AI agents begin working in teams, organisations face a new management challenge: deciding who can delegate work to machines, where their authority ends, and who answers for the consequences."
premium: true
category: "Deep Dives"
keywords: "AI agent swarms, AI agents, agentic AI, AI workforce, multi-agent systems, AI orchestration, future of work, AI accountability, AI governance"
tags:
  - "AI agents"
  - "Agentic AI"
  - "AI governance"
  - "Future of work"
image: "/images/ai-agent-team-governance.svg"
imageAlt: "A human manager oversees a coordinated team of AI agents, with connected panels representing evidence, permissions, security, review and intervention."
---
## A new kind of delegation is entering the workplace

A company approves a customer refund. The decision appears straightforward. But behind it, several automated systems may have contributed: one retrieved the customer history, another interpreted the policy, a third calculated the eligible amount, and a fourth prepared the transaction.

The important question is not simply whether the systems completed their tasks.

Who gave them permission to act? Who checked the information? Was the final action within the authority granted to the system? And if the customer was treated incorrectly, who is responsible for putting it right?

These questions become more complicated when organisations use several AI agents in connected workflows.

AI agents are software systems that can pursue assigned objectives by processing information, using tools and taking actions within a defined environment. Some can work alongside other agents, with different systems handling separate parts of a larger process.

This arrangement is commonly discussed under the broad label of *AI agent swarms*. The terminology is not always precise: a coordinated multi-agent workflow is not necessarily a swarm in the technical sense. What matters for businesses is that work can now pass between multiple systems, each with its own instructions, access and limitations.

For a broader introduction to the development of agentic systems, read PulseAI's [The Age of AI Agents](https://www.pulseaibrief.com/deep-dives/age-of-ai-agents).

The management challenge begins when an organisation delegates work without establishing a clear chain of authority.

## What happens when one task passes through several agents?

Consider a fictional insurance company reviewing a complex claim.

A document-processing agent extracts information from the submitted records. A policy-analysis agent identifies relevant coverage conditions. A calculation agent estimates the amount under consideration. A separate review system checks whether the supporting information is complete.

The workflow may save time, but it also introduces dependencies.

If the first system extracts an incorrect date, later agents may treat that date as reliable. If the policy interpretation is incomplete, a calculation can still be mathematically accurate while producing the wrong result. If the review system checks only whether required fields are present, it may fail to detect an error in the underlying interpretation.

The final output can look coherent even when an earlier step was flawed.

This is why assigning separate tasks to separate agents is not, by itself, a sound operating model. Organisations need to understand how information moves through the workflow, which decisions are consequential and where independent checks are necessary.

A useful way to examine an agent-based process is to follow four things:

- **Authority:** Which actions has each system been permitted to perform?
- **Evidence:** What information supports the system's conclusions?
- **Handoffs:** What information is passed to the next system, and what might be lost or distorted?
- **Intervention:** Who can pause the process, correct an error or reverse an action?

These questions reveal more about operational readiness than the number of agents an organisation has deployed.

## The manager's job is changing, but not disappearing

Traditional software generally performs functions that people have explicitly programmed. Agentic systems can be given objectives and permitted to choose among actions within a configured environment.

That difference changes the nature of supervision.

A manager may not need to examine every routine operation. They do need to understand the conditions under which a system can act independently and the situations that require human judgement.

For example, an agent might be permitted to prepare a payment recommendation but not release the payment. It might draft a customer response but require approval before making a contractual commitment. It could identify a possible compliance issue but should not automatically close the case without the appropriate review.

The distinction is between preparing an action and having authority to carry it out.

This also means that an organisation cannot treat every agent as if it were an ordinary software feature. The more consequential the action, the more carefully its authority, evidence requirements and escalation path need to be defined.

The person supervising a workflow does not necessarily need to understand every technical detail of the underlying model. They do need to know what the system is expected to do, what it is not allowed to do, and how to recognise when its output should not be trusted.

## Work may be reorganised unevenly

Predictions about AI and employment often focus on whether machines will replace people. That question matters, but it can obscure the more immediate changes taking place inside individual jobs.

Some tasks may become faster or require less manual effort. Others may become more important because automated systems need people to define objectives, assess evidence, handle exceptions and make decisions with human consequences.

A claims professional, for example, may spend less time collecting routine information but more time investigating unusual cases. A software engineer may use agents to prepare or test code while retaining responsibility for architecture, security and release decisions. A finance professional may receive automated reconciliations but still need to investigate discrepancies and approve material adjustments.

These outcomes will not be identical across organisations. They depend on the quality of the technology, the work involved, the cost of supervision, the regulatory environment and the consequences of mistakes.

There is also no guarantee that productivity gains will automatically translate into better working conditions or broadly shared economic benefits. Those are organisational and economic choices, not technical outcomes.

In December 2026, reporting by *The New York Times* and *The Verge* examined remarks attributed to Meta's chief AI officer, Alexandr Wang, about AI's potential economic impact and the possibility of human work being displaced. Wang subsequently argued that excerpts lacked context, said he took AI risks seriously and apologised for his language. The remarks should not be mistaken for a formal Meta employment policy.

The episode illustrates a wider question that deserves scrutiny: if AI increases the productive capacity of organisations, who controls the systems that create that value, and how will the gains and disruption be distributed?

The future of work is therefore not just a question of which tasks can be automated. It is also a question of who has decision-making power and who benefits from the resulting changes.

## Why agent projects can fail after a promising demonstration

A controlled demonstration can show that several agents complete a task. It does not establish that the same workflow will remain reliable when information is incomplete, users behave unexpectedly or connected systems change.

In June 2025, Gartner forecast that more than 40% of agentic AI projects would be cancelled by the end of 2027. It pointed to issues including escalating costs, unclear business value and inadequate risk controls. This is an industry forecast, not a confirmed cancellation rate or a guaranteed outcome.

Research provides another reason for caution. In *Why Do Multi-Agent LLM Systems Fail?*, Mert Cemri and colleagues examined multi-agent systems across more than 150 tasks and identified 14 failure modes grouped into three broad categories: specification and system-design failures, inter-agent misalignment, and task-verification and termination failures.

The practical lesson is that adding more agents can introduce more points at which a workflow needs to be checked.

Common problems include:

**A missing owner:** Two systems assume the other is responsible for checking a critical result.

**A misleading handoff:** An agent passes on a summary that leaves out a qualification or uncertainty from the original information.

**A chain of incorrect assumptions:** Later systems build on an early mistake without independently checking its source.

**A false completion signal:** A system reports success even though a required condition has not been satisfied.

**An action beyond the intended scope:** A connected tool allows a system to change information or communicate externally when its task only required analysis.

These failures are not solved simply by instructing agents to collaborate more carefully. They require workflow design, testing, access restrictions and verification that is appropriate to the consequences of the task.

## Security must follow the agent's authority

An AI system that generates a draft has a different risk profile from one that can change a customer record, send a message or initiate a transaction.

Agentic applications may process user instructions, retrieve external information, read internal documents and interact with connected services. An instruction hidden inside an untrusted document, for example, could attempt to influence a system that does not properly distinguish retrieved content from authorised instructions.

Other concerns include excessive permissions, exposed information, insecure integrations, compromised components and manipulated context passed between agents.

The OWASP Top 10 for Agentic Applications 2026 identifies risks such as agent goal hijacking, tool misuse, identity and privilege abuse, memory and context poisoning, insecure inter-agent communication, cascading failures and rogue agents.

For organisations, security should be considered at the level of each permitted action.

A system that prepares a report should not automatically receive access to send external messages or modify financial records. A system that reads customer information should not receive broader access merely because the connected platform makes it technically convenient.

The principle is straightforward: access should be limited to what the assigned task actually requires.

Organisations should also test how agents respond to hostile inputs, unexpected tool results and attempts to exceed their permissions. Logs should make it possible to reconstruct what happened, including which system initiated an action and what information it relied on.

## Accountability cannot be delegated to software

When an AI-assisted process causes harm, several parties may have contributed to the outcome.

A technology provider may have developed the underlying system. An integrator may have connected it to business applications. The deploying organisation may have chosen the use case and granted access. A business owner may have approved the process. A human decision-maker may have relied on the output.

These responsibilities can overlap. Their legal implications depend on the applicable law, the contractual arrangements and the facts of the incident.

An organisation should therefore be able to answer a basic question: who had the authority to make the decision, and who was responsible for checking that the decision was appropriate?

California offers one example of how this issue is being addressed. Assembly Bill 316, enacted in 2025 and effective from 1 January 2026, added Section 1714.46 to the California Civil Code. The provision prevents a defendant in a covered action involving alleged harm caused by AI from relying on the defence that the AI autonomously caused the harm. It also preserves other available defences and evidence relevant to causation and comparative fault.

This is a specific California provision, not a universal AI-liability rule.

For organisations operating across jurisdictions, the wider lesson is that contracts, internal policies and technical architecture should not leave responsibility undefined simply because an automated system participated in the process.

## India's AI opportunity needs operational trust

India's technology sector and growing digital economy create opportunities to develop and deploy AI-enabled services across industries. Agentic systems could support software development, customer operations, research, financial processes and internal knowledge work.

But adoption at scale also raises questions about reliability, privacy, fairness, safety and the ability to challenge harmful decisions.

India's AI Governance Guidelines, released in November 2025, set out seven principles known as the Sutras: Trust, People First, Innovation over Restraint, Fairness and Equity, Accountability, Understandable by Design, and Safety, Resilience and Sustainability.

The guidelines emphasise that developers and deployers should remain accountable, with responsibilities considered in light of their functions, the risks involved and the due diligence undertaken.

For Indian organisations, this is not simply a matter of meeting a policy expectation. It is part of building systems that customers, employees and business partners can reasonably trust.

The commercial value of an agent-based process should therefore be assessed alongside its ability to operate safely, explain its decisions and support meaningful human intervention.

## A practical management test before deployment

Before introducing a multi-agent workflow into a consequential business process, leaders should be able to answer six questions.

**1. What decision or task is being delegated?**

Describe the business outcome in specific terms. Avoid deploying an agent merely because a process appears suitable for automation.

**2. What is the system allowed to do?**

Define the permitted actions, information access and limits. Distinguish between producing a recommendation and carrying out the resulting action.

**3. How can its output be checked?**

Identify the evidence needed to validate important results. Where the consequences are significant, use independent checks rather than relying solely on another agent's agreement.

**4. What happens when the workflow is uncertain?**

Specify when the system should stop, request clarification or transfer the case to a qualified person. An uncertain result should not automatically become an authorised action.

**5. Can the organisation reconstruct what happened?**

Maintain appropriate records of inputs, outputs, tool use, permissions, handoffs, approvals and interventions. These records are essential for investigating errors and improving the process.

**6. Is the result genuinely better?**

Measure accuracy, completion quality, time, operating cost, error rates and the human effort needed to supervise the workflow. High activity is not the same as business value.

The National Institute of Standards and Technology's AI Risk Management Framework and its Generative AI Profile offer useful foundations for organisations assessing AI risks across design, deployment and use.

The right level of control will depend on the task. A low-risk internal research assistant does not require the same approval process as a system that can affect a person's finances, employment or access to essential services.

## The real test of an AI workforce

AI agent teams may become useful components of business operations. They can divide work, process information and support activities that would otherwise require substantial manual coordination.

But a collection of capable systems does not automatically become a reliable team.

Reliability depends on the quality of the instructions, the evidence available to each system, the boundaries around its actions and the organisation's ability to detect and correct failures.

The management question is therefore more precise than asking who will supervise AI.

It is asking whether every consequential action has a clear source of authority, a defensible basis and an accountable owner.

That is the standard businesses should establish before allowing digital agents to take on responsibilities that affect people.

Your next colleague might be an AI.

But the authority it receives, the decisions it influences and the consequences of its actions remain matters for human governance.

---

## Frequently asked questions

### What is an AI agent swarm?

The term generally describes multiple AI agents working towards a shared or related objective. They may specialise in separate tasks and exchange information. Not every multi-agent workflow is technically a swarm.

### How is an AI agent different from a chatbot?

A conventional chatbot primarily responds to prompts. An AI agent may also plan steps, retrieve information, use tools and take actions within a defined environment. Its actual capabilities depend on its design and permissions.

### Can multiple AI agents make a business process less reliable?

They can. Errors may pass between systems, responsibilities can become unclear, and later agents may rely on incorrect information. Testing, independent verification and controlled permissions are important safeguards.

### Who is responsible when an AI agent causes harm?

There is no single worldwide answer. Responsibility depends on applicable law and the circumstances, including the roles of developers, deployers, integrators, business owners and human decision-makers.

### What is an AI agent supervisor?

It is a person responsible for overseeing agent-based work. Responsibilities may include defining tasks, reviewing evidence, managing permissions, handling exceptions and ensuring that consequential actions receive appropriate approval.

### Will AI agents replace human employees?

Some tasks may be automated and some roles may change. The impact will vary by occupation, industry and the reliability of the technology. It is not responsible to treat a forecast of job displacement as a certain outcome.

### How can businesses introduce AI agents responsibly?

Start with a defined business need, restrict system permissions, test the workflow, verify important outputs, require human approval where appropriate and maintain records that allow decisions and actions to be reviewed.

---

## Sources and further reading

1. **Gartner — Agentic AI project outlook:** [Gartner predicts over 40% of agentic AI projects will be cancelled by the end of 2027](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027). An industry forecast about commercial viability and risk, not a confirmed outcome.
2. **Cemri et al. — Multi-agent system failures:** [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657). Research identifying failure modes in multi-agent LLM systems.
3. **OWASP — Agent security:** [Top 10 for Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/). Security risks relevant to agentic applications.
4. **NIST — AI risk management:** [Artificial Intelligence Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework). Guidance for managing AI risks.
5. **NIST — Generative AI:** [AI Risk Management Framework: Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence). Risk-management guidance for generative AI.
6. **Government of India — AI governance:** [India AI Governance Guidelines](https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2186639&lang=2&reg=48). India's framework for responsible AI development and deployment.
7. **California Legislature — AI and civil liability:** [California Civil Code, Section 1714.46](https://leginfo.legislature.ca.gov/faces/codes_displayText.xhtml?article=&chapter=3.&division=3.&lawCode=CIV&part=3.&title=). A California statutory provision concerning claims involving harm allegedly caused by AI.
8. **The New York Times / The Philadelphia Inquirer — Reporting on Alexandr Wang's remarks:** [Meta AI chief's private remarks on AI and human work](https://www.inquirer.com/news/nation-world/meta-ai-chief-private-speech-ai-replace-humans-alexandr-wang-zuckerberg-20261229.html). Reporting on remarks, their context and subsequent response.
9. **The Verge — Reporting on Alexandr Wang's remarks:** [Meta AI chief's recorded remarks](https://www.theverge.com/ai-artificial-intelligence/1063402/meta-ai-alexandr-wang-recording). Additional reporting and context.

*Editorial note: This article is original PulseAI editorial analysis informed by the sources listed above. Forecasts are identified as forecasts, legal discussion is limited to the cited jurisdictions and provisions, and the article is not legal advice.*

**PulseAI — Built in India. Read worldwide.**