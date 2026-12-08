export type PillarId = 'ai-act' | 'gdpr' | 'transfers' | 'ip-scraping';

export type OrganizationSize = 'large' | 'small_mid_cap' | 'sme';

export type EuNexus =
  | 'eu_established'
  | 'non_eu_market_or_output'
  | 'non_eu_no_eu_nexus';

export type ActivityContext =
  | 'commercial_external'
  | 'internal_business'
  | 'personal_non_professional'
  | 'scientific_premarket_rd';

export type SystemMechanism = 'ai_inference' | 'ai_agent_gpai' | 'deterministic_rules';

export type DomainCategory =
  | 'employment_hr'
  | 'essential_services'
  | 'education'
  | 'other_annex_iii'
  | 'annex_i_product'
  | 'general_commercial';

export type EmploymentRole =
  | 'employer_platform_matching'
  | 'workforce_management'
  | 'candidate_self_controlled';

export type Art63TaskType =
  | 'substantive_evaluation'
  | 'narrow_procedural'
  | 'improves_human_work'
  | 'pattern_detection'
  | 'preparatory_only';

export type DeployerEntityType =
  | 'private_standard'
  | 'public_or_public_service'
  | 'credit_or_insurance';

export type TransparencyTrigger = 'none' | 'direct_interaction_chatbot' | 'synthetic_content_or_deepfake';

export type IntegrationModel =
  | 'off_the_shelf_as_intended'
  | 'gpai_api_wrapper'
  | 'fine_tune_small'
  | 'fine_tune_heavy'
  | 'built_from_scratch_or_self_hosted';

export type ModelLicense = 'commercial_proprietary' | 'open_source_standard' | 'gpai_systemic_risk';

export type PersonalDataLevel =
  | 'identifiable_personal'
  | 'pseudonymized_eu_keys'
  | 'truly_anonymized'
  | 'no_personal_data';

export type VendorPlanType = 'enterprise_dpa' | 'consumer_tier';

export type HumanOversightLevel =
  | 'solely_automated_or_rubber_stamp'
  | 'meaningful_human_intervention'
  | 'no_significant_individual_effect';

export type RetentionPolicy = 'active_contract_auto_purge' | 'inactive_talent_bank_no_consent';

export type CloudJurisdiction =
  | 'us_hq_us_servers'
  | 'us_hq_eu_residency'
  | 'eu_sovereign_provider'
  | 'on_premise_local_eu';

export type TransferMechanism =
  | 'dpf_plus_fallback_sccs'
  | 'sccs_plus_tia'
  | 'sccs_without_tia'
  | 'none';

export type ScrapingSourceMode =
  | 'user_or_licensed_api'
  | 'public_web_scraping'
  | 'gated_portal_scraping';

export type ScrapingBehavior = 'raw_facts_deep_link' | 'full_listing_replication';

export interface WorkflowProfile {
  name: string;
  // Step 1: Scope & System Type
  euNexus: EuNexus;
  activityContext: ActivityContext;
  systemMechanism: SystemMechanism;
  organizationSize: OrganizationSize;

  // Step 2: Prohibited Practices (Art. 5)
  emotionRecognitionWorkplace: boolean;
  manipulativeOrVulnerable: boolean;
  socialScoringOrUntargetedBiometrics: boolean;
  nonConsensualIntimateOrCsam: boolean;

  // Step 3: Domain, Risk & Exemptions
  domain: DomainCategory;
  employmentRole: EmploymentRole;
  performsProfiling: boolean;
  art63TaskType: Art63TaskType;
  transparencyTrigger: TransparencyTrigger;
  deployerEntityType: DeployerEntityType;

  // Step 4: Operator Role & Value Chain
  integrationModel: IntegrationModel;
  whiteLabelsHighRisk: boolean;
  substantiallyModifiesHighRisk: boolean;
  modelLicense: ModelLicense;

  // Step 5: Personal Data, GDPR & Human Decision-Making
  personalDataLevel: PersonalDataLevel;
  specialCategoryData: boolean;
  vendorPlanType: VendorPlanType;
  humanOversightLevel: HumanOversightLevel;
  retentionPolicy: RetentionPolicy;

  // Step 6: Infrastructure, Cloud Jurisdiction & Transfers
  cloudJurisdiction: CloudJurisdiction;
  transferMechanism: TransferMechanism;
  hasZdrAgreement: boolean;
  usesZdrExcludedFeatures: boolean;

  // Step 7: Data Sourcing, Scraping & IP / TDM
  scrapingSourceMode: ScrapingSourceMode;
  scrapingBehavior: ScrapingBehavior;
  honorsMachineReadableTdmOptOut: boolean;
  retainsScrapedContactPii: boolean;
}

export interface LegalDefinition {
  id: string;
  term: string;
  citation: string;
  pillar: PillarId;
  summary: string;
  example: string;
  watchOutTrap?: string;
}

export interface StepMeta {
  id: number;
  slug: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  pillars: PillarId[];
  whyThisStepMatters: string;
  definitions: LegalDefinition[];
}

export type RuleSeverity = 'prohibited' | 'critical' | 'high' | 'moderate' | 'low';

export interface WhatIfPatch {
  id: string;
  label: string;
  description: string;
  patch: Partial<WorkflowProfile>;
}

export interface EvaluatedRule {
  id: string;
  title: string;
  shortTitle: string;
  pillar: PillarId;
  citation: string;
  severity: RuleSeverity;
  status: 'triggered' | 'mitigated' | 'not_applicable';
  burdenWeight: number;
  enforcementStatus: string;
  fineExposure: string;
  whyStatus: string;
  obligations: string[];
  whatIfFixes: WhatIfPatch[];
  graphNodeIds: string[];
}

export type AiActRiskTier =
  | 'PROHIBITED'
  | 'HIGH_RISK'
  | 'EXEMPT_ANNEX_III'
  | 'LIMITED_RISK'
  | 'MINIMAL_RISK'
  | 'OUT_OF_SCOPE';

export type EffectiveOperatorRole =
  | 'HIGH_RISK_PROVIDER_RECLASSIFIED'
  | 'PROVIDER'
  | 'GPAI_MODEL_PROVIDER'
  | 'DEPLOYER'
  | 'EXEMPT';

export interface AuditResult {
  aiActInScope: boolean;
  gdprInScope: boolean;
  aiActRiskTier: AiActRiskTier;
  effectiveRole: EffectiveOperatorRole;
  burdenScore: number;
  triggeredCount: number;
  criticalOrProhibitedCount: number;
  maxFineHeadline: string;
  maxFineDetail: string;
  primaryDeadline: string;
  sovereigntyStatus: 'DIRECT_US_CONFLICT' | 'CLOUD_ACT_RESIDUAL' | 'SOVEREIGN_EU' | 'NO_TRANSFER';
  rules: EvaluatedRule[];
  activeGraphNodeIds: string[];
  activeGraphEdgeIds: string[];
  mitigatedGraphNodeIds: string[];
}

export interface PatchSimulation {
  patch: WhatIfPatch;
  before: AuditResult;
  after: AuditResult;
  scoreDelta: number;
  removedRuleIds: string[];
  downgradedRuleIds: string[];
  addedRuleIds: string[];
  tierChanged: boolean;
  roleChanged: boolean;
}

export interface PresetScenario {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  badgeColor: 'red' | 'amber' | 'emerald' | 'slate';
  profile: WorkflowProfile;
}

export type EdgeRelationType =
  | 'triggers'
  | 'reclassifies'
  | 'overrides'
  | 'conflicts'
  | 'feeds_into'
  | 'mitigates';

export interface GraphNode {
  id: string;
  label: string;
  shortCitation: string;
  pillar: PillarId;
  x: number;
  y: number;
  kind: 'trigger' | 'classification' | 'obligation' | 'exemption' | 'conflict';
  summary: string;
  keyTakeaway: string;
  relatedStepId: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: EdgeRelationType;
  label: string;
  explanation: string;
  citation: string;
}

export interface DominoStory {
  id: string;
  title: string;
  subtitle: string;
  nodeIds: string[];
  edgeIds: string[];
  takeaway: string;
}
