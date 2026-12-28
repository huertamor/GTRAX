// GTRAX v2.54 — Autonomous Systems Cross-Sectional Leader Matrix
// Strictly unclassified, read-only analytical framework. Zero fabricated metrics.
// Market Corollary Note: correlation != causation.

export const AUTONOMOUS_DOMAINS = [
  'ALL',
  'Maritime (USV/UUV)',
  'Air (CCA/UAS)',
  'Autonomy / UGVs',
];

export const OWNERSHIP_FILTERS = [
  'ALL',
  'Public',
  'Private',
  'State / Rival',
];

export const AUTONOMOUS_LEADERS = [
  // === MARITIME (USV / UUV) ===
  {
    id: 'AS-M01',
    company: 'Saronic Technologies',
    domain: 'Maritime (USV/UUV)',
    hq: 'Austin, TX, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Spyglass, Cutlass, Corsair (Autonomous Surface Vessels)',
    moat: 'Software-defined maritime autonomy designed for attritable mass production and rapid commercial shipyard scaling.',
    programs: 'U.S. Navy / DIU autonomous surface vessel evaluations & fleet experimentation.',
    bottlenecks: ['SC-M14', 'SC-M17', 'SC-M30', 'SC-M35', 'SC-M43'],
    bottleneckTags: 'Batteries, marine propulsion/hulls, harnesses, edge-AI NPUs',
    risks: 'Scaling shipyard throughput and long-term Navy sustainment/MRO integration past prototype awards.',
  },
  {
    id: 'AS-M02',
    company: 'Anduril Industries (Maritime)',
    domain: 'Maritime (USV/UUV)',
    hq: 'Costa Mesa, CA, USA',
    alignment: 'U.S. / AUKUS',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Dive-LD, Dive-XL / Ghost Shark (XLAUV), Copperhead',
    moat: 'Lattice-integrated modular undersea autonomy with open payload bays for rapid manufacturing.',
    programs: 'Royal Australian Navy Ghost Shark XLAUV co-development; U.S. Navy subsea prototyping.',
    bottlenecks: ['SC-M01', 'SC-M12', 'SC-M14', 'SC-M17', 'SC-M29'],
    bottleneckTags: 'Rare-earth magnets, tactical IMUs, batteries, actuators, hulls',
    risks: 'Deep-submergence pressure-hull qualification, acoustic signature control, and battery energy-density limits.',
  },
  {
    id: 'AS-M03',
    company: 'Saildrone',
    domain: 'Maritime (USV/UUV)',
    hq: 'Alameda, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Explorer, Voyager, Surveyor (Persistent Wind/Solar USVs)',
    moat: 'Multi-month uncrewed ocean persistence for MDA, hydrographic mapping, and acoustic/EO sensing.',
    programs: 'U.S. Navy Task Force 59 / 4th Fleet persistent maritime domain awareness (MDA) patrols.',
    bottlenecks: ['SC-M14', 'SC-M16', 'SC-M40', 'SC-M42'],
    bottleneckTags: 'Batteries, SATCOM links, EO/IR optics & image sensors',
    risks: 'Low transit speed vs. kinetic adversaries; SATCOM/EW jamming exposure in contested straits.',
  },
  {
    id: 'AS-M04',
    company: 'HII (Huntington Ingalls — Mission Technologies)',
    domain: 'Maritime (USV/UUV)',
    hq: 'Newport News, VA, USA',
    alignment: 'U.S.',
    ownership: 'Public',
    ticker: 'HII',
    platforms: 'REMUS 100 / 300 / 620, Lionfish SUUV',
    moat: 'Deep Navy certification, sonar/mine-countermeasures heritage, and incumbent fleet sustainment network.',
    programs: 'U.S. Navy Lionfish Small UUV program of record; allied MCM fleet deployments.',
    bottlenecks: ['SC-M01', 'SC-M12', 'SC-M14', 'SC-M17', 'SC-M37'],
    bottleneckTags: 'Rare-earth magnets, IMUs, batteries, castings, depot MRO',
    risks: 'Shipyard labor constraints and lower software release velocity relative to VC-backed challengers.',
  },
  {
    id: 'AS-M05',
    company: 'Ocean Infinity',
    domain: 'Maritime (USV/UUV)',
    hq: 'Austin, TX / Southampton, UK',
    alignment: 'U.S. / U.K.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Armada Fleet (Lean-Crewed / Uncrewed Robotic Ships)',
    moat: 'Commercial offshore survey scale & remote operations centers supporting subsea infrastructure inspection.',
    programs: 'Dual-use subsea cable/seabed mapping and offshore energy/defense hydrographic missions.',
    bottlenecks: ['SC-M15', 'SC-M16', 'SC-M35', 'SC-M37'],
    bottleneckTags: 'Subsea vessels/crews, SATCOM, marine diesels, MRO',
    risks: 'Capex intensity of larger Armada vessels and reliance on uninterrupted commercial energy demand.',
  },
  {
    id: 'AS-M06',
    company: 'Seasats',
    domain: 'Maritime (USV/UUV)',
    hq: 'San Diego, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Lightfish, Quickfish (Low-Cost Solar/Electric USVs)',
    moat: 'Ultra-low-cost attritable USVs designed for rapid assembly and distributed ISR.',
    programs: 'U.S. Navy / DIU / allied maritime ISR and littoral sensing demonstrations.',
    bottlenecks: ['SC-M14', 'SC-M30', 'SC-M40', 'SC-M43'],
    bottleneckTags: 'Batteries, connectors/harnesses, CIS sensors, edge NPUs',
    risks: 'Limited payload capacity and sea-state endurance vs. larger conventional USVs.',
  },
  {
    id: 'AS-M07',
    company: 'Sea Machines Robotics',
    domain: 'Maritime (USV/UUV)',
    hq: 'Boston, MA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'SM300 Autonomous Command & Control, Selkie USVs',
    moat: 'Retrofit autonomy stack converting existing commercial/naval hulls into remotely supervised vessels.',
    programs: 'U.S. military/coast-guard & commercial workboat autonomy integration projects.',
    bottlenecks: ['SC-M12', 'SC-M30', 'SC-M41', 'SC-M43'],
    bottleneckTags: 'IMUs, harnesses, LiDAR/thermal sensors, edge-AI NPUs',
    risks: 'Regulatory certification pace for mixed crewed/uncrewed traffic in congested waterways.',
  },
  {
    id: 'AS-M08',
    company: 'L3Harris Technologies',
    domain: 'Maritime (USV/UUV)',
    hq: 'Melbourne, FL, USA',
    alignment: 'U.S.',
    ownership: 'Public',
    ticker: 'LHX',
    platforms: 'Iver4 UUV, Mast / C-Worker ASV Family (via ASV Global heritage)',
    moat: 'Integrated EW, tactical comms, and maritime autonomy command-and-control payloads.',
    programs: 'U.S. & U.K. naval mine countermeasures (MCM) and autonomous surface/subsea support.',
    bottlenecks: ['SC-M09', 'SC-M10', 'SC-M12', 'SC-M31', 'SC-M37'],
    bottleneckTags: 'FPGAs, GaN RF, IMUs, RF test hardware, depot MRO',
    risks: 'Fixed-price contract margin pressure and multi-segment integration complexity.',
  },
  {
    id: 'AS-M09',
    company: 'Leidos',
    domain: 'Maritime (USV/UUV)',
    hq: 'Reston, VA, USA',
    alignment: 'U.S.',
    ownership: 'Public',
    ticker: 'LDOS',
    platforms: 'Sea Hunter / Seahawk (MDUSV), Overlord integration',
    moat: 'Long-range ASW USV systems integration and naval mission-software prime contracting.',
    programs: 'DARPA/ONR Sea Hunter heritage & U.S. Navy Medium/Large USV testing.',
    bottlenecks: ['SC-M09', 'SC-M17', 'SC-M35', 'SC-M37'],
    bottleneckTags: 'FPGAs, shipyard castings, marine propulsion, depot MRO',
    risks: 'Budgetary shifts in U.S. Navy Large/Medium USV acquisition timelines.',
  },
  {
    id: 'AS-M10',
    company: 'MARTAC (Maritime Tactical Systems)',
    domain: 'Maritime (USV/UUV)',
    hq: 'Melbourne, FL, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'MANTAS, Devil Ray (High-Speed Catamaran USVs)',
    moat: 'High-speed, low-profile swarming USVs fielded across naval experimentation exercises.',
    programs: 'U.S. Navy Task Force 59 & allied littoral/ISR fleet exercises.',
    bottlenecks: ['SC-M14', 'SC-M29', 'SC-M30', 'SC-M35'],
    bottleneckTags: 'Batteries, precision actuators, harnesses, propulsion',
    risks: 'Private scale limits vs. Tier-1 primes on sustained multi-year fleet production orders.',
  },
  {
    id: 'AS-M11',
    company: 'Kongsberg Gruppen',
    domain: 'Maritime (USV/UUV)',
    hq: 'Kongsberg, Norway',
    alignment: 'NATO / Norway',
    ownership: 'Public',
    ticker: 'KOG.OL',
    platforms: 'HUGIN / HUGIN Superior / HUGIN Endurance AUVs',
    moat: 'Gold-standard deep-sea synthetic-aperture sonar and autonomous seabed-warfare navigation.',
    programs: 'NATO / European navies subsea infrastructure protection & MCM programs.',
    bottlenecks: ['SC-M12', 'SC-M14', 'SC-M19', 'SC-M29'],
    bottleneckTags: 'Optical gyros/IMUs, batteries, optics, precision actuators',
    risks: 'High unit cost limits attritable deployment; tight European defense-manufacturing lead times.',
  },
  {
    id: 'AS-M12',
    company: 'Exail Technologies',
    domain: 'Maritime (USV/UUV)',
    hq: 'Paris / Saint-Germain-en-Laye, France',
    alignment: 'NATO / EU',
    ownership: 'Public',
    ticker: 'EXA.PA',
    platforms: 'DriX USV, Inspector 125, A18/UlyX AUVs, Phins INS',
    moat: 'Vertical integration from fiber-optic gyroscopes (FOG) to complete autonomous MCM toolboxes.',
    programs: 'Belgian-Dutch (rMCM) & French/allied mine-countermeasures mothership integrations.',
    bottlenecks: ['SC-M12', 'SC-M19', 'SC-M29', 'SC-M37'],
    bottleneckTags: 'Optical gyros/IMUs, optical fibers, actuators, MRO',
    risks: 'Smaller equity liquidity on Euronext Paris; execution pacing on multi-year European MCM contracts.',
  },
  {
    id: 'AS-M13',
    company: 'Saab AB',
    domain: 'Maritime (USV/UUV)',
    hq: 'Stockholm, Sweden',
    alignment: 'NATO / Sweden',
    ownership: 'Public',
    ticker: 'SAAB-B.ST',
    platforms: 'Double Eagle, AUV62-AT, Sabertooth (Hybrid AUV/ROV)',
    moat: 'Proven Baltic/cold-water undersea signature & MCM robotics integrated with naval combat systems.',
    programs: 'Swedish, NATO, and Indo-Pacific naval MCM & ASW training contracts.',
    bottlenecks: ['SC-M09', 'SC-M12', 'SC-M14', 'SC-M17'],
    bottleneckTags: 'Rad-hard electronics, IMUs, batteries, castings',
    risks: 'Cross-segment capacity competition across Gripen, GlobalEye, missiles, and naval robotics.',
  },
  {
    id: 'AS-M14',
    company: 'Elbit Systems',
    domain: 'Maritime (USV/UUV)',
    hq: 'Haifa, Israel',
    alignment: 'U.S. Ally / Israel',
    ownership: 'Public',
    ticker: 'ESLT',
    platforms: 'Seagull USV (ASW/MCM Multi-Mission)',
    moat: 'Modular payload integration (ASW sonar, EW, MCM) with combat-tested C4ISR links.',
    programs: 'Israeli & international naval MCM/ASW modernization programs.',
    bottlenecks: ['SC-M09', 'SC-M10', 'SC-M30', 'SC-M42'],
    bottleneckTags: 'FPGAs, GaN RF, harnesses, EO/IR gimbals',
    risks: 'Regional escalation and export-control sensitivities affecting European/global bids.',
  },
  {
    id: 'AS-M15',
    company: 'CSSC / Yunzhou Tech',
    domain: 'Maritime (USV/UUV)',
    hq: 'Beijing / Zhuhai, China (PRC)',
    alignment: 'PRC / State-Linked',
    ownership: 'State / Rival',
    ticker: 'State / Private (PRC)',
    platforms: 'JARI-USV, HSU-001 LDUUV, Yunzhou M75/L25 Swarm USVs',
    moat: 'Massive state shipbuilding scale, domestic battery/magnet supply chain, and swarm testing.',
    programs: 'PLA Navy maritime militia/MCM & coastal swarm-deterrence trials.',
    bottlenecks: ['SC-M01', 'SC-M03', 'SC-M09', 'SC-M14'],
    bottleneckTags: 'Advanced AI/HBM nodes, rad-hard FPGAs (domestic strength in magnets/batteries)',
    risks: 'Export-control curbs on frontier compute/EDA; opaque official testing vs. real operational reliability.',
  },
  {
    id: 'AS-M16',
    company: 'ARES Shipyard / Meteksan',
    domain: 'Maritime (USV/UUV)',
    hq: 'Antalya / Ankara, Türkiye',
    alignment: 'NATO / Türkiye',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'ULAQ Armed USV Family (ASuW / ASW / ISR)',
    moat: 'Rapid Turkish naval-composite hull construction paired with domestic Roketsan/Meteksan payloads.',
    programs: 'Turkish Naval Forces armed USV fielding and export outreach (MENA / Europe).',
    bottlenecks: ['SC-M10', 'SC-M19', 'SC-M35', 'SC-M42'],
    bottleneckTags: 'GaN RF, EO/IR optics, marine propulsion, gimbals',
    risks: 'Foreign subsystem export licensing on high-end propulsion and cooled IR sensors.',
  },

  // === AIR (CCA / ATTRITABLE / TACTICAL UAS) ===
  {
    id: 'AS-A01',
    company: 'Anduril Industries (Air)',
    domain: 'Air (CCA/UAS)',
    hq: 'Costa Mesa, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'YFQ-44A Fury (CCA), Altius 600/700, Ghost',
    moat: 'Rapid software-first CCA production architecture paired with Lattice mission autonomy.',
    programs: 'USAF CCA Increment 1 production selection (Jun 2026), Creech AFB delivery & live-fire tests (2026).',
    bottlenecks: ['SC-M01', 'SC-M05', 'SC-M14', 'SC-M29', 'SC-M43'],
    bottleneckTags: 'Small turbofans/actuators, batteries, rare-earth magnets, edge NPUs',
    risks: 'Transitioning from rapid prototypes to high-rate DoD sustainment, depot MRO, and airworthiness.',
  },
  {
    id: 'AS-A02',
    company: 'General Atomics Aeronautical Systems',
    domain: 'Air (CCA/UAS)',
    hq: 'Poway, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'YFQ-42A Vengeance (CCA), MQ-9B SkyGuardian / SeaGuardian',
    moat: 'Decades of operational MALE UAS certification, global MRO footprint, and live-fire weapon integration.',
    programs: 'USAF CCA Increment 1 production selection (Jun 2026), Creech AFB delivery & Dec 2026 AIM-120 live-fire test.',
    bottlenecks: ['SC-M07', 'SC-M10', 'SC-M30', 'SC-M37', 'SC-M42'],
    bottleneckTags: 'Aerospace Ti, GaN RF, harnesses, depot MRO, EO/IR gimbals',
    risks: 'Legacy cost structure vs. lower-cost attritable challengers in contested airspaces.',
  },
  {
    id: 'AS-A03',
    company: 'Kratos Defense & Security Solutions',
    domain: 'Air (CCA/UAS)',
    hq: 'San Diego, CA, USA',
    alignment: 'U.S.',
    ownership: 'Public',
    ticker: 'KTOS',
    platforms: 'XQ-58A Valkyrie, Thanatos, Target Drones',
    moat: 'Low-cost composite jet airframe manufacturing at scale for attritable loyal-wingman roles.',
    programs: 'USMC/USAF attritable collaborative aircraft experimentation & target-drone production.',
    bottlenecks: ['SC-M05', 'SC-M07', 'SC-M29', 'SC-M32'],
    bottleneckTags: 'Small turbofans/energetics, Ti forgings, actuators, coatings',
    risks: 'Missing USAF CCA Increment 1 prime slot; valuation sensitivity to Increment 2 awards.',
  },
  {
    id: 'AS-A04',
    company: 'Shield AI',
    domain: 'Air (CCA/UAS)',
    hq: 'San Diego, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'V-BAT (Group 3 VTOL UAS), Hivemind Pilot',
    moat: 'GPS- and comms-denied autonomous flight pilot (Hivemind) operating across diverse airframes.',
    programs: 'U.S. Coast Guard/USMC/SOCOM V-BAT deployments; USAF/allied AI-pilot flight trials.',
    bottlenecks: ['SC-M12', 'SC-M14', 'SC-M40', 'SC-M42', 'SC-M43'],
    bottleneckTags: 'IMUs, batteries, EO/IR sensors, gimbals, edge-AI NPUs',
    risks: 'High R&D burn vs. hardware manufacturing scale; competition from captive OEM autonomy stacks.',
  },
  {
    id: 'AS-A05',
    company: 'AeroVironment (incl. BlueHalo)',
    domain: 'Air (CCA/UAS)',
    hq: 'Arlington, VA, USA',
    alignment: 'U.S.',
    ownership: 'Public',
    ticker: 'AVAV',
    platforms: 'Switchblade 300/600, Jump 20, LOCUST cUAS / BlueHalo Space & EW',
    moat: 'Combines high-volume loitering munitions with BlueHalo cUAS, directed energy, space, and EW (closed May 2025).',
    programs: 'U.S. Army LASSO / Replicator loitering munitions & allied cUAS/space deployments.',
    bottlenecks: ['SC-M05', 'SC-M14', 'SC-M19', 'SC-M29', 'SC-M42'],
    bottleneckTags: 'Warhead/energetics, batteries, optics, actuators, gimbals',
    risks: 'Post-merger integration of ~$4.1B BlueHalo transaction & share-lockup/margin execution.',
  },
  {
    id: 'AS-A06',
    company: 'Boeing (Defense, Space & Security)',
    domain: 'Air (CCA/UAS)',
    hq: 'Arlington, VA, USA',
    alignment: 'U.S. / AUKUS',
    ownership: 'Public',
    ticker: 'BA',
    platforms: 'MQ-28 Ghost Bat, MQ-25 Stingray',
    moat: 'Carrier-deck certification (MQ-25) and Royal Australian Air Force loyal-wingman co-development.',
    programs: 'U.S. Navy MQ-25 tanker program & RAAF MQ-28 Ghost Bat production/integration.',
    bottlenecks: ['SC-M07', 'SC-M29', 'SC-M30', 'SC-M37'],
    bottleneckTags: 'Aerospace Ti, actuators, harnesses, depot MRO',
    risks: 'Corporate balance-sheet pressure and fixed-price defense program cost overruns.',
  },
  {
    id: 'AS-A07',
    company: 'Lockheed Martin',
    domain: 'Air (CCA/UAS)',
    hq: 'Bethesda, MD, USA',
    alignment: 'U.S.',
    ownership: 'Public',
    ticker: 'LMT',
    platforms: 'Vectis / Skunk Works Loyal Wingman Concepts, X-62A Autonomy Testbed',
    moat: 'F-35/F-22 manned-unmanned teaming integration, open mission systems, and Skunk Works classified heritage.',
    programs: 'USAF ACE/CCA Increment 2 positioning & manned-unmanned sensor-fusion integration.',
    bottlenecks: ['SC-M01', 'SC-M09', 'SC-M10', 'SC-M37'],
    bottleneckTags: 'Rare-earth magnets, FPGAs, GaN RF, depot MRO',
    risks: 'Cost-structure hurdles when competing for high-volume attritable Increment 2 platforms.',
  },
  {
    id: 'AS-A08',
    company: 'Northrop Grumman',
    domain: 'Air (CCA/UAS)',
    hq: 'Falls Church, VA, USA',
    alignment: 'U.S.',
    ownership: 'Public',
    ticker: 'NOC',
    platforms: 'MQ-4C Triton, RQ-4 Global Hawk, Model 437 (Scaled Composites)',
    moat: 'High-altitude, long-endurance (HALE) ISR certification and stealth low-observable airframe heritage.',
    programs: 'U.S. Navy MQ-4C Triton maritime ISR; CCA Increment 2 concept positioning.',
    bottlenecks: ['SC-M07', 'SC-M10', 'SC-M13', 'SC-M37'],
    bottleneckTags: 'Ti forgings, GaN RF/AESA, composites, depot MRO',
    risks: 'High unit acquisition cost constrains attritable/swarm volume applicability.',
  },
  {
    id: 'AS-A09',
    company: 'Skydio',
    domain: 'Air (CCA/UAS)',
    hq: 'San Mateo, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Skydio X10D (NDAA-Compliant sUAS)',
    moat: 'Vision-based obstacle avoidance & edge-AI autonomy built for §889 / NDAA non-PRC compliance.',
    programs: 'U.S. Army Short-Range Reconnaissance (SRR) & law-enforcement/allied sUAS fleets.',
    bottlenecks: ['SC-M14', 'SC-M40', 'SC-M41', 'SC-M43'],
    bottleneckTags: 'Battery cells, CIS sensors, thermal FPAs, edge-AI NPUs',
    risks: 'Unit-cost disadvantage vs. commercial PRC-built FPV drones in high-attrition combat.',
  },
  {
    id: 'AS-A10',
    company: 'Baykar',
    domain: 'Air (CCA/UAS)',
    hq: 'Istanbul, Türkiye',
    alignment: 'NATO / Türkiye',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Bayraktar TB2, Akinci, Kizilelma (Uncrewed Fighter)',
    moat: 'High-volume combat-proven export engine with rapid battlefield-driven iteration cycles.',
    programs: 'Turkish Armed Forces & 30+ international export customers across MENA/Europe/Africa.',
    bottlenecks: ['SC-M10', 'SC-M19', 'SC-M37', 'SC-M42'],
    bottleneckTags: 'Turbofan engines, EO/IR optics, RF comms, gimbals',
    risks: 'Foreign turbofan/engine import dependencies and Western subsystem export restrictions.',
  },
  {
    id: 'AS-A11',
    company: 'Israel Aerospace Industries (IAI)',
    domain: 'Air (CCA/UAS)',
    hq: 'Lod, Israel',
    alignment: 'U.S. Ally / Israel',
    ownership: 'State / Rival',
    ticker: 'State-Owned (Israel)',
    platforms: 'Heron TP, Harop / Harpy (Loitering Munitions)',
    moat: 'Decades of SEAD/loitering-munition operational combat history and multi-domain sensor suites.',
    programs: 'IDF, German Bundeswehr Heron TP lease, & global allied ISR/strike exports.',
    bottlenecks: ['SC-M05', 'SC-M09', 'SC-M10', 'SC-M42'],
    bottleneckTags: 'Energetics, FPGAs, GaN RF, cooled EO/IR gimbals',
    risks: 'Geopolitical export constraints and state-ownership capital allocation limits.',
  },
  {
    id: 'AS-A12',
    company: 'Airbus Defence and Space',
    domain: 'Air (CCA/UAS)',
    hq: 'Taufkirchen, Germany / Toulouse, France',
    alignment: 'NATO / EU',
    ownership: 'Public',
    ticker: 'AIR.PA',
    platforms: 'Wingman Concept, Eurodrone (MALE), Remote Carriers (FCAS)',
    moat: 'European sovereign air-combat prime anchoring FCAS Remote Carriers & coalition certification.',
    programs: 'FCAS / SCAF Next-Gen Weapon System & German/French/Spanish Eurodrone development.',
    bottlenecks: ['SC-M07', 'SC-M09', 'SC-M31', 'SC-M37'],
    bottleneckTags: 'Ti forgings, FPGAs, RF test hardware, depot MRO',
    risks: 'Multi-nation workshare friction slowing prototype-to-production timelines.',
  },

  // === CROSS-DOMAIN AUTONOMY STACKS & UGVs ===
  {
    id: 'AS-X01',
    company: 'Anduril Industries (Lattice)',
    domain: 'Autonomy / UGVs',
    hq: 'Costa Mesa, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Lattice OS / Lattice for Mission Autonomy',
    moat: 'Unified sensor-to-shooter C2 mesh connecting air, maritime, ground, and counter-UAS hardware.',
    programs: 'U.S. Army IVAS/SBMC software transitions, cUAS, CCA, and Ghost Shark integration.',
    bottlenecks: ['SC-M03', 'SC-M09', 'SC-M30', 'SC-M43'],
    bottleneckTags: 'Compute/HBM, FPGAs, tactical comms, edge-AI NPUs',
    risks: 'Interoperability resistance from legacy prime proprietary combat-management systems.',
  },
  {
    id: 'AS-X02',
    company: 'Shield AI (Hivemind)',
    domain: 'Autonomy / UGVs',
    hq: 'San Diego, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Hivemind Autonomy Pilot SDK',
    moat: 'Hardware-agnostic AI pilot enabling teaming and navigation without GPS, comms, or human operators.',
    programs: 'Third-party jet, UAS, and maritime-autonomy software integration partnerships.',
    bottlenecks: ['SC-M03', 'SC-M12', 'SC-M43'],
    bottleneckTags: 'Edge compute, tactical IMUs, RF-hardened NPUs',
    risks: 'Software-only monetization cycles vs. hardware programs of record.',
  },
  {
    id: 'AS-X03',
    company: 'Palantir Technologies',
    domain: 'Autonomy / UGVs',
    hq: 'Denver, CO, USA',
    alignment: 'U.S.',
    ownership: 'Public',
    ticker: 'PLTR',
    platforms: 'Maven Smart System (MSS), AIP, TITAN Ground Station',
    moat: 'Entrenched operational AI data ontology & targeting workflow layer across combatant commands.',
    programs: 'U.S. Army TITAN prime contract & DoD Maven Smart System enterprise scaling.',
    bottlenecks: ['SC-M03', 'SC-M16', 'SC-M43'],
    bottleneckTags: 'HBM/AI compute, commercial EO/SAR constellations, edge nodes',
    risks: 'High equity valuation expectations; dependence on continued DoD software-budget growth.',
  },
  {
    id: 'AS-X04',
    company: 'Applied Intuition',
    domain: 'Autonomy / UGVs',
    hq: 'Mountain View, CA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'Vehicle OS, Simulation & Verification Toolchain (Axion)',
    moat: 'Commercial automotive autonomy simulation scale repurposed for DoD ground/air/maritime testing.',
    programs: 'U.S. Army/DIU digital-twin autonomy testing & validation contracts.',
    bottlenecks: ['SC-M03', 'SC-M12', 'SC-M43'],
    bottleneckTags: 'AI compute/GPUs, sensor simulation models, edge NPUs',
    risks: 'Bridging synthetic simulation accuracy to real-world EW-degraded battlefield edge cases.',
  },
  {
    id: 'AS-X05',
    company: 'Helsing',
    domain: 'Autonomy / UGVs',
    hq: 'Munich, Germany / London, UK',
    alignment: 'NATO / EU',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'AI Software-Defined Defense Stack, HX-2 Strike Drone',
    moat: 'European sovereign AI perception/EW software deployed onto legacy armored vehicles and drones.',
    programs: 'German Eurofighter EW upgrades, Franco-German FCAS AI, & Ukraine battlefield deployments.',
    bottlenecks: ['SC-M03', 'SC-M14', 'SC-M40', 'SC-M43'],
    bottleneckTags: 'AI compute, batteries, EO sensors, edge-AI NPUs',
    risks: 'Fragmented European defense procurement and competition from entrenched national primes.',
  },
  {
    id: 'AS-X06',
    company: 'Overland AI',
    domain: 'Autonomy / UGVs',
    hq: 'Seattle, WA, USA',
    alignment: 'U.S.',
    ownership: 'Private',
    ticker: 'Private',
    platforms: 'OverDrive Autonomy Stack, ULTRA Tactical UGV',
    moat: 'Off-road GPS-denied high-speed ground-vehicle autonomy built from DARPA RACER heritage.',
    programs: 'U.S. Army Robotic Combat Vehicle (RCV) & autonomous logistics prototyping.',
    bottlenecks: ['SC-M12', 'SC-M14', 'SC-M41', 'SC-M43'],
    bottleneckTags: 'IMUs, batteries, LiDAR/thermal sensors, edge NPUs',
    risks: 'Early commercialization stage; ground-mobility terrain failure modes under EW jamming.',
  },
  {
    id: 'AS-X07',
    company: 'Milrem Robotics',
    domain: 'Autonomy / UGVs',
    hq: 'Tallinn, Estonia (Majority-owned by UAE EDGE Group)',
    alignment: 'NATO / UAE',
    ownership: 'Private',
    ticker: 'Private (EDGE Majority)',
    platforms: 'THeMIS UGV, Type-X Robotic Combat Vehicle',
    moat: 'Most-exported modular tracked UGV in Europe/NATO with weapon-station & logistics kits.',
    programs: 'Fielded in 16+ countries incl. Ukraine & European/UK THeMIS combat-UGV teaming.',
    bottlenecks: ['SC-M14', 'SC-M29', 'SC-M30', 'SC-M37'],
    bottleneckTags: 'Batteries, precision actuators, harnesses, MRO',
    risks: 'UAE EDGE majority ownership introduces extra CFIUS/NATO export-clearance scrutiny; physical facility threats.',
  },
  {
    id: 'AS-X08',
    company: 'Rheinmetall AG',
    domain: 'Autonomy / UGVs',
    hq: 'Düsseldorf, Germany',
    alignment: 'NATO / EU',
    ownership: 'Public',
    ticker: 'RHM.DE',
    platforms: 'Mission Master SP / XT / CXT Autonomous UGVs, PATH Autonomy Kit',
    moat: 'Scale-leading European armored-vehicle manufacturing, munitions capacity, and NATO depot MRO.',
    programs: 'German/European/allied unmanned ground logistics, fire-support & force-protection trials.',
    bottlenecks: ['SC-M06', 'SC-M07', 'SC-M29', 'SC-M34', 'SC-M37'],
    bottleneckTags: 'Munitions/energetics, forgings, actuators, barrels, depot MRO',
    risks: 'Heavy demand backlog across artillery/vehicles competes for engineering & factory capacity.',
  },
];

let asState = {
  domain: 'ALL',
  ownership: 'ALL',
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

function getFilteredLeaders() {
  const q = String(asState.searchText || '').trim().toLowerCase();
  return AUTONOMOUS_LEADERS.filter(item => {
    if (asState.domain !== 'ALL' && item.domain !== asState.domain) return false;
    if (asState.ownership !== 'ALL' && item.ownership !== asState.ownership) return false;
    if (!q) return true;
    const blob = [
      item.company, item.hq, item.alignment, item.ownership, item.ticker,
      item.platforms, item.moat, item.programs, item.bottlenecks.join(' '),
      item.bottleneckTags, item.risks,
    ].join(' ').toLowerCase();
    return blob.includes(q);
  });
}

function ownershipBadgeClass(own) {
  if (own === 'Public') return 'border-[#2F7D57] bg-[#0B1C14] text-[#6EE7B7]';
  if (own === 'State / Rival') return 'border-[#D64550] bg-[#1E0C0F] text-[#FCA5A5]';
  return 'border-[#5D7F9E] bg-[#101A24] text-[#93C5FD]';
}

function domainAccent(dom) {
  if (dom.startsWith('Maritime')) return '#4FA3D1';
  if (dom.startsWith('Air')) return '#E09F3E';
  return '#B280D9';
}

export function renderAutonomousSystemsHtml() {
  const items = getFilteredLeaders();
  const counts = {
    total: AUTONOMOUS_LEADERS.length,
    maritime: AUTONOMOUS_LEADERS.filter(x => x.domain === 'Maritime (USV/UUV)').length,
    air: AUTONOMOUS_LEADERS.filter(x => x.domain === 'Air (CCA/UAS)').length,
    ugv: AUTONOMOUS_LEADERS.filter(x => x.domain === 'Autonomy / UGVs').length,
    pub: AUTONOMOUS_LEADERS.filter(x => x.ownership === 'Public').length,
    priv: AUTONOMOUS_LEADERS.filter(x => x.ownership === 'Private').length,
    rival: AUTONOMOUS_LEADERS.filter(x => x.ownership === 'State / Rival').length,
  };

  const domainPills = AUTONOMOUS_DOMAINS.map(d => {
    const active = asState.domain === d;
    return `<button type="button" data-as-domain="${esc(d)}" class="px-2.5 py-1 border text-[10px] font-mono uppercase whitespace-nowrap ${active ? 'border-[#5D7F9E] bg-[#141E28] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(d)}</button>`;
  }).join('');

  const ownerPills = OWNERSHIP_FILTERS.map(o => {
    const active = asState.ownership === o;
    return `<button type="button" data-as-owner="${esc(o)}" class="px-2 py-1 border text-[10px] font-mono uppercase whitespace-nowrap ${active ? 'border-[#2F7D57] bg-[#0B1C14] text-[#6EE7B7]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(o)}</button>`;
  }).join('');

  const cardsHtml = items.length
    ? items.map(item => `
        <article class="border border-[#1E1E24] bg-[#08080A] p-3.5 space-y-2.5" style="border-left: 3px solid ${domainAccent(item.domain)};">
          <div class="flex flex-wrap items-start justify-between gap-2 border-b border-[#14141A] pb-2">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-sm font-semibold text-[#E8E8EC]">${esc(item.company)}</h3>
                <span class="px-1.5 py-0.5 border text-[9px] font-mono uppercase ${ownershipBadgeClass(item.ownership)}">${esc(item.ownership)}</span>
                <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#E8E8EC]">${esc(item.ticker)}</span>
              </div>
              <div class="text-[10px] font-mono text-[#8E8E98] mt-0.5">${esc(item.hq)} &middot; ${esc(item.alignment)} &middot; ${esc(item.domain)}</div>
            </div>
            <span class="text-[9px] font-mono text-[#5E5E68]">${esc(item.id)}</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] leading-relaxed">
            <div class="border border-[#14141A] bg-[#0B0B0F] p-2">
              <div class="text-[9px] font-mono uppercase tracking-wider text-[#4FA3D1] mb-0.5">Flagship Platform(s)</div>
              <div class="text-[#E8E8EC]">${esc(item.platforms)}</div>
            </div>
            <div class="border border-[#14141A] bg-[#0B0B0F] p-2">
              <div class="text-[9px] font-mono uppercase tracking-wider text-[#B280D9] mb-0.5">Core Autonomy Moat</div>
              <div class="text-[#C8C8D2]">${esc(item.moat)}</div>
            </div>
            <div class="border border-[#14141A] bg-[#0B0B0F] p-2">
              <div class="text-[9px] font-mono uppercase tracking-wider text-[#2F9E6E] mb-0.5">Verified Key Program(s)</div>
              <div class="text-[#C8C8D2]">${esc(item.programs)}</div>
            </div>
            <div class="border border-[#14141A] bg-[#0B0B0F] p-2">
              <div class="text-[9px] font-mono uppercase tracking-wider text-[#D64550] mb-0.5">Key Risks / Caveats</div>
              <div class="text-[#C8C8D2]">${esc(item.risks)}</div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] font-mono">
            <span class="text-[#C47E2C] uppercase text-[9px] tracking-wider">Linked Bottlenecks:</span>
            ${item.bottlenecks.map(sc => `<span class="px-1.5 py-0.5 border border-[#4A3519] bg-[#1C140A] text-[#FCD34D] text-[9px]">${esc(sc)}</span>`).join('')}
            <span class="text-[#8E8E98] ml-1">&mdash; ${esc(item.bottleneckTags)}</span>
          </div>
        </article>`).join('')
    : `<div class="border border-[#1E1E24] bg-[#08080A] p-4 text-[11px] font-mono text-[#8E8E98]">No autonomous systems leaders match the current filter.</div>`;

  return `
    <div class="space-y-3">
      <!-- Header -->
      <div class="border border-[#1E1E24] bg-[#08080A] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5D7F9E]">GTRAX Cross-Sectional Benchmarks // Unclassified Reference</div>
          <h2 class="text-base font-semibold text-[#E8E8EC]">Autonomous Systems Leader Matrix</h2>
          <p class="text-[11px] text-[#9E9EA8] mt-0.5">Verified cross-sectional map of maritime (USV/UUV), air (CCA/UAS), and cross-domain autonomy/UGV leaders tied directly to GTRAX <code>SC-M*</code> supply-chain bottlenecks.</p>
        </div>
        <div class="flex flex-wrap gap-1.5 text-[10px] font-mono shrink-0">
          <span class="px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[#E8E8EC]">${counts.total} LEADERS</span>
          <span class="px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[#4FA3D1]">${counts.maritime} MARITIME</span>
          <span class="px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[#E09F3E]">${counts.air} AIR</span>
          <span class="px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[#B280D9]">${counts.ugv} STACK/UGV</span>
        </div>
      </div>

      <!-- Synthesis Banner -->
      <div class="border border-[#2A2A32] bg-[#0E1318] p-3 flex flex-col md:flex-row md:items-center justify-between gap-2 text-[11px]">
        <div class="text-[#C8C8D2]">
          <span class="font-mono uppercase text-[9px] tracking-wider text-[#E09F3E] mr-2">Core Synthesis</span>
          Software-defined challengers lead rapid prototyping and mission autonomy, while incumbent primes hold flight certification, scale manufacturing, and depot MRO. <strong class="text-[#E8E8EC]">Hardware bottlenecks (batteries, small turbofans, rare-earth magnets, RF/EW-hardened edge compute, actuators, and MRO) dominate over raw autonomy demos.</strong>
        </div>
        <span class="px-2 py-1 border border-[#4A3519] bg-[#1C140A] text-[#FCD34D] text-[9px] font-mono uppercase whitespace-nowrap shrink-0">Market Corollary: correlation &ne; causation</span>
      </div>

      <!-- Filters -->
      <div class="border border-[#1E1E24] bg-[#08080A] p-3 space-y-2.5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div class="flex flex-wrap gap-1">${domainPills}</div>
          <input id="as-search-input" type="search" value="${esc(asState.searchText)}" placeholder="Search company, ticker, platform, program, SC-M*..." class="sm:w-72 px-2.5 py-1 text-[11px] font-mono bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] focus:outline-none focus:border-[#5D7F9E]" />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#14141A]">
          <div class="flex flex-wrap items-center gap-1">
            <span class="text-[9px] font-mono uppercase text-[#5E5E68] mr-1">Ownership:</span>
            ${ownerPills}
          </div>
          <span class="text-[10px] font-mono text-[#8E8E98]">Showing <strong class="text-[#E8E8EC]">${items.length}</strong> of ${counts.total} (${counts.pub} Public &middot; ${counts.priv} Private &middot; ${counts.rival} State/Rival)</span>
        </div>
      </div>

      <!-- Cards -->
      <div id="as-leader-cards" class="space-y-2.5">${cardsHtml}</div>
    </div>
  `;
}

export function renderAutonomousSystems() {
  const root = document.getElementById('tab-autonomous_systems');
  if (!root) return;
  root.innerHTML = renderAutonomousSystemsHtml();

  root.querySelectorAll('[data-as-domain]').forEach(btn => {
    btn.addEventListener('click', () => {
      asState.domain = btn.getAttribute('data-as-domain') || 'ALL';
      renderAutonomousSystems();
    });
  });

  root.querySelectorAll('[data-as-owner]').forEach(btn => {
    btn.addEventListener('click', () => {
      asState.ownership = btn.getAttribute('data-as-owner') || 'ALL';
      renderAutonomousSystems();
    });
  });

  const searchEl = document.getElementById('as-search-input');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      asState.searchText = e.target.value || '';
      const pos = e.target.selectionStart || 0;
      renderAutonomousSystems();
      const refocused = document.getElementById('as-search-input');
      if (refocused) {
        refocused.focus();
        try { refocused.setSelectionRange(pos, pos); } catch (_) {}
      }
    });
  }
}
