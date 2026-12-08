import { StepMeta } from '../types/audit';

export const AUDIT_STEPS: StepMeta[] = [
  {
    id: 1,
    slug: 'scope',
    shortTitle: 'Scope & System',
    title: 'Scope, Jurisdiction & AI System Classification',
    subtitle: 'Determine whether your workflow triggers the EU AI Act (Art. 2) and GDPR (Art. 3), and whether it legally qualifies as an AI system.',
    pillars: ['ai-act', 'gdpr'],
    whyThisStepMatters:
      'Neither the EU AI Act nor the GDPR has a startup or small-business exemption. Even non-EU teams are caught whenever AI outputs are used in the EU (Art. 2(1)(c)), while purely deterministic rule-based software or genuinely personal non-professional use stays outside the AI Act.',
    definitions: [
      {
        id: 'ai-system',
        term: 'AI System vs. Traditional Software',
        citation: 'AI Act Art. 3(1) & Recital 12',
        pillar: 'ai-act',
        summary:
          'A machine-based system designed to operate with varying levels of autonomy that may exhibit adaptiveness and infers from input how to generate outputs (predictions, content, recommendations, or decisions) influencing physical or virtual environments.',
        example:
          'An LLM matching CVs to jobs or a scoring classifier infers outputs (AI system). A SQL query filtering candidates strictly by "years >= 5 AND city == Amsterdam" follows fixed human-coded rules (traditional software).',
        watchOutTrap:
          'Simple keyword/boolean filters are outside the AI Act, but adding an LLM ranking or semantic similarity step immediately brings the workflow inside Art. 3(1).',
      },
      {
        id: 'ai-agent',
        term: 'AI Agent',
        citation: 'EC AI Act Service Desk & Annex XIV (Digital Omnibus)',
        pillar: 'ai-act',
        summary:
          'Article 3 does not define "AI agent" separately. The European Commission confirms that agentic systems meet the Art. 3(1) definition of an AI system (typically orchestrating a GPAI model with tools) and are regulated based on their intended use case.',
        example:
          'An autonomous recruiting agent calling Claude/GPT with web-search and email tools is regulated as an AI system in Annex III Point 4(a).',
      },
      {
        id: 'extraterritorial-output',
        term: 'Extraterritorial Output Hook',
        citation: 'AI Act Art. 2(1)(c) & Recital 22',
        pillar: 'ai-act',
        summary:
          'The AI Act applies to third-country providers and deployers located outside the EU whenever the output produced by the AI system is intended to be used in the Union.',
        example:
          'A US staffing vendor running an AI screening model on US servers and sending the candidate shortlist to an EU client is fully caught by the AI Act.',
        watchOutTrap:
          '"We have no EU legal entity" is not a defense under Art. 2(1)(a) or (c); non-EU high-risk providers must also appoint an EU Authorised Representative (Art. 22).',
      },
      {
        id: 'personal-non-prof',
        term: 'Personal Non-Professional Exemption',
        citation: 'AI Act Art. 2(10)',
        pillar: 'ai-act',
        summary:
          'Natural persons using an AI system strictly in the course of a purely personal, non-professional activity are exempt from deployer obligations.',
        example:
          'A job seeker using an AI tool privately to polish their own CV is exempt as a deployer, whereas a sole trader or recruiter using AI for client work is NOT exempt.',
      },
      {
        id: 'small-mid-cap',
        term: 'SME & Small Mid-Cap Penalty Relief',
        citation: 'AI Act Art. 99(6) & 99(6a) (Reg. (EU) 2026/1744)',
        pillar: 'ai-act',
        summary:
          'For SMEs and startups, fines are capped at the LOWER of the fixed euro amount or turnover percentage. The July 2026 Digital Omnibus extended this relief to small mid-caps (<750 employees and ≤€150M turnover or ≤€129M balance sheet) for Tier 2 and 3 fines.',
        example:
          'A €10M turnover SME facing a Tier 2 (3% / €15M) breach has a statutory cap of €300K rather than €15M.',
      },
    ],
  },
  {
    id: 2,
    slug: 'prohibited',
    shortTitle: 'Prohibited AI',
    title: 'Prohibited Practices Screening (Red Lines)',
    subtitle: 'Check whether any feature crosses an absolute EU AI Act Article 5 ban. These carry no conformity pathway and are already enforceable.',
    pillars: ['ai-act'],
    whyThisStepMatters:
      'Article 5 bans have been in force since 2 February 2025 (plus two Digital Omnibus additions from 2 December 2026). Violations carry the highest penalties in the Act—up to €35M or 7% of global annual turnover—and cannot be cured by compliance documentation.',
    definitions: [
      {
        id: 'emotion-workplace',
        term: 'Workplace & Education Emotion Recognition Ban',
        citation: 'AI Act Art. 5(1)(f) & Commission Guidelines',
        pillar: 'ai-act',
        summary:
          'Prohibits AI systems inferring emotions or intentions of natural persons in workplaces and educational institutions, except strictly for medical or safety reasons.',
        example:
          'Analyzing candidate facial expressions, vocal tone, or micro-gestures in a video interview to score "enthusiasm", "stress", or "cultural fit" is strictly prohibited.',
        watchOutTrap:
          'Commission guidelines expressly extend "workplace" to job applicants during recruitment and selection—not just existing employees.',
      },
      {
        id: 'manipulative-ai',
        term: 'Subliminal Manipulation & Vulnerability Exploitation',
        citation: 'AI Act Art. 5(1)(a)–(b)',
        pillar: 'ai-act',
        summary:
          'Bans AI deploying subliminal, purposefully manipulative, or deceptive techniques—or exploiting vulnerabilities due to age, disability, or socio-economic situation—to materially distort behavior and cause significant harm.',
        example:
          'Conversational agents designed to coerce financially vulnerable job seekers into predatory contract terms.',
      },
      {
        id: 'omnibus-bans',
        term: 'Digital Omnibus Dec 2026 Bans',
        citation: 'AI Act Art. 5(1)(ba)–(bb) (Reg. (EU) 2026/1744)',
        pillar: 'ai-act',
        summary:
          'Effective 2 December 2026, the Digital Omnibus added explicit bans on AI systems intended (or foreseeably usable without adequate safeguards) to generate non-consensual intimate imagery ("nudifiers") or AI-generated CSAM.',
        example:
          'Unfiltered image/video generation pipelines deployed without robust safety guardrails against non-consensual synthetic imagery.',
      },
    ],
  },
  {
    id: 3,
    slug: 'risk-tier',
    shortTitle: 'Domain & Risk Tier',
    title: 'Domain, High-Risk Classification & Art. 6(3) Exemptions',
    subtitle: 'Classify your workflow across Annex III high-risk domains, test the Profiling Override and Art. 6(3) escape hatch, and check Art. 50 transparency.',
    pillars: ['ai-act', 'gdpr'],
    whyThisStepMatters:
      'High-Risk classification is the central pivot of the entire framework: it determines whether you face full conformity assessments, unlocks the Art. 25 Provider Trap if you wrap a GPAI API, triggers Deployer duties (Art. 26), and cascades into FRIA (Art. 27) and GDPR DPIA (Art. 35).',
    definitions: [
      {
        id: 'annex-iii-4',
        term: 'Annex III Point 4: Employment & Access to Self-Employment',
        citation: 'AI Act Art. 6(2) & Annex III, Point 4(a)–(b)',
        pillar: 'ai-act',
        summary:
          'Classifies as High-Risk any AI used for recruitment/selection (targeted job ads, analyzing/filtering applications, evaluating candidates) or workforce management (promotion, termination, task allocation, performance monitoring).',
        example:
          'An agency platform matching freelance consultant CVs to assignments is covered because "access to self-employment" expressly includes independent contractors and freelancers.',
        watchOutTrap:
          'Having a human make the final hiring decision does NOT remove Annex III High-Risk status (May 2026 Draft Guidelines functional test).',
      },
      {
        id: 'candidate-vs-employer',
        term: 'Candidate-Side vs. Employer/Platform-Side Distinction',
        citation: 'May 2026 Draft Commission Guidelines on High-Risk AI',
        pillar: 'ai-act',
        summary:
          'A candidate job-recommendation or CV-tailoring assistant controlled privately by the applicant is NOT High-Risk. By contrast, an employer- or platform-side system ingesting CVs to compute suitability scores or selectively rank opportunities IS High-Risk under Annex III 4(a).',
        example:
          'Optimization lever: shifting architecture from a recruiter-facing scoring engine to a candidate-controlled self-service career assistant can drop the system out of Annex III High-Risk.',
      },
      {
        id: 'profiling-override',
        term: 'Profiling & The Art. 6(3) Override Rule',
        citation: 'AI Act Art. 6(3) final subpara, Art. 3(52) & GDPR Art. 4(4)',
        pillar: 'gdpr',
        summary:
          'Profiling is any automated processing of personal data to evaluate or predict personal aspects (work performance, skills, economic situation, reliability, behavior). Under Art. 6(3), an Annex III system is ALWAYS High-Risk if it performs profiling—no balancing test allowed.',
        example:
          'Computing a "87% match score" for a consultant CV against a role evaluates individual skills and predicts suitability—that is profiling, permanently closing the Art. 6(3) exit.',
        watchOutTrap:
          'Even if a task feels "preparatory", any automated scoring, ranking, or suitability rating of individuals counts as profiling and voids Art. 6(3).',
      },
      {
        id: 'art-6-3-derogation',
        term: 'Article 6(3) Narrow Derogation',
        citation: 'AI Act Art. 6(3), Art. 6(4) & Art. 49(2)',
        pillar: 'ai-act',
        summary:
          'An Annex III system (without profiling) escapes High-Risk if it poses no significant risk of harm and only performs: (a) a narrow procedural task, (b) improving prior human work, (c) pattern detection without replacing human review, or (d) a preparatory task.',
        example:
          'Parsing CV PDFs into structured database fields without ranking, translating application letters, or drafting a job description from human-supplied bullet points.',
        watchOutTrap:
          'Invoking Art. 6(3) is NOT zero compliance: providers must still document their non-high-risk assessment before deployment (Art. 6(4)) and register the system in the EU database (Art. 49(2)).',
      },
      {
        id: 'art-27-fria',
        term: 'Fundamental Rights Impact Assessment (FRIA)',
        citation: 'AI Act Art. 27 (Draft Template Nov 2026)',
        pillar: 'ai-act',
        summary:
          'Mandatory before first use of a High-Risk system ONLY for: (1) bodies governed by public law, (2) private entities providing public services, and (3) deployers of creditworthiness (Point 5(b)) or life/health insurance (Point 5(c)) systems.',
        example:
          'A standard private recruitment firm does NOT trigger mandatory Art. 27 FRIA (though it still triggers GDPR Art. 35 DPIA), whereas a public employment agency or bank does. Under the Digital Omnibus, FRIA may cross-refer to an existing GDPR DPIA.',
      },
      {
        id: 'art-50-transparency',
        term: 'Article 50 Transparency & Omnibus Deadlines',
        citation: 'AI Act Art. 50 & Art. 113 (Reg. (EU) 2026/1744)',
        pillar: 'ai-act',
        summary:
          'Art. 50 transparency rules (informing users they interact with AI, marking synthetic media/deepfakes) have been IN FORCE since 2 August 2026. The Digital Omnibus deferred Annex III High-Risk enforcement to 2 December 2027 (and Annex I products to 2 August 2028).',
        example:
          'Candidate-facing AI chatbots must disclose their AI nature today, even before the December 2027 High-Risk deadline arrives.',
      },
    ],
  },
  {
    id: 4,
    slug: 'value-chain',
    shortTitle: 'Role & Value Chain',
    title: 'Operator Role & AI Value Chain Architecture',
    subtitle: 'Identify whether you remain a Deployer or trigger Article 25 reclassification into a High-Risk AI Provider (or GPAI Model Provider).',
    pillars: ['ai-act'],
    whyThisStepMatters:
      'The single biggest shock for engineering teams is Article 25(1)(c): wrapping a general-purpose LLM API (like Claude or OpenAI) with prompts, RAG, or agent tools for an Annex III purpose legally turns YOU into the High-Risk Provider—shifting Articles 8–17, conformity assessment, and CE marking onto your team.',
    definitions: [
      {
        id: 'provider-vs-deployer',
        term: 'Provider vs. Deployer',
        citation: 'AI Act Art. 3(3) & Art. 3(4)',
        pillar: 'ai-act',
        summary:
          'A Provider develops (or has developed) an AI system and places it on the market or puts it into service under its own name/trademark. A Deployer uses an AI system under its own authority in a professional activity.',
        example:
          'Buying an off-the-shelf CE-marked HR platform and operating it per vendor instructions makes you a Deployer (Art. 26 duties). Building an in-house AI CV ranker makes you a Provider (Arts. 8–17 + Art. 26 if self-used).',
      },
      {
        id: 'art-25-trap',
        term: 'The Article 25(1)(c) "Provider Trap"',
        citation: 'AI Act Art. 25(1)(a)–(c) & Art. 3(68)',
        pillar: 'ai-act',
        summary:
          'Any deployer, integrator, or third party is automatically reclassified as a High-Risk Provider if they: (a) white-label/rebrand a high-risk system, (b) substantially modify a high-risk system, OR (c) modify the intended purpose of a non-high-risk or GPAI system so that it becomes high-risk.',
        example:
          'Anthropic did not market Claude as a recruitment ranker. When you build a custom pipeline prompting Claude via API to score CVs against vacancies, you assign a High-Risk intended purpose and become the downstream High-Risk Provider.',
        watchOutTrap:
          'Even pasting CVs into a general chatbot or attaching a candidate-filtering tool to an AI agent can trigger Art. 25(1)(c). The upstream GPAI vendor is not your compliance shield (though Art. 25(4) requires them to supply technical documentation).',
      },
      {
        id: 'fine-tuning-threshold',
        term: 'Fine-Tuning: System Level vs. 1/3 Compute Rule',
        citation: 'AI Act Art. 3(23), Art. 25(1)(b) & Commission GPAI Q&A',
        pillar: 'ai-act',
        summary:
          'Fine-tuning a high-risk system on proprietary hiring data can trigger "substantial modification" (High-Risk Provider). At the GPAI model level, you only become a GPAI Model Provider (Art. 53) if fine-tuning exceeds 1/3 of the base model’s original pretraining compute.',
        example:
          'Standard LoRA fine-tuning uses far less than 1/3 of base compute (no Art. 53 GPAI Model Provider duties), but if applied to a High-Risk HR system it still triggers Art. 25(1)(b).',
      },
      {
        id: 'open-source-limits',
        term: 'Open-Source Exemption Limits',
        citation: 'AI Act Art. 2(12) & Art. 53(2)',
        pillar: 'ai-act',
        summary:
          'Free and open-source AI systems are exempt from the AI Act UNLESS they are High-Risk, Prohibited (Art. 5), or subject to Art. 50 transparency. Open-source GPAI models get partial relief under Art. 53(2) unless they pose systemic risk (>10²⁵ FLOPs), but must still keep a copyright policy and training summary.',
        example:
          'Self-hosting an open-weight model (e.g., Mistral/Llama) does NOT exempt you from High-Risk Provider duties if you deploy it for CV screening.',
      },
    ],
  },
  {
    id: 5,
    slug: 'gdpr-human',
    shortTitle: 'GDPR & Oversight',
    title: 'Personal Data, GDPR & Human Decision-Making',
    subtitle: 'Assess GDPR triggers: data identifiability, special categories, DPA validity, Article 22 automated decisions, CNIL human review standards, and DPIA.',
    pillars: ['gdpr', 'ai-act'],
    whyThisStepMatters:
      'Unlike Annex III AI Act rules (deferred to Dec 2027), the GDPR is actively enforced TODAY—and the EDPB selected AI-driven candidate screening as its 2027 Coordinated Enforcement Action (following major national fines like the Dutch AP €824.99M Uber ADM fine in Aug 2026).',
    definitions: [
      {
        id: 'pseudo-vs-anon',
        term: 'Personal Data vs. Pseudonymization vs. Anonymization',
        citation: 'GDPR Art. 4(1), Recital 26 & EDPB Rec. 01/2020',
        pillar: 'gdpr',
        summary:
          'Any prompt containing a name, CV, email, or identifiable detail is personal data. Local pseudonymization (masking IDs in the EU while keeping keys in the EU) lowers transfer risk but REMAINS personal data. Only true irreversible anonymization (Recital 26) exits GDPR scope.',
        example:
          'Stripping names, emails, employers, and unique career identifiers into generalized skill tokens locally before calling an LLM can substantially cut GDPR & transfer exposure.',
      },
      {
        id: 'art-22-schufa',
        term: 'Solely Automated Decision-Making & SCHUFA Standard',
        citation: 'GDPR Art. 22 & CJEU C-634/21 (SCHUFA)',
        pillar: 'gdpr',
        summary:
          'Prohibits decisions based solely on automated processing (including profiling) producing legal or similarly significant effects (e.g., rejecting an applicant). Under SCHUFA, generating a score counts as an automated decision if a human routinely relies heavily on or rubber-stamps it.',
        example:
          'An AI matcher that automatically rejects CVs scoring below 70%—or whose top-5 shortlist recruiters rubber-stamp without inspecting rejected profiles—violates Art. 22.',
      },
      {
        id: 'meaningful-human',
        term: 'Meaningful Human Intervention (CNIL 3-Part Test)',
        citation: 'CNIL AI Recruitment Guidance & EDPB 2027 CEF',
        pillar: 'gdpr',
        summary:
          'To exit GDPR Art. 22, human intervention cannot be nominal. The reviewer must: (1) inspect granular underlying evidence (not just a single match score), (2) hold real authority and time to override the AI, and (3) be able to explain the rationale to the individual (also required by Dun & Bradstreet C-203/22 & AI Act Art. 86).',
        example:
          'Showing a recruiter exact skill overlaps, gaps, and raw CV snippets—with explicit override controls—keeps you outside GDPR Art. 22 (even though EU AI Act High-Risk still applies!).',
        watchOutTrap:
          'Crucial divergence: Meaningful human intervention removes GDPR Art. 22 prohibition, but does NOT remove EU AI Act Annex III High-Risk status (where it is a mandatory Art. 14/26(2) safeguard).',
      },
      {
        id: 'consumer-dpa-trap',
        term: 'Consumer Tier & Missing DPA Breach',
        citation: 'GDPR Art. 28',
        pillar: 'gdpr',
        summary:
          'Deploying AI for business purposes makes you a Controller; the AI vendor must be bound by a GDPR Art. 28 Data Processing Addendum (DPA). Consumer plans (e.g., Claude Free/Pro/Max, ChatGPT Plus) lack a DPA and breach Art. 28 immediately when fed personal data.',
        example:
          'Switch to Enterprise/Team/Direct API plans with a signed DPA, 48-hour breach notice, sub-processor objection rights, and contractual no-training clauses.',
      },
      {
        id: 'dpia-trigger',
        term: 'Mandatory DPIA & 24-Month Retention Cap',
        citation: 'GDPR Art. 35(3)(a), Art. 5(1)(e) & CNIL HR Framework',
        pillar: 'gdpr',
        summary:
          'Systematic and extensive evaluation of personal aspects via automated profiling legally mandates a DPIA before launch. Under CNIL HR guidance, inactive candidate CVs cannot be kept in a talent bank beyond 2 years after last contact without explicit renewed consent (Art. 6(1)(a)).',
        example:
          'Active consultant matching relies on contract necessity (Art. 6(1)(b)), while retaining CVs for future unsolicited matching requires explicit opt-in consent.',
      },
    ],
  },
  {
    id: 6,
    slug: 'transfers-cloud',
    shortTitle: 'Cloud & Transfers',
    title: 'Infrastructure, Data Transfers & US Surveillance Law',
    subtitle: 'Evaluate GDPR Chapter V transfers (DPF, SCCs, TIA), Zero Data Retention limits, and US CLOUD Act / FISA 702 jurisdiction conflicts.',
    pillars: ['transfers', 'gdpr'],
    whyThisStepMatters:
      'Every prompt sent to a US-processed API is an international data transfer—even if "it is just prompts." Crucially, server location does NOT equal legal sovereignty: US-headquartered clouds remain subject to the US CLOUD Act even inside EU data centers.',
    definitions: [
      {
        id: 'residency-vs-sovereignty',
        term: 'Data Residency ≠ Data Sovereignty (US CLOUD Act)',
        citation: '18 U.S.C. § 2713 & EDPB-EDPS Joint Assessment',
        pillar: 'transfers',
        summary:
          'The US CLOUD Act compels any provider under US corporate jurisdiction to disclose data in its "possession, custody, or control" regardless of where servers sit—including EU regions (Frankfurt/Amsterdam/Dublin) of US hyperscalers or EU subsidiaries of US parents.',
        example:
          'Microsoft France testified to the French Senate (June 2025) that it cannot guarantee EU-stored data will never reach US authorities. Only an EU-incorporated provider with no US parent/sub-processors (or local on-prem hosting) eliminates CLOUD Act jurisdiction.',
        watchOutTrap:
          'Anthropic offers NO EU data residency on direct API or commercial Claude tiers (all inference runs in the US), and is NOT on the EU-US Data Privacy Framework (DPF) List.',
      },
      {
        id: 'cloud-act-art48',
        term: 'Direct Conflict: US CLOUD Act vs. GDPR Article 48',
        citation: 'GDPR Art. 48 & EDPB-EDPS CLOUD Act Annex',
        pillar: 'transfers',
        summary:
          'GDPR Art. 48 forbids complying with foreign court/administrative disclosure orders unless backed by an international agreement (like an MLAT). Because no EU-US CLOUD Act executive agreement exists, a CLOUD Act warrant creates an irreconcilable conflict of laws; neither DPF nor SCCs shield against it.',
        example:
          'Customer-managed encryption keys (CMEK/BYOK) protect data at rest, but LLM inference requires decrypting prompts in RAM—leaving inference-time exposure on US-controlled infrastructure.',
      },
      {
        id: 'dpf-instability',
        term: 'EU-US Data Privacy Framework (DPF) & Schrems III Risk',
        citation: 'Decision (EU) 2023/1795, Latombe (C-703/25 P) & Trump v. Slaughter',
        pillar: 'transfers',
        summary:
          'DPF allows transfers to certified US entities without SCCs/TIA, but faces severe legal fragility: the Latombe appeal is pending at the CJEU, PCLOB oversight members were dismissed in Jan 2025, and in July 2026 the EDPB asked the Commission to review DPF after Trump v. Slaughter weakened FTC independence.',
        example:
          'Always verify active DPF listing (including separate HR data coverage) and keep 2021 SCCs + TIA ready as a fallback.',
      },
      {
        id: 'scc-tia-invalid',
        term: 'SCCs & Mandatory Transfer Impact Assessment (TIA)',
        citation: 'GDPR Art. 46, SCC Clause 14 & Belgian DPA (Oct 2026)',
        pillar: 'transfers',
        summary:
          'Standard Contractual Clauses (Decision 2021/914) legally require a documented 6-step TIA (EDPB Rec. 01/2020) BEFORE transfer, plus technical supplementary measures (like local EU pseudonymization). In October 2026, the Belgian DPA ruled that failing to conduct a TIA invalidates EU SCCs outright.',
        example:
          'Signing Anthropic’s DPA/SCCs without writing a TIA and sending raw unmasked CVs creates a "paper-only" transfer that regulators strike down.',
      },
      {
        id: 'zdr-limits',
        term: 'Zero Data Retention (ZDR) Scope & Exclusions',
        citation: 'Anthropic ZDR Policy & GDPR Art. 5(1)(e)',
        pillar: 'transfers',
        summary:
          'ZDR stops eligible API inputs/outputs from being stored at rest after inference, shrinking exposure—but it does NOT create EU residency, does NOT stop Chapter V transfers, and excludes certain features (Files API, Message Batches up to 29d, Covered Models with 30d retention, abuse-flagged prompts up to 2y).',
        example:
          'Relying on ZDR while calling Message Batches or Files API silently breaks your zero-retention assumption.',
      },
    ],
  },
  {
    id: 7,
    slug: 'scraping-ip',
    shortTitle: 'Scraping & EU IP',
    title: 'Data Sourcing, Web Scraping & European IP Law',
    subtitle: 'Check EU Database Directive sui generis rights, DSM Text & Data Mining (TDM) machine-readable opt-outs, and GDPR Art. 14 indirect data notices.',
    pillars: ['ip-scraping', 'gdpr'],
    whyThisStepMatters:
      'Automated workflows that crawl external job boards, tender portals, or public web directories collide simultaneously with three regimes: EU Database Directive (96/9/EC), DSM Copyright Directive Art. 4 TDM opt-outs, and GDPR Art. 6(1)(f) + Art. 14 for scraped personal contact details.',
    definitions: [
      {
        id: 'cv-online-latvia',
        term: 'Sui Generis Database Right & CV-Online Latvia Test',
        citation: 'Database Directive 96/9/EC Art. 7 & CJEU C-762/19',
        pillar: 'ip-scraping',
        summary:
          'A database maker with substantial investment can block extraction/re-utilization ONLY if scraping adversely affects that investment (risking their ability to recover costs via normal operation). Extracting raw factual fields and deep-linking back to the original job listing reduces liability.',
        example:
          'Contrast with Innoweb v. Wegener (C-202/12): building a real-time meta-search engine that replicates full listings on your own UI and bypasses the target site infringes sui generis rights.',
      },
      {
        id: 'ryanair-tos',
        term: 'Contractual Scraping Bans (Ryanair Doctrine)',
        citation: 'CJEU C-30/14 (Ryanair v. PR Aviation)',
        pillar: 'ip-scraping',
        summary:
          'Where a database does not qualify for copyright or sui generis database protection, statutory user exceptions do not apply—meaning the portal owner can legally prohibit scraping via enforceable Terms of Use, especially behind login gates.',
        example:
          'Scraping a login-gated job portal against its Terms of Service exposes you to direct breach of contract claims.',
      },
      {
        id: 'dsm-tdm-optout',
        term: 'DSM Art. 4(3) Machine-Readable TDM Opt-Outs',
        citation: 'Directive (EU) 2019/790 Art. 4(3), LAION (2025) & ReData (2026)',
        pillar: 'ip-scraping',
        summary:
          'Commercial Text & Data Mining (TDM) on lawfully accessible public content is permitted UNLESS the rightsholder reserved rights via machine-readable/machine-actionable technical protocols (e.g., robots.txt, HTTP headers, TDMRep). Natural-language HTML footer disclaimers are legally insufficient (ReData v. BoligPortal, May 2026; Kneschke v. LAION, Dec 2025).',
        example:
          'A compliant crawler parses and enforces robots.txt and TDM HTTP headers automatically; ignoring robots.txt strips your Art. 4 statutory defense.',
        watchOutTrap:
          'EU AI Act Art. 53(1)(c) independently requires GPAI model providers to implement state-of-the-art compliance with Art. 4(3) TDM opt-outs.',
      },
      {
        id: 'gdpr-art14-scraping',
        term: 'Scraped Personal Data: LIA & 30-Day Art. 14 Notice',
        citation: 'GDPR Art. 6(1)(f), Art. 14 & Dutch AP / EDPB 03/2026',
        pillar: 'gdpr',
        summary:
          'Publicly visible personal data (like a recruiter’s name, work email, or phone number on a job listing) stays fully protected by GDPR. Crawling it is a new processing operation requiring a Legitimate Interest Assessment (LIA) and an Art. 14 notice to each individual within 30 days (or first contact).',
        example:
          'Simple optimization lever: automatically strip recruiter names, emails, and phone numbers at ingestion so zero scraped personal data enters your database.',
      },
    ],
  },
];
