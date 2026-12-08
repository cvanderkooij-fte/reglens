# RegLens — AI Automation Regulatory Audit & Optimizer

**Live App:** https://cvanderkooij-fte.github.io/reglens/

Interactive **Dutch (`NL`) & English (`EN`)** regulatory audit, what-if workflow optimizer, and visual cross-regulatory dependency map for European AI automation workflows.

Grounded in primary EU & Dutch legal frameworks (as of December 2026):
- **EU AI Act** — Regulation (EU) 2024/1689 as amended by the **Digital Omnibus on AI** (Regulation (EU) 2026/1744) & May 2026 Draft Commission Guidelines
- **GDPR / AVG** — Regulation (EU) 2016/679 (Art. 22 automated decision-making, *SCHUFA*, *Dun & Bradstreet*, Art. 28 DPA, Art. 35 DPIA, EDPB 2027 CEF)
- **International Data Transfers & Sovereignty** — GDPR Chapter V (EU-U.S. DPF, 2021 SCCs, mandatory TIA), US CLOUD Act & FISA Section 702 vs. GDPR Art. 48
- **European IP, Database Rights & Scraping** — Database Directive 96/9/EC (*CV-Online Latvia*, *Innoweb*, *Ryanair*) & DSM Directive (EU) 2019/790 Art. 4(3) machine-readable TDM opt-outs (*LAION*, *ReData*)

## Features

1. **Step-by-Step Audit (`Stapsgewijze Audit`)** — 7-stage interactive classifier with contextual *"Definitions That Matter"* side panels, practical examples, watch-out traps, and a live compliance load bar.
2. **Overview & What-If Optimizer (`Overzicht & Wat-als`)** — Full breakdown of all triggered and avoided obligations with dynamic *"Why This Applies"* explanations, per-rule *"What changes if I avoid this?"* cascading impact simulations, a live Workflow Optimizer Sandbox, baseline diffing, and Markdown brief export.
3. **Interactive Interconnection Map (`Samenhangskaart`)** — Interactive SVG dependency graph (22 nodes, 28 typed directional links) with live workflow overlay, 5 guided domino cascades, and a node/edge legal inspector.
4. **Save & Load Audits (`Opslaan / Laden`)** — Browser-persisted saved audits library (with notes and pinned What-If baselines), automatic working-draft restore on reload, and portable `.reglens.json` single-audit & full-backup export/import.
5. **Bilingual (`NL` / `EN`)** — Defaults to verified statutory Dutch terminology aligned with EUR-Lex NL texts and Autoriteit Persoonsgegevens guidance, with an instant header toggle to English.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Tech Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS v4
- Lucide React
