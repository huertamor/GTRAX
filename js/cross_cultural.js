// GTRAX v2.53 — Cross-Cultural Self-Reporting Comparative Matrix
// Strictly unclassified, read-only analytical framework. Zero fabricated URLs.
// Reduces single-lens bias by contrasting what each pole publishes about itself
// against domestic independent media and external assessments.

export const CROSS_CULTURAL_POLES = [
  {
    id: 'us',
    pole: 'United States',
    short: 'U.S.',
    accent: '#5D7F9E',
    markets: 'SEC/EDGAR filings, Federal Reserve releases, and CRS economic briefs frame industrial policy through "reshoring," "de-risking," and market-led resilience while emphasizing capital transparency and shareholder disclosure.',
    defense: 'DoD/DoW budget books, contract registries, and NDAA authorizations emphasize allied burden-sharing, deterrence by denial, and technological edge; multi-year program slippages and depot backlogs are often softened in top-line summaries.',
    intel: 'State Dept. readouts, ODNI Annual Threat Assessments, and public congressional testimony present a rules-based framing while reserving operational methods, sourcing, and exact attribution confidence inside classified annexes.',
    euphemisms: 'Common euphemisms: "strategic ambiguity," "calibrated posture," "lethal aid" vs. "non-lethal assistance," "de-escalation through strength." Blind spots: mirror-imaging adversary rationality, domestic partisan framing in congressional testimony, and classified-annex opacity that hides collection gaps from open-source analysts.',
    crossChecks: 'Domestic/Oversight: CRS, GAO, CBO, inspector-general reports, corporate 10-K risk factors. External: European/allied MoD assessments, SIPRI expenditure reconciliations, and independent defense trade reporting.',
  },
  {
    id: 'china',
    pole: 'China (PRC)',
    short: 'China',
    accent: '#D64550',
    markets: 'PBOC, NBS, MOFCOM, and State Council white papers emphasize "high-quality development," "dual circulation," and "supply-chain security," downplaying local-government debt strain, property drag, and export-control friction.',
    defense: 'National Defense White Papers, PLA Daily, and Xinhua frame force modernization as strictly defensive ("active defense") and highlight indigenous breakthroughs; off-budget R&D, paramilitary forces, and SOE dual-use subsidies sit outside headline budgets.',
    intel: 'MFA briefings and state-media commentary project multipolar non-interference norms and bilateral sovereignty narratives, rarely confirming foreign intelligence operations or grey-zone maritime coercion attributed externally.',
    euphemisms: 'Common euphemisms: "military-civil fusion," "rejuvenation," "normal training exercises," "counter-interference." Blind spots: under-reporting internal procurement corruption, over-stating rapid self-sufficiency in legacy-node/advanced tooling, and party-line optimism in NBS macro series.',
    crossChecks: 'Domestic/Semi-Independent: Caixin, SCMP (cross-checked for editorial constraints), provincial fiscal disclosures, customs trade tables. External: IISS, SIPRI, satellite imagery/AIS telemetry, and partner-country customs mirrors.',
  },
  {
    id: 'russia',
    pole: 'Russia',
    short: 'Russia',
    accent: '#C47E2C',
    markets: 'CBR, MinFin, and Rosstat highlight "sovereign economic resilience," "import substitution," and parallel-import adaptation while classifying granular customs, FX reserve, and defense-industrial output series.',
    defense: 'Kremlin, MFA, MoD briefings, and Krasnaya Zvezda emphasize wartime mobilization successes, air-defense interception claims, and parity in strategic deterrence; attrition rates, maintenance strain, and component shortages are omitted or reframed.',
    intel: 'MFA statements and state wires routinely dismiss external attribution as Western "provocation" or "disinformation," emphasizing sovereign security guarantees and multipolar alignment.',
    euphemisms: 'Common euphemisms: "special military operation," "technical pause," "friendly jurisdictions," "import substitution." Blind spots: wartime statistics classification, asymmetric casualty/equipment reporting, and echo-chamber feedback between regional commanders and central reporting.',
    crossChecks: 'Domestic/Independent: Kommersant, RBC (for business/fiscal signals), Meduza, independent regional obituaries/procurement trackers. External: third-party customs data (China/Türkiye/Central Asia mirrors), satellite SAR/optical imagery, and OSINT loss registries.',
  },
  {
    id: 'eu',
    pole: 'European Union / Major European Powers',
    short: 'EU / Europe',
    accent: '#4FA3D1',
    markets: 'ECB, Eurostat, and European Commission competitiveness briefs frame policy around "open strategic autonomy," green/digital twin transitions, and single-market cohesion across divergent national fiscal capacities.',
    defense: 'EEAS, EDF, and FR/DE/UK defense white papers emphasize collaborative procurement, NATO interoperability, and readiness targets — often masking fragmented national primes, slow ammunition ramp-ups, and export-licensing divergences.',
    intel: 'Diplomatic communiqués stress multilateral norms, treaty law, and sanctions unity; national intelligence services publish selective annual threat summaries (e.g., domestic counter-intelligence) while keeping bilateral postures discreet.',
    euphemisms: 'Common euphemisms: "strategic autonomy," "constructive ambiguity," "regulatory sovereignty," "capability coalition." Blind spots: announcing pooled funding totals ahead of actual industrial throughput, under-estimating intra-EU veto friction, and over-relying on transatlantic backstops in crisis timelines.',
    crossChecks: 'Domestic: National parliamentary defense committees (UK HoC, Bundestag, French Senate), national audit offices. External: NATO defense-spending definitions, prime order-backlog filings, and independent European security institutes.',
  },
  {
    id: 'india',
    pole: 'India',
    short: 'India',
    accent: '#2F9E6E',
    markets: 'RBI, Ministry of Finance, and PLI scheme releases highlight "Atmanirbhar Bharat" (self-reliance), GDP momentum, and manufacturing diversification, while balancing tariff protection against export competitiveness.',
    defense: 'MoD indigenization lists and "Make in India" announcements celebrate domestic platform milestones and record defense exports; imported subsystems (engines, seekers, avionics) and multi-year testing delays often remain secondary.',
    intel: 'MEA readouts emphasize "strategic autonomy," non-aligned multi-vector diplomacy (Quad, BRICS, bilateral ties), and neighborhood-first framing; sensitive border or diaspora security frictions are tightly managed in official statements.',
    euphemisms: 'Common euphemisms: "strategic autonomy," "multi-alignment," "indigenous content," "calibrated response." Blind spots: conflating licensed assembly with deep component sovereignty, optimistic delivery schedules on major defense platforms, and under-weighting legacy supplier sustainment dependencies.',
    crossChecks: 'Domestic Independent: Business Standard, The Hindu, Indian Express, CAG (Comptroller & Auditor General) audits. External: SIPRI arms-transfer logs, foreign OEM export filings, and regional border/maritime telemetry.',
  },
  {
    id: 'iran',
    pole: 'Iran',
    short: 'Iran',
    accent: '#B280D9',
    markets: 'CBI and state economic releases emphasize the "resistance economy," domestic industrial self-reliance, and sanctions-evasion trade corridors while downplaying inflation, currency depreciation, and energy-grid deficits.',
    defense: 'IRNA, MoD, and IRGC communications foreground missile, UAS, and asymmetric naval deterrence as self-sufficient defensive shields; exact stockpile sustainability, electronics sourcing, and air-defense attrition are undisclosed.',
    intel: 'MFA and state media frame regional proxy partnerships as an "axis of resistance" defending sovereignty while denying direct operational direction or maritime mining/harassment incidents when disputed externally.',
    euphemisms: 'Common euphemisms: "resistance economy," "strategic patience," "active deterrence," "axis of resistance." Blind spots: heavy information-warfare exaggeration of tactical damage claims, opaque parallel budgets (parastatal foundations/IRGC), and sanctions-opacity in oil/shipping reporting.',
    crossChecks: 'Domestic/Diaspora: Independent economic commentary and market FX trackers. External: UKMTO maritime advisories, satellite imagery, AIS dark-fleet tracking, IAEA verification reports, and multi-agency sanctions designations.',
  },
  {
    id: 'gulf',
    pole: 'Middle East / Gulf (Saudi Arabia, UAE)',
    short: 'Gulf / MENA',
    accent: '#E09F3E',
    markets: 'Vision 2030/2031 frameworks, sovereign-wealth fund disclosures, and national statistical agencies highlight economic diversification, non-oil GDP growth, and AI/compute hubs while keeping state fiscal breakevens opaque.',
    defense: 'Defense ministries and sovereign defense conglomerates (e.g., SAMI, EDGE) promote localization targets, joint ventures, and indigenous UAS/munitions; operational reliance on foreign sustainment teams and high-end Western/allied air defense stays understated.',
    intel: 'Foreign-ministry readouts project "hedged multi-alignment" — maintaining U.S. security partnerships alongside commercial/diplomatic engagement with China, Russia, and regional rivals to minimize direct conflict spillover.',
    euphemisms: 'Common euphemisms: "localization," "strategic hedging," "de-escalation diplomacy," "sovereign capability." Blind spots: press-release MOU announcements vs. binding funded contracts, limited domestic investigative journalism, and low transparency on sovereign-wealth co-investment terms.',
    crossChecks: 'Domestic/Regional: Official gazettes, sovereign fund annual reviews, energy-ministry output quotas. External: U.S. DSCA FMS notifications, European arms-export registries, OPEC+ secondary sources, and independent regional risk analysts.',
  },
  {
    id: 'latam',
    pole: 'Latin America / Regional Powers (Mexico, Brazil)',
    short: 'LatAm',
    accent: '#9EB8D4',
    markets: 'Finance ministries and central banks (Banxico, BCB) frame industrial policy around "nearshoring," critical-mineral value-add, and commodity-export stability while navigating infrastructure, power, and fiscal deficits.',
    defense: 'Defense white papers and presidential briefings emphasize territorial sovereignty, border/counternarcotics missions, disaster response, and selective domestic aerospace/naval projects rather than expeditionary force projection.',
    intel: 'Diplomatic ministries (SRE, Itamaraty) highlight non-intervention, peaceful dispute resolution, and multipolar trade balancing (U.S., EU, China, BRICS) while tightly managing bilateral security-cooperation optics.',
    euphemisms: 'Common euphemisms: "non-intervention," "public-security support," "strategic nearshoring," "sovereign resource stewardship." Blind spots: blurring domestic policing/militarization statistics with defense outlays, uneven congressional oversight of procurement, and under-counting external infrastructure/port leverage.',
    crossChecks: 'Domestic: Central bank macro series, legislative audit bureaus (ASF, TCU), investigative business press. External: Bilateral customs/trade mirrors, port/AIS throughput data, U.S. and Chinese infrastructure investment trackers, and regional security journals.',
  },
];

export const PILLAR_OPTIONS = [
  { id: 'all', label: 'All Pillars' },
  { id: 'markets', label: 'Markets & Industrial Policy' },
  { id: 'defense', label: 'Defense-Industrial Pipelines' },
  { id: 'intel', label: 'Intelligence & Diplomatic' },
  { id: 'euphemisms', label: 'Euphemisms & Blind Spots' },
  { id: 'crossChecks', label: 'Domestic vs. External Checks' },
];

export const EVIDENCE_GRADES = [
  {
    label: 'Documented',
    cls: 'border-[#2F7D57] bg-[#0B1C14] text-[#6EE7B7]',
    desc: 'Directly backed by primary filings, official registries, declassified records, or verifiable telemetry.',
  },
  {
    label: 'Strongly reported',
    cls: 'border-[#5D7F9E] bg-[#101A24] text-[#93C5FD]',
    desc: 'Corroborated independently across multiple credible outlets or institutional assessments without full primary text.',
  },
  {
    label: 'Contextual / plausible',
    cls: 'border-[#C47E2C] bg-[#1C140A] text-[#FCD34D]',
    desc: 'Consistent with documented doctrine, historical precedent, or incentives, but lacking direct confirmation.',
  },
  {
    label: 'Contested',
    cls: 'border-[#6E2A30] bg-[#1C0B0D] text-[#FCA5A5]',
    desc: 'Disputed between official statements, rival state media, or independent observers; treat as open claim.',
  },
];

export const ANALYTICAL_CATEGORIES = [
  {
    name: 'Covert action',
    note: 'State-directed efforts intended to influence outcomes abroad while concealing or denying the sponsor role.',
  },
  {
    name: 'Clandestine intelligence',
    note: 'Hidden collection of foreign military, political, economic, or technical information (HUMINT, SIGINT, cyber).',
  },
  {
    name: 'Overt intervention / assistance',
    note: 'Publicly acknowledged military deployments, arms transfers, sanctions, training missions, or economic aid.',
  },
  {
    name: 'Domestic state repression',
    note: 'Internal surveillance, legal coercion, censorship, or force used by a state to control domestic opposition or dissent.',
  },
];

export const INSTITUTIONAL_POSTURE_TAGS = [
  {
    tag: 'Official Government Posture / Advocacy',
    cls: 'border-[#C47E2C] bg-[#1C140A] text-[#FCD34D]',
    desc: 'White papers, MFA/MoD statements, press releases, and strategy docs — read as statements of intent, not ground truth.',
  },
  {
    tag: 'CRS / GAO Oversight',
    cls: 'border-[#5D7F9E] bg-[#101A24] text-[#93C5FD]',
    desc: 'Non-partisan legislative research and audit-office reviews assessing cost, schedule, and statutory compliance.',
  },
  {
    tag: 'Declassified Archive',
    cls: 'border-[#B280D9] bg-[#170E20] text-[#D8B4FE]',
    desc: 'Released historical cables, intelligence estimates, and FOIA records providing longitudinal baseline context.',
  },
  {
    tag: 'Think Tank Assessment',
    cls: 'border-[#4FA3D1] bg-[#0D1A22] text-[#7DD3FC]',
    desc: 'Policy-institute syntheses; note funding disclosures, institutional mission, and methodological assumptions.',
  },
  {
    tag: 'Independent Academic / Peer-Reviewed',
    cls: 'border-[#2F7D57] bg-[#0B1C14] text-[#6EE7B7]',
    desc: 'Journal articles and scholarly monographs evaluated through peer review, explicit datasets, and falsifiable claims.',
  },
];

export const BIAS_STRIPPING_CHECKLIST = [
  'Treat every official self-report as a statement of intent, framing, or domestic signaling — never as ground truth by itself.',
  'Separate measurable inputs/actions (budgets disbursed, customs mirrors, AIS/SAR telemetry, votes) from rhetorical claims and announced MOUs.',
  'Check what a pole omits or classifies (e.g., off-budget R&D, classified annexes, parastatal foundations, attrition, import dependencies).',
  'Cross-check every pole with at least one domestic independent/critical source and one external counterpart or trade-mirror dataset.',
  'Apply identical skepticism to U.S./Western self-framing (mirror-imaging, partisan testimony, classified-annex blind spots) as to adversary media.',
  'Assign an explicit Evidence Grade (`Documented`, `Strongly reported`, `Contextual / plausible`, `Contested`) and an Institutional Posture tag before synthesis.',
];

let ccState = {
  selectedPole: 'all',
  selectedPillar: 'all',
  searchText: '',
};

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getFilteredPoles() {
  const q = String(ccState.searchText || '').trim().toLowerCase();
  return CROSS_CULTURAL_POLES.filter(p => {
    if (ccState.selectedPole !== 'all' && p.id !== ccState.selectedPole) return false;
    if (!q) return true;
    const blob = `${p.pole} ${p.markets} ${p.defense} ${p.intel} ${p.euphemisms} ${p.crossChecks}`.toLowerCase();
    return blob.includes(q);
  });
}

export function renderCrossCulturalHtml() {
  const poles = getFilteredPoles();
  const activePillar = ccState.selectedPillar;
  const showField = (key) => activePillar === 'all' || activePillar === key;

  const polePills = [
    `<button type="button" data-cc-pole="all" class="px-2 py-1 border text-[10px] font-mono uppercase whitespace-nowrap ${ccState.selectedPole === 'all' ? 'border-[#5D7F9E] bg-[#141E28] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">All 8 Poles</button>`,
    ...CROSS_CULTURAL_POLES.map(p =>
      `<button type="button" data-cc-pole="${esc(p.id)}" class="px-2 py-1 border text-[10px] font-mono uppercase whitespace-nowrap ${ccState.selectedPole === p.id ? 'border-[#5D7F9E] bg-[#141E28] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(p.short)}</button>`
    ),
  ].join('');

  const pillarPills = PILLAR_OPTIONS.map(opt =>
    `<button type="button" data-cc-pillar="${esc(opt.id)}" class="px-2 py-1 border text-[10px] font-mono whitespace-nowrap ${activePillar === opt.id ? 'border-[#2F7D57] bg-[#0B1C14] text-[#6EE7B7]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(opt.label)}</button>`
  ).join('');

  const cardsHtml = poles.length
    ? poles.map(p => `
        <article class="border border-[#1E1E24] bg-[#08080A] p-3.5 space-y-2.5" style="border-left: 3px solid ${esc(p.accent)};">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#14141A] pb-2">
            <h3 class="text-sm font-semibold text-[#E8E8EC]">${esc(p.pole)}</h3>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono uppercase text-[#8E8E98]">Static Reference &middot; Read-Only</span>
          </div>
          <div class="grid grid-cols-1 ${activePillar === 'all' ? 'md:grid-cols-2 lg:grid-cols-3' : ''} gap-2.5 text-[11px] leading-relaxed">
            ${showField('markets') ? `
              <div class="border border-[#14141A] bg-[#0B0B0F] p-2.5">
                <div class="text-[9px] font-mono uppercase tracking-wider text-[#5D7F9E] mb-1">Markets &amp; Industrial Policy</div>
                <p class="text-[#C8C8D2]">${esc(p.markets)}</p>
              </div>` : ''}
            ${showField('defense') ? `
              <div class="border border-[#14141A] bg-[#0B0B0F] p-2.5">
                <div class="text-[9px] font-mono uppercase tracking-wider text-[#D64550] mb-1">Defense-Industrial Pipelines</div>
                <p class="text-[#C8C8D2]">${esc(p.defense)}</p>
              </div>` : ''}
            ${showField('intel') ? `
              <div class="border border-[#14141A] bg-[#0B0B0F] p-2.5">
                <div class="text-[9px] font-mono uppercase tracking-wider text-[#B280D9] mb-1">Intelligence &amp; Diplomatic Correspondences</div>
                <p class="text-[#C8C8D2]">${esc(p.intel)}</p>
              </div>` : ''}
            ${showField('euphemisms') ? `
              <div class="border border-[#14141A] bg-[#0B0B0F] p-2.5 ${activePillar === 'all' ? 'md:col-span-2 lg:col-span-2' : ''}">
                <div class="text-[9px] font-mono uppercase tracking-wider text-[#C47E2C] mb-1">Common Euphemisms &amp; Blind Spots</div>
                <p class="text-[#C8C8D2]">${esc(p.euphemisms)}</p>
              </div>` : ''}
            ${showField('crossChecks') ? `
              <div class="border border-[#14141A] bg-[#0B0B0F] p-2.5">
                <div class="text-[9px] font-mono uppercase tracking-wider text-[#2F9E6E] mb-1">Domestic vs. External Cross-Checks</div>
                <p class="text-[#C8C8D2]">${esc(p.crossChecks)}</p>
              </div>` : ''}
          </div>
        </article>`).join('')
    : `<div class="border border-[#1E1E24] bg-[#08080A] p-4 text-[11px] font-mono text-[#8E8E98]">No strategic poles match the current filter.</div>`;

  return `
    <div class="space-y-3">
      <!-- Header -->
      <div class="border border-[#1E1E24] bg-[#08080A] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5D7F9E]">GTRAX Analytical Standard // Unclassified Reference</div>
          <h2 class="text-base font-semibold text-[#E8E8EC]">Cross-Cultural Self-Reporting Comparative Matrix</h2>
          <p class="text-[11px] text-[#9E9EA8] mt-0.5">Comparing what 8 strategic poles publish about their own markets, defense pipelines, and diplomatic/intelligence posture against domestic independent and external assessments — including U.S./Western blind spots.</p>
        </div>
        <div class="flex flex-wrap gap-1.5 text-[10px] font-mono shrink-0">
          <span class="px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[#E8E8EC]">8 STRATEGIC POLES</span>
          <span class="px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[#93C5FD]">3 PILLARS + BLIND SPOTS</span>
          <span class="px-2 py-1 border border-[#2F7D57] bg-[#0B1C14] text-[#6EE7B7]">ARC-044 / ARC-045</span>
        </div>
      </div>

      <!-- Filters -->
      <div class="border border-[#1E1E24] bg-[#08080A] p-3 space-y-2.5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div class="flex flex-wrap gap-1">${polePills}</div>
          <input id="cc-search-input" type="search" value="${esc(ccState.searchText)}" placeholder="Filter poles, euphemisms, or cross-checks..." class="sm:w-64 px-2.5 py-1 text-[11px] font-mono bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] focus:outline-none focus:border-[#5D7F9E]" />
        </div>
        <div class="flex flex-wrap items-center gap-1 pt-2 border-t border-[#14141A]">
          <span class="text-[9px] font-mono uppercase text-[#5E5E68] mr-1">Pillar:</span>
          ${pillarPills}
        </div>
      </div>

      <!-- Comparative Cards -->
      <div id="cc-matrix-cards" class="space-y-2.5">${cardsHtml}</div>

      <!-- Analyst Bias-Stripping Rubric + Evidence Grades -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <section class="border border-[#1E1E24] bg-[#08080A] p-3.5 space-y-2.5">
          <div class="text-[10px] font-mono uppercase tracking-wider text-[#C47E2C] font-semibold">Analyst Bias-Stripping Rubric / Checklist</div>
          <ol class="list-decimal list-inside space-y-1.5 text-[11px] leading-relaxed text-[#C8C8D2]">
            ${BIAS_STRIPPING_CHECKLIST.map(step => `<li>${esc(step)}</li>`).join('')}
          </ol>
          <div class="pt-2 border-t border-[#14141A] space-y-1.5">
            <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98]">4 Analytical Categories (Distinguish Before Scoring)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
              ${ANALYTICAL_CATEGORIES.map(c => `
                <div class="border border-[#14141A] bg-[#0B0B0F] p-2">
                  <div class="font-mono font-semibold text-[#E8E8EC]">${esc(c.name)}</div>
                  <div class="text-[#9E9EA8] mt-0.5">${esc(c.note)}</div>
                </div>`).join('')}
            </div>
          </div>
        </section>

        <section class="border border-[#1E1E24] bg-[#08080A] p-3.5 space-y-3">
          <div class="space-y-2">
            <div class="text-[10px] font-mono uppercase tracking-wider text-[#5D7F9E] font-semibold">Evidence Grade Definitions</div>
            <div class="space-y-1.5">
              ${EVIDENCE_GRADES.map(g => `
                <div class="border border-[#14141A] bg-[#0B0B0F] p-2 flex items-start gap-2.5 text-[11px]">
                  <span class="px-1.5 py-0.5 border text-[9px] font-mono uppercase whitespace-nowrap shrink-0 ${esc(g.cls)}">${esc(g.label)}</span>
                  <span class="text-[#C8C8D2]">${esc(g.desc)}</span>
                </div>`).join('')}
            </div>
          </div>

          <div class="pt-2 border-t border-[#14141A] space-y-2">
            <div class="text-[10px] font-mono uppercase tracking-wider text-[#2F7D57] font-semibold">Academic &amp; Institutional Research Depth (ARC-044 / ARC-045)</div>
            <p class="text-[10px] font-mono text-[#8E8E98]">Institutional posture badge guide — pair official records and academic studies alongside breaking OSINT:</p>
            <div class="space-y-1.5">
              ${INSTITUTIONAL_POSTURE_TAGS.map(t => `
                <div class="border border-[#14141A] bg-[#0B0B0F] p-2 space-y-0.5 text-[10px]">
                  <span class="inline-block px-1.5 py-0.5 border font-mono uppercase text-[9px] ${esc(t.cls)}">${esc(t.tag)}</span>
                  <div class="text-[#C8C8D2]">${esc(t.desc)}</div>
                </div>`).join('')}
            </div>
          </div>
        </section>
      </div>
    </div>
  `;
}

export function renderCrossCultural() {
  const root = document.getElementById('tab-cross_cultural');
  if (!root) return;
  root.innerHTML = renderCrossCulturalHtml();

  root.querySelectorAll('[data-cc-pole]').forEach(btn => {
    btn.addEventListener('click', () => {
      ccState.selectedPole = btn.getAttribute('data-cc-pole') || 'all';
      renderCrossCultural();
    });
  });

  root.querySelectorAll('[data-cc-pillar]').forEach(btn => {
    btn.addEventListener('click', () => {
      ccState.selectedPillar = btn.getAttribute('data-cc-pillar') || 'all';
      renderCrossCultural();
    });
  });

  const searchEl = document.getElementById('cc-search-input');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      ccState.searchText = e.target.value || '';
      const pos = e.target.selectionStart || 0;
      renderCrossCultural();
      const refocused = document.getElementById('cc-search-input');
      if (refocused) {
        refocused.focus();
        try { refocused.setSelectionRange(pos, pos); } catch (_) {}
      }
    });
  }
}
