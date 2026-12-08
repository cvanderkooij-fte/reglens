import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Scale,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AUDIT_STEPS } from '../data/stepsAndDefinitions';
import { AUDIT_STEPS_NL } from '../data/stepsAndDefinitions.nl';
import { formatRiskTierLabel, formatRoleLabel } from '../engine/auditEngine';
import { PILLAR_LABELS, UI_COPY } from '../i18n/translations';
import { Locale } from '../i18n/types';
import { AuditResult, WorkflowProfile } from '../types/audit';
import { PILLAR_META, RISK_TIER_STYLE } from '../utils/styles';

interface StepWizardProps {
  locale: Locale;
  profile: WorkflowProfile;
  auditResult: AuditResult;
  currentStep: number;
  onStepChange: (step: number) => void;
  onUpdateProfile: (patch: Partial<WorkflowProfile>) => void;
  onFinishToOverview: () => void;
}

interface OptionCardProps {
  selected: boolean;
  title: string;
  description: string;
  tag?: string;
  tagTone?: 'red' | 'amber' | 'emerald' | 'indigo' | 'slate';
  onClick: () => void;
}

const OptionCard: React.FC<OptionCardProps> = ({
  selected,
  title,
  description,
  tag,
  tagTone = 'slate',
  onClick,
}) => {
  const tagStyles = {
    red: 'bg-red-50 text-red-700 border-red-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    slate: 'bg-slate-100 text-slate-600 border-slate-200',
  }[tagTone];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full text-left rounded-xl border p-4 transition-all duration-150 ${
        selected
          ? 'bg-white border-indigo-600 ring-2 ring-indigo-600/15 shadow-sm'
          : 'bg-white/75 border-[#E5E2DA] hover:border-[#C9C5B9] hover:bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
              selected
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-300 bg-white group-hover:border-indigo-400'
            }`}
          >
            {selected && <Check className="h-3 w-3 stroke-[3]" />}
          </div>
          <div>
            <div className="font-semibold text-[15px] text-[#141923] leading-snug">
              {title}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6475]">
              {description}
            </p>
          </div>
        </div>
        {tag && (
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tagStyles}`}
          >
            {tag}
          </span>
        )}
      </div>
    </button>
  );
};

interface ToggleRowProps {
  checked: boolean;
  title: string;
  description: string;
  citation?: string;
  danger?: boolean;
  onChange: (val: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  checked,
  title,
  description,
  citation,
  danger,
  onChange,
}) => (
  <label
    className={`flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 transition-all ${
      checked
        ? danger
          ? 'bg-red-50/70 border-red-300 shadow-xs'
          : 'bg-indigo-50/40 border-indigo-300 shadow-xs'
        : 'bg-white/80 border-[#E5E2DA] hover:bg-white'
    }`}
  >
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-sm text-[#141923]">{title}</span>
        {citation && (
          <span className="font-mono-code rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
            {citation}
          </span>
        )}
      </div>
      <p className="text-xs leading-relaxed text-[#5A6475]">{description}</p>
    </div>
    <div className="pt-0.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <div
        className={`relative h-6 w-11 rounded-full transition-colors ${
          checked
            ? danger
              ? 'bg-red-600'
              : 'bg-indigo-600'
            : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </div>
    </div>
  </label>
);

export const StepWizard: React.FC<StepWizardProps> = ({
  locale,
  profile,
  auditResult,
  currentStep,
  onStepChange,
  onUpdateProfile,
  onFinishToOverview,
}) => {
  const isNl = locale === 'nl';
  const copy = UI_COPY[locale];
  const pillarLabels = PILLAR_LABELS[locale];
  const steps = isNl ? AUDIT_STEPS_NL : AUDIT_STEPS;

  const stepMeta = steps.find((s) => s.id === currentStep) ?? steps[0];
  const [expandedDefId, setExpandedDefId] = useState<string | null>(
    stepMeta.definitions[0]?.id ?? null
  );

  const handleStepSelect = (id: number) => {
    onStepChange(id);
    const nextMeta = steps.find((s) => s.id === id);
    setExpandedDefId(nextMeta?.definitions[0]?.id ?? null);
  };

  const L = (nl: string, en: string) => (isNl ? nl : en);

  return (
    <div className="space-y-6 pb-24">
      {/* Horizontal Step Rail */}
      <div className="rounded-2xl border border-[#E5E2DA] bg-white p-3 shadow-xs">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
          {steps.map((step) => {
            const isCurrent = step.id === currentStep;
            const isPast = step.id < currentStep;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => handleStepSelect(step.id)}
                className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-all ${
                  isCurrent
                    ? 'bg-[#141923] text-white shadow-xs'
                    : isPast
                      ? 'bg-emerald-50/70 text-emerald-900 hover:bg-emerald-50'
                      : 'text-[#5A6475] hover:bg-[#F4F2EC]'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isCurrent
                      ? 'bg-white text-[#141923]'
                      : isPast
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#E9E6DE] text-[#5A6475]'
                  }`}
                >
                  {isPast ? <Check className="h-3 w-3 stroke-[3]" /> : step.id}
                </span>
                <span className="truncate text-xs font-semibold">
                  {step.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-[#E5E2DA] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="font-mono-code rounded-md bg-[#141923] px-2 py-0.5 text-[11px] font-semibold text-white">
                {copy.stepOf(stepMeta.id, steps.length)}
              </span>
              {stepMeta.pillars.map((pid) => (
                <span
                  key={pid}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${PILLAR_META[pid].bg} ${PILLAR_META[pid].text} ${PILLAR_META[pid].border}`}
                >
                  {pillarLabels[pid].shortLabel}
                </span>
              ))}
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#141923]">
              {stepMeta.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5A6475]">
              {stepMeta.subtitle}
            </p>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
              <p className="text-xs leading-relaxed text-indigo-950">
                <strong className="font-semibold">{copy.whyMatters} </strong>
                {stepMeta.whyThisStepMatters}
              </p>
            </div>

            <div className="mt-6 space-y-6">
              {currentStep === 1 && (
                <>
                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L('Naam van Workflow / Project', 'Workflow / Project Name')}
                    </label>
                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) => onUpdateProfile({ name: e.target.value })}
                      className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3.5 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                      placeholder={L(
                        'bijv. Geautomatiseerde Consultant CV-Matcher',
                        'e.g., Automated Consultant CV Matcher'
                      )}
                    />
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '1. Geografische Koppeling (AI-verordening Art. 2 & AVG Art. 3)',
                        '1. Geographic Nexus (AI Act Art. 2 & GDPR Art. 3)'
                      )}
                    </div>
                    <div className="space-y-2">
                      <OptionCard
                        selected={profile.euNexus === 'eu_established'}
                        title={L(
                          'Gevestigd of werkzaam binnen de EU / EER',
                          'Established or Located in the EU / EEA'
                        )}
                        description={L(
                          'Je organisatie opereert vanuit de EU (ook voor puur intern gebruik) of brengt de workflow op de EU-markt.',
                          'Your organization operates from the EU (including internal-only use) or markets/deploys the workflow within the EU.'
                        )}
                        tag={L('Volledige EU-reikwijdte', 'Full EU Scope')}
                        tagTone="indigo"
                        onClick={() => onUpdateProfile({ euNexus: 'eu_established' })}
                      />
                      <OptionCard
                        selected={profile.euNexus === 'non_eu_market_or_output'}
                        title={L(
                          'Niet-EU-organisatie waarvan de AI-output in de EU wordt gebruikt',
                          'Non-EU Organization Whose AI Outputs Are Used in the EU'
                        )}
                        description={L(
                          'Gevestigd buiten de EU, maar richt zich op EU-betrokkenen of levert AI-output bestemd voor gebruik in de EU (Art. 2(1)(c)).',
                          'Located outside the EU, but places the system on the EU market, targets EU individuals, or sends AI outputs for use in the EU (Art. 2(1)(c)).'
                        )}
                        tag={L('Extraterritoriaal + EU-gemachtigde', 'Extraterritorial + EU Rep')}
                        tagTone="amber"
                        onClick={() =>
                          onUpdateProfile({ euNexus: 'non_eu_market_or_output' })
                        }
                      />
                      <OptionCard
                        selected={profile.euNexus === 'non_eu_no_eu_nexus'}
                        title={L(
                          'Strikt buiten de EU (Geen EU-markt, Geen EU-output, Geen EU-betrokkenen)',
                          'Strictly Non-EU (No EU Market, No EU Outputs, No EU Subjects)'
                        )}
                        description={L(
                          'Noch gevestigd in de EU, noch output of diensten gericht op personen in de EU.',
                          'Neither established in the EU nor producing outputs/services targeting persons in the EU.'
                        )}
                        tag={L('Buiten EU-reikwijdte', 'Out of EU Scope')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({ euNexus: 'non_eu_no_eu_nexus' })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '2. Technisch Mechanisme (AI-verordening Art. 3(1) vs. Overweging 12)',
                        '2. Technical Mechanism (AI Act Art. 3(1) vs. Recital 12)'
                      )}
                    </div>
                    <div className="space-y-2">
                      <OptionCard
                        selected={profile.systemMechanism === 'ai_agent_gpai'}
                        title={L(
                          'AI-agent / LLM-gedreven Pijplijn (Inferentie + Tools)',
                          'AI Agent / LLM-Powered Pipeline (Inference + Tools)'
                        )}
                        description={L(
                          'Gebruikt taalmodellen (Claude, GPT, Gemini, open weights), embeddings of autonome agents om scores, matches of adviezen af te leiden.',
                          'Uses foundation models (Claude, GPT, Gemini, open weights), embeddings, or autonomous agent workflows to infer scores, matches, or recommendations.'
                        )}
                        tag={L('Binnen reikwijdte (Art. 3(1))', 'In Scope (Art. 3(1))')}
                        tagTone="indigo"
                        onClick={() =>
                          onUpdateProfile({ systemMechanism: 'ai_agent_gpai' })
                        }
                      />
                      <OptionCard
                        selected={profile.systemMechanism === 'ai_inference'}
                        title={L(
                          'Standaard Machine Learning / Voorspellend AI-systeem',
                          'Standard Machine Learning / Predictive AI System'
                        )}
                        description={L(
                          'ML-classifier, NLP-parser of statistisch inferentiemodel dat zelfstandig voorspellingen of content genereert.',
                          'ML classifier, NLP parser, or statistical inference model operating with autonomy to generate predictions or content.'
                        )}
                        tag={L('Binnen reikwijdte (Art. 3(1))', 'In Scope (Art. 3(1))')}
                        tagTone="indigo"
                        onClick={() =>
                          onUpdateProfile({ systemMechanism: 'ai_inference' })
                        }
                      />
                      <OptionCard
                        selected={profile.systemMechanism === 'deterministic_rules'}
                        title={L(
                          'Puur Deterministische Regelgebaseerde Software (Geen Inferentie)',
                          'Purely Deterministic Rule-Based Software (No Inference)'
                        )}
                        description={L(
                          'Voert uitsluitend vaste door mensen geschreven booleaanse/SQL-regels uit (bijv. exacte trefwoord- of regiofilters) zonder ML of inferentie.',
                          'Executes fixed human-defined boolean/SQL rules (e.g., exact keyword/location filters) with zero ML or inference capability.'
                        )}
                        tag={L('Buiten AI-verord. (Overw. 12)', 'Exits AI Act (Recital 12)')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({ systemMechanism: 'deterministic_rules' })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                        {L('3. Operationele Context', '3. Operational Context')}
                      </div>
                      <select
                        value={profile.activityContext}
                        onChange={(e) =>
                          onUpdateProfile({
                            activityContext: e.target.value as WorkflowProfile['activityContext'],
                          })
                        }
                        className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none"
                      >
                        <option value="commercial_external">
                          {L(
                            'Commercieel / Klantgericht Product of Dienst',
                            'Commercial / Client-Facing Product or Service'
                          )}
                        </option>
                        <option value="internal_business">
                          {L(
                            'Interne Bedrijfsvoering / Werkgeversgebruik',
                            'Internal Business / Employer Operations'
                          )}
                        </option>
                        <option value="scientific_premarket_rd">
                          {L(
                            'Uitsluitend Wetenschappelijk R&D / Pre-market Lab (Art. 2(6)/(8))',
                            'Pure Scientific R&D / Pre-Market Lab Only (Art. 2(6)/(8))'
                          )}
                        </option>
                        <option value="personal_non_professional">
                          {L(
                            'Zuiver Persoonlijk Niet-Beroepsmatig Gebruik (Art. 2(10))',
                            'Purely Personal Non-Professional Use (Art. 2(10))'
                          )}
                        </option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                        {L(
                          '4. Organisatieomvang (Art. 99 Boeteplafonds)',
                          '4. Organization Size (Art. 99 Penalty Caps)'
                        )}
                      </div>
                      <select
                        value={profile.organizationSize}
                        onChange={(e) =>
                          onUpdateProfile({
                            organizationSize: e.target.value as WorkflowProfile['organizationSize'],
                          })
                        }
                        className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none"
                      >
                        <option value="sme">
                          {L(
                            'Mkb / Startup (Laagste-van-plafond alle schalen)',
                            'SME / Startup (Lower-of Cap All Tiers)'
                          )}
                        </option>
                        <option value="small_mid_cap">
                          {L(
                            'Kleine Midcap (<750 fte, ≤€150M — Digital Omnibus)',
                            'Small Mid-Cap (<750 staff, ≤€150M — Digital Omnibus)'
                          )}
                        </option>
                        <option value="large">
                          {L(
                            'Grote Onderneming (Hoogste-van-plafond)',
                            'Large Enterprise (Higher-of Cap)'
                          )}
                        </option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {currentStep === 2 && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-red-200 bg-red-50/50 p-3.5 text-xs text-red-900 flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-red-700 mt-0.5" />
                    <div>
                      <strong>{L('Nultolerantiezone:', 'Zero Tolerance Zone:')}</strong>{' '}
                      {L(
                        'Als EEN van onderstaande schakelaars aan staat, is de workflow juridisch verboden in de hele EU (van kracht sinds 2 feb 2025 / 2 dec 2026) en moet deze eerst worden herontworpen.',
                        'If ANY toggle below is enabled, the workflow is legally prohibited across the EU (in force since Feb 2, 2025 / Dec 2, 2026) and must be redesigned before deployment.'
                      )}
                    </div>
                  </div>
                  <ToggleRow
                    checked={profile.emotionRecognitionWorkplace}
                    danger
                    title={L(
                      'Emotie- / Sentimentherkenning op Werkplek, bij Werving of in Onderwijs',
                      'Emotion / Sentiment Inference in Workplace, Recruitment or Education'
                    )}
                    citation="Art. 5(1)(f)"
                    description={L(
                      'Analyseren van gezichtsuitdrukkingen, stemtoon, houding of biometrie tijdens video-interviews, kandidatenscreening of werkplekmonitoring (buiten strikte medische/veiligheidsredenen).',
                      'Analyzing facial expressions, vocal tone, posture, or biometrics during video interviews, candidate screening, or employee monitoring to infer mood, stress, or enthusiasm (outside narrow medical/safety uses).'
                    )}
                    onChange={(v) =>
                      onUpdateProfile({ emotionRecognitionWorkplace: v })
                    }
                  />
                  <ToggleRow
                    checked={profile.manipulativeOrVulnerable}
                    danger
                    title={L(
                      'Subliminale Manipulatie of Uitbuiting van Kwetsbaarheden',
                      'Subliminal Manipulation or Exploitation of Vulnerabilities'
                    )}
                    citation="Art. 5(1)(a)–(b)"
                    description={L(
                      'Misleidende of subliminale sturing, of misbruik van leeftijd, handicap of sociaaleconomische kwetsbaarheid met aanzienlijke schade tot gevolg.',
                      'Using deceptive/subliminal nudges or exploiting age, disability, or socio-economic vulnerability to materially distort behavior causing significant harm.'
                    )}
                    onChange={(v) => onUpdateProfile({ manipulativeOrVulnerable: v })}
                  />
                  <ToggleRow
                    checked={profile.socialScoringOrUntargetedBiometrics}
                    danger
                    title={L(
                      'Social Scoring, Ongericht Gezichtenscrapen of Gevoelige Biometrische Categorisatie',
                      'Social Scoring, Untargeted Facial Scraping, or Sensitive Biometric Categorization'
                    )}
                    citation="Art. 5(1)(c)–(e), (g)–(h)"
                    description={L(
                      'Algemene sociale scores, ongericht scrapen van gezichten van internet/CCTV, afleiden van ras/religie/politiek uit biometrie, of criminaliteitsvoorspelling puur op profilering.',
                      'General-purpose social scoring, scraping facial images from the web/CCTV, inferring race/politics/religion from biometrics, or crime prediction solely on profiling.'
                    )}
                    onChange={(v) =>
                      onUpdateProfile({ socialScoringOrUntargetedBiometrics: v })
                    }
                  />
                  <ToggleRow
                    checked={profile.nonConsensualIntimateOrCsam}
                    danger
                    title={L(
                      'Onbeveiligde Generatie van Niet-Consensueel Intiem Beeld of CSAM',
                      'Unguarded Generation of Non-Consensual Intimate Imagery or CSAM'
                    )}
                    citation={L(
                      'Art. 5(1)(ba)–(bb) · Omnibus dec 2026',
                      'Art. 5(1)(ba)–(bb) · Omnibus Dec 2026'
                    )}
                    description={L(
                      'Beeld-/videogeneratiepijplijnen bestemd of voorzienbaar bruikbaar zonder afdoende waarborgen voor niet-consensueel intiem beeld of CSAM.',
                      'Image/video synthesis pipelines intended or foreseeably usable without adequate safeguards to produce non-consensual intimate imagery or CSAM.'
                    )}
                    onChange={(v) =>
                      onUpdateProfile({ nonConsensualIntimateOrCsam: v })
                    }
                  />
                </div>
              )}

              {currentStep === 3 && (
                <>
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '1. Primair Toepassingsdomein (Bijlage III & Bijlage I)',
                        '1. Primary Application Domain (Annex III & Annex I)'
                      )}
                    </div>
                    <div className="space-y-2">
                      <OptionCard
                        selected={profile.domain === 'employment_hr'}
                        title={L(
                          'Werkgelegenheid, Werving, Selectie & Toegang tot Zelfstandige Arbeid',
                          'Employment, Recruitment, Selection & Access to Self-Employment'
                        )}
                        description={L(
                          'CV-screening, opdrachtenmatching voor kandidaten/zzp-consultants, gerichte vacatures, interviewscores, promotie, ontslag of taaktoewijzing (Bijlage III, Punt 4).',
                          'CV screening, candidate/consultant assignment matching, targeted job ads, interview scoring, workforce promotion, termination, or task allocation (Annex III, Point 4).'
                        )}
                        tag={L('Bijlage III Pt. 4', 'Annex III Pt. 4')}
                        tagTone="amber"
                        onClick={() => onUpdateProfile({ domain: 'employment_hr' })}
                      />
                      <OptionCard
                        selected={profile.domain === 'essential_services'}
                        title={L(
                          'Essentiële Private & Publieke Diensten (Krediet, Verzekering, Uitkeringen)',
                          'Essential Private & Public Services (Credit, Insurance, Public Benefits)'
                        )}
                        description={L(
                          'Kredietwaardigheid, risicobeoordeling levens- en ziektekostenverzekeringen, toegang tot publieke voorzieningen of noodhulpdiensten (Bijlage III, Punt 5 — triggert ook Art. 27 FRIA).',
                          'Creditworthiness scoring, life/health insurance risk pricing, public benefits eligibility, or emergency dispatch (Annex III, Point 5 — also triggers Art. 27 FRIA).'
                        )}
                        tag={L('Bijlage III Pt. 5 + FRIA', 'Annex III Pt. 5 + FRIA')}
                        tagTone="amber"
                        onClick={() =>
                          onUpdateProfile({ domain: 'essential_services' })
                        }
                      />
                      <OptionCard
                        selected={profile.domain === 'education'}
                        title={L(
                          'Onderwijs & Beroepsopleiding',
                          'Education & Vocational Training'
                        )}
                        description={L(
                          'Toelating, toetsing/beoordeling van leerresultaten of geautomatiseerde examenbewaking/proctoring (Bijlage III, Punt 3).',
                          'Admissions, grading/evaluating learning outcomes, or automated exam proctoring (Annex III, Point 3).'
                        )}
                        tag={L('Bijlage III Pt. 3', 'Annex III Pt. 3')}
                        tagTone="amber"
                        onClick={() => onUpdateProfile({ domain: 'education' })}
                      />
                      <OptionCard
                        selected={profile.domain === 'other_annex_iii'}
                        title={L(
                          'Biometrie, Kritieke Infrastructuur, Rechtshandhaving, Migratie of Rechtspraak',
                          'Biometrics, Critical Infrastructure, Law Enforcement, Migration or Justice'
                        )}
                        description={L(
                          'Biometrische identificatie, veiligheid kritieke infra, asiel-/visumbeoordeling of ondersteuning rechtspraak (Bijlage III, Punten 1, 2, 6, 7, 8).',
                          'Remote biometric ID, critical infrastructure safety, asylum/visa evaluation, or judicial assistance (Annex III, Points 1, 2, 6, 7, 8).'
                        )}
                        tag={L('Bijlage III Pt. 1–2, 6–8', 'Annex III Pts 1–2, 6–8')}
                        tagTone="amber"
                        onClick={() => onUpdateProfile({ domain: 'other_annex_iii' })}
                      />
                      <OptionCard
                        selected={profile.domain === 'annex_i_product'}
                        title={L(
                          'Veiligheidscomponent van EU-gereguleerd Product (Medisch, Machines, etc.)',
                          'Safety Component of EU-Regulated Product (Medical, Machinery, etc.)'
                        )}
                        description={L(
                          'AI ingebed als veiligheidscomponent onder Bijlage I-harmonisatiewetgeving met conformiteitsbeoordeling door derden (Deadline: 2 aug 2028).',
                          'AI embedded as a safety component in products under Annex I harmonisation law requiring third-party conformity (Deadline: Aug 2, 2028).'
                        )}
                        tag={L('Bijlage I Product', 'Annex I Product')}
                        tagTone="amber"
                        onClick={() => onUpdateProfile({ domain: 'annex_i_product' })}
                      />
                      <OptionCard
                        selected={profile.domain === 'general_commercial'}
                        title={L(
                          'Algemeen Commercieel / Interne Productiviteit / Buiten Bijlage III',
                          'General Commercial / Internal Productivity / Non-Annex III'
                        )}
                        description={L(
                          'Document-Q&A, code-assistentie, intern kenniszoeken, marketingteksten, spamfilters of logistiek zonder Bijlage III-beoordeling van personen.',
                          'Document Q&A, code generation, internal knowledge search, marketing copy, spam filtering, or logistics without Annex III individual evaluation.'
                        )}
                        tag={L('Buiten Bijlage III', 'Outside Annex III')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({ domain: 'general_commercial' })
                        }
                      />
                    </div>
                  </div>

                  {profile.domain === 'employment_hr' && (
                    <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                      <div className="text-xs font-semibold uppercase tracking-wider text-amber-900">
                        {L(
                          '2. Besturingsmodel Werving & Werkgelegenheid (Ontwerp-richtsnoeren mei 2026)',
                          '2. Employment / Recruitment Control Model (May 2026 Draft Guidelines)'
                        )}
                      </div>
                      <div className="space-y-2">
                        <OptionCard
                          selected={
                            profile.employmentRole === 'employer_platform_matching'
                          }
                          title={L(
                            'Werkgever / Recruiter / Platform-zijde Screening of Opdrachtenmatching',
                            'Employer / Recruiter / Platform-Side Screening or Assignment Matching'
                          )}
                          description={L(
                            'Neemt cv’s in, scoort/rangschikt kandidaten of zzp-consultants tegen vacatures, filtert sollicitaties of stuurt gerichte vacatures (Bijlage III Punt 4(a)).',
                            'Ingests CVs, scores/ranks candidates or freelance consultants against jobs, filters applications, or targets job ads (Annex III Point 4(a)).'
                          )}
                          tag={L('Hoog-Risico 4(a)', 'High-Risk 4(a)')}
                          tagTone="amber"
                          onClick={() =>
                            onUpdateProfile({
                              employmentRole: 'employer_platform_matching',
                            })
                          }
                        />
                        <OptionCard
                          selected={profile.employmentRole === 'workforce_management'}
                          title={L(
                            'Personeelsbeheer (Promotie, Ontslag, Taaktoewijzing, Monitoring)',
                            'Workforce Management (Promotion, Termination, Task Allocation, Monitoring)'
                          )}
                          description={L(
                            'Beoordeelt werkprestaties of gedrag van medewerkers of verdeelt taken/diensten op basis van persoonlijke kenmerken (Bijlage III Punt 4(b)).',
                            'Evaluates worker performance/behavior or allocates tasks/shifts based on personal traits (Annex III Point 4(b)).'
                          )}
                          tag={L('Hoog-Risico 4(b)', 'High-Risk 4(b)')}
                          tagTone="amber"
                          onClick={() =>
                            onUpdateProfile({
                              employmentRole: 'workforce_management',
                            })
                          }
                        />
                        <OptionCard
                          selected={
                            profile.employmentRole === 'candidate_self_controlled'
                          }
                          title={L(
                            'Kandidaat- / Consultant-bestuurde Zelfbedieningsassistent',
                            'Candidate / Consultant Self-Controlled Assistant'
                          )}
                          description={L(
                            'Privé door de kandidaat/consultant zelf bestuurd om het eigen cv aan te scherpen of opdrachten te verkennen—zonder geschiktheidsscores naar werkgevers.',
                            'Privately operated by the job seeker/consultant to tailor their own CV or explore jobs—never sending employer-side suitability scores.'
                          )}
                          tag={L('GEEN Hoog-Risico (2026 Gids)', 'NOT High-Risk (2026 Guide)')}
                          tagTone="emerald"
                          onClick={() =>
                            onUpdateProfile({
                              employmentRole: 'candidate_self_controlled',
                            })
                          }
                        />
                      </div>
                    </div>
                  )}

                  <ToggleRow
                    checked={profile.performsProfiling}
                    danger={profile.domain !== 'general_commercial'}
                    title={L(
                      'Voert Geautomatiseerde Profilering van Natuurlijke Personen uit (Scoren, Rangschikken)',
                      'Performs Automated Profiling of Natural Persons (Scoring, Ranking, Suitability)'
                    )}
                    citation={L(
                      'AVG Art. 4(4) & AI-verord. Art. 6(3)',
                      'GDPR Art. 4(4) & AI Act Art. 6(3)'
                    )}
                    description={L(
                      'Geautomatiseerd beoordelen of voorspellen van persoonlijke aspecten zoals vaardigheden, werkprestaties, betrouwbaarheid of matchpercentage. LET OP: Profilering blokkeert elke Art. 6(3)-uitzondering in Bijlage III!',
                      'Automated evaluation or prediction of personal aspects such as skills, work performance, reliability, or match percentage. CRITICAL: Profiling permanently disqualifies any Art. 6(3) exemption in Annex III!'
                    )}
                    onChange={(v) => onUpdateProfile({ performsProfiling: v })}
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                        {L('Artikel 6(3) Functionele Rol', 'Article 6(3) Functional Role')}
                      </div>
                      <select
                        value={profile.art63TaskType}
                        onChange={(e) =>
                          onUpdateProfile({
                            art63TaskType: e.target.value as WorkflowProfile['art63TaskType'],
                          })
                        }
                        className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none"
                      >
                        <option value="substantive_evaluation">
                          {L(
                            'Beïnvloedt Besluiten Wezenlijk / Beoordeelt Kandidaten',
                            'Materially Influences Decisions / Evaluates Candidates'
                          )}
                        </option>
                        <option value="preparatory_only">
                          {L(
                            'Alleen Voorbereidend (CV Parsen, Vertalen, Plannen — Art. 6(3)(d))',
                            'Preparatory Only (CV Parsing, Translation, Scheduling — Art. 6(3)(d))'
                          )}
                        </option>
                        <option value="narrow_procedural">
                          {L(
                            'Beperkte Procedurele Taak (Vacaturetekst uit Criteria — Art. 6(3)(a))',
                            'Narrow Procedural Task (Drafting Job Ads from Criteria — Art. 6(3)(a))'
                          )}
                        </option>
                        <option value="improves_human_work">
                          {L(
                            'Verbetert Eerder Afgerond Menselijk Resultaat (Art. 6(3)(b))',
                            'Improves Prior Completed Human Result (Art. 6(3)(b))'
                          )}
                        </option>
                        <option value="pattern_detection">
                          {L(
                            'Detecteert Patronen Zonder Menselijke Toets te Vervangen (Art. 6(3)(c))',
                            'Detects Decision Patterns w/o Replacing Human Review (Art. 6(3)(c))'
                          )}
                        </option>
                      </select>
                      {profile.performsProfiling &&
                        profile.art63TaskType !== 'substantive_evaluation' && (
                          <p className="text-[11px] font-medium text-red-700 flex items-center gap-1">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            {L(
                              'Geblokkeerd! Profilering heft Art. 6(3) ongeacht taaktype op.',
                              'Blocked! Profiling overrides Art. 6(3) regardless of task type.'
                            )}
                          </p>
                        )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                        {L(
                          'Type Gebruiksverantwoordelijke (Art. 27 FRIA)',
                          'Deployer Organization Type (Art. 27 FRIA)'
                        )}
                      </div>
                      <select
                        value={profile.deployerEntityType}
                        onChange={(e) =>
                          onUpdateProfile({
                            deployerEntityType: e.target.value as WorkflowProfile['deployerEntityType'],
                          })
                        }
                        className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none"
                      >
                        <option value="private_standard">
                          {L(
                            'Privaat Bedrijf (Regulier Commercieel)',
                            'Private Company (Standard Commercial)'
                          )}
                        </option>
                        <option value="public_or_public_service">
                          {L(
                            'Publiekrechtelijk Orgaan / Particuliere Entiteit met Openbare Diensten',
                            'Public Authority / Private Entity Providing Public Service'
                          )}
                        </option>
                        <option value="credit_or_insurance">
                          {L(
                            'Bank / Kredietbeoordeling of Levens- & Ziektekostenverzekeraar',
                            'Bank / Credit Scoring or Life & Health Insurance'
                          )}
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        'Artikel 50 Transparantie-triggers (Al Van Kracht sinds 2 aug 2026)',
                        'Article 50 Transparency Triggers (Already In Force Since Aug 2, 2026)'
                      )}
                    </div>
                    <select
                      value={profile.transparencyTrigger}
                      onChange={(e) =>
                        onUpdateProfile({
                          transparencyTrigger: e.target.value as WorkflowProfile['transparencyTrigger'],
                        })
                      }
                      className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none"
                    >
                      <option value="none">
                        {L(
                          'Geen (Back-office tool; geen directe AI-persona of synthetische media)',
                          'None (Back-office tool; no direct AI persona or synthetic media)'
                        )}
                      </option>
                      <option value="direct_interaction_chatbot">
                        {L(
                          'Directe Mens-AI-interactie (Chatbot / Kandidaat-agent — Art. 50(1))',
                          'Direct Human-AI Interaction (Chatbot / Candidate Agent — Art. 50(1))'
                        )}
                      </option>
                      <option value="synthetic_content_or_deepfake">
                        {L(
                          'Genereert Synthetische Media / Deepfakes / Publieke Tekst (Art. 50(2)/(4))',
                          'Generates Synthetic Media / Deepfakes / Public-Interest Text (Art. 50(2)/(4))'
                        )}
                      </option>
                    </select>
                  </div>
                </>
              )}

              {currentStep === 4 && (
                <>
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '1. Hoe Wordt de AI Gebouwd of Geïntegreerd? (Art. 25 Waardeketen)',
                        '1. How Is the AI Built or Integrated? (Art. 25 Value Chain)'
                      )}
                    </div>
                    <div className="space-y-2">
                      <OptionCard
                        selected={profile.integrationModel === 'gpai_api_wrapper'}
                        title={L(
                          'Een GPAI-API inpakken (Claude, GPT, Gemini) via Prompts, RAG of Agent-tools',
                          'Wrapping a GPAI API (Claude, GPT, Gemini) via Prompts, RAG, or Agent Tools'
                        )}
                        description={L(
                          'Je orkestreert een externe model-API voor je eigen workflow. Is het doel Hoog-Risico, dan maakt Art. 25(1)(c) JOU de Hoog-Risico Aanbieder!',
                          'You orchestrate an external foundation model API to execute your specific workflow. If the use case is High-Risk, Art. 25(1)(c) reclassifies YOU as the High-Risk Provider!'
                        )}
                        tag={L('Art. 25(1)(c)-valkuil bij HR', 'Art. 25(1)(c) Trap if High-Risk')}
                        tagTone="amber"
                        onClick={() =>
                          onUpdateProfile({ integrationModel: 'gpai_api_wrapper' })
                        }
                      />
                      <OptionCard
                        selected={
                          profile.integrationModel === 'off_the_shelf_as_intended'
                        }
                        title={L(
                          'Inkopen van een Kant-en-Klaar AI-systeem Strikt Volgens Beoogd Doel',
                          'Procuring an Off-the-Shelf AI System Used Strictly as Intended'
                        )}
                        description={L(
                          'Je neemt een dedicated, CE-gemarkeerd leveranciersproduct af voor dit specifieke doel en werkt strikt volgens de gebruiksaanwijzing.',
                          'You buy a dedicated, CE-marked vendor tool designed for this exact purpose and follow its Instructions for Use without modifying it.'
                        )}
                        tag={L('Blijft Gebruiksverantw. (Art. 26)', 'Stays Deployer (Art. 26)')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({
                            integrationModel: 'off_the_shelf_as_intended',
                            whiteLabelsHighRisk: false,
                            substantiallyModifiesHighRisk: false,
                          })
                        }
                      />
                      <OptionCard
                        selected={profile.integrationModel === 'fine_tune_small'}
                        title={L(
                          'Fine-Tuning / LoRA op Eigen Data (< 1/3 Basisrekenkracht)',
                          'Fine-Tuning / LoRA on Proprietary Data (< 1/3 Base Training Compute)'
                        )}
                        description={L(
                          'Past een model aan op eigen wervingsdata. Blijft onder de GPAI-modelaanbiedersgrens, maar triggert Art. 25(1)(b)/(c) Hoog-Risico Aanbieder binnen Bijlage III.',
                          'Adapts a model on domain/hiring datasets. Stays below the GPAI Model Provider threshold, but triggers Art. 25(1)(b)/(c) High-Risk Provider status if deployed in Annex III.'
                        )}
                        tag={L('Hoog-Risico Aanbieder (Geen Art. 53)', 'High-Risk Provider (No Art. 53)')}
                        tagTone="amber"
                        onClick={() =>
                          onUpdateProfile({ integrationModel: 'fine_tune_small' })
                        }
                      />
                      <OptionCard
                        selected={profile.integrationModel === 'fine_tune_heavy'}
                        title={L(
                          'Voortgezette Pretraining / Zware Fine-Tuning (> 1/3 Basisrekenkracht)',
                          'Continued Pretraining / Heavy Fine-Tuning (> 1/3 Base Compute)'
                        )}
                        description={L(
                          'Trainingsrekenkracht overschrijdt 1/3 van het oorspronkelijke basismodel—triggert volledige Art. 53 GPAI-modelaanbiedersplichten.',
                          'Training compute exceeds one-third of the base GPAI model’s original compute—triggering full Art. 53 GPAI Model Provider obligations.'
                        )}
                        tag={L('GPAI-modelaanbieder (Art. 53)', 'GPAI Model Provider (Art. 53)')}
                        tagTone="red"
                        onClick={() =>
                          onUpdateProfile({ integrationModel: 'fine_tune_heavy' })
                        }
                      />
                      <OptionCard
                        selected={
                          profile.integrationModel ===
                          'built_from_scratch_or_self_hosted'
                        }
                        title={L(
                          'Zelf Gebouwd / Eigen Self-Hosted AI-systeem',
                          'Built In-House / Custom Self-Hosted AI System'
                        )}
                        description={L(
                          'Door je eigen team ontwikkeld (from scratch of met zelf gehoste open-weight modellen) en onder eigen naam/gezag in gebruik genomen (Art. 3(3)).',
                          'Developed by your team (from scratch or hosting open-weight models) and put into service under your own name or control (Art. 3(3)).'
                        )}
                        tag={L('Oorspronkelijke Aanbieder (Art. 3(3))', 'Native Provider (Art. 3(3))')}
                        tagTone="indigo"
                        onClick={() =>
                          onUpdateProfile({
                            integrationModel: 'built_from_scratch_or_self_hosted',
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '2. Aanvullende Artikel 25-triggers & Modellicentie',
                        '2. Additional Article 25 Triggers & Model License'
                      )}
                    </div>
                    <ToggleRow
                      checked={profile.whiteLabelsHighRisk}
                      title={L(
                        'White-Labeling / Eigen Merk op een Hoog-Risicosysteem van Derden',
                        'White-Labeling / Rebranding a Third-Party High-Risk System'
                      )}
                      citation="Art. 25(1)(a)"
                      description={L(
                        'Je eigen bedrijfsnaam of handelsmerk plaatsen op een bestaand hoog-risicosysteem zonder contractuele afwijkende taakverdeling.',
                        'Placing your own company name or trademark onto an existing High-Risk AI tool without a contractual carve-out.'
                      )}
                      onChange={(v) => onUpdateProfile({ whiteLabelsHighRisk: v })}
                    />
                    <ToggleRow
                      checked={profile.substantiallyModifiesHighRisk}
                      title={L(
                        'Ingrijpende Wijziging van een Bestaand Hoog-Risicosysteem',
                        'Substantial Modification of an Existing High-Risk System'
                      )}
                      citation="Art. 25(1)(b) & Art. 3(23)"
                      description={L(
                        'Wijzigen van architectuur, scoringsdrempels of hertrainen van een al beoordeeld hoog-risicosysteem buiten de oorspronkelijke conformiteitsbeoordeling.',
                        'Changing architecture, scoring thresholds, or retraining an already-assessed High-Risk system outside its initial conformity assessment.'
                      )}
                      onChange={(v) =>
                        onUpdateProfile({ substantiallyModifiesHighRisk: v })
                      }
                    />
                    <div className="pt-1">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6475] mb-1.5">
                        {L('Onderliggende Modellicentie & Schaal', 'Underlying Model License & Scale')}
                      </label>
                      <select
                        value={profile.modelLicense}
                        onChange={(e) =>
                          onUpdateProfile({
                            modelLicense: e.target.value as WorkflowProfile['modelLicense'],
                          })
                        }
                        className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none"
                      >
                        <option value="commercial_proprietary">
                          {L(
                            'Commercieel Propriëtair Model (bijv. Claude, GPT, Gemini)',
                            'Commercial Proprietary Model (e.g., Claude, GPT, Gemini)'
                          )}
                        </option>
                        <option value="open_source_standard">
                          {L(
                            'Vrije & Open-Source Weights (Let op: Art. 2(12) vervalt bij Hoog-Risico/Art. 50)',
                            'Free & Open-Source Weights (Note: Art. 2(12) lost if High-Risk/Art. 50)'
                          )}
                        </option>
                        <option value="gpai_systemic_risk">
                          {L(
                            'GPAI-model met Systeemrisico (>10²⁵ FLOPs — Art. 51(2))',
                            'Systemic-Risk GPAI Model (>10²⁵ FLOPs — Art. 51(2))'
                          )}
                        </option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {currentStep === 5 && (
                <>
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '1. Herleidbaarheid van Gegevens naar de AI (AVG Art. 4 & Overweging 26)',
                        '1. Identifiability of Data Sent to the AI (GDPR Art. 4 & Recital 26)'
                      )}
                    </div>
                    <div className="space-y-2">
                      <OptionCard
                        selected={profile.personalDataLevel === 'identifiable_personal'}
                        title={L(
                          'Ruwe Herleidbare Persoonsgegevens (Namen, CV’s, E-mails, Personeelsdossiers)',
                          'Raw Identifiable Personal Data (Names, CVs, Emails, Employee Records)'
                        )}
                        description={L(
                          'Prompts of invoer identificeren natuurlijke personen direct. Triggert volledige AVG, Art. 28 DPA, DPIA en Hoofdstuk V-doorgifte buiten de EER.',
                          'Prompts or inputs directly identify natural persons. Triggers full GDPR scope, Art. 28 DPA, DPIA, and Chapter V transfers if non-EEA.'
                        )}
                        tag={L('Volledige AVG', 'Full GDPR Scope')}
                        tagTone="amber"
                        onClick={() =>
                          onUpdateProfile({
                            personalDataLevel: 'identifiable_personal',
                          })
                        }
                      />
                      <OptionCard
                        selected={profile.personalDataLevel === 'pseudonymized_eu_keys'}
                        title={L(
                          'Lokaal Gepseudonimiseerd in de EU (Sleutels Blijven Strikt in de EU)',
                          'Locally Pseudonymized in EU (Re-Identification Keys Stay Strictly in EU)'
                        )}
                        description={L(
                          'Maskeerlaag stript directe ID’s vóór inferentie. Sterke EDPB 01/2020-maatregel, maar juridisch NOG STEEDS persoonsgegevens onder de AVG.',
                          'Masking layer strips direct IDs before inference. Strong EDPB 01/2020 supplementary measure, but STILL legally personal data under GDPR.'
                        )}
                        tag={L('Lager Doorgifterisico (Wel AVG)', 'Lower Transfer Risk (Still GDPR)')}
                        tagTone="indigo"
                        onClick={() =>
                          onUpdateProfile({
                            personalDataLevel: 'pseudonymized_eu_keys',
                          })
                        }
                      />
                      <OptionCard
                        selected={profile.personalDataLevel === 'truly_anonymized'}
                        title={L(
                          'Effectief Lokaal Geanonimiseerd vóór AI-verwerking (Overweging 26)',
                          'Effectively Anonymized Locally Before AI Processing (Recital 26)'
                        )}
                        description={L(
                          'Alle directe en indirecte identificatoren onomkeerbaar gestript tot abstracte vaardigheidstokens voordat het AI-model wordt aangeroepen.',
                          'All direct and indirect identifiers irreversibly stripped into abstract skill/task tokens before touching the AI model.'
                        )}
                        tag={L('Valt buiten de AVG!', 'Exits GDPR Scope!')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({
                            personalDataLevel: 'truly_anonymized',
                            specialCategoryData: false,
                          })
                        }
                      />
                      <OptionCard
                        selected={profile.personalDataLevel === 'no_personal_data'}
                        title={L(
                          'Uitsluitend Niet-Persoonsgegevens',
                          'Strictly Non-Personal Data Only'
                        )}
                        description={L(
                          'Puur technische, synthetische of zakelijke productdata zonder enige informatie over natuurlijke personen.',
                          'Purely technical, synthetic, or corporate product data containing zero information about natural persons.'
                        )}
                        tag={L('Buiten de AVG', 'Outside GDPR')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({
                            personalDataLevel: 'no_personal_data',
                            specialCategoryData: false,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '2. Menselijke Besluitvorming & Toezichtsniveau (AVG Art. 22 & CNIL-norm)',
                        '2. Human Decision-Making & Oversight Level (GDPR Art. 22 & CNIL Standard)'
                      )}
                    </div>
                    <div className="space-y-2">
                      <OptionCard
                        selected={
                          profile.humanOversightLevel ===
                          'solely_automated_or_rubber_stamp'
                        }
                        title={L(
                          'Uitsluitend Geautomatiseerde Afwijzing / Blind Overgenomen AI-ranking',
                          'Solely Automated Rejection / Ranking Rubber-Stamped by Humans'
                        )}
                        description={L(
                          'AI wijst kandidaten automatisch af OF mensen nemen AI-scores routinematig over zonder onderliggende granulaire gegevens te toetsen (SCHUFA C-634/21).',
                          'AI filters out candidates automatically OR humans routinely accept AI match scores without inspecting underlying granular evidence (SCHUFA C-634/21).'
                        )}
                        tag={L('Schendt AVG Art. 22!', 'Violates GDPR Art. 22!')}
                        tagTone="red"
                        onClick={() =>
                          onUpdateProfile({
                            humanOversightLevel: 'solely_automated_or_rubber_stamp',
                          })
                        }
                      />
                      <OptionCard
                        selected={
                          profile.humanOversightLevel ===
                          'meaningful_human_intervention'
                        }
                        title={L(
                          'Betekenisvolle Menselijke Tussenkomst (CNIL 3-stappentoets)',
                          'Meaningful Human Intervention (CNIL 3-Part Test)'
                        )}
                        description={L(
                          'Opgeleide beoordelaar bekijkt granulaire onderbouwing, heeft echte tijd & bevoegdheid om af te wijken en kan het besluit uitleggen.',
                          'Trained reviewer inspects granular evidence behind outputs, holds real authority & time to override, and can explain rationale to individuals.'
                        )}
                        tag={L('Buiten AVG Art. 22', 'Exits GDPR Art. 22')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({
                            humanOversightLevel: 'meaningful_human_intervention',
                          })
                        }
                      />
                      <OptionCard
                        selected={
                          profile.humanOversightLevel ===
                          'no_significant_individual_effect'
                        }
                        title={L(
                          'Puur Informatief / Geen Rechtsgevolg of Aanmerkelijk Effect',
                          'Purely Informational / No Legal or Similarly Significant Effect'
                        )}
                        description={L(
                          'Outputs bepalen geen toegang tot werk, opdrachten, krediet of rechtspositie van natuurlijke personen.',
                          'Outputs do not govern hiring, access to work, credit, or legal status of natural persons.'
                        )}
                        tag={L('Buiten Art. 22', 'Outside Art. 22')}
                        tagTone="slate"
                        onClick={() =>
                          onUpdateProfile({
                            humanOversightLevel: 'no_significant_individual_effect',
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                        {L(
                          '3. AI-abonnement & Verwerkersovereenkomst (Art. 28)',
                          '3. AI Vendor Tier & DPA (Art. 28)'
                        )}
                      </div>
                      <select
                        value={profile.vendorPlanType}
                        onChange={(e) =>
                          onUpdateProfile({
                            vendorPlanType: e.target.value as WorkflowProfile['vendorPlanType'],
                          })
                        }
                        className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none"
                      >
                        <option value="enterprise_dpa">
                          {L(
                            'Zakelijke API / Team / Enterprise (Getekende Art. 28 DPA)',
                            'Commercial API / Team / Enterprise (Signed Art. 28 DPA)'
                          )}
                        </option>
                        <option value="consumer_tier">
                          {L(
                            'Consumentenplan (Claude Free/Pro/Max, ChatGPT Plus — Geen DPA!)',
                            'Consumer Plan (Claude Free/Pro/Max, ChatGPT Plus — No DPA!)'
                          )}
                        </option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                        {L(
                          '4. Bewaartermijn Kandidaat- / Gebruikersdata',
                          '4. Candidate / User Data Retention'
                        )}
                      </div>
                      <select
                        value={profile.retentionPolicy}
                        onChange={(e) =>
                          onUpdateProfile({
                            retentionPolicy: e.target.value as WorkflowProfile['retentionPolicy'],
                          })
                        }
                        className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none"
                      >
                        <option value="active_contract_auto_purge">
                          {L(
                            'Alleen Actieve Aanvraag (Art. 6(1)(b)) + ≤24m Auto-verwijdering',
                            'Active Request Only (Art. 6(1)(b)) + ≤24m Auto-Purge'
                          )}
                        </option>
                        <option value="inactive_talent_bank_no_consent">
                          {L(
                            'Bewaard in Inactieve Talentpool zonder Expliciete Toestemming',
                            'Retained in Inactive Talent Bank Without Explicit Consent'
                          )}
                        </option>
                      </select>
                    </div>
                  </div>

                  <ToggleRow
                    checked={profile.specialCategoryData}
                    danger
                    title={L(
                      'Verwerkt Bijzondere Persoonsgegevens (AVG Art. 9)',
                      'Processes Special Categories of Personal Data (GDPR Art. 9)'
                    )}
                    citation={L(
                      'AVG Art. 9 & Belgische GBA 320/2026',
                      'GDPR Art. 9 & Belgian DPA 320/2026'
                    )}
                    description={L(
                      'Gezondheid, etnische afkomst, biometrie, politieke/religieuze overtuiging of vakbondslidmaatschap (uitgesloten in standaard Anthropic DPA; vereist expliciete Art. 9(2)-grond of Art. 10(5) biaswaarborgen).',
                      'Includes health, racial/ethnic origin, biometric identifiers, political/religious beliefs, or union membership (note: excluded from standard Anthropic DPA; requires explicit Art. 9(2) ground or Art. 10(5) bias safeguards).'
                    )}
                    onChange={(v) => onUpdateProfile({ specialCategoryData: v })}
                  />
                </>
              )}

              {currentStep === 6 && (
                <>
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '1. Juridische Jurisdictie & Hostingmodel van de AI-aanbieder',
                        '1. AI Provider Corporate Jurisdiction & Hosting Model'
                      )}
                    </div>
                    <div className="space-y-2">
                      <OptionCard
                        selected={profile.cloudJurisdiction === 'us_hq_us_servers'}
                        title={L(
                          'Amerikaanse LLM-API op VS-servers (bijv. Anthropic Direct API, OpenAI)',
                          'US-Headquartered LLM API on US Servers (e.g., Anthropic Direct API, OpenAI)'
                        )}
                        description={L(
                          'Inferentie draait op VS-infrastructuur. Directe AVG Hoofdstuk V-doorgifte + US CLOUD Act & FISA 702 (Anthropic staat NIET op de DPF-lijst).',
                          'Inference executes on US infrastructure. Direct GDPR Chapter V transfer + US CLOUD Act & FISA 702 reach (Anthropic is NOT on the DPF List).'
                        )}
                        tag={L('Hfdst. V + CLOUD Act', 'Ch. V + CLOUD Act')}
                        tagTone="red"
                        onClick={() =>
                          onUpdateProfile({ cloudJurisdiction: 'us_hq_us_servers' })
                        }
                      />
                      <OptionCard
                        selected={profile.cloudJurisdiction === 'us_hq_eu_residency'}
                        title={L(
                          'Amerikaanse Hyperscaler met EU Data Residency (AWS/Azure/GCP EU)',
                          'US-Headquartered Hyperscaler with EU Data Residency (AWS/Azure/GCP EU)'
                        )}
                        description={L(
                          'Servers staan in Frankfurt/Amsterdam/Dublin, MAAR Amerikaans moederbedrijf houdt CLOUD Act & FISA 702-blootstelling in stand (Residency ≠ Soevereiniteit).',
                          'Servers sit in Frankfurt/Amsterdam/Dublin, BUT US parent corporate control keeps CLOUD Act & FISA 702 exposure alive (Residency ≠ Sovereignty).'
                        )}
                        tag={L('Resterende CLOUD Act', 'Residual CLOUD Act')}
                        tagTone="amber"
                        onClick={() =>
                          onUpdateProfile({ cloudJurisdiction: 'us_hq_eu_residency' })
                        }
                      />
                      <OptionCard
                        selected={profile.cloudJurisdiction === 'eu_sovereign_provider'}
                        title={L(
                          'EU-Soevereine AI-aanbieder (EU-entiteit, EU-servers, Geen VS-moeder/Subverwerkers)',
                          'EU-Sovereign AI Provider (EU-Incorporated, EU Servers, Zero US Parent/Sub-Processors)'
                        )}
                        description={L(
                          'Volledige EER-zeggenschap en infrastructuur—doorbreekt US CLOUD Act / FISA 702 en vermijdt Hoofdstuk V-doorgifte.',
                          'Pure EEA corporate and infrastructure sovereignty—severs US CLOUD Act / FISA 702 reach and avoids Chapter V transfers.'
                        )}
                        tag={L('Soeverein EU', 'Sovereign EU')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({
                            cloudJurisdiction: 'eu_sovereign_provider',
                            transferMechanism: 'none',
                          })
                        }
                      />
                      <OptionCard
                        selected={profile.cloudJurisdiction === 'on_premise_local_eu'}
                        title={L(
                          'On-Premise / Zelf Gehost Lokaal Open-Weight Model in de EER',
                          'On-Premise / Self-Hosted Local Open-Weight Model in EEA'
                        )}
                        description={L(
                          'Data verlaat je eigen EER-omgeving nooit. Nul Hoofdstuk V-doorgifte en nul blootstelling aan VS-toezichtswetgeving.',
                          'Data never leaves your controlled EEA environment. Zero Chapter V transfers and zero US surveillance exposure.'
                        )}
                        tag={L('Maximale Soevereiniteit', 'Max Sovereignty')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({
                            cloudJurisdiction: 'on_premise_local_eu',
                            transferMechanism: 'none',
                          })
                        }
                      />
                    </div>
                  </div>

                  {(profile.cloudJurisdiction === 'us_hq_us_servers' ||
                    profile.cloudJurisdiction === 'us_hq_eu_residency') && (
                    <div className="space-y-4 rounded-xl border border-rose-200 bg-rose-50/40 p-4">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wider text-rose-900">
                          {L(
                            '2. AVG Hoofdstuk V-doorgiftemechanisme (Art. 44–46)',
                            '2. GDPR Chapter V Transfer Mechanism (Arts. 44–46)'
                          )}
                        </div>
                        <select
                          value={profile.transferMechanism}
                          onChange={(e) =>
                            onUpdateProfile({
                              transferMechanism: e.target.value as WorkflowProfile['transferMechanism'],
                            })
                          }
                          className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-sm font-medium text-[#141923] focus:border-rose-600 focus:outline-none"
                        >
                          <option value="sccs_plus_tia">
                            {L(
                              '2021 SCC’s + Gedocumenteerde 6-stappen TIA (EDPB 01/2020)',
                              '2021 SCCs + Documented 6-Step TIA (EDPB 01/2020)'
                            )}
                          </option>
                          <option value="dpf_plus_fallback_sccs">
                            {L(
                              'Actieve EU-VS DPF-certificering + Terugval-SCC’s (Let op: Anthropic NIET DPF!)',
                              'Active EU-US DPF Certification + Fallback SCCs (Note: Anthropic NOT DPF!)'
                            )}
                          </option>
                          <option value="sccs_without_tia">
                            {L(
                              'SCC’s Getekend ZONDER TIA (Ongeldig per Belgische GBA okt 2026!)',
                              'SCCs Signed WITHOUT a TIA (Invalid per Belgian DPA Oct 2026!)'
                            )}
                          </option>
                          <option value="none">
                            {L(
                              'Geen Hoofdstuk V-doorgiftewaarborg Gedocumenteerd',
                              'No Chapter V Transfer Safeguard Documented'
                            )}
                          </option>
                        </select>
                      </div>

                      <ToggleRow
                        checked={profile.hasZdrAgreement}
                        title={L(
                          'Zakelijke Zero Data Retention (ZDR)-overeenkomst Actief',
                          'Organizational Zero Data Retention (ZDR) Agreement Active'
                        )}
                        citation={L('AVG Art. 5(1)(e)', 'GDPR Art. 5(1)(e)')}
                        description={L(
                          'Voorkomt dat geschikte API-invoer/uitvoer na de respons blijvend wordt opgeslagen (creëert GEEN EU-residency en heft Hoofdstuk V niet op).',
                          'Prevents eligible API inputs/outputs from persisting at rest after response (does NOT create EU residency or stop Chapter V transfers).'
                        )}
                        onChange={(v) => onUpdateProfile({ hasZdrAgreement: v })}
                      />

                      {profile.hasZdrAgreement && (
                        <ToggleRow
                          checked={profile.usesZdrExcludedFeatures}
                          danger
                          title={L(
                            'Gebruikt Uitgesloten ZDR-functies (Files API, Batches, Playground, Covered Models)',
                            'Uses ZDR-Excluded Features (Files API, Batches, Playground, Covered Models)'
                          )}
                          citation={L('ZDR-uitsluitingen', 'ZDR Exclusions')}
                          description={L(
                            'Message Batches (29d), Files API, Console/Playground, Managed Agents en Covered Models (30d) omzeilen ZDR-bescherming.',
                            'Message Batches (29d), Files API, Console/Playground, Managed Agents, and Covered Models (30d) bypass ZDR protections.'
                          )}
                          onChange={(v) =>
                            onUpdateProfile({ usesZdrExcludedFeatures: v })
                          }
                        />
                      )}
                    </div>
                  )}
                </>
              )}

              {currentStep === 7 && (
                <>
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                      {L(
                        '1. Hoe Wordt Externe Vacature- / Webcontent Verzameld?',
                        '1. How Is External Listing / Web Content Sourced?'
                      )}
                    </div>
                    <div className="space-y-2">
                      <OptionCard
                        selected={
                          profile.scrapingSourceMode === 'user_or_licensed_api'
                        }
                        title={L(
                          'Directe Gebruikersinvoer of Gelicentieerde Officiële API’s / Partnerfeeds',
                          'Direct User Input or Licensed Official APIs / Partner Feeds'
                        )}
                        description={L(
                          'Alle vacatures, opdrachten of documenten komen direct van gebruikers of geautoriseerde API-koppelingen—geen geautomatiseerde webscraping.',
                          'All job/assignment or document inputs come directly from users or authorized API integrations—zero automated web scraping.'
                        )}
                        tag={L('Schoon IE & Geen Art. 14', 'Clean IP & Zero Art. 14')}
                        tagTone="emerald"
                        onClick={() =>
                          onUpdateProfile({
                            scrapingSourceMode: 'user_or_licensed_api',
                            retainsScrapedContactPii: false,
                          })
                        }
                      />
                      <OptionCard
                        selected={
                          profile.scrapingSourceMode === 'public_web_scraping'
                        }
                        title={L(
                          'Geautomatiseerd Webscrapen van Openbare Portalen / Vacaturesites',
                          'Automated Web Scraping of Publicly Accessible Portals / Job Boards'
                        )}
                        description={L(
                          'Crawlt openbaar toegankelijke pagina’s. Onderworpen aan Databankenrichtlijn (CV-Online Latvia), DSM Art. 4(3) TDM-voorbehouden en AVG Art. 14 bij bewaarde PII.',
                          'Crawls publicly reachable pages. Subject to EU Database Directive (CV-Online Latvia), DSM Art. 4(3) TDM opt-outs, and GDPR Art. 14 if PII is kept.'
                        )}
                        tag={L('Databank + TDM + AVG', 'Database + TDM + GDPR')}
                        tagTone="amber"
                        onClick={() =>
                          onUpdateProfile({
                            scrapingSourceMode: 'public_web_scraping',
                          })
                        }
                      />
                      <OptionCard
                        selected={
                          profile.scrapingSourceMode === 'gated_portal_scraping'
                        }
                        title={L(
                          'Scrapen Achter Inlogmuur, Betaalmuur of Afgeschermde Portalen',
                          'Scraping Behind Login, Paywall, or Gated Portals'
                        )}
                        description={L(
                          'Extraheert data achter een login zonder licentie—triggert contractuele verboden (Ryanair t. PR Aviation, C-30/14) en verliest rechtmatige toegang onder DSM Art. 4.',
                          'Extracts data from authenticated or Terms-restricted portals without license—triggers Ryanair v. PR Aviation (C-30/14) contractual bans and loses DSM Art. 4 lawful access.'
                        )}
                        tag={L('Hoog Contract-/IE-risico', 'High Contract / IP Risk')}
                        tagTone="red"
                        onClick={() =>
                          onUpdateProfile({
                            scrapingSourceMode: 'gated_portal_scraping',
                          })
                        }
                      />
                    </div>
                  </div>

                  {profile.scrapingSourceMode !== 'user_or_licensed_api' && (
                    <div className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/40 p-4">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wider text-violet-900">
                          {L(
                            '2. Extractiediepte & Doorverwijzing (CV-Online vs. Innoweb)',
                            '2. Extraction Depth & User Redirection (CV-Online vs. Innoweb)'
                          )}
                        </div>
                        <OptionCard
                          selected={
                            profile.scrapingBehavior === 'raw_facts_deep_link'
                          }
                          title={L(
                            'Alleen Ruwe Feitelijke Parameters + Dieplink Terug naar Bron',
                            'Extract Raw Factual Parameters Only + Deep-Link Back to Source'
                          )}
                          description={L(
                            'Indexeert gestructureerde metadata en stuurt gebruikers door naar de oorspronkelijke vacature—beperkt investeringsschade onder CV-Online Latvia (C-762/19).',
                            'Indexes structured metadata and redirects users to the original listing—minimizing adverse investment harm under CV-Online Latvia (C-762/19).'
                          )}
                          tag="CV-Online Safe Harbor"
                          tagTone="emerald"
                          onClick={() =>
                            onUpdateProfile({
                              scrapingBehavior: 'raw_facts_deep_link',
                            })
                          }
                        />
                        <OptionCard
                          selected={
                            profile.scrapingBehavior === 'full_listing_replication'
                          }
                          title={L(
                            'Volledige Vacatures Kopiëren / Verkeer naar Bronsite Omzeilen',
                            'Replicate Full Listings / Bypass Target Website Traffic'
                          )}
                          description={L(
                            'Toont complete gescrapete teksten op je eigen UI zonder doorverwijzing—hoog risico op sui generis databankeninbreuk onder Innoweb t. Wegener (C-202/12).',
                            'Displays complete scraped listings in your own UI without sending traffic back—high sui generis infringement risk under Innoweb v. Wegener (C-202/12).'
                          )}
                          tag={L('Innoweb Inbreukrisico', 'Innoweb Infringement Risk')}
                          tagTone="red"
                          onClick={() =>
                            onUpdateProfile({
                              scrapingBehavior: 'full_listing_replication',
                            })
                          }
                        />
                      </div>

                      <ToggleRow
                        checked={profile.honorsMachineReadableTdmOptOut}
                        title={L(
                          'Crawler Respecteert Automatisch Machineleesbare TDM-voorbehouden',
                          'Crawler Automatically Honors Machine-Readable TDM Opt-Outs'
                        )}
                        citation="DSM Art. 4(3) · ReData & LAION"
                        description={L(
                          'Controleert robots.txt, HTTP-headers en TDMRep-signalen vóór elke crawl. Negeren van robots.txt doet je wettelijke Art. 4 TDM-verweer vervallen.',
                          'Checks robots.txt, HTTP headers, and TDMRep signals before crawling. Ignoring robots.txt strips your Art. 4 commercial TDM copyright defense.'
                        )}
                        onChange={(v) =>
                          onUpdateProfile({ honorsMachineReadableTdmOptOut: v })
                        }
                      />

                      <ToggleRow
                        checked={profile.retainsScrapedContactPii}
                        danger
                        title={L(
                          'Bewaart Gescrapete Contactgegevens (Namen, E-mails, Telefoonnummers Recruiters)',
                          'Retains Scraped Personal Contact Data (Recruiter Names, Emails, Phones)'
                        )}
                        citation={L('AVG Art. 6(1)(f) & Art. 14', 'GDPR Art. 6(1)(f) & Art. 14')}
                        description={L(
                          'Recruitergegevens uit vacatures opslaan triggert een verplichte LIA en individuele Art. 14-meldingen binnen 30 dagen (AP / EDPB 03/2026). Strip bij inname om dit te vermijden!',
                          'Keeping recruiter contact info from scraped listings triggers a mandatory LIA and individual Art. 14 notices within 30 days (Dutch AP / EDPB 03/2026). Strip at ingestion to avoid!'
                        )}
                        onChange={(v) =>
                          onUpdateProfile({ retainsScrapedContactPii: v })
                        }
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Step Footer Navigation */}
            <div className="mt-8 flex items-center justify-between border-t border-[#ECE9E0] pt-5">
              <button
                type="button"
                disabled={currentStep === 1}
                onClick={() => handleStepSelect(Math.max(1, currentStep - 1))}
                className="inline-flex items-center gap-2 rounded-xl border border-[#DDD9CE] bg-white px-4 py-2.5 text-sm font-semibold text-[#141923] transition hover:bg-[#F5F3EE] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowLeft className="h-4 w-4" />
                {copy.prev}
              </button>

              {currentStep < steps.length ? (
                <button
                  type="button"
                  onClick={() =>
                    handleStepSelect(Math.min(steps.length, currentStep + 1))
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#141923] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#242C3D]"
                >
                  {copy.nextPrefix} {steps[currentStep].shortTitle}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onFinishToOverview}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Sparkles className="h-4 w-4" />
                  {copy.finishCta}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Contextual Definitions That Matter */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-[#E5E2DA] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ECE9E0]">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#141923]">
                    {copy.defsTitle}
                  </h3>
                  <p className="text-[11px] text-[#5A6475]">
                    {copy.defsSubtitle(stepMeta.id)}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#F4F2EC] px-2 py-0.5 text-[11px] font-semibold text-[#5A6475]">
                {copy.termsCount(stepMeta.definitions.length)}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {stepMeta.definitions.map((def) => {
                const isOpen = expandedDefId === def.id;
                const pillar = PILLAR_META[def.pillar];
                return (
                  <div
                    key={def.id}
                    className={`rounded-xl border transition-all ${
                      isOpen
                        ? 'border-indigo-200 bg-[#FAF9F7]'
                        : 'border-[#ECE9E0] bg-white hover:border-[#D6D2C7]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedDefId(isOpen ? null : def.id)}
                      className="flex w-full items-start justify-between gap-2 p-3.5 text-left"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${pillar.dot}`}
                          />
                          <span className="text-xs font-bold text-[#141923]">
                            {def.term}
                          </span>
                        </div>
                        <div className="font-mono-code text-[11px] text-[#5A6475] pl-4">
                          {def.citation}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-[#5A6475] mt-0.5" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-[#5A6475] mt-0.5" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-0.5 space-y-2.5 border-t border-[#ECE9E0]/70">
                        <p className="text-xs leading-relaxed text-[#2C3444] pt-2">
                          {def.summary}
                        </p>
                        <div className="rounded-lg bg-white border border-[#E7E4DC] p-2.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 mb-0.5">
                            {copy.practicalExample}
                          </div>
                          <p className="text-xs leading-relaxed text-[#465062]">
                            {def.example}
                          </p>
                        </div>
                        {def.watchOutTrap && (
                          <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 flex items-start gap-2">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700 mt-0.5" />
                            <p className="text-[11px] leading-relaxed text-amber-950">
                              <strong className="font-semibold">
                                {copy.watchOut}{' '}
                              </strong>
                              {def.watchOutTrap}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Live Classification Dock at Bottom */}
      <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-6xl -translate-x-1/2 rounded-2xl border border-[#2A3142] bg-[#141923]/95 px-4 py-3 text-white shadow-xl backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-indigo-400" />
              <span className="text-xs font-medium text-slate-300">
                {copy.liveAuditStatus}
              </span>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${RISK_TIER_STYLE[auditResult.aiActRiskTier]}`}
            >
              {formatRiskTierLabel(auditResult.aiActRiskTier, locale)}
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
              {copy.rolePrefix} {formatRoleLabel(auditResult.effectiveRole, locale)}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400">
                {copy.burdenLabel}
              </span>
              <div className="h-2 w-20 overflow-hidden rounded-full bg-white/15">
                <div
                  className={`h-full transition-all duration-300 ${
                    auditResult.burdenScore >= 65
                      ? 'bg-red-500'
                      : auditResult.burdenScore >= 35
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                  }`}
                  style={{ width: `${auditResult.burdenScore}%` }}
                />
              </div>
              <span className="font-mono-code text-xs font-bold">
                {auditResult.burdenScore}/100
              </span>
            </div>

            <span className="text-xs font-semibold text-slate-200">
              {copy.rulesActive(auditResult.triggeredCount)}
            </span>

            <button
              type="button"
              onClick={onFinishToOverview}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 transition"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {copy.dockCta}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
