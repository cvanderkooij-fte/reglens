import { GRAPH_EDGES } from '../data/interconnectionGraph';
import { Locale } from '../i18n/types';
import {
  AiActRiskTier,
  AuditResult,
  EffectiveOperatorRole,
  EvaluatedRule,
  OrganizationSize,
  PatchSimulation,
  WhatIfPatch,
  WorkflowProfile,
} from '../types/audit';

function t(locale: Locale, nl: string, en: string): string {
  return locale === 'nl' ? nl : en;
}

function formatAiActFine(
  tier: 'tier1' | 'tier2' | 'tier3',
  orgSize: OrganizationSize,
  locale: Locale
): string {
  if (tier === 'tier1') {
    return orgSize === 'sme'
      ? t(
          locale,
          'Tot €35M of 7% wereldwijde omzet (het LAAGSTE bedrag — Art. 99(6) mkb-plafond)',
          'Up to €35M or 7% global turnover (whichever is LOWER — Art. 99(6) SME cap)'
        )
      : t(
          locale,
          'Tot €35M of 7% wereldwijde jaaromzet (het hoogste bedrag — Art. 99(3))',
          'Up to €35M or 7% global annual turnover (whichever is higher — Art. 99(3))'
        );
  }
  if (tier === 'tier2') {
    return orgSize === 'sme' || orgSize === 'small_mid_cap'
      ? t(
          locale,
          'Tot €15M of 3% wereldwijde omzet (het LAAGSTE bedrag — Art. 99(6)/(6 bis) mkb/midcap)',
          'Up to €15M or 3% global turnover (whichever is LOWER — Art. 99(6)/(6a) cap)'
        )
      : t(
          locale,
          'Tot €15M of 3% wereldwijde jaaromzet (het hoogste bedrag — Art. 99(4))',
          'Up to €15M or 3% global annual turnover (whichever is higher — Art. 99(4))'
        );
  }
  return orgSize === 'sme' || orgSize === 'small_mid_cap'
    ? t(
        locale,
        'Tot €7,5M of 1% wereldwijde omzet (het LAAGSTE bedrag — Art. 99(6)/(6 bis))',
        'Up to €7.5M or 1% global turnover (whichever is LOWER — Art. 99(6)/(6a) cap)'
      )
    : t(
        locale,
        'Tot €7,5M of 1% wereldwijde jaaromzet (het hoogste bedrag — Art. 99(5))',
        'Up to €7.5M or 1% global annual turnover (whichever is higher — Art. 99(5))'
      );
}

export function evaluateWorkflow(
  p: WorkflowProfile,
  locale: Locale = 'nl'
): AuditResult {
  // 1. AI Act Scope
  const hasEuNexus = p.euNexus !== 'non_eu_no_eu_nexus';
  const isAiSystem = p.systemMechanism !== 'deterministic_rules';
  const isExemptContext =
    p.activityContext === 'personal_non_professional' ||
    p.activityContext === 'scientific_premarket_rd';
  const aiActInScope = hasEuNexus && isAiSystem && !isExemptContext;

  // 2. GDPR Scope
  const processesPersonalData =
    p.personalDataLevel === 'identifiable_personal' ||
    p.personalDataLevel === 'pseudonymized_eu_keys' ||
    (p.scrapingSourceMode !== 'user_or_licensed_api' && p.retainsScrapedContactPii);
  const gdprInScope = hasEuNexus && processesPersonalData;

  // 3. Prohibited Practices (Art. 5)
  const hasProhibitedEmotion = aiActInScope && p.emotionRecognitionWorkplace;
  const hasOtherProhibited =
    aiActInScope &&
    (p.manipulativeOrVulnerable ||
      p.socialScoringOrUntargetedBiometrics ||
      p.nonConsensualIntimateOrCsam);
  const isProhibited = hasProhibitedEmotion || hasOtherProhibited;

  // 4. Annex III / Annex I High-Risk
  const isAnnexIProduct = aiActInScope && p.domain === 'annex_i_product';
  const isEmploymentHighRiskCandidate =
    p.domain === 'employment_hr' && p.employmentRole !== 'candidate_self_controlled';
  const isOtherAnnexIII =
    p.domain === 'essential_services' ||
    p.domain === 'education' ||
    p.domain === 'other_annex_iii';
  const entersAnnexIII = aiActInScope && (isEmploymentHighRiskCandidate || isOtherAnnexIII);

  const art63QualifiesByTask = p.art63TaskType !== 'substantive_evaluation';
  const profilingBlocksArt63 = entersAnnexIII && p.performsProfiling;
  const qualifiesArt63Exemption =
    entersAnnexIII && art63QualifiesByTask && !p.performsProfiling;

  const isHighRisk =
    aiActInScope && (isAnnexIProduct || (entersAnnexIII && !qualifiesArt63Exemption));

  // 5. Article 50 Transparency
  const triggersArt50 = aiActInScope && p.transparencyTrigger !== 'none';

  // 6. Risk Tier
  let aiActRiskTier: AiActRiskTier = 'OUT_OF_SCOPE';
  if (!aiActInScope) aiActRiskTier = 'OUT_OF_SCOPE';
  else if (isProhibited) aiActRiskTier = 'PROHIBITED';
  else if (isHighRisk) aiActRiskTier = 'HIGH_RISK';
  else if (qualifiesArt63Exemption) aiActRiskTier = 'EXEMPT_ANNEX_III';
  else if (triggersArt50) aiActRiskTier = 'LIMITED_RISK';
  else aiActRiskTier = 'MINIMAL_RISK';

  // 7. Operator Role & Art. 25
  const isGpaiModelProvider = aiActInScope && p.integrationModel === 'fine_tune_heavy';
  const triggersArt25Repurposing =
    isHighRisk &&
    (p.integrationModel === 'gpai_api_wrapper' || p.integrationModel === 'fine_tune_small');
  const triggersArt25WhiteLabel = isHighRisk && p.whiteLabelsHighRisk;
  const triggersArt25SubstantialMod =
    isHighRisk &&
    (p.substantiallyModifiesHighRisk || p.integrationModel === 'fine_tune_small');
  const isReclassifiedProvider =
    isHighRisk &&
    (triggersArt25Repurposing || triggersArt25WhiteLabel || triggersArt25SubstantialMod);
  const isNativeProvider =
    aiActInScope && p.integrationModel === 'built_from_scratch_or_self_hosted';

  let effectiveRole: EffectiveOperatorRole = 'EXEMPT';
  if (!aiActInScope) effectiveRole = 'EXEMPT';
  else if (isGpaiModelProvider) effectiveRole = 'GPAI_MODEL_PROVIDER';
  else if (isReclassifiedProvider) effectiveRole = 'HIGH_RISK_PROVIDER_RECLASSIFIED';
  else if (isNativeProvider) effectiveRole = 'PROVIDER';
  else effectiveRole = 'DEPLOYER';

  const bearsHighRiskProviderDuties =
    isHighRisk && (isReclassifiedProvider || isNativeProvider || isGpaiModelProvider);
  const bearsHighRiskDeployerDuties = isHighRisk;

  // 8. FRIA
  const triggersFria =
    isHighRisk &&
    (p.deployerEntityType === 'public_or_public_service' ||
      p.deployerEntityType === 'credit_or_insurance' ||
      p.domain === 'essential_services');

  // 9. GDPR Triggers
  const hasPersonalDataToAi =
    hasEuNexus &&
    (p.personalDataLevel === 'identifiable_personal' ||
      p.personalDataLevel === 'pseudonymized_eu_keys');
  const triggersConsumerDpaBreach =
    hasPersonalDataToAi && p.vendorPlanType === 'consumer_tier';
  const triggersSpecialCategory = hasPersonalDataToAi && p.specialCategoryData;
  const triggersGdprArt22 =
    hasPersonalDataToAi &&
    p.humanOversightLevel === 'solely_automated_or_rubber_stamp' &&
    (p.performsProfiling || isHighRisk || p.domain === 'employment_hr');
  const triggersGdprDpia =
    hasPersonalDataToAi &&
    (p.performsProfiling || isHighRisk || p.specialCategoryData);
  const triggersRetentionBreach =
    hasPersonalDataToAi && p.retentionPolicy === 'inactive_talent_bank_no_consent';

  // 10. Transfers & CLOUD Act
  const usesUsVendor =
    p.cloudJurisdiction === 'us_hq_us_servers' ||
    p.cloudJurisdiction === 'us_hq_eu_residency';
  const sendsPersonalDataToUsServers =
    hasPersonalDataToAi && p.cloudJurisdiction === 'us_hq_us_servers';
  const triggersChapterVTransfer = hasPersonalDataToAi && usesUsVendor;
  const invalidTransferSetup =
    triggersChapterVTransfer &&
    (p.transferMechanism === 'none' || p.transferMechanism === 'sccs_without_tia');
  const dpfFragilityWarning =
    triggersChapterVTransfer && p.transferMechanism === 'dpf_plus_fallback_sccs';
  const triggersCloudActConflict = hasPersonalDataToAi && usesUsVendor;
  const triggersZdrGap =
    hasPersonalDataToAi &&
    usesUsVendor &&
    (!p.hasZdrAgreement || p.usesZdrExcludedFeatures);

  let sovereigntyStatus: AuditResult['sovereigntyStatus'] = 'NO_TRANSFER';
  if (!hasPersonalDataToAi) sovereigntyStatus = 'NO_TRANSFER';
  else if (p.cloudJurisdiction === 'us_hq_us_servers')
    sovereigntyStatus = 'DIRECT_US_CONFLICT';
  else if (p.cloudJurisdiction === 'us_hq_eu_residency')
    sovereigntyStatus = 'CLOUD_ACT_RESIDUAL';
  else sovereigntyStatus = 'SOVEREIGN_EU';

  // 11. Scraping & IP
  const isScraping = p.scrapingSourceMode !== 'user_or_licensed_api';
  const triggersDatabaseInfringement =
    isScraping &&
    (p.scrapingBehavior === 'full_listing_replication' ||
      p.scrapingSourceMode === 'gated_portal_scraping');
  const triggersDatabaseMonitoring = isScraping && !triggersDatabaseInfringement;
  const triggersTdmViolation = isScraping && !p.honorsMachineReadableTdmOptOut;
  const triggersScrapedPiiArt14 =
    hasEuNexus && isScraping && p.retainsScrapedContactPii;

  const domainDisplay =
    p.domain === 'employment_hr'
      ? t(
          locale,
          'Werkgelegenheid, Werving & Toegang tot Zelfstandige Arbeid (Punt 4)',
          'Employment, Recruitment & Access to Self-Employment (Point 4)'
        )
      : p.domain === 'essential_services'
        ? t(locale, 'Essentiële Diensten (Punt 5)', 'Essential Services (Point 5)')
        : p.domain === 'education'
          ? t(locale, 'Onderwijs & Beroepsopleiding (Punt 3)', 'Education & Vocational Training (Point 3)')
          : t(locale, 'Overig Bijlage III-domein', 'Other Annex III Domain');

  // ================= BUILD RULES =================
  const rules: EvaluatedRule[] = [];

  // RULE 1: Art. 5(1)(f) Emotion Recognition
  rules.push({
    id: 'ai-act-art5-emotion',
    title: t(
      locale,
      'Verboden Emotieherkenning op Werkplek / bij Werving',
      'Prohibited Emotion Recognition in Workplace / Recruitment'
    ),
    shortTitle: t(locale, 'Art. 5(1)(f) Emotieverbod', 'Art. 5(1)(f) Emotion Ban'),
    pillar: 'ai-act',
    citation: t(locale, 'EU AI-verordening Art. 5(1)(f)', 'EU AI Act Art. 5(1)(f)'),
    severity: 'prohibited',
    status: hasProhibitedEmotion ? 'triggered' : 'not_applicable',
    burdenWeight: 30,
    enforcementStatus: t(locale, 'Van kracht (sinds 2 feb 2025)', 'In Force (since 2 Feb 2025)'),
    fineExposure: formatAiActFine('tier1', p.organizationSize, locale),
    whyStatus: hasProhibitedEmotion
      ? t(
          locale,
          'Je workflow leidt emoties of psychologische toestanden af in een werkplek-, wervings- of onderwijscontext. Richtsnoeren van de Europese Commissie scharen sollicitanten tijdens selectie en video-interviews uitdrukkelijk onder dit verbod.',
          'Your workflow infers emotions or psychological states in a workplace, recruitment, or educational setting. Commission guidelines expressly include job candidates during selection and video interviews.'
        )
      : t(
          locale,
          'Geen emotieherkenning op de werkplek of in het onderwijs ingeschakeld.',
          'No workplace or educational emotion recognition is enabled.'
        ),
    obligations: [
      t(
        locale,
        'Verwijder onmiddellijk alle gezichts-, stem-, houdings- of sentiment-emotieherkenning uit wervings- en werkplekworkflows.',
        'Immediately remove all facial, voice, posture, or sentiment emotion inference from recruitment and workplace workflows.'
      ),
      t(
        locale,
        'Geen enkele conformiteitsbeoordeling of toestemming kan een Art. 5(1)(f)-praktijk legaliseren (enige uitzondering: strikt medisch of veiligheid).',
        'No conformity assessment or consent can legalize an Art. 5(1)(f) practice (sole exception: narrow medical/safety reasons).'
      ),
    ],
    whatIfFixes: hasProhibitedEmotion
      ? [
          {
            id: 'fix-remove-emotion',
            label: t(
              locale,
              'Schakel Emotie- / Sentimentherkenning Uit',
              'Disable Emotion / Sentiment Inference'
            ),
            description: t(
              locale,
              'Verwijder gezichts- en stemanalyse uit interviews en screening om het absolute Art. 5(1)(f)-verbod op te heffen.',
              'Remove facial/voice emotion analysis from interviews and screening to clear the absolute Art. 5(1)(f) ban.'
            ),
            patch: { emotionRecognitionWorkplace: false },
          },
        ]
      : [],
    graphNodeIds: ['node_ai_scope', 'node_art5_prohibited', 'node_penalties_enf'],
  });

  // RULE 2: Other Art. 5 Prohibitions
  rules.push({
    id: 'ai-act-art5-other',
    title: t(
      locale,
      'Verboden AI-praktijken (Manipulatie, Social Scoring, Biometrie, CSAM/NCII)',
      'Prohibited AI Practices (Manipulation, Social Scoring, Biometrics, CSAM/NCII)'
    ),
    shortTitle: t(locale, 'Art. 5 Rode-lijnverboden', 'Art. 5 Red-Line Bans'),
    pillar: 'ai-act',
    citation: t(
      locale,
      'EU AI-verordening Art. 5(1)(a)–(e), (g)–(h), (ba)–(bb)',
      'EU AI Act Art. 5(1)(a)–(e), (g)–(h), (ba)–(bb)'
    ),
    severity: 'prohibited',
    status: hasOtherProhibited ? 'triggered' : 'not_applicable',
    burdenWeight: 30,
    enforcementStatus: t(
      locale,
      'Van kracht (feb 2025 / 2 dec 2026 Digital Omnibus)',
      'In Force (Feb 2025 / Dec 2, 2026 Omnibus)'
    ),
    fineExposure: formatAiActFine('tier1', p.organizationSize, locale),
    whyStatus: hasOtherProhibited
      ? t(
          locale,
          'Een of meer absolute Artikel 5-verboden (manipulatie/kwetsbaarheden, social scoring/ongericht gezichtenscrapen, of niet-consensueel intiem/CSAM-beeldmateriaal) zijn geactiveerd.',
          'One or more absolute Article 5 red-line practices (manipulation/vulnerability exploitation, social scoring/untargeted facial scraping, or non-consensual intimate/CSAM generation) is active.'
        )
      : t(
          locale,
          'Geen van de overige absolute Artikel 5-verboden is geactiveerd.',
          'None of the other Article 5 absolute red-line bans are triggered.'
        ),
    obligations: [
      t(
        locale,
        'Zet marktplaatsing en ingebruikname in de EU onmiddellijk stop en verwijder verboden functionaliteit vóór lancering.',
        'Halt EU market placement and deployment immediately; remove prohibited capabilities before launch.'
      ),
      t(
        locale,
        'Implementeer harde technische waarborgen tegen voorzienbare generatie van niet-consensueel intiem beeld of CSAM (Art. 5(1)(ba)–(bb)).',
        'Implement hard technical safeguards preventing foreseeable non-consensual intimate or CSAM synthesis (Art. 5(1)(ba)–(bb)).'
      ),
    ],
    whatIfFixes: hasOtherProhibited
      ? [
          {
            id: 'fix-remove-other-art5',
            label: t(
              locale,
              'Verwijder Alle Verboden Functionaliteiten',
              'Remove All Prohibited Capabilities'
            ),
            description: t(
              locale,
              'Elimineer manipulatieve patronen, ongerichte biometriescraping en voeg harde NCII/CSAM-blokkades toe.',
              'Eliminate manipulative patterns, untargeted biometric scraping, and add strict NCII/CSAM safety blocks.'
            ),
            patch: {
              manipulativeOrVulnerable: false,
              socialScoringOrUntargetedBiometrics: false,
              nonConsensualIntimateOrCsam: false,
            },
          },
        ]
      : [],
    graphNodeIds: ['node_ai_scope', 'node_art5_prohibited', 'node_penalties_enf'],
  });

  // RULE 3: High-Risk Classification
  const highRiskFixes: WhatIfPatch[] = [];
  if (isHighRisk) {
    if (p.domain === 'employment_hr' && p.employmentRole !== 'candidate_self_controlled') {
      highRiskFixes.push({
        id: 'fix-candidate-side',
        label: t(
          locale,
          'Ombouwen naar Kandidaat-Bestuurde Zelfbedieningsassistent',
          'Pivot to Candidate-Controlled Self-Service Assistant'
        ),
        description: t(
          locale,
          'Volgens de ontwerp-richtsnoeren van de Commissie (mei 2026) is een door de kandidaat bestuurde cv- of vacaturehulp (geen werkgeversscreening) GEEN hoog-risicosysteem onder Bijlage III 4(a).',
          'Under the May 2026 Draft Commission Guidelines, a candidate-controlled CV tailoring / job assistant (run for the applicant, not employer screening) is NOT High-Risk under Annex III 4(a).'
        ),
        patch: {
          employmentRole: 'candidate_self_controlled',
          performsProfiling: false,
          art63TaskType: 'preparatory_only',
        },
      });
    }
    if (entersAnnexIII) {
      highRiskFixes.push({
        id: 'fix-art63-preparatory',
        label: t(
          locale,
          'Verwijder Profilering & Beperk AI tot Art. 6(3) Voorbereidend Parsen',
          'Remove Profiling & Limit AI to Art. 6(3) Preparatory Parsing'
        ),
        description: t(
          locale,
          'Schrap geautomatiseerde scores/rankings (profilering) en beperk AI tot gestructureerd cv-parsen, vertalen of plannen zodat de Art. 6(3)-uitzondering opengaat.',
          'Eliminate automated candidate scoring/ranking (profiling) and limit AI to structured CV parsing, translation, or scheduling to qualify for the Art. 6(3) derogation.'
        ),
        patch: {
          performsProfiling: false,
          art63TaskType: 'preparatory_only',
        },
      });
    }
    highRiskFixes.push({
      id: 'fix-deterministic-rules',
      label: t(
        locale,
        'Vervang AI-scoring door Deterministische Regelfilters',
        'Replace AI Scoring with Deterministic Rule Filters'
      ),
      description: t(
        locale,
        'Gebruik transparante booleaanse/SQL-criteria (skills, regio, tarief) zonder ML/LLM-inferentie om volledig buiten Art. 3(1) van de AI-verordening te blijven.',
        'Use transparent boolean/SQL criteria defined by humans (e.g., skills, location, rate) instead of ML/LLM inference to exit AI Act Art. 3(1) scope entirely.'
      ),
      patch: { systemMechanism: 'deterministic_rules' },
    });
  }

  rules.push({
    id: 'ai-act-high-risk',
    title: isAnnexIProduct
      ? t(
          locale,
          'Hoog-Risico AI-veiligheidscomponent (Bijlage I Product)',
          'High-Risk AI Safety Component (Annex I Product)'
        )
      : t(
          locale,
          'Hoog-Risico AI-systeemkwalificatie (Bijlage III)',
          'High-Risk AI System Classification (Annex III)'
        ),
    shortTitle: t(locale, 'Art. 6 / Bijlage III Hoog-Risico', 'Art. 6 / Annex III High-Risk'),
    pillar: 'ai-act',
    citation: isAnnexIProduct
      ? t(locale, 'EU AI-verordening Art. 6(1) & Bijlage I', 'EU AI Act Art. 6(1) & Annex I')
      : t(locale, 'EU AI-verordening Art. 6(2) & Bijlage III', 'EU AI Act Art. 6(2) & Annex III'),
    severity: 'high',
    status: isHighRisk
      ? 'triggered'
      : qualifiesArt63Exemption
        ? 'mitigated'
        : 'not_applicable',
    burdenWeight: 18,
    enforcementStatus: isAnnexIProduct
      ? t(locale, 'Geldt vanaf 2 aug 2028 (Digital Omnibus)', 'Applies 2 Aug 2028 (Digital Omnibus)')
      : t(
          locale,
          'Geldt vanaf 2 dec 2027 (Digital Omnibus Verord. 2026/1744)',
          'Applies 2 Dec 2027 (Digital Omnibus Reg. 2026/1744)'
        ),
    fineExposure: formatAiActFine('tier2', p.organizationSize, locale),
    whyStatus: isHighRisk
      ? isAnnexIProduct
        ? t(
            locale,
            'Het systeem is een veiligheidscomponent van een product onder Bijlage I EU-harmonisatiewetgeving.',
            'System is a safety component of a product covered by Annex I EU harmonisation legislation.'
          )
        : profilingBlocksArt63
          ? t(
              locale,
              `De workflow draait in een Bijlage III-domein (${domainDisplay}) ÉN voert geautomatiseerde profilering van natuurlijke personen uit, wat de Art. 6(3)-uitzondering permanent blokkeert.`,
              `Workflow operates in an Annex III domain (${domainDisplay}) AND performs automated profiling of natural persons, which permanently blocks the Art. 6(3) derogation.`
            )
          : t(
              locale,
              `De workflow voert inhoudelijke evaluatie uit in een Bijlage III-domein (${domainDisplay}) zonder te voldoen aan een Art. 6(3)-uitzondering.`,
              `Workflow performs substantive evaluation in an Annex III domain (${domainDisplay}) without qualifying for an Art. 6(3) derogation.`
            )
      : qualifiesArt63Exemption
        ? t(
            locale,
            'Het domein staat in Bijlage III, maar omdat je GEEN profilering uitvoert en AI beperkt tot een Art. 6(3) beperkte procedurele of voorbereidende taak, voorkom je Hoog-Risico (wel Art. 6(4)-documentatie & Art. 49(2)-registratie vereist).',
            'Domain is listed in Annex III, but because you perform NO profiling and limit AI to an Art. 6(3) narrow/preparatory task, High-Risk classification is avoided (subject to Art. 6(4) documentation & Art. 49(2) registration).'
          )
        : !aiActInScope
          ? t(
              locale,
              'Buiten de reikwijdte van de EU AI-verordening (deterministische software, vrijgestelde context of geen EU-koppeling).',
              'Outside EU AI Act scope (non-AI deterministic software, exempt context, or no EU nexus).'
            )
          : p.domain === 'employment_hr' && p.employmentRole === 'candidate_self_controlled'
            ? t(
                locale,
                'Kandidaat-bestuurde zelfbedieningstools worden in de ontwerp-richtsnoeren (mei 2026) NIET als Hoog-Risico gekwalificeerd.',
                'Candidate-controlled self-service career/CV tools are NOT classified as High-Risk under the May 2026 Draft Commission Guidelines.'
              )
            : t(
                locale,
                'De workflow opereert buiten de hoog-risicodomeinen van Bijlage I en Bijlage III.',
                'Workflow operates outside Annex I and Annex III high-risk domains.'
              ),
    obligations: isHighRisk
      ? [
          t(
            locale,
            'Activeert de volledige Hoog-Risico compliancelast voor Aanbieder (Art. 8–17) en/of Gebruiksverantwoordelijke (Art. 26) per 2 dec 2027 (Bijlage III) of 2 aug 2028 (Bijlage I).',
            'Triggers the full High-Risk compliance stack across Provider (Arts. 8–17) and/or Deployer (Art. 26) roles by 2 Dec 2027 (Annex III) or 2 Aug 2028 (Annex I).'
          ),
          t(
            locale,
            'Menselijke controle heft de Hoog-Risicostatus NIET op (functionele toets mei 2026 Commissierichtsnoeren).',
            'Human review does NOT exempt you from High-Risk status (May 2026 Commission functional test).'
          ),
          t(
            locale,
            'De open-source vrijstelling (Art. 2(12)) vervalt volledig voor hoog-risicosystemen.',
            'Open-source exemption (Art. 2(12)) is forfeited for High-Risk systems.'
          ),
        ]
      : [],
    whatIfFixes: highRiskFixes,
    graphNodeIds: ['node_ai_scope', 'node_annex_iii_hr'],
  });

  // RULE 4: Art. 6(3) Profiling Override
  rules.push({
    id: 'ai-act-profiling-override',
    title: t(
      locale,
      'Profilerings-override blokkeert de Art. 6(3)-uitzondering permanent',
      'Profiling Override Permanently Blocks Art. 6(3) Exemption'
    ),
    shortTitle: t(locale, 'Art. 6(3) Profilerings-override', 'Art. 6(3) Profiling Override'),
    pillar: 'ai-act',
    citation: t(
      locale,
      'AI-verordening Art. 6(3) laatste alinea & AVG Art. 4(4)',
      'AI Act Art. 6(3) final subpara & GDPR Art. 4(4)'
    ),
    severity: 'high',
    status: profilingBlocksArt63 ? 'triggered' : 'not_applicable',
    burdenWeight: 8,
    enforcementStatus: t(locale, 'Geldt vanaf 2 dec 2027 (Digital Omnibus)', 'Applies 2 Dec 2027 (Digital Omnibus)'),
    fineExposure: t(
      locale,
      'Sluit workflow op in volledig Hoog-Risicoregime (€15M / 3%)',
      'Locks workflow into full High-Risk regime (€15M / 3%)'
    ),
    whyStatus: profilingBlocksArt63
      ? t(
          locale,
          'Omdat je Bijlage III-workflow natuurlijke personen profileert (scoren, rangschikken of voorspellen van geschiktheid/vaardigheden), verbiedt Artikel 6(3) uitdrukkelijk een beroep op de beperkte/voorbereidende uitzondering—ook als de taak ondersteunend oogt.',
          'Because your Annex III workflow profiles natural persons (scoring, ranking, or predicting suitability/skills), Article 6(3) expressly forbids using the narrow/preparatory derogation—even if the task seems assistive.'
        )
      : t(
          locale,
          'De profilerings-override blokkeert momenteel geen Art. 6(3)-uitzondering.',
          'Profiling override is not blocking an Art. 6(3) derogation.'
        ),
    obligations: [
      t(
        locale,
        'Geen beroep mogelijk op een Art. 6(3) niet-hoog-risicobeoordeling zolang individuen worden gescoord, gerangschikt of geëvalueerd.',
        'Cannot rely on Art. 6(3) non-high-risk self-assessment as long as individuals are scored, ranked, or evaluated.'
      ),
      t(
        locale,
        'Voldoe aan alle Hoog-Risicoplichten OF schrap individuele profilering/scoring uit de AI-stap.',
        'Must either comply with full High-Risk rules OR eliminate individual profiling/scoring from the AI step.'
      ),
    ],
    whatIfFixes: profilingBlocksArt63
      ? [
          {
            id: 'fix-stop-profiling',
            label: t(
              locale,
              'Schrap Individuele Scoring/Profilering & Gebruik Alleen Voorbereidende AI',
              'Eliminate Individual Scoring / Profiling & Use Preparatory AI Only'
            ),
            description: t(
              locale,
              'Verwijder matchscores/rankings en beperk AI tot niet-evaluerend parsen, vertalen of structureren zodat Art. 6(3) juridisch beschikbaar wordt.',
              'Remove match scores/rankings and restrict AI to non-evaluative parsing, translation, or formatting so Art. 6(3) becomes legally available.'
            ),
            patch: { performsProfiling: false, art63TaskType: 'preparatory_only' },
          },
        ]
      : [],
    graphNodeIds: ['node_gdpr_profiling', 'node_art63_exemption', 'node_annex_iii_hr'],
  });

  // RULE 5: Art. 6(3) Registration
  rules.push({
    id: 'ai-act-art63-registration',
    title: t(
      locale,
      'Art. 6(3) Vrijstellingsdocumentatie & Verplichte EU-databankregistratie',
      'Art. 6(3) Exemption Documentation & Mandatory EU Database Registration'
    ),
    shortTitle: t(locale, 'Art. 6(4) & Art. 49(2) Registratie', 'Art. 6(4) & Art. 49(2) Filing'),
    pillar: 'ai-act',
    citation: t(locale, 'EU AI-verordening Art. 6(4) & Art. 49(2)', 'EU AI Act Art. 6(4) & Art. 49(2)'),
    severity: 'low',
    status: qualifiesArt63Exemption ? 'triggered' : 'not_applicable',
    burdenWeight: 4,
    enforcementStatus: t(locale, 'Geldt vanaf 2 dec 2027 (Digital Omnibus)', 'Applies 2 Dec 2027 (Digital Omnibus)'),
    fineExposure: formatAiActFine('tier2', p.organizationSize, locale),
    whyStatus: qualifiesArt63Exemption
      ? t(
          locale,
          'Je kwalificeert voor de Art. 6(3) niet-hoog-risico-uitzondering en vermijdt Art. 8–17 en Art. 26—maar Art. 6(3) betekent géén nulverplichtingen.',
          'You qualify for the Art. 6(3) non-high-risk derogation, avoiding Arts. 8–17 and Art. 26—however, Art. 6(3) is NOT zero compliance.'
        )
      : t(
          locale,
          'Alleen van toepassing bij een beroep op de Art. 6(3)-uitzondering binnen Bijlage III.',
          'Only applies when invoking the Art. 6(3) exemption for an Annex III domain.'
        ),
    obligations: [
      t(
        locale,
        'Leg je schriftelijke Art. 6(3)-beoordeling vast vóór marktplaatsing of ingebruikname (Art. 6(4)).',
        'Document your written Art. 6(3) non-high-risk assessment prior to market placement or deployment (Art. 6(4)).'
      ),
      t(
        locale,
        'Registreer het vrijgestelde systeem in de EU-databank onder Art. 49(2) (vereenvoudigd door de Digital Omnibus 2026).',
        'Register the exempted system in the EU public database under Art. 49(2) (simplified under the 2026 Digital Omnibus).'
      ),
    ],
    whatIfFixes: [],
    graphNodeIds: ['node_art63_exemption', 'node_eu_database'],
  });

  // RULE 6: Art. 25 Provider Trap
  const art25Fixes: WhatIfPatch[] = [];
  if (isReclassifiedProvider) {
    art25Fixes.push({
      id: 'fix-off-the-shelf',
      label: t(
        locale,
        'Gebruik een Kant-en-Klaar CE-gemarkeerd Hoog-Risicosysteem zoals Beoogd',
        'Use an Off-the-Shelf CE-Marked High-Risk System as Intended'
      ),
      description: t(
        locale,
        'Koop in plaats van een eigen GPAI-API-wrapper (Claude/GPT) een conform systeem in en gebruik het binnen de gebruiksaanwijzing, zodat je Gebruiksverantwoordelijke (alleen Art. 26) blijft.',
        'Instead of wrapping a GPAI API (Claude/GPT) or modifying a high-risk tool, procure a compliant third-party system used strictly within its intended purpose to stay a Deployer (Art. 26 only).'
      ),
      patch: {
        integrationModel: 'off_the_shelf_as_intended',
        whiteLabelsHighRisk: false,
        substantiallyModifiesHighRisk: false,
      },
    });
    if (p.domain === 'employment_hr') {
      art25Fixes.push({
        id: 'fix-art25-candidate-side',
        label: t(
          locale,
          'Wijzig Beoogd Doel naar Kandidaat-Bestuurde Assistent',
          'Shift Intended Purpose to Candidate-Controlled Assistant'
        ),
        description: t(
          locale,
          'Behoud je eigen GPAI-API-architectuur, maar richt het beoogde doel op een kandidaat-bestuurde assistent zodat het buiten Bijlage III en Art. 25(1)(c) valt.',
          'Keep your custom GPAI API architecture, but change the intended purpose to a candidate-controlled assistant so it exits Annex III High-Risk and avoids Art. 25(1)(c).'
        ),
        patch: {
          employmentRole: 'candidate_self_controlled',
          performsProfiling: false,
          art63TaskType: 'preparatory_only',
        },
      });
    }
  }

  rules.push({
    id: 'ai-act-art25-trap',
    title: t(
      locale,
      'Artikel 25 Waardeketen-herkwalificatie ("De Aanbiedersvalkuil")',
      'Article 25 Value-Chain Reclassification ("The Provider Trap")'
    ),
    shortTitle: t(locale, 'Art. 25 Aanbiedersvalkuil', 'Art. 25 Provider Reclassification'),
    pillar: 'ai-act',
    citation: t(
      locale,
      'EU AI-verordening Art. 25(1)(a)–(c), Art. 25(4) & Art. 3(68)',
      'EU AI Act Art. 25(1)(a)–(c), Art. 25(4) & Art. 3(68)'
    ),
    severity: 'critical',
    status: isReclassifiedProvider ? 'triggered' : 'not_applicable',
    burdenWeight: 16,
    enforcementStatus: t(locale, 'Geldt vanaf 2 dec 2027 (Digital Omnibus)', 'Applies 2 Dec 2027 (Digital Omnibus)'),
    fineExposure: formatAiActFine('tier2', p.organizationSize, locale),
    whyStatus: isReclassifiedProvider
      ? triggersArt25Repurposing
        ? t(
            locale,
            'Je pakt een AI-model voor algemene doeleinden (GPAI, bijv. Claude/GPT API via prompts, RAG of agents) in of fine-tunet het voor een Hoog-Risico Bijlage III-doel. Onder Art. 25(1)(c) maakt deze wijziging van het beoogde doel JOU wettelijk de Hoog-Risico Aanbieder.',
            'You are wrapping or fine-tuning a general-purpose AI model (e.g., Claude/GPT API via prompts, RAG, or agents) for a High-Risk Annex III use case. Under Art. 25(1)(c), modifying a GPAI’s intended purpose into High-Risk legally turns YOU into the High-Risk Provider.'
          )
        : triggersArt25WhiteLabel
          ? t(
              locale,
              'Je eigen naam of handelsmerk op een bestaand hoog-risicosysteem plaatsen triggert herkwalificatie tot Aanbieder onder Art. 25(1)(a).',
              'Placing your own name or trademark on an existing High-Risk AI system triggers Provider reclassification under Art. 25(1)(a).'
            )
          : t(
              locale,
              'Een ingrijpende wijziging aan een bestaand hoog-risicosysteem (bijv. hertrainen op eigen wervingsdata) triggert herkwalificatie tot Aanbieder onder Art. 25(1)(b).',
              'Substantially modifying an existing High-Risk AI system (e.g., retraining on proprietary data) triggers Provider reclassification under Art. 25(1)(b).'
            )
      : t(
          locale,
          'Je hebt geen Artikel 25-herkwalificatie tot Aanbieder geactiveerd.',
          'You have not triggered Article 25 provider reclassification.'
        ),
    obligations: [
      t(
        locale,
        'Je neemt ALLE Hoog-Risico Aanbiedersplichten uit Artikel 16 over (Art. 8–17, conformiteitsbeoordeling, CE-markering, EU-databank).',
        'You inherit ALL High-Risk Provider obligations under Article 16 (Arts. 8–17, conformity assessment, CE marking, EU database).'
      ),
      t(
        locale,
        'Bedien je van schriftelijke Art. 25(4)-samenwerkingsafspraken waarmee je stroomopwaartse GPAI-leverancier (zoals Anthropic/OpenAI) technische documentatie moet leveren.',
        'Invoke Art. 25(4) written cooperation agreements requiring your upstream GPAI vendor (e.g., Anthropic/OpenAI) to supply technical documentation and model specs.'
      ),
      p.euNexus === 'non_eu_market_or_output'
        ? t(
            locale,
            'Wijs als niet-EU Hoog-Risico Aanbieder schriftelijk een in de EU gevestigde gemachtigde aan (Art. 22).',
            'As a non-EU High-Risk Provider, appoint an EU-established Authorised Representative by written mandate (Art. 22).'
          )
        : t(
            locale,
            'Leg wijzigingen in beoogd doel vast in een intern AI-register met change-management triggers.',
            'Maintain full change-management logging in your internal AI register to track intended-purpose changes.'
          ),
    ],
    whatIfFixes: art25Fixes,
    graphNodeIds: ['node_gpai_api', 'node_art25_trap', 'node_provider_duties'],
  });

  // RULE 7: Full High-Risk Provider Duties
  rules.push({
    id: 'ai-act-provider-obligations',
    title: t(
      locale,
      'Volledige Hoog-Risico Aanbiedersplichten (QMS, Datagovernance, Bijlage IV, CE)',
      'Full High-Risk Provider Duties (QMS, Bias Data Governance, Annex IV, CE Marking)'
    ),
    shortTitle: t(locale, 'Art. 8–17 Aanbiederspakket', 'Arts. 8–17 Provider Stack'),
    pillar: 'ai-act',
    citation: t(
      locale,
      'EU AI-verordening Art. 16, Art. 8–17, 43, 47–49, 72–73',
      'EU AI Act Art. 16, Arts. 8–17, 43, 47–49, 72–73'
    ),
    severity: 'critical',
    status: bearsHighRiskProviderDuties ? 'triggered' : 'not_applicable',
    burdenWeight: 18,
    enforcementStatus: isAnnexIProduct
      ? t(locale, 'Geldt vanaf 2 aug 2028 (Digital Omnibus)', 'Applies 2 Aug 2028 (Digital Omnibus)')
      : t(locale, 'Geldt vanaf 2 dec 2027 (Digital Omnibus)', 'Applies 2 Dec 2027 (Digital Omnibus)'),
    fineExposure: formatAiActFine('tier2', p.organizationSize, locale),
    whyStatus: bearsHighRiskProviderDuties
      ? isReclassifiedProvider
        ? t(
            locale,
            'Geactiveerd via Artikel 25-herkwalificatie: een Hoog-Risico workflow bouwen bovenop een GPAI-API (of white-labeling/wijziging) schuift de volledige Aanbiederscyclus op jouw organisatie af.',
            'Triggered via Article 25 reclassification: building a High-Risk workflow atop a GPAI API (or white-labeling/modifying) shifts the full Provider compliance lifecycle onto your organization.'
          )
        : t(
            locale,
            'Je ontwikkelt en neemt een Hoog-Risico AI-systeem in gebruik onder eigen naam of gezag (Art. 3(3)).',
            'You are developing and placing into service a High-Risk AI system under your own name/control (Art. 3(3)).'
          )
      : t(
          locale,
          'Op jouw organisatie rusten geen Hoog-Risico Aanbiedersplichten.',
          'You do not carry High-Risk Provider lifecycle duties.'
        ),
    obligations: [
      t(
        locale,
        'Continu levenscyclus-risicobeheersysteem (Art. 9) en kwaliteitsbeheersysteem / QMS (Art. 17).',
        'Continuous lifecycle Risk Management System (Art. 9) & Quality Management System (Art. 17).'
      ),
      t(
        locale,
        'Datagovernance en bias-toetsing op trainings-, validatie- en testdata (Art. 10; waarborgen voor bijzondere gegevens onder Art. 10(5)).',
        'Training/validation/test Data Governance & bias examination (Art. 10; special-category bias check safeguards under Art. 10(5)).'
      ),
      t(
        locale,
        'Uitgebreide technische documentatie conform Bijlage IV (Art. 11) en gebruiksaanwijzing (Art. 13).',
        'Comprehensive Annex IV Technical Documentation (Art. 11) & Instructions for Use (Art. 13).'
      ),
      t(
        locale,
        'Automatische gebeurtenislogging (Art. 12), interfaces voor menselijk toezicht (Art. 14) en nauwkeurigheid/robuustheid/cybersecurity (Art. 15).',
        'Built-in Automatic Event Logging (Art. 12), Human Oversight Interfaces (Art. 14), and Accuracy/Robustness/Cybersecurity controls (Art. 15).'
      ),
      t(
        locale,
        'Conformiteitsbeoordeling (Art. 43; interne controle Bijlage VI voor Bijlage III pt. 2–8), EU-conformiteitsverklaring, CE-markering (Art. 47–48), EU-databankregistratie (Art. 49(1)) en monitoring na het in de handel brengen / melding ernstige incidenten (Art. 72–73).',
        'Conformity Assessment (Art. 43; internal control Annex VI for Annex III pts 2–8), EU Declaration of Conformity, CE Marking (Arts. 47–48), EU Database registration (Art. 49(1)), and Post-Market Monitoring / Serious Incident Reporting (Arts. 72–73).'
      ),
    ],
    whatIfFixes: bearsHighRiskProviderDuties
      ? [
          ...(isReclassifiedProvider
            ? [
                {
                  id: 'fix-provider-to-deployer',
                  label: t(
                    locale,
                    'Koop Conforme Kant-en-Klare Tool in (Blijf Gebruiksverantwoordelijke)',
                    'Buy Compliant Off-the-Shelf High-Risk Tool (Stay Deployer)'
                  ),
                  description: t(
                    locale,
                    'Schrapt Art. 8–17, Bijlage IV, QMS en CE-markering—alleen de lichtere Art. 26-gebruikersplichten blijven over.',
                    'Eliminates Arts. 8–17, Annex IV, QMS, and CE marking—leaving only lighter Art. 26 Deployer duties.'
                  ),
                  patch: {
                    integrationModel: 'off_the_shelf_as_intended' as const,
                    whiteLabelsHighRisk: false,
                    substantiallyModifiesHighRisk: false,
                  },
                },
              ]
            : []),
          ...highRiskFixes.slice(0, 1),
        ]
      : [],
    graphNodeIds: ['node_provider_duties', 'node_eu_database', 'node_penalties_enf'],
  });

  // RULE 8: Deployer Obligations (Art. 26 & 86)
  rules.push({
    id: 'ai-act-deployer-obligations',
    title: t(
      locale,
      'Plichten Gebruiksverantwoordelijke, OR-/Kandidaatmelding & Recht op Uitleg',
      'High-Risk Deployer Duties, Worker/Candidate Notices & Right to Explanation'
    ),
    shortTitle: t(locale, 'Art. 26 Gebruiker & Art. 86', 'Art. 26 Deployer & Art. 86'),
    pillar: 'ai-act',
    citation: t(locale, 'EU AI-verordening Art. 26(1)–(12) & Art. 86', 'EU AI Act Art. 26(1)–(12) & Art. 86'),
    severity: 'high',
    status: bearsHighRiskDeployerDuties ? 'triggered' : 'not_applicable',
    burdenWeight: 12,
    enforcementStatus: t(locale, 'Geldt vanaf 2 dec 2027 (Digital Omnibus)', 'Applies 2 Dec 2027 (Digital Omnibus)'),
    fineExposure: formatAiActFine('tier2', p.organizationSize, locale),
    whyStatus: bearsHighRiskDeployerDuties
      ? t(
          locale,
          'Het inzetten van een Hoog-Risico AI-systeem in de EU triggert bindende governanceplichten, informatieplichten aan werknemers/OR en kandidaten, 6 maanden logbewaring en het recht op uitleg.',
          'Operating a High-Risk AI system in the EU triggers binding Deployer governance duties, workplace/candidate disclosures, 6-month log retention, and individual explanation rights.'
        )
      : t(
          locale,
          'Niet van toepassing omdat de workflow niet als Hoog-Risico is geclassificeerd.',
          'Not triggered because the workflow is not classified as High-Risk.'
        ),
    obligations: [
      t(
        locale,
        'Werk strikt volgens de gebruiksaanwijzing (Art. 26(1)) en wijs bekwaam, opgeleid menselijk toezicht aan met afwijkingsbevoegdheid (Art. 26(2)).',
        'Operate strictly per provider Instructions for Use (Art. 26(1)) and assign competent, trained human oversight with override authority (Art. 26(2)).'
      ),
      t(
        locale,
        'Borg dat eigen invoerdata relevant en voldoende representatief zijn (Art. 26(4)); monitor werking op drift/risico’s en schort gebruik zo nodig op (Art. 26(5)).',
        'Ensure input data under your control is relevant and sufficiently representative (Art. 26(4)); monitor for drift/risks and suspend if needed (Art. 26(5)).'
      ),
      t(
        locale,
        'Bewaar automatisch gegenereerde logs onder jouw controle ten minste 6 maanden (Art. 26(6)).',
        'Retain automatically generated logs under your control for at least 6 months (Art. 26(6)).'
      ),
      t(
        locale,
        'Informeer werknemers en ondernemingsraad (OR, naast instemmingsrecht Art. 27(1) WOR) vooraf (Art. 26(7)), informeer sollicitanten/betrokkenen (Art. 26(11)) en verstrek op verzoek een duidelijke en zinvolle uitleg over nadelige besluiten (Art. 86).',
        'Inform workers & works council (e.g., Dutch OR under Art. 27(1) WOR) before workplace deployment (Art. 26(7)), inform affected candidates/persons (Art. 26(11)), and provide clear explanations of adverse decisions on request (Art. 86).'
      ),
      t(
        locale,
        'Gebruik de Art. 13-informatie van de aanbieder voor het uitvoeren van je AVG Art. 35 DPIA (Art. 26(9)).',
        'Use provider Art. 13 documentation to complete your GDPR Art. 35 DPIA (Art. 26(9)).'
      ),
    ],
    whatIfFixes: highRiskFixes.slice(0, 2),
    graphNodeIds: ['node_deployer_duties', 'node_fria_dpia', 'node_penalties_enf'],
  });

  // RULE 9: Art. 27 FRIA
  rules.push({
    id: 'ai-act-art27-fria',
    title: t(
      locale,
      'Verplichte Beoordeling van de Gevolgen voor de Grondrechten (FRIA)',
      'Mandatory Fundamental Rights Impact Assessment (FRIA)'
    ),
    shortTitle: t(locale, 'Art. 27 FRIA', 'Art. 27 FRIA'),
    pillar: 'ai-act',
    citation: t(
      locale,
      'EU AI-verordening Art. 27 (Ontwerpsjabloon nov 2026)',
      'EU AI Act Art. 27 (Draft Template Nov 2026)'
    ),
    severity: 'high',
    status: triggersFria ? 'triggered' : 'not_applicable',
    burdenWeight: 8,
    enforcementStatus: t(locale, 'Geldt vanaf 2 dec 2027 (Digital Omnibus)', 'Applies 2 Dec 2027 (Digital Omnibus)'),
    fineExposure: formatAiActFine('tier2', p.organizationSize, locale),
    whyStatus: triggersFria
      ? t(
          locale,
          'Geactiveerd omdat je een Hoog-Risicosysteem inzet als publiekrechtelijk orgaan, particuliere entiteit die openbare diensten verleent, of binnen kredietwaardigheid / levens- en ziektekostenverzekeringen.',
          'Triggered because you are deploying a High-Risk AI system as a public authority, private entity delivering a public service, or a credit/life-health insurance deployer.'
        )
      : isHighRisk
        ? t(
            locale,
            'Niet verplicht voor reguliere private werkgevers buiten openbare diensten, krediet (5(b)) of levens- en ziektekostenverzekeringen (5(c))—een AVG DPIA blijft wel verplicht.',
            'Not required for standard private-sector employers outside public services, creditworthiness (5(b)), or life/health insurance (5(c))—though a GDPR DPIA is still required.'
          )
        : t(
            locale,
            'Niet van toepassing buiten Hoog-Risico AI-systemen.',
            'Not applicable outside High-Risk AI systems.'
          ),
    obligations: [
      t(
        locale,
        'Voer vóór eerste gebruik een formele FRIA uit met het Commissiesjabloon (nov 2026) en meld het resultaat bij de markttoezichtautoriteit.',
        'Complete a formal FRIA before first deployment using the Commission’s Art. 27 template (published Nov 2026) and notify the market surveillance authority.'
      ),
      t(
        locale,
        'Verwijs naar je bestaande AVG Art. 35 DPIA (toegestaan onder Art. 27(4) & Digital Omnibus) om dubbel werk te voorkomen—let op: een DPIA alleen vervangt een FRIA niet.',
        'Cross-reference your existing GDPR Art. 35 DPIA (permitted under Art. 27(4) & Digital Omnibus) to avoid duplicating overlapping analyses—note that a DPIA alone does not satisfy a FRIA.'
      ),
    ],
    whatIfFixes: triggersFria ? highRiskFixes.slice(0, 1) : [],
    graphNodeIds: ['node_fria_dpia', 'node_annex_iii_hr'],
  });

  // RULE 10: GPAI Model Provider (Art. 53)
  rules.push({
    id: 'ai-act-gpai-art53',
    title: t(
      locale,
      'Verplichtingen GPAI-modelaanbieder (>1/3 Rekenkracht Fine-Tuning)',
      'GPAI Model Provider Obligations (>1/3 Compute Fine-Tuning)'
    ),
    shortTitle: t(locale, 'Art. 53 GPAI-aanbieder', 'Art. 53 GPAI Provider'),
    pillar: 'ai-act',
    citation: t(
      locale,
      'EU AI-verordening Art. 51–55 & Commissie GPAI-richtsnoeren',
      'EU AI Act Art. 51–55 & Commission GPAI Guidelines'
    ),
    severity: 'critical',
    status: isGpaiModelProvider ? 'triggered' : 'not_applicable',
    burdenWeight: 16,
    enforcementStatus: t(locale, 'Van kracht (sinds 2 aug 2026)', 'In Force (since 2 Aug 2026)'),
    fineExposure: t(
      locale,
      'Tot €15M of 3% wereldwijde jaaromzet (AI Office — Art. 101)',
      'Up to €15M or 3% global annual turnover (AI Office — Art. 101)'
    ),
    whyStatus: isGpaiModelProvider
      ? t(
          locale,
          'Voortgezette pretraining of fine-tuning boven 1/3 van de oorspronkelijke trainingsrekenkracht van het basismodel herkwalificeert je als GPAI-modelaanbieder voor de wijziging (Overweging 109).',
          'Continued pretraining or fine-tuning exceeding 1/3 of the base GPAI model’s original training compute reclassifies you as a GPAI Model Provider for the modification (Recital 109).'
        )
      : t(
          locale,
          'Standaard prompt engineering, RAG of reguliere LoRA fine-tuning (<1/3 basisrekenkracht) maakt je GEEN GPAI-modelaanbieder.',
          'Routine prompt engineering, RAG, or standard LoRA fine-tuning (<1/3 base training compute) does NOT make you a GPAI Model Provider.'
        ),
    obligations: [
      t(
        locale,
        'Houd technische documentatie en integratie-informatie bij (vrijstelling voor open-source zonder systeemrisico onder Art. 53(2)).',
        'Maintain technical documentation and downstream integrator guides (exempt if non-systemic open-source under Art. 53(2)).'
      ),
      t(
        locale,
        'Voer een auteursrechtenbeleid dat DSM Art. 4(3) TDM-voorbehouden respecteert (Art. 53(1)(c)) en publiceer een samenvatting van trainingsdata met het AI Office-sjabloon (Art. 53(1)(d)) — geldt ook voor open-source.',
        'Enforce a copyright compliance policy respecting DSM Art. 4(3) TDM opt-outs (Art. 53(1)(c)) and publish a training-content summary using the AI Office template (Art. 53(1)(d)) — applies even to open-source GPAI.'
      ),
      p.modelLicense === 'gpai_systemic_risk'
        ? t(
            locale,
            'Systeemrisico (>10²⁵ FLOPs): voeg red-teaming, incidentmelding en verzwaarde cybersecurity toe (Art. 55).',
            'Systemic-risk threshold (>10²⁵ FLOPs): add adversarial red-teaming, incident reporting, and cybersecurity duties (Art. 55).'
          )
        : t(
            locale,
            'Bewaak rekenkrachtgrenzen om onder de systeemrisicodrempel van 10²⁵ FLOPs te blijven.',
            'Monitor compute thresholds to stay below 10²⁵ FLOPs systemic-risk tier.'
          ),
    ],
    whatIfFixes: isGpaiModelProvider
      ? [
          {
            id: 'fix-reduce-finetune',
            label: t(
              locale,
              'Stap over op RAG / Prompting of Lichte LoRA (<1/3 Rekenkracht)',
              'Switch to RAG / Prompting or Light LoRA (<1/3 Base Compute)'
            ),
            description: t(
              locale,
              'Blijft onder de 1/3 rekenkrachtgrens van de Commissie en schrapt Art. 53 GPAI-modelplichten.',
              'Keeps you below the Commission’s 1/3 compute threshold, eliminating Art. 53 GPAI Model Provider duties.'
            ),
            patch: { integrationModel: 'gpai_api_wrapper' },
          },
        ]
      : [],
    graphNodeIds: ['node_gpai_api', 'node_ai_act_copyright', 'node_penalties_enf'],
  });

  // RULE 11: Art. 50 Transparency
  rules.push({
    id: 'ai-act-art50-transparency',
    title: t(
      locale,
      'Artikel 50 Transparantieplichten & Markering Synthetische Inhoud',
      'Article 50 Transparency Disclosures & Synthetic Content Marking'
    ),
    shortTitle: t(locale, 'Art. 50 Transparantie', 'Art. 50 Transparency'),
    pillar: 'ai-act',
    citation: t(
      locale,
      'EU AI-verordening Art. 50 & Art. 4 (AI-geletterdheid)',
      'EU AI Act Art. 50 & Art. 4 (AI Literacy)'
    ),
    severity: 'moderate',
    status: triggersArt50 ? 'triggered' : 'not_applicable',
    burdenWeight: 6,
    enforcementStatus: t(
      locale,
      'Van kracht (sinds 2 aug 2026; bestaande GenAI-markering 2 dec 2026)',
      'In Force (since 2 Aug 2026; pre-existing GenAI marking 2 Dec 2026)'
    ),
    fineExposure: formatAiActFine('tier2', p.organizationSize, locale),
    whyStatus: triggersArt50
      ? p.transparencyTrigger === 'direct_interaction_chatbot'
        ? t(
            locale,
            'Natuurlijke personen communiceren rechtstreeks met een AI-chatbot of -agent, wat verplichte Art. 50(1)-transparantie activeert (nu al van kracht).',
            'Natural persons interact directly with an AI chatbot or agent, triggering mandatory Art. 50(1) AI disclosure (in force today).'
          )
        : t(
            locale,
            'De workflow genereert of manipuleert synthetische audio, beeld, video of publieke tekst, wat machineleesbare markering (Art. 50(2)) en labeling (Art. 50(4)) verplicht.',
            'Workflow generates or manipulates synthetic audio, image, video, or public-interest text, triggering machine-readable marking (Art. 50(2)) and disclosure (Art. 50(4)).'
          )
      : t(
          locale,
          'Geen directe AI-interactie met eindgebruikers of synthetische mediapublicatie geselecteerd.',
          'No direct human-facing AI persona or synthetic media/deepfake publication is selected.'
        ),
    obligations: [
      t(
        locale,
        'Informeer natuurlijke personen bij eerste contact duidelijk dat zij met een AI-systeem communiceren, tenzij overduidelijk (Art. 50(1)).',
        'Clearly inform natural persons at first interaction that they are interacting with an AI system unless obvious (Art. 50(1)).'
      ),
      t(
        locale,
        'Voorzie synthetische outputs van machineleesbare herkomstmarkering/watermerken (Art. 50(2)) en label deepfakes of niet-geredigeerde publieke AI-tekst (Art. 50(4)).',
        'Embed machine-readable provenance/watermarking metadata for synthetic outputs (Art. 50(2)) and label deepfakes or unedited AI public-interest text (Art. 50(4)).'
      ),
      t(
        locale,
        'Zorg voor passende inspanningsgerichte AI-geletterdheid bij personeel (Art. 4, vereenvoudigd door Digital Omnibus).',
        'Maintain proportionate AI literacy efforts for staff operating AI systems (Art. 4, simplified effort duty under Digital Omnibus).'
      ),
    ],
    whatIfFixes: triggersArt50
      ? [
          {
            id: 'fix-internal-backend-only',
            label: t(
              locale,
              'Houd AI Strikt Back-Office (Geen Directe Kandidaat-Chatbot)',
              'Keep AI Strictly Back-Office (No Direct Candidate Chatbot)'
            ),
            description: t(
              locale,
              'Verwijdert directe Art. 50(1)-meldplichten (let op: bij Hoog-Risico blijft Art. 26(11) wel gelden).',
              'Removes direct Art. 50(1) human-AI interaction disclosure triggers (still follow Art. 26(11) if High-Risk).'
            ),
            patch: { transparencyTrigger: 'none' },
          },
        ]
      : [],
    graphNodeIds: ['node_eu_database', 'node_penalties_enf'],
  });

  // RULE 12: GDPR Art. 22 ADM
  rules.push({
    id: 'gdpr-art22-adm',
    title: t(
      locale,
      'AVG Art. 22 Verbod op Uitsluitend Geautomatiseerde Besluiten (SCHUFA-norm)',
      'GDPR Art. 22 Prohibition on Solely Automated Decisions (SCHUFA Standard)'
    ),
    shortTitle: t(locale, 'AVG Art. 22 ADM-verbod', 'GDPR Art. 22 ADM Ban'),
    pillar: 'gdpr',
    citation: t(
      locale,
      'AVG Art. 22, Art. 15(1)(h), SCHUFA (C-634/21) & Dun & Bradstreet (C-203/22)',
      'GDPR Art. 22, Art. 15(1)(h), SCHUFA (C-634/21) & Dun & Bradstreet (C-203/22)'
    ),
    severity: 'critical',
    status: triggersGdprArt22
      ? 'triggered'
      : hasPersonalDataToAi && p.humanOversightLevel === 'meaningful_human_intervention'
        ? 'mitigated'
        : 'not_applicable',
    burdenWeight: 16,
    enforcementStatus: t(
      locale,
      'NU Actief · EDPB Gecoördineerde Handhavingsactie 2027',
      'Active NOW · EDPB 2027 Coordinated Enforcement Target'
    ),
    fineExposure: t(
      locale,
      'Tot €20M of 4% wereldwijde jaaromzet (AVG Art. 83(5))',
      'Up to €20M or 4% global annual turnover (GDPR Art. 83(5))'
    ),
    whyStatus: triggersGdprArt22
      ? t(
          locale,
          'Je workflow genereert geautomatiseerde scores of afwijzingen met grote impact zonder inhoudelijke menselijke toets. Onder SCHUFA (C-634/21) telt ook een door recruiters blind overgenomen score als verboden geautomatiseerd besluit.',
          'Your workflow issues automated scores or exclusions affecting individuals without substantive human review. Under SCHUFA (C-634/21), even a score rubber-stamped by recruiters constitutes a prohibited Art. 22 automated decision.'
        )
      : hasPersonalDataToAi && p.humanOversightLevel === 'meaningful_human_intervention'
        ? t(
            locale,
            'Gemitigeerd! Betekenisvolle menselijke tussenkomst volgens de CNIL 3-stappentoets haalt je buiten het AVG Art. 22-verbod (let op: heft EU AI-verordening Hoog-Risico NIET op).',
            'Mitigated! Meaningful human intervention meeting the CNIL 3-part test takes your workflow outside Art. 22 prohibition (note: does NOT exempt from EU AI Act High-Risk).'
          )
        : t(
            locale,
            'Niet geactiveerd (geen herleidbare persoonsgegevens of geen aanmerkelijk rechtsgevolg).',
            'Not triggered (no identifiable personal data or no legal/similarly significant effect).'
          ),
    obligations: [
      t(
        locale,
        'Verboden tenzij gebaseerd op een beperkte Art. 22(2)-uitzondering (echte contractnoodzaak—gemak volstaat niet—of uitdrukkelijke toestemming) PLUS Art. 22(3)-waarborgen (recht op menselijke tussenkomst, standpunt kenbaar maken en besluit aanvechten).',
        'Prohibited unless grounded in narrow Art. 22(2) exceptions (true contract necessity—not convenience—or explicit consent) PLUS Art. 22(3) rights to human review, express views, and contest.'
      ),
      t(
        locale,
        'Verstrek nuttige informatie over de onderliggende logica en feitelijke werkwijze die tot de uitkomst leidden (Art. 15(1)(h) & Dun & Bradstreet C-203/22—bedrijfsgeheim rechtvaardigt geen algehele weigering).',
        'Provide meaningful explanation of the actual procedures and key data driving the outcome (Art. 15(1)(h) & Dun & Bradstreet C-203/22—trade secrets cannot justify blanket refusal).'
      ),
      t(
        locale,
        'Bereid je voor op de EDPB 2027 Gecoördineerde Handhavingsactie gericht op AI-kandidatenscreening.',
        'Prepare for EDPB 2027 Coordinated Enforcement Framework audits targeting AI candidate screening.'
      ),
    ],
    whatIfFixes: triggersGdprArt22
      ? [
          {
            id: 'fix-meaningful-human',
            label: t(
              locale,
              'Implementeer Betekenisvolle Menselijke Tussenkomst (CNIL 3-stappentoets)',
              'Implement Meaningful Human Intervention (CNIL 3-Part Test)'
            ),
            description: t(
              locale,
              'Toon een opgeleide beoordelaar de granulaire cv-onderbouwing (niet alleen een score) met echte tijd en bevoegdheid om af te wijken en uit te leggen—zo blijf je buiten AVG Art. 22.',
              'Surface granular CV evidence (not just a score) to a trained reviewer with real time & authority to override and explain decisions—cleanly exiting GDPR Art. 22.'
            ),
            patch: { humanOversightLevel: 'meaningful_human_intervention' },
          },
          {
            id: 'fix-anonymize-locally',
            label: t(
              locale,
              'Anonimiseer Gegevens Lokaal (Overweging 26) vóór AI-verwerking',
              'Truly Anonymize Data Locally Before AI Processing'
            ),
            description: t(
              locale,
              'Strip alle directe en indirecte identificatoren lokaal tot anonieme vaardigheidsvectoren om de AI-inferentiestap buiten de AVG te plaatsen.',
              'Strip all direct and indirect identifiers into anonymous skill vectors locally (Recital 26) to exit GDPR scope for the AI inference step.'
            ),
            patch: { personalDataLevel: 'truly_anonymized' },
          },
        ]
      : [],
    graphNodeIds: ['node_gdpr_profiling', 'node_gdpr_art22', 'node_human_loop', 'node_penalties_enf'],
  });

  // RULE 13: GDPR Art. 35 DPIA
  rules.push({
    id: 'gdpr-art35-dpia',
    title: t(
      locale,
      'Verplichte Gegevensbeschermingseffectbeoordeling (DPIA)',
      'Mandatory Data Protection Impact Assessment (DPIA)'
    ),
    shortTitle: t(locale, 'AVG Art. 35 DPIA', 'GDPR Art. 35 DPIA'),
    pillar: 'gdpr',
    citation: t(locale, 'AVG Art. 35(3)(a) & AI-verordening Art. 26(9)', 'GDPR Art. 35(3)(a) & AI Act Art. 26(9)'),
    severity: 'high',
    status: triggersGdprDpia ? 'triggered' : 'not_applicable',
    burdenWeight: 9,
    enforcementStatus: t(locale, 'NU Actief (Verplicht vóór lancering)', 'Active NOW (Required Prior to Launch)'),
    fineExposure: t(
      locale,
      'Tot €10M of 2% wereldwijde jaaromzet (AVG Art. 83(4))',
      'Up to €10M or 2% global annual turnover (GDPR Art. 83(4))'
    ),
    whyStatus: triggersGdprDpia
      ? t(
          locale,
          'Het verwerken van herleidbare of gepseudonimiseerde persoonsgegevens met geautomatiseerde profilering, Hoog-Risico AI of bijzondere gegevens voldoet aan de Art. 35(3)(a) DPIA-plicht.',
          'Processing identifiable/pseudonymized personal data with automated profiling, High-Risk AI evaluation, or special-category data meets Art. 35(3)(a) and WP29 high-risk DPIA criteria.'
        )
      : t(
          locale,
          'Geen hoog-risico persoonsgegevensprofilering of bijzondere gegevens geactiveerd.',
          'No high-risk personal data profiling or special-category AI evaluation is active.'
        ),
    obligations: [
      t(
        locale,
        'Voer een formele DPIA uit en leg deze vast VÓÓR ingebruikname van de workflow.',
        'Conduct and document a formal DPIA BEFORE launching the workflow.'
      ),
      t(
        locale,
        'Verwerk de Art. 13-gebruiksaanwijzing van de AI-aanbieder (AI-verordening Art. 26(9)) en documenteer datastromen, doorgiftewaarborgen, biasrisico’s en menselijk toezicht.',
        'Incorporate the AI provider’s Art. 13 instructions for use (AI Act Art. 26(9)) and document data flows, transfer safeguards, bias risks, and human oversight.'
      ),
    ],
    whatIfFixes: triggersGdprDpia
      ? [
          {
            id: 'fix-dpia-anonymize',
            label: t(
              locale,
              'Anonimiseer Invoer Lokaal (Overweging 26) vóór AI-inferentie',
              'Locally Anonymize Inputs (Recital 26) Before AI Inference'
            ),
            description: t(
              locale,
              'Het wegnemen van herleidbaarheid vóór AI-verwerking schrapt de AVG DPIA-plicht voor de AI-pijplijn.',
              'Removing identifiability before AI processing eliminates GDPR DPIA triggers on the AI pipeline.'
            ),
            patch: { personalDataLevel: 'truly_anonymized', specialCategoryData: false },
          },
        ]
      : [],
    graphNodeIds: ['node_fria_dpia', 'node_gdpr_profiling'],
  });

  // RULE 14: GDPR Art. 28 Consumer Tier Breach
  rules.push({
    id: 'gdpr-art28-dpa',
    title: t(
      locale,
      'Onrechtmatig Consumentenabonnement zonder AVG Art. 28 Verwerkersovereenkomst (DPA)',
      'Unlawful Consumer AI Tier Without GDPR Art. 28 DPA'
    ),
    shortTitle: t(locale, 'AVG Art. 28 DPA-breuk', 'GDPR Art. 28 DPA Breach'),
    pillar: 'gdpr',
    citation: t(locale, 'AVG Art. 28 & Art. 5(1)(f)', 'GDPR Art. 28 & Art. 5(1)(f)'),
    severity: 'critical',
    status: triggersConsumerDpaBreach ? 'triggered' : 'not_applicable',
    burdenWeight: 14,
    enforcementStatus: t(locale, 'NU Actief (Directe Overtreding)', 'Active NOW (Immediate Breach)'),
    fineExposure: t(
      locale,
      'Tot €10M–€20M of 2%–4% wereldwijde jaaromzet',
      'Up to €10M–€20M or 2%–4% global annual turnover'
    ),
    whyStatus: triggersConsumerDpaBreach
      ? t(
          locale,
          'Persoonsgegevens invoeren in consumentenplannen (bijv. Claude Free/Pro/Max of ChatGPT Plus) mist een bindende Art. 28-verwerkersovereenkomst en opent modeltraining—een directe AVG-overtreding.',
          'Feeding personal data into consumer AI plans (e.g., Claude Free/Pro/Max or ChatGPT Plus) lacks a binding Art. 28 Data Processing Addendum and permits model training—an immediate GDPR breach.'
        )
      : hasPersonalDataToAi
        ? t(
            locale,
            'Zakelijk/Enterprise/API-abonnement met getekende Art. 28 DPA geselecteerd.',
            'Commercial/Enterprise/API plan with a signed Art. 28 DPA is selected.'
          )
        : t(
            locale,
            'Er worden geen persoonsgegevens aan een externe AI-verwerker verzonden.',
            'No personal data is sent to an external AI processor.'
          ),
    obligations: [
      t(
        locale,
        'Stap direct over naar een Enterprise-, Team- of Directe Zakelijke API-tier met getekende Art. 28 DPA.',
        'Migrate immediately to an Enterprise, Team, or Direct Commercial API tier with a signed Art. 28 DPA.'
      ),
      t(
        locale,
        'Controleer contractuele uitsluiting van modeltraining, 48-uurs datalekmelding, subverwerker-bezwaarrecht en verwijdertermijn na beëindiging (bijv. 30 dagen).',
        'Verify contractual exclusion from model training, 48-hour breach notice, sub-processor objection rights, and post-termination deletion (e.g., 30 days).'
      ),
    ],
    whatIfFixes: triggersConsumerDpaBreach
      ? [
          {
            id: 'fix-upgrade-dpa',
            label: t(
              locale,
              'Upgrade naar Zakelijke API / Enterprise met Getekende Art. 28 DPA',
              'Upgrade to Enterprise / Direct API Tier with Signed Art. 28 DPA'
            ),
            description: t(
              locale,
              'Beëindigt de directe Art. 28-inbreuk en contractuele trainingsblootstelling.',
              'Eliminates the immediate Art. 28 processor breach and contractual model-training exposure.'
            ),
            patch: { vendorPlanType: 'enterprise_dpa' },
          },
        ]
      : [],
    graphNodeIds: ['node_penalties_enf'],
  });

  // RULE 15: GDPR Art. 9 Special Category
  rules.push({
    id: 'gdpr-art9-special',
    title: t(
      locale,
      'Bijzondere Persoonsgegevens (Art. 9 Verbod & Leveranciersuitsluitingen)',
      'Special Categories of Personal Data (Art. 9 Prohibition & Vendor Exclusions)'
    ),
    shortTitle: t(locale, 'AVG Art. 9 Bijzondere Data', 'GDPR Art. 9 Special Data'),
    pillar: 'gdpr',
    citation: t(
      locale,
      'AVG Art. 9, Belgische GBA 320/2026 & AI-verordening Art. 10(5)',
      'GDPR Art. 9, Belgian DPA 320/2026 & AI Act Art. 10(5)'
    ),
    severity: 'critical',
    status: triggersSpecialCategory ? 'triggered' : 'not_applicable',
    burdenWeight: 12,
    enforcementStatus: t(locale, 'NU Actief', 'Active NOW'),
    fineExposure: t(
      locale,
      'Tot €20M of 4% wereldwijde jaaromzet (AVG Art. 83(5))',
      'Up to €20M or 4% global annual turnover (GDPR Art. 83(5))'
    ),
    whyStatus: triggersSpecialCategory
      ? t(
          locale,
          'Verwerking van bijzondere persoonsgegevens (gezondheid, etniciteit, biometrie, vakbond) vereist een expliciete Art. 9-uitzondering (gerechtvaardigd belang is uitgesloten per Belgische GBA 320/2026) en leveranciers als Anthropic sluiten Art. 9-data uit van hun standaard DPA.',
          'Processing special-category data (health, ethnicity, biometrics, union membership) requires an explicit Art. 9 exception (legitimate interest is barred per Belgian DPA Decision 320/2026), and vendors like Anthropic exclude Art. 9 data from standard DPAs.'
        )
      : t(
          locale,
          'Er worden geen bijzondere persoonsgegevens verwerkt.',
          'No special-category personal data is processed.'
        ),
    obligations: [
      t(
        locale,
        'Stel een expliciete Art. 9(2)-uitzondering vast (of strikte AI-verordening Art. 10(5) bias-detectiewaarborgen met directe verwijdering na toetsing).',
        'Establish an explicit Art. 9(2) exception (or strict AI Act Art. 10(5) bias-detection safeguards with immediate post-check deletion).'
      ),
      t(
        locale,
        'Controleer of de leveranciers-DPA Art. 9-data expliciet toestaat—stuur geen gevoelige kenmerken door standaard commerciële LLM-API’s.',
        'Verify vendor DPA explicitly covers Art. 9 data—do NOT send sensitive traits through standard commercial LLM APIs.'
      ),
    ],
    whatIfFixes: triggersSpecialCategory
      ? [
          {
            id: 'fix-strip-art9',
            label: t(
              locale,
              'Filter en Verwijder Alle Bijzondere Kenmerken vóór Inname',
              'Filter & Exclude All Special-Category Attributes Pre-Ingestion'
            ),
            description: t(
              locale,
              'Strip gezondheids-, biometrische, etnische en vakbondsvelden voordat data de AI-workflow binnengaat.',
              'Strip health, biometric, racial/ethnic, and union fields before data enters the AI workflow.'
            ),
            patch: { specialCategoryData: false },
          },
        ]
      : [],
    graphNodeIds: ['node_fria_dpia', 'node_penalties_enf'],
  });

  // RULE 16: GDPR Retention / Talent Bank
  rules.push({
    id: 'gdpr-retention-consent',
    title: t(
      locale,
      'Toestemming Inactieve Talentpool & 24-maanden Bewaartermijn',
      'Inactive Talent Bank Consent & 24-Month Storage Limitation'
    ),
    shortTitle: t(locale, 'AVG Art. 6(1)(a) & 24m-grens', 'GDPR Art. 6(1)(a) & 24m Cap'),
    pillar: 'gdpr',
    citation: t(
      locale,
      'AVG Art. 6(1)(a)–(b), Art. 5(1)(e) & CNIL HR-richtsnoer',
      'GDPR Art. 6(1)(a)–(b), Art. 5(1)(e) & CNIL HR Guide'
    ),
    severity: 'moderate',
    status: triggersRetentionBreach ? 'triggered' : 'not_applicable',
    burdenWeight: 6,
    enforcementStatus: t(locale, 'NU Actief', 'Active NOW'),
    fineExposure: t(
      locale,
      'Tot €20M of 4% wereldwijde jaaromzet (AVG Art. 83(5))',
      'Up to €20M or 4% global annual turnover (GDPR Art. 83(5))'
    ),
    whyStatus: triggersRetentionBreach
      ? t(
          locale,
          'Actief matchen steunt op uitvoering overeenkomst (Art. 6(1)(b)), maar inactieve cv’s bewaren in een talentpool voor toekomstige ongevraagde matches vereist expliciete Art. 6(1)(a)-toestemming en is begrensd op 24 maanden na laatste contact (CNIL).',
          'While active matching relies on contract necessity (Art. 6(1)(b)), retaining inactive CVs in a talent bank for future unsolicited matching requires explicit Art. 6(1)(a) consent and is capped at 24 months post-last-contact under CNIL guidance.'
        )
      : t(
          locale,
          'Bewaartermijn sluit aan op actieve opdrachtverwerking met automatische opschoning.',
          'Data retention aligns with active contract processing and automated expiry.'
        ),
    obligations: [
      t(
        locale,
        'Vraag aparte, ongebundelde Art. 6(1)(a) expliciete opt-in toestemming vóór opslag van cv’s voor toekomstige matching.',
        'Collect separate, unbundled Art. 6(1)(a) explicit opt-in consent before storing CVs for future matching.'
      ),
      t(
        locale,
        'Implementeer automatische opschoonjobs die inactieve cv’s en afgeleide matchscores na 24 maanden verwijderen.',
        'Implement automated purge jobs deleting inactive candidate CVs and derived match scores after 24 months.'
      ),
    ],
    whatIfFixes: triggersRetentionBreach
      ? [
          {
            id: 'fix-auto-purge',
            label: t(
              locale,
              'Beperk tot Actieve Aanvragen + Automatische 24-maanden Verwijdering',
              'Limit Processing to Active Requests + 24-Month Auto-Purge'
            ),
            description: t(
              locale,
              'Grondt actieve matching op Art. 6(1)(b) contractnoodzaak en beëindigt onrechtmatige talentpool-opslag.',
              'Grounds active matching on Art. 6(1)(b) contract necessity and removes unlawful talent-bank storage.'
            ),
            patch: { retentionPolicy: 'active_contract_auto_purge' },
          },
        ]
      : [],
    graphNodeIds: ['node_penalties_enf'],
  });

  // RULE 17: GDPR Chapter V Transfers
  const transferFixes: WhatIfPatch[] = [];
  if (triggersChapterVTransfer) {
    transferFixes.push({
      id: 'fix-eu-sovereign',
      label: t(
        locale,
        'Stap over op EU-Soevereine Aanbieder of Lokaal Open-Weight Model',
        'Switch to EU-Sovereign Provider or On-Premise Open-Weight Model'
      ),
      description: t(
        locale,
        'Inferentie bij een EU-ingezeten aanbieder (zonder VS-moeder/subverwerkers) of lokaal binnen de EER schrapt Hoofdstuk V-doorgifte, TIA en US CLOUD Act in één klap.',
        'Running inference on an EU-incorporated provider (no US parent/sub-processors) or locally inside the EEA eliminates Chapter V transfers, TIAs, and US CLOUD Act exposure in one move.'
      ),
      patch: { cloudJurisdiction: 'eu_sovereign_provider', transferMechanism: 'none' },
    });
    transferFixes.push({
      id: 'fix-local-anon-transfer',
      label: t(
        locale,
        'Anonimiseer Data Lokaal (Overweging 26) vóór Aanroep VS-API',
        'Locally Anonymize Data (Recital 26) Before Calling US API'
      ),
      description: t(
        locale,
        'Wil je Amerikaanse topmodellen (Claude/GPT) blijven gebruiken, strip dan lokaal alle identificerende velden zodat prompts anoniem zijn en Hoofdstuk V vervalt.',
        'If you need frontier US models (e.g., Claude/GPT), stripping all identifying fields locally so prompts are truly anonymous removes the Chapter V transfer entirely.'
      ),
      patch: { personalDataLevel: 'truly_anonymized' },
    });
    if (invalidTransferSetup) {
      transferFixes.push({
        id: 'fix-add-tia-pseudo',
        label: t(
          locale,
          'Documenteer 6-stappen TIA + Lokale EU-pseudonimisering (EDPB 01/2020)',
          'Document 6-Step TIA + Local EU Pseudonymization (EDPB 01/2020)'
        ),
        description: t(
          locale,
          'Herstelt de directe ongeldigheid van SCC’s zonder TIA (Belgische GBA okt 2026) met een gedocumenteerde TIA en lokale maskering met EU-sleutels.',
          'Remedies the immediate Belgian DPA Oct 2026 SCC invalidity by documenting a TIA and masking PII locally with EU-held keys before calling the US API.'
        ),
        patch: {
          transferMechanism: 'sccs_plus_tia',
          personalDataLevel: 'pseudonymized_eu_keys',
        },
      });
    }
  }

  rules.push({
    id: 'gdpr-chapter-v-transfers',
    title: invalidTransferSetup
      ? t(
          locale,
          'Ongeldige / Onrechtmatige Hoofdstuk V-doorgifte (Geen Mechanisme of Geen TIA)',
          'Invalid / Unlawful Chapter V Transfer (Missing Mechanism or Missing TIA)'
        )
      : dpfFragilityWarning
        ? t(
            locale,
            'AVG Hoofdstuk V-doorgifte via DPF (Actief Schrems III / Trump v. Slaughter-risico)',
            'GDPR Chapter V Transfer via DPF (Active Schrems III / Trump v. Slaughter Instability)'
          )
        : t(
            locale,
            'AVG Hoofdstuk V-doorgiftewaarborgen (SCC’s + TIA + Aanvullende Maatregelen)',
            'GDPR Chapter V Transfer Safeguards (SCCs + TIA + Supplementary Measures)'
          ),
    shortTitle: t(locale, 'AVG Hfdst. V (DPF / SCC / TIA)', 'GDPR Ch. V (DPF / SCC / TIA)'),
    pillar: 'transfers',
    citation: t(
      locale,
      'AVG Art. 44–46, SCC Cl. 14 & Belgische GBA (okt 2026)',
      'GDPR Arts. 44–46, SCC Cl. 14 & Belgian DPA (Oct 2026)'
    ),
    severity: invalidTransferSetup ? 'critical' : 'high',
    status: triggersChapterVTransfer ? 'triggered' : 'not_applicable',
    burdenWeight: invalidTransferSetup ? 16 : 10,
    enforcementStatus: invalidTransferSetup
      ? t(
          locale,
          'NU Actief (Belgische GBA okt 2026: SCC’s ongeldig zonder TIA)',
          'Active NOW (Belgian DPA Oct 2026: SCCs Invalid Without TIA)'
        )
      : t(
          locale,
          'NU Actief (DPF onder EDPB-herziening sinds juli 2026)',
          'Active NOW (DPF under EDPB Review July 2026)'
        ),
    fineExposure: t(
      locale,
      'Tot €20M of 4% wereldwijde jaaromzet (AVG Art. 83(5)(c))',
      'Up to €20M or 4% global annual turnover (GDPR Art. 83(5)(c))'
    ),
    whyStatus: triggersChapterVTransfer
      ? invalidTransferSetup
        ? t(
            locale,
            'Persoonsgegevens stromen naar een Amerikaans gecontroleerde AI-aanbieder zonder geldig Hoofdstuk V-mechanisme of met SCC’s zonder gedocumenteerde TIA—wat volgens de Belgische GBA (9 okt 2026) EU-SCC’s juridisch ongeldig maakt.',
            'Personal data flows to a US-controlled AI provider without a valid Chapter V mechanism or with SCCs lacking a documented TIA—which the Belgian DPA (9 Oct 2026) ruled renders EU SCCs legally invalid.'
          )
        : dpfFragilityWarning
          ? t(
              locale,
              'Vertrouwen op het DPF vermijdt alleen een directe TIA als de leverancier actief op de DPF-lijst staat (let op: Anthropic staat er NIET op!) en kent groot Schrems III-risico door Latombe (C-703/25 P), PCLOB-ontslagen en het EDPB-verzoek na Trump v. Slaughter.',
              'Relying on DPF avoids an immediate TIA only if the vendor is actively listed (note: Anthropic is NOT on the DPF list!) and carries high Schrems III risk following Latombe (C-703/25 P), PCLOB dismissals, and the EDPB July 2026 Trump v. Slaughter review.'
            )
          : t(
              locale,
              'Doorgifte van EU-persoonsgegevens naar een VS-aanbieder onder 2021 SCC’s vereist het onderhouden van een 6-stappen EDPB 01/2020 TIA en technische aanvullende maatregelen.',
              'Transferring EU personal data to a US provider under 2021 SCCs requires maintaining your 6-step EDPB 01/2020 TIA and technical supplementary measures.'
            )
      : !hasPersonalDataToAi
        ? t(
            locale,
            'Er passeren geen persoonsgegevens de EER-grens (daadwerkelijk anoniem of niet-persoonlijk).',
            'No personal data crosses EEA borders (truly anonymized or non-personal).'
          )
        : t(
            locale,
            'EU-soevereine / lokale EER-hosting houdt persoonsgegevens strikt binnen de EER.',
            'EU-sovereign / local EEA hosting keeps personal data strictly within the EEA.'
          ),
    obligations: triggersChapterVTransfer
      ? [
          t(
            locale,
            'Verifieer of de leverancier echt op de Amerikaanse DPF-lijst staat (Anthropic staat er NIET op en leunt uitsluitend op SCC’s).',
            'Verify whether the vendor is actually listed on the US Dept. of Commerce DPF List (Anthropic is NOT; must rely on 2021 SCCs).'
          ),
          t(
            locale,
            'Stel vóór doorgifte een gedocumenteerde 6-stappen Transfer Impact Assessment op (SCC Clausule 14) en herijk periodiek.',
            'Complete and periodically update a documented 6-step Transfer Impact Assessment (Clause 14 SCCs) BEFORE transferring personal data.'
          ),
          t(
            locale,
            'Pas technische aanvullende maatregelen toe (EDPB Aanb. 01/2020)—met name lokale on-device pseudonimisering met sleutels strikt binnen de EER.',
            'Deploy technical supplementary measures (EDPB Rec. 01/2020)—specifically local on-device pseudonymization with keys kept strictly in the EEA.'
          ),
        ]
      : [],
    whatIfFixes: transferFixes,
    graphNodeIds: ['node_us_cloud_api', 'node_gdpr_ch5', 'node_scc_tia_cloud'],
  });

  // RULE 18: US CLOUD Act vs GDPR Art. 48
  rules.push({
    id: 'us-cloud-act-art48',
    title: t(
      locale,
      'US CLOUD Act & FISA 702 Extraterritoriale Blootstelling vs. AVG Art. 48',
      'US CLOUD Act & FISA 702 Extraterritorial Exposure vs. GDPR Art. 48'
    ),
    shortTitle: t(locale, 'CLOUD Act ⚔ AVG Art. 48', 'CLOUD Act ⚔ GDPR Art. 48'),
    pillar: 'transfers',
    citation: t(
      locale,
      '18 U.S.C. § 2713, FISA § 702 & AVG Art. 48 (EDPB-EDPS)',
      '18 U.S.C. § 2713, FISA § 702 & GDPR Art. 48 (EDPB-EDPS)'
    ),
    severity: sendsPersonalDataToUsServers ? 'high' : 'moderate',
    status: triggersCloudActConflict ? 'triggered' : 'not_applicable',
    burdenWeight: sendsPersonalDataToUsServers ? 12 : 8,
    enforcementStatus: t(
      locale,
      'NU Actief (FISA 702 FISC-machtiging loopt door t/m ~mrt 2027)',
      'Active NOW (FISA 702 FISA Court auth through ~Mar 2027)'
    ),
    fineExposure: t(
      locale,
      'Direct Rechtsconflict + AVG Art. 83(5) (€20M / 4%)',
      'Direct Conflict of Laws + GDPR Art. 83(5) (€20M / 4%)'
    ),
    whyStatus: triggersCloudActConflict
      ? p.cloudJurisdiction === 'us_hq_eu_residency'
        ? t(
            locale,
            'Hoewel servers in een EU-datacenter staan (AWS/Azure/GCP EU), volgt de US CLOUD Act corporate zeggenschap en niet serverlocatie (bevestigd door Microsoft France voor de Franse Senaat, juni 2025). Noch DPF noch SCC’s blokkeren CLOUD Act-bevelen.',
            'Even though servers sit in an EU data center (e.g., AWS/Azure/GCP EU regions), jurisdiction under the US CLOUD Act follows corporate control—not server geography (confirmed by Microsoft France Senate testimony, June 2025). Neither DPF nor SCCs override CLOUD Act warrants.'
          )
        : t(
            locale,
            'Een Amerikaanse LLM-API op VS-infrastructuur stelt prompts tijdens transport en inferentie-RAM bloot aan CLOUD Act-bevelen en FISA 702, in direct conflict met AVG Art. 48 (er bestaat geen EU-VS uitvoeringsverdrag).',
            'Using a US-headquartered LLM API on US infrastructure exposes prompts in transit and inference RAM to US CLOUD Act warrants and FISA 702 surveillance, directly colliding with GDPR Art. 48 (no EU-US executive agreement exists).'
          )
      : t(
          locale,
          'Opgeheven! EU-soevereine of lokale hosting (of nul persoonsgegevens) doorbreekt directe Amerikaanse jurisdictie.',
          'Eliminated! EU-sovereign / local hosting (or zero personal data) severs direct US corporate jurisdiction.'
        ),
    obligations: triggersCloudActConflict
      ? [
          t(
            locale,
            'Erken dat EU data residency bij een Amerikaans moederbedrijf GEEN EU-datasoevereiniteit biedt; BYOK/CMEK beschermt enkel in rust, niet in RAM tijdens AI-inferentie.',
            'Recognize that EU Data Residency with a US parent company does NOT equal EU Data Sovereignty; BYOK/CMEK protects at rest only, not RAM during LLM inference.'
          ),
          t(
            locale,
            'Documenteer VS-overheidstoegang transparant in je TIA en DPIA en minimaliseer/pseudonimiseer prompts vóór verzending.',
            'Document US government-access risk transparently in your TIA and DPIA; minimize or locally pseudonymize prompts before transmission.'
          ),
          t(
            locale,
            'Toets voor niet-persoonsgegevens in de EU tevens EU Data Act Art. 32 (van kracht sinds 12 sept 2025).',
            'For strictly non-personal data held in the EU, also verify EU Data Act Art. 32 safeguards (in force since Sept 2025).'
          ),
        ]
      : [],
    whatIfFixes: triggersCloudActConflict
      ? [
          {
            id: 'fix-sovereign-eu',
            label: t(
              locale,
              'Migreer naar EU-Soevereine Aanbieder (Geen VS-moeder / Subverwerkers)',
              'Migrate to EU-Sovereign Provider (No US Parent / Sub-Processors)'
            ),
            description: t(
              locale,
              'Verbreekt Amerikaanse corporate zeggenschap en schrapt CLOUD Act, FISA 702 en AVG Art. 48-conflicten.',
              'Severs US corporate control and eliminates CLOUD Act, FISA 702, and GDPR Art. 48 conflicts.'
            ),
            patch: { cloudJurisdiction: 'eu_sovereign_provider', transferMechanism: 'none' },
          },
          {
            id: 'fix-on-prem-local',
            label: t(
              locale,
              'Host Open-Weight Model Zelf On-Premise binnen de EER',
              'Self-Host Open-Weight Model On-Premise Inside EEA'
            ),
            description: t(
              locale,
              'Nul externe datastromen—volledige datasoevereiniteit en nul Hoofdstuk V-lasten.',
              'Zero external data flows—complete data sovereignty and zero Chapter V burden.'
            ),
            patch: { cloudJurisdiction: 'on_premise_local_eu', transferMechanism: 'none' },
          },
          {
            id: 'fix-anon-before-us',
            label: t(
              locale,
              'Anonimiseer Prompts Lokaal vóór Verzending naar VS-LLM',
              'Anonymize Prompts Locally Before Sending to US LLM'
            ),
            description: t(
              locale,
              'Behoudt Amerikaanse topmodelkwaliteit maar haalt persoonsgegevens uit Amerikaans wetsbereik.',
              'Keeps US frontier model quality while removing personal data from US statutory reach.'
            ),
            patch: { personalDataLevel: 'truly_anonymized' },
          },
        ]
      : [],
    graphNodeIds: ['node_us_cloud_api', 'node_scc_tia_cloud', 'node_gdpr_art48_conflict'],
  });

  // RULE 19: ZDR Gaps
  rules.push({
    id: 'zdr-exposure-gap',
    title: t(
      locale,
      'LLM Retentierisico / Uitgesloten ZDR-endpoints',
      'LLM Retention Exposure / ZDR Excluded Endpoints Risk'
    ),
    shortTitle: t(locale, 'ZDR & Retentiegaten', 'ZDR & Retention Gaps'),
    pillar: 'transfers',
    citation: t(
      locale,
      'AVG Art. 5(1)(c)/(e) & Leveranciers-ZDR-beleid',
      'GDPR Art. 5(1)(c)/(e) & Vendor ZDR Policy'
    ),
    severity: 'moderate',
    status: triggersZdrGap ? 'triggered' : 'not_applicable',
    burdenWeight: 5,
    enforcementStatus: t(locale, 'Actieve Operationele Beheersmaatregel', 'Active Operational Control'),
    fineExposure: t(
      locale,
      'Vergroot datalek- en bevel-impact (subpoena blast radius)',
      'Increases breach & subpoena blast radius'
    ),
    whyStatus: triggersZdrGap
      ? !p.hasZdrAgreement
        ? t(
            locale,
            'Zonder goedgekeurde Zero Data Retention (ZDR)-overeenkomst op een VS LLM-API blijven prompts/outputs in rust opgeslagen op VS-infrastructuur, wat datalek- en CLOUD Act-risico vergroot.',
            'Without an approved Zero Data Retention (ZDR) agreement on a US LLM API, prompts and outputs remain stored at rest on US infrastructure, widening breach and CLOUD Act subpoena exposure.'
          )
        : t(
            locale,
            'Ook mét ZDR omzeilen uitgesloten functies (Files API, Message Batches tot 29d, Covered Models met 30d retentie, of Console/Playground) stilzwijgend je nul-retentie.',
            'Even with ZDR signed, using excluded features (e.g., Files API, Message Batches up to 29d, Covered Models with 30d retention, or Console/Playground) silently bypasses zero retention.'
          )
      : t(
          locale,
          'ZDR is actief zonder uitgesloten functies (of inferentie is EU-soeverein/anoniem).',
          'ZDR is active without excluded features (or inference is EU-sovereign/anonymous).'
        ),
    obligations: [
      t(
        locale,
        'Sluit een zakelijke ZDR-overeenkomst voor geschikte API-endpoints en blokkeer uitgesloten functies (Files API, Batches, Playground, Covered Models).',
        'Execute an organizational ZDR agreement for eligible API endpoints and disable excluded features (Files API, Batches, Playground, Covered Models).'
      ),
      t(
        locale,
        'Onthoud dat ZDR géén Hoofdstuk V-doorgifte, safety-classifier-logs of wettelijke bewaarplichten wegneemt.',
        'Remember ZDR does NOT eliminate Chapter V transfers, safety-classifier logs, or legal holds.'
      ),
    ],
    whatIfFixes: triggersZdrGap
      ? [
          {
            id: 'fix-enable-zdr',
            label: t(
              locale,
              'Activeer ZDR & Beperk Aanroepen tot ZDR-geschikte API-endpoints',
              'Enable ZDR & Restrict Calls to ZDR-Eligible API Endpoints Only'
            ),
            description: t(
              locale,
              'Voorkomt dat prompts en outputs in rust op Amerikaanse servers blijven staan.',
              'Stops prompts/outputs from persisting at rest on US servers.'
            ),
            patch: { hasZdrAgreement: true, usesZdrExcludedFeatures: false },
          },
        ]
      : [],
    graphNodeIds: ['node_scc_tia_cloud'],
  });

  // RULE 20: EU Database Directive
  rules.push({
    id: 'eu-database-directive',
    title: triggersDatabaseInfringement
      ? t(
          locale,
          'Hoog IE-risico: Sui Generis Databankeninbreuk (Innoweb) & Contractueel Scrapingverbod (Ryanair)',
          'High IP Exposure: Sui Generis Database Infringement (Innoweb) & Contractual Scraping Ban (Ryanair)'
        )
      : t(
          locale,
          'Grenzen EU Databankenrichtlijn Sui Generis Recht (CV-Online Latvia-toets)',
          'EU Database Directive Sui Generis Boundaries (CV-Online Latvia Test)'
        ),
    shortTitle: t(locale, 'Databankenrichtlijn 96/9/EG', 'Database Directive 96/9/EC'),
    pillar: 'ip-scraping',
    citation: t(
      locale,
      'Richtlijn 96/9/EG Art. 7, CV-Online (C-762/19), Innoweb (C-202/12) & Ryanair (C-30/14)',
      'Directive 96/9/EC Art. 7, CV-Online (C-762/19), Innoweb (C-202/12) & Ryanair (C-30/14)'
    ),
    severity: triggersDatabaseInfringement ? 'critical' : 'moderate',
    status: isScraping ? 'triggered' : 'not_applicable',
    burdenWeight: triggersDatabaseInfringement ? 14 : 5,
    enforcementStatus: t(
      locale,
      'Van kracht (Directe Civiele / Stakingsaansprakelijkheid)',
      'In Force (Immediate Civil/Injunction Liability)'
    ),
    fineExposure: t(
      locale,
      'Civiele schadevergoeding, stakingsvorderingen & contractbreuk',
      'Civil damages, injunctions & contract breach claims'
    ),
    whyStatus: triggersDatabaseInfringement
      ? p.scrapingSourceMode === 'gated_portal_scraping'
        ? t(
            locale,
            'Scrapen achter inlog- of afgeschermde portalen schendt afdwingbare contractuele anti-scraping voorwaarden (Ryanair t. PR Aviation, C-30/14) en schaadt doorgaans de databankinvestering.',
            'Scraping behind login/gated portals violates enforceable contractual anti-scraping Terms of Use (Ryanair v. PR Aviation, C-30/14) and likely undermines the portal’s investment.'
          )
        : t(
            locale,
            'Volledige vacatures op je eigen platform kopiëren en verkeer naar de bronsite omzeilen kannibaliseert inkomsten en maakt inbreuk op het sui generis recht onder Innoweb t. Wegener (C-202/12).',
            'Replicating full job/portal listings on your own platform and bypassing the original site cannibalizes target traffic and infringes sui generis rights under Innoweb v. Wegener (C-202/12).'
          )
      : triggersDatabaseMonitoring
        ? t(
            locale,
            'Openbare portalen scrapen valt onder de CV-Online Latvia-toets (C-762/19): alleen toegestaan zolang je ruwe feiten extraheert, gebruikers dieplinkt naar de bron en de terugverdiening van de databankinvestering niet schaadt.',
            'Scraping public portals triggers the CV-Online Latvia (C-762/19) test: permitted only as long as you extract raw factual parameters, deep-link users back, and do not harm the database maker’s ability to recover their investment.'
          )
        : t(
            locale,
            'Directe gebruikersinvoer of gelicentieerde API’s vermijden databankenrechtelijke scrapingrisico’s.',
            'Using direct user input or licensed APIs avoids Database Directive scraping exposure.'
          ),
    obligations: isScraping
      ? [
          t(
            locale,
            'Extraheer uitsluitend minimale feitelijke parameters en stuur eindgebruikers via dieplinks terug naar de oorspronkelijke aanbieder (CV-Online Latvia safe harbor).',
            'Extract only minimal factual parameters and deep-link end-users directly back to the original publisher (CV-Online Latvia safe harbor).'
          ),
          t(
            locale,
            'Kopieer nooit volledige advertenties realtime en omzeil nooit inlog- of betaalmuren (Innoweb & Ryanair aansprakelijkheid).',
            'Never replicate complete listings in real time or bypass login/paywall gates (Innoweb & Ryanair liability).'
          ),
          t(
            locale,
            'Toets gebruiksvoorwaarden van doelportalen voor databanken die buiten wettelijke bescherming vallen.',
            'Audit target portal Terms of Use where databases may lack statutory protection.'
          ),
        ]
      : [],
    whatIfFixes: isScraping
      ? [
          ...(triggersDatabaseInfringement
            ? [
                {
                  id: 'fix-cv-online-deeplink',
                  label: t(
                    locale,
                    'Crawl Alleen Openbaar: Ruwe Feiten + Dieplink naar Bron',
                    'Crawl Public Pages Only: Extract Raw Facts + Deep-Link Back'
                  ),
                  description: t(
                    locale,
                    'Sluit aan bij de HvJ EU CV-Online Latvia safe harbor en schrapt Innoweb/Ryanair-inbreukrisico.',
                    'Aligns with the CJEU CV-Online Latvia safe harbor and eliminates Innoweb/Ryanair infringement risk.'
                  ),
                  patch: {
                    scrapingSourceMode: 'public_web_scraping' as const,
                    scrapingBehavior: 'raw_facts_deep_link' as const,
                  },
                },
              ]
            : []),
          {
            id: 'fix-licensed-api',
            label: t(
              locale,
              'Vervang Webscraping door Gelicentieerde API’s / Officiële Feeds',
              'Replace Web Scraping with Licensed APIs / Official Feeds'
            ),
            description: t(
              locale,
              'Schrapt Databankenrichtlijn, DSM TDM-voorbehouden én AVG Art. 14 voor gescrapete contacten volledig.',
              'Completely removes Database Directive, DSM TDM opt-out, and scraped-PII GDPR Art. 14 obligations.'
            ),
            patch: {
              scrapingSourceMode: 'user_or_licensed_api' as const,
              retainsScrapedContactPii: false,
            },
          },
        ]
      : [],
    graphNodeIds: ['node_web_scraping', 'node_db_tdm_gate', 'node_ai_act_copyright'],
  });

  // RULE 21: DSM Art. 4(3) TDM Opt-Out
  rules.push({
    id: 'dsm-tdm-optout',
    title: triggersTdmViolation
      ? t(
          locale,
          'Auteursrechtinbreukrisico: Negeren Machineleesbaar TDM-voorbehoud',
          'Copyright Infringement Risk: Ignoring Machine-Readable TDM Opt-Outs'
        )
      : t(
          locale,
          'Naleving DSM Art. 4(3) Machineleesbaar TDM-voorbehoud',
          'DSM Art. 4(3) Machine-Readable TDM Opt-Out Compliance'
        ),
    shortTitle: t(locale, 'DSM Art. 4(3) TDM-voorbehoud', 'DSM Art. 4(3) TDM Opt-Out'),
    pillar: 'ip-scraping',
    citation: t(
      locale,
      'Richtlijn (EU) 2019/790 Art. 4(3), LAION (2025), ReData (2026) & AI-verord. Art. 53(1)(c)',
      'Directive (EU) 2019/790 Art. 4(3), LAION (2025), ReData (2026) & AI Act Art. 53(1)(c)'
    ),
    severity: triggersTdmViolation ? 'critical' : 'low',
    status: isScraping ? 'triggered' : 'not_applicable',
    burdenWeight: triggersTdmViolation ? 12 : 3,
    enforcementStatus: t(
      locale,
      'Van kracht (Bevestigd door OLG Hamburg dec 2025 & Deens Gerechtshof mei 2026)',
      'In Force (Confirmed by OLG Hamburg Dec 2025 & Danish High Court May 2026)'
    ),
    fineExposure: t(
      locale,
      'Auteursrechtelijke stakingsvordering, schadevergoeding & AI-verord. Art. 53',
      'Copyright injunctions, damages & AI Act Art. 53 non-compliance'
    ),
    whyStatus: triggersTdmViolation
      ? t(
          locale,
          'Het negeren van robots.txt of machineleesbare HTTP-voorbehouden ontneemt je het wettelijke Art. 4 TDM-verweer en leidt direct tot auteursrechtinbreuk.',
          'Ignoring robots.txt or HTTP machine-readable opt-outs strips your statutory Art. 4 TDM copyright defense and creates direct infringement exposure.'
        )
      : isScraping
        ? t(
            locale,
            'Je crawler respecteert machineleesbare protocollen (robots.txt / HTTP-headers / TDMRep). Conform ReData t. BoligPortal (mei 2026) en Kneschke t. LAION (dec 2025) volstaan tekstuele footer-disclaimers juridisch niet.',
            'Your crawler honors machine-readable protocols (robots.txt / HTTP headers / TDMRep). Per ReData v. BoligPortal (May 2026) and Kneschke v. LAION (Dec 2025), human-readable footer disclaimers alone are not valid opt-outs.'
          )
        : t(
            locale,
            'Niet van toepassing bij gebruikersinvoer of gelicentieerde API-data.',
            'Not applicable when using user-supplied or licensed API data.'
          ),
    obligations: isScraping
      ? [
          t(
            locale,
            'Draai geautomatiseerde pre-crawl parsers die robots.txt, HTTP-headers en TDMRep/TDM·AI-signalen vóór elke opvraging controleren.',
            'Run automated pre-crawl parsers checking robots.txt, HTTP headers, and TDMRep/TDM·AI signals before every fetch.'
          ),
          t(
            locale,
            'Houd herkomstlogs bij met crawltijdstippen, doel-URL’s en opt-out-verificatiestatus.',
            'Maintain provenance logs recording crawl timestamps, URLs, and opt-out verification status.'
          ),
        ]
      : [],
    whatIfFixes: triggersTdmViolation
      ? [
          {
            id: 'fix-honor-robots',
            label: t(
              locale,
              'Handhaaf Geautomatiseerde robots.txt & HTTP TDM-voorbehoudchecks',
              'Enforce Automated robots.txt & HTTP TDM Opt-Out Verification'
            ),
            description: t(
              locale,
              'Herstelt je wettelijke DSM Art. 4 commerciële TDM-uitzondering.',
              'Restores your statutory DSM Art. 4 commercial TDM defense.'
            ),
            patch: { honorsMachineReadableTdmOptOut: true },
          },
        ]
      : [],
    graphNodeIds: ['node_web_scraping', 'node_db_tdm_gate', 'node_ai_act_copyright'],
  });

  // RULE 22: GDPR Art. 14 Scraped Recruiter PII
  rules.push({
    id: 'gdpr-art14-scraped-pii',
    title: t(
      locale,
      'Gescrapete Contact-PII: Verplichte LIA & AVG Art. 14 30-dagen Melding',
      'Scraped Contact PII: Mandatory LIA & GDPR Art. 14 30-Day Notice'
    ),
    shortTitle: t(locale, 'AVG Art. 14 Gescrapete PII', 'GDPR Art. 14 Scraped PII'),
    pillar: 'gdpr',
    citation: t(
      locale,
      'AVG Art. 6(1)(f), Art. 14(3) & AP / EDPB Ontwerp 03/2026',
      'GDPR Art. 6(1)(f), Art. 14(3) & Dutch AP / EDPB Draft 03/2026'
    ),
    severity: 'high',
    status: triggersScrapedPiiArt14 ? 'triggered' : 'not_applicable',
    burdenWeight: 9,
    enforcementStatus: t(
      locale,
      'NU Actief (AP & EDPB 03/2026 Scraping-richtsnoeren)',
      'Active NOW (Dutch AP & EDPB 03/2026 Scraping Guidance)'
    ),
    fineExposure: t(
      locale,
      'Tot €20M of 4% wereldwijde jaaromzet (AVG Art. 83(5))',
      'Up to €20M or 4% global annual turnover (GDPR Art. 83(5))'
    ),
    whyStatus: triggersScrapedPiiArt14
      ? t(
          locale,
          'Het bewaren van gescrapete namen, zakelijke e-mails of telefoonnummers van recruiters vormt een nieuwe AVG-verwerking—met verplichte belangenafweging (LIA) én individuele Art. 14-kennisgeving binnen 30 dagen.',
          'Retaining recruiter names, work emails, or phone numbers scraped from public job boards constitutes a new GDPR processing operation—requiring a documented Legitimate Interest Assessment (LIA) and individual Art. 14 privacy notices within 30 days.'
        )
      : t(
          locale,
          'Er worden geen gescrapete persoonlijke contactgegevens opgeslagen.',
          'Zero scraped personal contact details are retained.'
        ),
    obligations: [
      t(
        locale,
        'Stel een formele Legitimate Interest Assessment (LIA) op onder AVG Art. 6(1)(f).',
        'Complete a formal Legitimate Interest Assessment (LIA) under Art. 6(1)(f).'
      ),
      t(
        locale,
        'Stuur elke gescrapete contactpersoon binnen 30 dagen (of bij eerste contact) een Art. 14-privacyverklaring met identiteit, gegevenscategorieën, grondslag en exacte bron-URL.',
        'Send an Art. 14 privacy notice specifying your identity, data categories, legal basis, and exact source URL to every scraped contact within 30 days (or at first contact).'
      ),
      t(
        locale,
        'Pas rate-limiting en dataminimalisatiefilters toe tijdens het crawlen.',
        'Apply rate-limiting and data-minimization filters at crawl time.'
      ),
    ],
    whatIfFixes: triggersScrapedPiiArt14
      ? [
          {
            id: 'fix-strip-scraped-pii',
            label: t(
              locale,
              'Strip Namen, E-mails & Telefoonnummers van Recruiters Automatisch bij Inname',
              'Auto-Strip Recruiter Names, Emails & Phones at Ingestion'
            ),
            description: t(
              locale,
              'Behoudt opdrachtparameters maar gooit recruiter-PII weg—schrapt zowel LIA als de 30-dagen Art. 14-meldplicht onmiddellijk.',
              'Keeps job parameters while discarding recruiter PII—instantly eliminating both Art. 6(1)(f) LIA and Art. 14 30-day notice duties.'
            ),
            patch: { retainsScrapedContactPii: false },
          },
        ]
      : [],
    graphNodeIds: ['node_web_scraping', 'node_gdpr_art14', 'node_penalties_enf'],
  });

  // ================= AGGREGATE SCORES & GRAPH ACTIVATION =================
  const triggeredRules = rules.filter((r) => r.status === 'triggered');
  const rawWeight = triggeredRules.reduce((sum, r) => sum + r.burdenWeight, 0);
  const burdenScore = Math.min(100, Math.round((rawWeight / 135) * 100));

  const criticalOrProhibitedCount = triggeredRules.filter(
    (r) => r.severity === 'prohibited' || r.severity === 'critical'
  ).length;

  let maxFineHeadline = t(locale, 'Laag / Vrijwillig', 'Low / Voluntary');
  let maxFineDetail = t(
    locale,
    'Geen bindende wettelijke boeteschaal geactiveerd.',
    'No binding statutory penalty tier currently triggered.'
  );
  if (isProhibited) {
    maxFineHeadline =
      p.organizationSize === 'sme'
        ? t(locale, 'Tot €35M of 7% (laagste)', 'Up to €35M or 7% (lower-of)')
        : t(locale, 'Tot €35M of 7%', 'Up to €35M or 7%');
    maxFineDetail = t(
      locale,
      'EU AI-verordening Schaal 1 Verboden Praktijk (Art. 99(3)) — Nu van kracht.',
      'EU AI Act Tier 1 Prohibited Practice (Art. 99(3)) — In force now.'
    );
  } else if (
    triggersGdprArt22 ||
    triggersSpecialCategory ||
    invalidTransferSetup ||
    triggersCloudActConflict ||
    triggersScrapedPiiArt14 ||
    triggersRetentionBreach
  ) {
    maxFineHeadline = t(locale, 'Tot €20M of 4%', 'Up to €20M or 4%');
    maxFineDetail = isHighRisk
      ? t(
          locale,
          'AVG Art. 83(5) (nu actief) + EU AI-verordening Schaal 2 €15M/3% (2 dec 2027).',
          'GDPR Art. 83(5) (active now) + EU AI Act Tier 2 €15M/3% (Dec 2, 2027).'
        )
      : t(
          locale,
          'AVG Art. 83(5) hoogste schaal — vandaag al actief gehandhaafd.',
          'GDPR Art. 83(5) top tier — actively enforced today.'
        );
  } else if (
    isHighRisk ||
    isGpaiModelProvider ||
    triggersArt50 ||
    triggersConsumerDpaBreach
  ) {
    maxFineHeadline =
      p.organizationSize === 'sme' || p.organizationSize === 'small_mid_cap'
        ? t(locale, 'Tot €15M of 3% (laagste)', 'Up to €15M or 3% (lower-of)')
        : t(locale, 'Tot €15M of 3%', 'Up to €15M or 3%');
    maxFineDetail = triggersArt50
      ? t(
          locale,
          'EU AI-verordening Schaal 2 (Art. 50 nu actief; Bijlage III 2 dec 2027).',
          'EU AI Act Tier 2 (Art. 50 active now; Annex III Dec 2, 2027).'
        )
      : t(
          locale,
          'EU AI-verordening Schaal 2 (Art. 99(4), met mkb / kleine midcap-plafond).',
          'EU AI Act Tier 2 (Art. 99(4), with SME / Small Mid-Cap cap).'
        );
  } else if (isScraping) {
    maxFineHeadline = t(
      locale,
      'Civiele Schade & Stakingsvordering',
      'Civil Damages & Injunctions'
    );
    maxFineDetail = t(
      locale,
      'Databankenrichtlijn / DSM-auteursrecht / Contractuele voorwaarden.',
      'EU Database Directive / DSM Copyright / Contract ToS liability.'
    );
  }

  let primaryDeadline = t(
    locale,
    'Geen Directe Wettelijke Deadline',
    'No Immediate Statutory Deadline'
  );
  if (isProhibited) {
    primaryDeadline = t(
      locale,
      'ONMIDDELLIJK — Art. 5-verboden gelden al',
      'IMMEDIATE — Art. 5 Bans Already In Force'
    );
  } else if (
    triggersConsumerDpaBreach ||
    invalidTransferSetup ||
    triggersGdprArt22 ||
    triggersTdmViolation ||
    triggersDatabaseInfringement ||
    triggersScrapedPiiArt14
  ) {
    primaryDeadline = t(
      locale,
      'ONMIDDELLIJK — AVG / IE nu actief (+ EDPB 2027 CEF)',
      'IMMEDIATE — GDPR / IP Active Now (+ EDPB 2027 CEF)'
    );
  } else if (triggersArt50 || isGpaiModelProvider) {
    primaryDeadline = isHighRisk
      ? t(
          locale,
          'Art. 50 Nu Actief · Bijlage III Hoog-Risico: 2 dec 2027',
          'Art. 50 Live Now · Annex III High-Risk: 2 Dec 2027'
        )
      : t(
          locale,
          'ONMIDDELLIJK — Art. 50 / GPAI actief sinds 2 aug 2026',
          'IMMEDIATE — Art. 50 / GPAI Live Since 2 Aug 2026'
        );
  } else if (isHighRisk) {
    primaryDeadline = isAnnexIProduct
      ? t(locale, '2 aug 2028 (Bijlage I — Digital Omnibus)', '2 Aug 2028 (Annex I — Digital Omnibus)')
      : t(locale, '2 dec 2027 (Bijlage III — Digital Omnibus)', '2 Dec 2027 (Annex III — Digital Omnibus)');
  } else if (qualifiesArt63Exemption) {
    primaryDeadline = t(
      locale,
      '2 dec 2027 (Art. 6(4) & Art. 49(2) Registratie)',
      '2 Dec 2027 (Art. 6(4) & Art. 49(2) Filing)'
    );
  }

  const activeNodeSet = new Set<string>();
  const mitigatedNodeSet = new Set<string>();

  if (aiActInScope) activeNodeSet.add('node_ai_scope');
  if (
    aiActInScope &&
    (p.integrationModel === 'gpai_api_wrapper' ||
      p.integrationModel === 'fine_tune_small' ||
      p.integrationModel === 'fine_tune_heavy')
  ) {
    activeNodeSet.add('node_gpai_api');
  }
  if (hasPersonalDataToAi && p.performsProfiling)
    activeNodeSet.add('node_gdpr_profiling');
  if (p.humanOversightLevel === 'meaningful_human_intervention') {
    mitigatedNodeSet.add('node_human_loop');
    activeNodeSet.add('node_human_loop');
  }
  if (hasPersonalDataToAi && usesUsVendor) activeNodeSet.add('node_us_cloud_api');
  if (isScraping) activeNodeSet.add('node_web_scraping');

  for (const r of triggeredRules) {
    for (const n of r.graphNodeIds) activeNodeSet.add(n);
  }
  if (qualifiesArt63Exemption) {
    mitigatedNodeSet.add('node_art63_exemption');
    activeNodeSet.add('node_art63_exemption');
  }
  if (hasPersonalDataToAi && p.humanOversightLevel === 'meaningful_human_intervention') {
    mitigatedNodeSet.add('node_gdpr_art22');
  }

  const activeGraphEdgeIds = GRAPH_EDGES.filter(
    (e) => activeNodeSet.has(e.source) && activeNodeSet.has(e.target)
  ).map((e) => e.id);

  return {
    aiActInScope,
    gdprInScope,
    aiActRiskTier,
    effectiveRole,
    burdenScore,
    triggeredCount: triggeredRules.length,
    criticalOrProhibitedCount,
    maxFineHeadline,
    maxFineDetail,
    primaryDeadline,
    sovereigntyStatus,
    rules,
    activeGraphNodeIds: Array.from(activeNodeSet),
    activeGraphEdgeIds,
    mitigatedGraphNodeIds: Array.from(mitigatedNodeSet),
  };
}

export function simulatePatch(
  currentProfile: WorkflowProfile,
  patchObj: WhatIfPatch,
  locale: Locale = 'nl'
): PatchSimulation {
  const before = evaluateWorkflow(currentProfile, locale);
  const nextProfile: WorkflowProfile = { ...currentProfile, ...patchObj.patch };
  const after = evaluateWorkflow(nextProfile, locale);

  const beforeTriggered = new Map(
    before.rules.filter((r) => r.status === 'triggered').map((r) => [r.id, r])
  );
  const afterTriggered = new Map(
    after.rules.filter((r) => r.status === 'triggered').map((r) => [r.id, r])
  );

  const removedRuleIds: string[] = [];
  const downgradedRuleIds: string[] = [];
  const addedRuleIds: string[] = [];

  for (const [id, ruleBefore] of beforeTriggered.entries()) {
    const ruleAfter = afterTriggered.get(id);
    if (!ruleAfter) removedRuleIds.push(id);
    else if (ruleAfter.burdenWeight < ruleBefore.burdenWeight)
      downgradedRuleIds.push(id);
  }

  for (const id of afterTriggered.keys()) {
    if (!beforeTriggered.has(id)) addedRuleIds.push(id);
  }

  return {
    patch: patchObj,
    before,
    after,
    scoreDelta: after.burdenScore - before.burdenScore,
    removedRuleIds,
    downgradedRuleIds,
    addedRuleIds,
    tierChanged: before.aiActRiskTier !== after.aiActRiskTier,
    roleChanged: before.effectiveRole !== after.effectiveRole,
  };
}

export function formatRiskTierLabel(
  tier: AiActRiskTier,
  locale: Locale = 'nl'
): string {
  switch (tier) {
    case 'PROHIBITED':
      return t(locale, 'Verboden (Art. 5-verbod)', 'Prohibited (Art. 5 Ban)');
    case 'HIGH_RISK':
      return t(locale, 'Hoog-Risico AI (Bijlage III / I)', 'High-Risk AI (Annex III / I)');
    case 'EXEMPT_ANNEX_III':
      return t(locale, 'Vrijgesteld Bijlage III (Art. 6(3))', 'Exempt Annex III (Art. 6(3))');
    case 'LIMITED_RISK':
      return t(locale, 'Beperkt Risico (Art. 50)', 'Limited Risk (Art. 50)');
    case 'MINIMAL_RISK':
      return t(locale, 'Minimaal Risico', 'Minimal Risk');
    case 'OUT_OF_SCOPE':
      return t(locale, 'Buiten AI-verordening', 'Out of AI Act Scope');
  }
}

export function formatRoleLabel(
  role: EffectiveOperatorRole,
  locale: Locale = 'nl'
): string {
  switch (role) {
    case 'HIGH_RISK_PROVIDER_RECLASSIFIED':
      return t(
        locale,
        'Hoog-Risico Aanbieder (via Art. 25-valkuil)',
        'High-Risk Provider (via Art. 25 Trap)'
      );
    case 'PROVIDER':
      return t(locale, 'AI-systeemaanbieder (Art. 3(3))', 'AI System Provider (Art. 3(3))');
    case 'GPAI_MODEL_PROVIDER':
      return t(locale, 'GPAI-modelaanbieder (>1/3 Rekenkracht)', 'GPAI Model Provider (>1/3 Compute)');
    case 'DEPLOYER':
      return t(locale, 'Gebruiksverantwoordelijke (Art. 3(4))', 'Deployer (Art. 3(4))');
    case 'EXEMPT':
      return t(locale, 'Vrijgesteld / Buiten Reikwijdte', 'Exempt / Out of Scope');
  }
}

export function generateMarkdownReport(
  profile: WorkflowProfile,
  result: AuditResult,
  locale: Locale = 'nl'
): string {
  const triggered = result.rules.filter((r) => r.status === 'triggered');
  const avoided = result.rules.filter((r) => r.status !== 'triggered');

  const lines: string[] = [
    t(locale, `# Auditrapport AI-automatisering & Regelgeving`, `# AI Automation Regulatory Audit Report`),
    `**${t(locale, 'Workflow', 'Workflow')}:** ${profile.name}`,
    `**${t(locale, 'Gegenereerd op', 'Generated')}:** ${new Date().toISOString().split('T')[0]}`,
    `**${t(locale, 'Bronkader', 'Source Framework')}:** Regulatory framework AI automation (EU AI-verordening 2024/1689 + Digital Omnibus 2026/1744, AVG, US CLOUD Act/FISA 702, Databanken- & DSM-richtlijn)`,
    ``,
    `## ${t(locale, 'Managementsamenvatting', 'Executive Summary')}`,
    `- **${t(locale, 'EU AI-verordening Risicocategorie', 'EU AI Act Risk Tier')}:** ${formatRiskTierLabel(result.aiActRiskTier, locale)}`,
    `- **${t(locale, 'Effectieve Rol in Waardeketen', 'Effective Operator Role')}:** ${formatRoleLabel(result.effectiveRole, locale)}`,
    `- **${t(locale, 'Compliance-belasting', 'Compliance Burden Score')}:** ${result.burdenScore}/100 (${result.triggeredCount} ${t(locale, 'actieve regels', 'active rules')}, ${result.criticalOrProhibitedCount} ${t(locale, 'verboden/kritiek', 'prohibited/critical')})`,
    `- **${t(locale, 'Maximale Boeteblootstelling', 'Max Statutory Exposure')}:** ${result.maxFineHeadline} — ${result.maxFineDetail}`,
    `- **${t(locale, 'Belangrijkste Handhavingshorizon', 'Primary Enforcement Horizon')}:** ${result.primaryDeadline}`,
    ``,
    `## ${t(locale, 'Van Toepassing Zijnde Regels & Plichten', 'Applicable Rules & Obligations')} (${triggered.length})`,
    ...triggered.flatMap((r) => [
      `### ${r.title} (\`${r.citation}\`)`,
      `- **${t(locale, 'Ernst', 'Severity')}:** ${r.severity.toUpperCase()} | **${t(locale, 'Inwerkingtreding', 'Status')}:** ${r.enforcementStatus} | **${t(locale, 'Sanctie', 'Exposure')}:** ${r.fineExposure}`,
      `- **${t(locale, 'Waarom dit geldt', 'Why it applies')}:** ${r.whyStatus}`,
      `- **${t(locale, 'Vereiste Beheersmaatregelen', 'Required Controls')}:**`,
      ...r.obligations.map((o) => `  - ${o}`),
      ...(r.whatIfFixes.length > 0
        ? [
            `- **${t(locale, 'Optimalisatiehefbomen om te Vermijden/Verlichten', 'Optimization Levers to Avoid/Reduce')}:**`,
            ...r.whatIfFixes.map((f) => `  - *${f.label}*: ${f.description}`),
          ]
        : []),
      ``,
    ]),
    `## ${t(locale, 'Vermeden of Gemitigeerde Regels', 'Avoided / Mitigated Rules')} (${avoided.length})`,
    ...avoided.map(
      (r) => `- **${r.shortTitle}** (\`${r.citation}\`): ${r.whyStatus}`
    ),
  ];

  return lines.join('\n');
}
