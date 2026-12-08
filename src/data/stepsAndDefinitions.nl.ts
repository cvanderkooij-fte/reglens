import { StepMeta } from '../types/audit';

export const AUDIT_STEPS_NL: StepMeta[] = [
  {
    id: 1,
    slug: 'scope',
    shortTitle: 'Reikwijdte & Systeem',
    title: 'Reikwijdte, Jurisdictie & AI-systeemkwalificatie',
    subtitle: 'Bepaal of je workflow onder de EU AI-verordening (Art. 2) en de AVG (Art. 3) valt, en of het juridisch kwalificeert als een AI-systeem.',
    pillars: ['ai-act', 'gdpr'],
    whyThisStepMatters:
      'Noch de EU AI-verordening noch de AVG kent een vrijstelling voor startups of kleine bedrijven. Zelfs niet-EU-partijen vallen eronder zodra de output van het AI-systeem in de EU wordt gebruikt (Art. 2 lid 1 sub c), terwijl puur deterministische regelgebaseerde software of zuiver persoonlijk niet-beroepsmatig gebruik buiten de AI-verordening blijft.',
    definitions: [
      {
        id: 'ai-system',
        term: 'AI-systeem vs. Traditionele Software',
        citation: 'AI-verordening Art. 3(1) & Overweging 12',
        pillar: 'ai-act',
        summary:
          'Een op machines gebaseerd systeem dat is ontworpen om met verschillende niveaus van autonomie te werken, aanpassingsvermogen kan vertonen en uit ontvangen invoer afleidt (inference) hoe outputs (voorspellingen, inhoud, aanbevelingen of beslissingen) worden gegenereerd die fysieke of virtuele omgevingen kunnen beïnvloeden.',
        example:
          'Een LLM dat cv’s matcht met opdrachten of een scoringsmodel doet inferentie (AI-systeem). Een SQL-query die filtert op "ervaring >= 5 jaar EN stad == Amsterdam" voert vaste, door mensen geschreven regels uit (traditionele software).',
        watchOutTrap:
          'Eenvoudige trefwoord- of booleaanse filters vallen buiten de AI-verordening, maar zodra je een LLM-ranking of semantische matching toevoegt, valt de workflow direct onder Art. 3(1).',
      },
      {
        id: 'ai-agent',
        term: 'AI-agent',
        citation: 'EC AI Act Service Desk & Bijlage XIV (Digital Omnibus)',
        pillar: 'ai-act',
        summary:
          'Artikel 3 definieert "AI-agent" niet afzonderlijk. De Europese Commissie bevestigt dat agentische systemen voldoen aan de definitie van een AI-systeem in Art. 3(1) (meestal door een GPAI-model met tools te orkestreren) en worden gereguleerd op basis van hun beoogde doel.',
        example:
          'Een autonome wervingsagent die Claude/GPT aanroept met zoek- en e-mailtools wordt gereguleerd als een hoog-risico AI-systeem onder Bijlage III, punt 4(a).',
      },
      {
        id: 'extraterritorial-output',
        term: 'Extraterritoriale Output-koppeling',
        citation: 'AI-verordening Art. 2(1)(c) & Overweging 22',
        pillar: 'ai-act',
        summary:
          'De AI-verordening is van toepassing op aanbieders en gebruiksverantwoordelijken buiten de EU zodra de door het AI-systeem geproduceerde output is bestemd om in de Unie te worden gebruikt.',
        example:
          'Een Amerikaanse bemiddelaar die op Amerikaanse servers een AI-screeningsmodel draait en de shortlist naar een EU-opdrachtgever stuurt, valt volledig onder de AI-verordening.',
        watchOutTrap:
          '"Wij hebben geen EU-entiteit" is geen verweer onder Art. 2(1)(a) of (c); niet-EU-aanbieders van hoog-risicosystemen moeten bovendien een gemachtigde in de EU aanwijzen (Art. 22).',
      },
      {
        id: 'personal-non-prof',
        term: 'Vrijstelling Persoonlijk Niet-Beroepsmatig Gebruik',
        citation: 'AI-verordening Art. 2(10)',
        pillar: 'ai-act',
        summary:
          'Natuurlijke personen die een AI-systeem uitsluitend gebruiken in het kader van een zuiver persoonlijke, niet-beroepsmatige activiteit zijn vrijgesteld van verplichtingen voor gebruiksverantwoordelijken.',
        example:
          'Een werkzoekende die privé AI gebruikt om het eigen cv te verbeteren is vrijgesteld; een zzp’er of recruiter die AI voor klanten inzet is dat NIET.',
      },
      {
        id: 'small-mid-cap',
        term: 'Boeteverlichting Mkb & Kleine Midcaps',
        citation: 'AI-verordening Art. 99(6) & 99(6 bis) (Verord. (EU) 2026/1744)',
        pillar: 'ai-act',
        summary:
          'Voor het mkb en startups geldt bij boetes het LAAGSTE bedrag (vast bedrag of omzetpercentage). De Digital Omnibus van juli 2026 breidde deze verlichting uit naar kleine midcapondernemingen (<750 medewerkers en ≤€150M omzet of ≤€129M balanstotaal) voor schaal 2 en 3.',
        example:
          'Een mkb-bedrijf met €10M omzet riskeert bij een schaal 2-overtreding (3% / €15M) maximaal €300.000 in plaats van €15M.',
      },
    ],
  },
  {
    id: 2,
    slug: 'prohibited',
    shortTitle: 'Verboden AI',
    title: 'Screening Verboden AI-praktijken (Rode Lijnen)',
    subtitle: 'Controleer of een functie een absoluut verbod uit Artikel 5 van de EU AI-verordening raakt. Hiervoor bestaat geen conformiteitsroute en de verboden gelden nu al.',
    pillars: ['ai-act'],
    whyThisStepMatters:
      'De verboden uit Artikel 5 zijn sinds 2 februari 2025 van kracht (plus twee Digital Omnibus-toevoegingen sinds 2 december 2026). Overtredingen dragen de zwaarste boetes—tot €35M of 7% van de wereldwijde jaaromzet—en kunnen niet met documentatie worden opgelost.',
    definitions: [
      {
        id: 'emotion-workplace',
        term: 'Verbod op Emotieherkenning op Werkplek & in Onderwijs',
        citation: 'AI-verordening Art. 5(1)(f) & Commissierichtsnoeren',
        pillar: 'ai-act',
        summary:
          'Verbiedt AI-systemen om emoties of intenties van natuurlijke personen af te leiden op de werkplek en in onderwijsinstellingen, behalve strikt om medische of veiligheidsredenen.',
        example:
          'Het analyseren van gezichtsuitdrukkingen, stemtoon of houding in een video-sollicitatie om "enthousiasme", "stress" of "cultuurfit" te scoren is strikt verboden.',
        watchOutTrap:
          'De richtsnoeren van de Europese Commissie trekken "werkplek" expliciet door naar sollicitanten tijdens werving en selectie—niet alleen bestaande werknemers.',
      },
      {
        id: 'manipulative-ai',
        term: 'Subliminale Manipulatie & Uitbuiting van Kwetsbaarheden',
        citation: 'AI-verordening Art. 5(1)(a)–(b)',
        pillar: 'ai-act',
        summary:
          'Verbiedt AI met subliminale, doelbewust manipulatieve of misleidende technieken—of het uitbuiten van kwetsbaarheden (leeftijd, handicap, sociaaleconomische situatie)—om gedrag wezenlijk te verstoren met aanzienlijke schade tot gevolg.',
        example:
          'Gespreksagents die financieel kwetsbare werkzoekenden onder druk zetten om ongunstige contractvoorwaarden te accepteren.',
      },
      {
        id: 'omnibus-bans',
        term: 'Digital Omnibus-verboden (december 2026)',
        citation: 'AI-verordening Art. 5(1)(ba)–(bb) (Verord. (EU) 2026/1744)',
        pillar: 'ai-act',
        summary:
          'Per 2 december 2026 voegde de Digital Omnibus expliciete verboden toe voor AI-systemen bestemd (of voorzienbaar bruikbaar zonder afdoende waarborgen) om niet-consensueel intiem beeldmateriaal ("nudifiers") of AI-CSAM te genereren.',
        example:
          'Ongefilterde beeld- of videogeneratiepijplijnen zonder harde technische blokkades tegen niet-consensuele synthetische beelden.',
      },
    ],
  },
  {
    id: 3,
    slug: 'risk-tier',
    shortTitle: 'Domein & Risico',
    title: 'Domein, Hoog-Risicokwalificatie & Art. 6(3)-uitzonderingen',
    subtitle: 'Classificeer je workflow op basis van de 8 hoog-risicodomeinen uit Bijlage III, toets de Profilerings-override en Art. 6(3), en check Art. 50-transparantie.',
    pillars: ['ai-act', 'gdpr'],
    whyThisStepMatters:
      'De kwalificatie als Hoog-Risico AI-systeem is het centrale scharnierpunt van het hele stelsel: het bepaalt of volledige conformiteitsbeoordelingen gelden, activeert de Art. 25 Aanbiedersvalkuil bij GPAI-API’s, triggert gebruiksverantwoordelijke-plichten (Art. 26) en werkt door naar FRIA (Art. 27) en AVG DPIA (Art. 35).',
    definitions: [
      {
        id: 'annex-iii-4',
        term: 'Bijlage III Punt 4: Werkgelegenheid & Toegang tot Zelfstandige Arbeid',
        citation: 'AI-verordening Art. 6(2) & Bijlage III, Punt 4(a)–(b)',
        pillar: 'ai-act',
        summary:
          'Classificeert als Hoog-Risico elke AI voor werving en selectie (gerichte vacatures, analyseren/filteren van sollicitaties, beoordelen van kandidaten) of personeelsbeheer (promotie, ontslag, taaktoewijzing, prestatiemonitoring).',
        example:
          'Een bemiddelingsplatform dat cv’s van zzp-consultants matcht met opdrachten valt hieronder, omdat "toegang tot zelfstandige arbeid" uitdrukkelijk freelancers en zelfstandigen omvat.',
        watchOutTrap:
          'Dat een mens de uiteindelijke beslissing neemt, heft de Bijlage III hoog-risicostatus NIET op (functionele toets in de ontwerp-richtsnoeren van mei 2026).',
      },
      {
        id: 'candidate-vs-employer',
        term: 'Kandidaatzijde vs. Werkgevers-/Platformzijde',
        citation: 'Ontwerp-richtsnoeren Europese Commissie (mei 2026)',
        pillar: 'ai-act',
        summary:
          'Een vacature-aanbevelingstool of cv-hulp die privé door de kandidaat zelf wordt bestuurd is GEEN hoog-risicosysteem. Een systeem aan werkgevers- of platformzijde dat cv’s inneemt, geschiktheidsscores berekent en opdrachten/kandidaten rangschikt is WEL hoog-risico onder Bijlage III 4(a).',
        example:
          'Optimalisatiehefboom: door het systeem om te bouwen van een recruiter-scoringsengine naar een zelfbedieningsassistent voor de kandidaat, valt het buiten Bijlage III Hoog-Risico.',
      },
      {
        id: 'profiling-override',
        term: 'Profilering & de Art. 6(3) Override-regel',
        citation: 'AI-verordening Art. 6(3) laatste alinea, Art. 3(52) & AVG Art. 4(4)',
        pillar: 'gdpr',
        summary:
          'Profilering is elke geautomatiseerde verwerking van persoonsgegevens om persoonlijke aspecten te evalueren of voorspellen (werkprestaties, vaardigheden, economische situatie, betrouwbaarheid, gedrag). Onder Art. 6(3) is een Bijlage III-systeem ALTIJD hoog-risico zodra het natuurlijke personen profileert—zonder afwegingsruimte.',
        example:
          'Een "87% matchscore" berekenen voor een consultant-cv tegen een opdracht evalueert individuele vaardigheden en voorspelt geschiktheid: dat is profilering en sluit de Art. 6(3)-uitzondering permanent af.',
        watchOutTrap:
          'Zelfs als een taak "voorbereidend" voelt, telt elke geautomatiseerde score, ranking of geschiktheidsbeoordeling van individuen als profilering en vervalt Art. 6(3).',
      },
      {
        id: 'art-6-3-derogation',
        term: 'Artikel 6(3) Beperkte Uitzondering',
        citation: 'AI-verordening Art. 6(3), Art. 6(4) & Art. 49(2)',
        pillar: 'ai-act',
        summary:
          'Een Bijlage III-systeem (zonder profilering) ontsnapt aan Hoog-Risico als het geen significant risico vormt en uitsluitend: (a) een beperkte procedurele taak uitvoert, (b) het resultaat van een eerder voltooide menselijke activiteit verbetert, (c) besluitvormingspatronen of afwijkingen daarvan opspoort zonder behoorlijke menselijke toetsing te vervangen, of (d) een voorbereidende taak uitvoert.',
        example:
          'CV-pdf’s parsen naar doorzoekbare velden zonder rangschikking, sollicitatiebrieven vertalen, of een vacaturetekst opstellen op basis van door mensen aangeleverde criteria.',
        watchOutTrap:
          'Een beroep op Art. 6(3) betekent GEEN nulverplichtingen: aanbieders moeten hun onderbouwing vooraf vastleggen (Art. 6(4)) en het systeem toch registreren in de EU-databank (Art. 49(2)).',
      },
      {
        id: 'art-27-fria',
        term: 'Beoordeling van de gevolgen voor de grondrechten (FRIA)',
        citation: 'AI-verordening Art. 27 (Ontwerpsjabloon nov 2026)',
        pillar: 'ai-act',
        summary:
          'Verplicht vóór eerste ingebruikname van een hoog-risicosysteem UITSLUITEND voor: (1) publiekrechtelijke organen, (2) particuliere entiteiten die openbare diensten verlenen, en (3) gebruiksverantwoordelijken van kredietwaardigheids- (Punt 5(b)) of levens- en ziektekostenverzekeringssystemen (Punt 5(c)).',
        example:
          'Een regulier commercieel wervingsbureau heeft geen verplichte Art. 27 FRIA (wel een AVG Art. 35 DPIA), terwijl een publieke uitvoeringsorganisatie of bank die wél heeft. De Digital Omnibus staat kruisverwijzing naar een AVG DPIA toe.',
      },
      {
        id: 'art-50-transparency',
        term: 'Artikel 50 Transparantie & Digital Omnibus-deadlines',
        citation: 'AI-verordening Art. 50 & Art. 113 (Verord. (EU) 2026/1744)',
        pillar: 'ai-act',
        summary:
          'De transparantieplichten uit Art. 50 (gebruikers melden dat zij met AI communiceren, synthetische media markeren) gelden al sinds 2 augustus 2026. De Digital Omnibus schoof Bijlage III Hoog-Risico op naar 2 december 2027 (en Bijlage I-producten naar 2 augustus 2028).',
        example:
          'Een chatbot voor kandidaten moet vandaag al melden dat het om AI gaat, ook al gaat Bijlage III pas in december 2027 in.',
      },
    ],
  },
  {
    id: 4,
    slug: 'value-chain',
    shortTitle: 'Rol & Waardeketen',
    title: 'Rol in de AI-waardeketen & Artikel 25-herkwalificatie',
    subtitle: 'Bepaal of je Gebruiksverantwoordelijke (Deployer) blijft of via Artikel 25 wordt geherkwalificeerd tot Hoog-Risico Aanbieder (of GPAI-modelaanbieder).',
    pillars: ['ai-act'],
    whyThisStepMatters:
      'De grootste verrassing voor bouwteams is Artikel 25(1)(c): het inpakken van een algemene LLM-API (zoals Claude of OpenAI) met prompts, RAG of agent-tools voor een Bijlage III-doel maakt JOU wettelijk de Hoog-Risico Aanbieder—met alle plichten uit Artikelen 8–17, conformiteitsbeoordeling en CE-markering.',
    definitions: [
      {
        id: 'provider-vs-deployer',
        term: 'Aanbieder (Provider) vs. Gebruiksverantwoordelijke (Deployer)',
        citation: 'AI-verordening Art. 3(3) & Art. 3(4)',
        pillar: 'ai-act',
        summary:
          'Een Aanbieder ontwikkelt (of laat ontwikkelen) een AI-systeem en brengt dit onder eigen naam/merk in de handel of in gebruik. Een Gebruiksverantwoordelijke gebruikt een AI-systeem onder eigen gezag binnen een beroepsactiviteit.',
        example:
          'Een kant-en-klaar CE-gemarkeerd HR-systeem inkopen en volgens gebruiksaanwijzing inzetten maakt je Gebruiksverantwoordelijke (Art. 26). Zelf een AI-cv-ranker bouwen maakt je Aanbieder (Art. 8–17 + Art. 26 bij eigen gebruik).',
      },
      {
        id: 'art-25-trap',
        term: 'De Artikel 25(1)(c) "Aanbiedersvalkuil"',
        citation: 'AI-verordening Art. 25(1)(a)–(c) & Art. 3(68)',
        pillar: 'ai-act',
        summary:
          'Elke gebruiksverantwoordelijke, integrator of derde wordt automatisch aangemerkt als Aanbieder van een hoog-risicosysteem bij: (a) white-labeling/eigen merk op een hoog-risicosysteem, (b) ingrijpende wijziging ervan, OF (c) wijzigen van het beoogde doel van een niet-hoog-risico- of GPAI-systeem zodat het hoog-risico wordt.',
        example:
          'Anthropic bracht Claude niet op de markt als vacaturematcher. Zodra je een pijplijn bouwt die Claude via API instrueert om cv’s te scoren, geef je het geheel een nieuw hoog-risico beoogd doel en word je stroomafwaartse Hoog-Risico Aanbieder.',
        watchOutTrap:
          'Zelfs cv’s in een algemene chatbot plakken om sollicitanten te rangschikken kan Art. 25(1)(c) triggeren. De modelleverancier is geen juridisch schild (wel verplicht Art. 25(4) hen om technische documentatie aan te leveren).',
      },
      {
        id: 'fine-tuning-threshold',
        term: 'Fine-Tuning: Systeemniveau vs. 1/3 Rekenkracht-regel',
        citation: 'AI-verordening Art. 3(23), Art. 25(1)(b) & Commissie GPAI Q&A',
        pillar: 'ai-act',
        summary:
          'Een hoog-risicosysteem fine-tunen op eigen wervingsdata kan een "ingrijpende wijziging" vormen (Hoog-Risico Aanbieder). Op GPAI-modelniveau word je pas GPAI-modelaanbieder (Art. 53) als de aanpassing meer dan 1/3 van de oorspronkelijke trainingsrekenkracht (FLOPs) vergt.',
        example:
          'Standaard LoRA-fine-tuning blijft ruim onder de 1/3-grens (geen Art. 53 GPAI-modelplichten), maar op een HR-systeem triggert het wél Art. 25(1)(b).',
      },
      {
        id: 'open-source-limits',
        term: 'Grenzen aan de Open-Source Vrijstelling',
        citation: 'AI-verordening Art. 2(12) & Art. 53(2)',
        pillar: 'ai-act',
        summary:
          'Vrije en opensource AI-systemen zijn vrijgesteld TENZIJ ze Hoog-Risico, Verboden (Art. 5) of onderworpen aan Art. 50-transparantie zijn. Opensource GPAI-modellen krijgen gedeeltelijke verlichting onder Art. 53(2) (zonder systeemrisico >10²⁵ FLOPs), maar moeten wél een auteursrechtenbeleid en trainingssamenvatting bijhouden.',
        example:
          'Zelf een open-weight model (zoals Mistral/Llama) hosten vrijwaart je NIET van Hoog-Risico Aanbiedersplichten als je het inzet voor cv-screening.',
      },
    ],
  },
  {
    id: 5,
    slug: 'gdpr-human',
    shortTitle: 'AVG & Toezicht',
    title: 'Persoonsgegevens, AVG & Menselijke Besluitvorming',
    subtitle: 'Toets AVG-triggers: identificeerbaarheid, bijzondere gegevens, verwerkersovereenkomst (DPA), Artikel 22 geautomatiseerde besluiten, CNIL-toezichtsnormen en DPIA.',
    pillars: ['gdpr', 'ai-act'],
    whyThisStepMatters:
      'In tegenstelling tot Bijlage III van de AI-verordening (december 2027) wordt de AVG VANDAAG AL actief gehandhaafd—en koos de EDPB AI-gestuurde kandidatenscreening als haar gecoördineerde handhavingsactie voor 2027 (na onder meer de €824,99M AP-boete aan Uber in augustus 2026).',
    definitions: [
      {
        id: 'pseudo-vs-anon',
        term: 'Persoonsgegevens vs. Pseudonimisering vs. Anonimisering',
        citation: 'AVG Art. 4(1), Overweging 26 & EDPB Aanb. 01/2020',
        pillar: 'gdpr',
        summary:
          'Elke prompt met een naam, cv, e-mailadres of herleidbaar detail bevat persoonsgegevens. Lokaal pseudonimiseren (sleutels uitsluitend in de EU) verlaagt het doorgifterisico maar BLIJFT een persoonsgegeven. Alleen onomkeerbare anonimisering (Overweging 26) valt buiten de AVG.',
        example:
          'Namen, e-mailadressen, werkgevers en unieke loopbaankenmerken lokaal strippen tot abstracte vaardigheidstokens voordat een LLM wordt aangeroepen, verlaagt AVG- en doorgiftedruk drastisch.',
      },
      {
        id: 'art-22-schufa',
        term: 'Uitsluitend Geautomatiseerde Besluitvorming & SCHUFA-arrest',
        citation: 'AVG Art. 22 & HvJ EU C-634/21 (SCHUFA)',
        pillar: 'gdpr',
        summary:
          'Verbiedt besluiten die uitsluitend zijn gebaseerd op geautomatiseerde verwerking (waaronder profilering) waaraan rechtsgevolgen zijn verbonden of die betrokkenen anderszins in aanmerkelijke mate treffen (zoals afwijzing van een sollicitant). Volgens SCHUFA is het berekenen van een score al een geautomatiseerd besluit wanneer een derde er sterk op leunt.',
        example:
          'Een AI-matcher die cv’s onder 70% automatisch afwijst—of waarvan recruiters de top-5 standaard overnemen zonder afgewezen profielen te bekijken—schendt Art. 22.',
      },
      {
        id: 'meaningful-human',
        term: 'Betekenisvolle Menselijke Tussenkomst (CNIL 3-stappentoets)',
        citation: 'CNIL Richtsnoeren AI in Recruitment & EDPB CEF 2027',
        pillar: 'gdpr',
        summary:
          'Om buiten AVG Art. 22 te blijven volstaat een formaliteit niet. De menselijke beoordelaar moet: (1) de granulaire onderliggende criteria/bewijzen inzien (niet slechts één totaalscore), (2) daadwerkelijke bevoegdheid én tijd hebben om het advies te verwerpen, en (3) de motivatie kunnen uitleggen (ook vereist door Dun & Bradstreet C-203/22 en AI-verordening Art. 86).',
        example:
          'Een recruiter exacte skill-overlaps, hiaten en ruwe cv-fragmenten tonen met expliciete override-bevoegdheid houdt de workflow buiten AVG Art. 22 (al blijft AI-verordening Hoog-Risico wel gelden!).',
        watchOutTrap:
          'Belangrijk onderscheid: betekenisvolle menselijke tussenkomst heft het AVG Art. 22-verbod op, maar heft NIET de Bijlage III hoog-risicokwalificatie onder de AI-verordening op (daar is het een verplichte Art. 14/26(2)-waarborg).',
      },
      {
        id: 'consumer-dpa-trap',
        term: 'Consumentenabonnement & Ontbrekende Verwerkersovereenkomst (DPA)',
        citation: 'AVG Art. 28',
        pillar: 'gdpr',
        summary:
          'Zakelijk AI-gebruik maakt je verwerkingsverantwoordelijke; de AI-leverancier moet als verwerker gebonden zijn aan een AVG Art. 28-verwerkersovereenkomst (DPA). Consumentenplannen (zoals Claude Free/Pro/Max of ChatGPT Plus) bieden geen DPA en leveren direct een Art. 28-inbreuk op.',
        example:
          'Stap over op zakelijke API-, Team- of Enterprise-plannen met getekende DPA, 48-uurs meldplicht datalekken, subverwerker-bezwaarrecht en contractuele uitsluiting van modeltraining.',
      },
      {
        id: 'dpia-trigger',
        term: 'Verplichte DPIA & 24-maanden Bewaartermijn',
        citation: 'AVG Art. 35(3)(a), Art. 5(1)(e) & CNIL HR-kader',
        pillar: 'gdpr',
        summary:
          'Systematische en uitgebreide beoordeling van persoonlijke aspecten via geautomatiseerde profilering verplicht vooraf tot een DPIA. Onder het CNIL HR-kader mogen afgewezen/inactieve cv’s maximaal 2 jaar na laatste contact in een talentpool blijven zonder nieuwe expliciete toestemming (Art. 6(1)(a)).',
        example:
          'Actief matchen op verzoek van een consultant steunt op uitvoering overeenkomst (Art. 6(1)(b)); bewaren voor toekomstige ongevraagde matches vereist expliciete toestemming.',
      },
    ],
  },
  {
    id: 6,
    slug: 'transfers-cloud',
    shortTitle: 'Cloud & Doorgifte',
    title: 'Infrastructuur, Internationale Doorgifte & VS-toezichtswetgeving',
    subtitle: 'Beoordeel AVG Hoofdstuk V-doorgifte (DPF, SCC’s, TIA), grenzen aan Zero Data Retention (ZDR) en jurisdictieconflicten met de Amerikaanse CLOUD Act en FISA 702.',
    pillars: ['transfers', 'gdpr'],
    whyThisStepMatters:
      'Elke prompt naar een in de VS verwerkte API is een internationale gegevensdoorgifte—ook als het "slechts prompts" zijn. Cruciaal: serverlocatie (residency) is GEEN juridische soevereiniteit; Amerikaanse clouds blijven onder de CLOUD Act vallen, ook in EU-datacenters.',
    definitions: [
      {
        id: 'residency-vs-sovereignty',
        term: 'Data residency ≠ datasoevereiniteit (US CLOUD Act)',
        citation: '18 U.S.C. § 2713 & Gezamenlijke Beoordeling EDPB-EDPS',
        pillar: 'transfers',
        summary:
          'De Amerikaanse CLOUD Act verplicht elke onder Amerikaans recht vallende aanbieder om data onder zijn "possession, custody, or control" af te geven, ongeacht waar de servers staan—inclusief EU-regio’s (Frankfurt/Amsterdam/Dublin) van Amerikaanse hyperscalers of hun EU-dochters.',
        example:
          'Microsoft France getuigde onder ede voor de Franse Senaat (juni 2025) niet te kunnen garanderen dat Franse data nooit zonder Franse toestemming bij VS-autoriteiten belandt. Alleen een EU-ingezeten aanbieder zonder VS-moeder/subverwerkers (of lokale on-premise hosting) neemt CLOUD Act-jurisdictie weg.',
        watchOutTrap:
          'Anthropic biedt GEEN EU data residency op de directe Claude API of commerciële abonnementen (alle inferentie draait in de VS), en staat NIET op de EU-VS Data Privacy Framework (DPF)-lijst.',
      },
      {
        id: 'cloud-act-art48',
        term: 'Direct Rechtsconflict: US CLOUD Act vs. AVG Artikel 48',
        citation: 'AVG Art. 48 & EDPB-EDPS CLOUD Act Bijlage',
        pillar: 'transfers',
        summary:
          'AVG Art. 48 verbiedt het opvolgen van rechterlijke uitspraken of bestuurlijke besluiten van een derde land zonder internationale overeenkomst (zoals een verdrag inzake wederzijdse rechtsbijstand / MLAT). Omdat er geen EU-VS CLOUD Act-verdrag bestaat, ontstaat een onoplosbaar rechtsconflict; noch DPF noch SCC’s blokkeren CLOUD Act-bevelen.',
        example:
          'Eigen encryptiesleutels (BYOK/CMEK) beschermen data in rust, maar voor LLM-inferentie moeten prompts worden ontsleuteld in RAM—waardoor inferentie op VS-gecontroleerde infrastructuur kwetsbaar blijft.',
      },
      {
        id: 'dpf-instability',
        term: 'EU-VS Data Privacy Framework (DPF) & Schrems III-risico',
        citation: 'Besluit (EU) 2023/1795, Latombe (C-703/25 P) & Trump v. Slaughter',
        pillar: 'transfers',
        summary:
          'DPF maakt doorgifte naar gecertificeerde VS-bedrijven mogelijk zonder SCC’s/TIA, maar is juridisch wankel: het Latombe-hoger beroep loopt bij het HvJ EU, PCLOB-leden werden in jan 2025 ontslagen, en in juli 2026 verzocht de EDPB de Commissie het DPF te herzien na Trump v. Slaughter rond FTC-onafhankelijkheid.',
        example:
          'Controleer altijd actieve DPF-registratie (incl. aparte HR-data-dekking) en houd 2021 SCC’s + TIA paraat als terugvaloptie.',
      },
      {
        id: 'scc-tia-invalid',
        term: 'Standaardcontractbepalingen (SCC’s) & Verplichte TIA',
        citation: 'AVG Art. 46, SCC Clausule 14 & Belgische GBA (okt 2026)',
        pillar: 'transfers',
        summary:
          'De EU-SCC’s (2021/914) vereisen vóór doorgifte een gedocumenteerde 6-stappen Transfer Impact Assessment (EDPB Aanb. 01/2020) plus aanvullende technische maatregelen (zoals lokale EU-pseudonimisering). In oktober 2026 oordeelde de Belgische GBA dat het ontbreken van een TIA EU-SCC’s ongeldig maakt.',
        example:
          'Enkel Anthropic’s DPA/SCC’s ondertekenen zonder TIA terwijl ongemaskeerde cv’s naar de VS stromen is een "papieren" doorgifte die toezichthouders afwijzen.',
      },
      {
        id: 'zdr-limits',
        term: 'Zero Data Retention (ZDR): Reikwijdte & Uitzonderingen',
        citation: 'Anthropic ZDR-beleid & AVG Art. 5(1)(e)',
        pillar: 'transfers',
        summary:
          'ZDR voorkomt dat geschikte API-invoer/uitvoer na de respons blijvend wordt opgeslagen, maar creëert GEEN EU-residency, heft de Hoofdstuk V-doorgifte NIET op en sluit diverse functies uit (Files API, Message Batches tot 29d, Covered Models met 30d retentie, safety-flags tot 2 jaar).',
        example:
          'Vertrouwen op ZDR terwijl je workflow Message Batches of de Files API aanroept, doorbreekt stilzwijgend je nul-retentiebeleid.',
      },
    ],
  },
  {
    id: 7,
    slug: 'scraping-ip',
    shortTitle: 'Scraping & IE-recht',
    title: 'Databronnen, Webscraping & Europees IE- / Databankenrecht',
    subtitle: 'Toets het sui generis-databankenrecht (Richtlijn 96/9/EG / Databankenwet), machineleesbare DSM TDM-voorbehouden en AVG Art. 14-informatieplichten.',
    pillars: ['ip-scraping', 'gdpr'],
    whyThisStepMatters:
      'Workflows die automatisch externe vacaturesites, opdrachtportalen of openbare gidsen crawlen raken tegelijkertijd drie rechtsgebieden: de Databankenrichtlijn (96/9/EG), de DSM-auteursrechtrichtlijn (Art. 4 TDM) en AVG Art. 6(1)(f) + Art. 14 voor gescrapete contactgegevens.',
    definitions: [
      {
        id: 'cv-online-latvia',
        term: 'Sui generis-databankenrecht & CV-Online Latvia-toets',
        citation: 'Databankenrichtlijn 96/9/EG Art. 7, Databankenwet & HvJ EU C-762/19',
        pillar: 'ip-scraping',
        summary:
          'De fabrikant van een databank met substantiële investering kan opvraging en hergebruik ALLEEN verbieden als scraping die investering nadelig beïnvloedt (risico dat de investering niet via normale exploitatie kan worden terugverdiend). Alleen feitelijke parameters indexeren en dieplinken naar de bron beperkt aansprakelijkheid.',
        example:
          'Contrast met Innoweb v. Wegener (C-202/12): een realtime metazoekmachine die volledige advertenties kopieert op eigen domein en de bronsite omzeilt, maakt wél inbreuk op het databankenrecht.',
      },
      {
        id: 'ryanair-tos',
        term: 'Contractuele Scrapingverboden (Ryanair-doctrine)',
        citation: 'HvJ EU C-30/14 (Ryanair t. PR Aviation)',
        pillar: 'ip-scraping',
        summary:
          'Wanneer een databank niet door auteursrecht of sui generis databankenrecht wordt beschermd, gelden wettelijke gebruikersuitzonderingen niet—de eigenaar mag scraping dan contractueel verbieden via afdwingbare gebruiksvoorwaarden, zeker achter een login.',
        example:
          'Een afgeschermd opdrachtportaal achter een inlogmuur scrapen in strijd met de gebruiksvoorwaarden leidt direct tot contractbreuk.',
      },
      {
        id: 'dsm-tdm-optout',
        term: 'DSM Art. 4(3) Machineleesbaar TDM-voorbehoud',
        citation: 'Richtlijn (EU) 2019/790 Art. 4(3), LAION (2025) & ReData (2026)',
        pillar: 'ip-scraping',
        summary:
          'Commerciële tekst- en datamining (TDM) op rechtmatig toegankelijke openbare inhoud is toegestaan TENZIJ rechthebbenden hun rechten uitdrukkelijk hebben voorbehouden met machineleesbare middelen (zoals robots.txt, HTTP-headers, TDMRep). Natuurlijke taal in een HTML-footer volstaat juridisch NIET (ReData t. BoligPortal, mei 2026; Kneschke t. LAION, dec 2025).',
        example:
          'Een conforme crawler controleert automatisch robots.txt en TDM-headers; het negeren van robots.txt doet je wettelijke Art. 4 TDM-verweer vervallen.',
        watchOutTrap:
          'EU AI-verordening Art. 53(1)(c) verplicht aanbieders van GPAI-modellen bovendien zelfstandig om Art. 4(3) TDM-voorbehouden volgens de stand der techniek te respecteren.',
      },
      {
        id: 'gdpr-art14-scraping',
        term: 'Gescrapete Persoonsgegevens: LIA & 30-dagen Art. 14-melding',
        citation: 'AVG Art. 6(1)(f), Art. 14 & AP / EDPB Ontwerp 03/2026',
        pillar: 'gdpr',
        summary:
          'Openbaar zichtbare persoonsgegevens (zoals naam, zakelijk e-mailadres of telefoonnummer van een recruiter bij een vacature) blijven volledig beschermd door de AVG. Scrapen is een nieuwe verwerking die een belangenafweging (LIA) én een individuele Art. 14-melding binnen 30 dagen (of bij eerste contact) vereist.',
        example:
          'Eenvoudige optimalisatie: strip namen, e-mailadressen en telefoonnummers van recruiters automatisch bij inname, zodat nul gescrapete persoonsgegevens je database binnenkomen.',
      },
    ],
  },
];
