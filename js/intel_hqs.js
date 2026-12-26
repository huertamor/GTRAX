// GTRAX v2.36 — Publicly Documented National Security & Intelligence Agency Main Offices (Unclassified)
// Strictly public government/reference main office coordinates across all 55 tracked countries (CP-01–CP-55) + NATO HQ.
// NO private residences, tactical sites, or non-public locations.

export const INTEL_HQ_NODES = [
  // CP-01 United States
  { id: 'HQ-US-DOD', name: 'The Pentagon (DoD / DoW HQ)', country: 'United States', cpId: 'CP-01', type: 'Defense Ministry', city: 'Arlington, VA', lat: 38.8719, lon: -77.0563, source: 'defense.gov (public HQ)' },
  { id: 'HQ-US-CIA', name: 'CIA — George Bush Center for Intelligence', country: 'United States', cpId: 'CP-01', type: 'Intel', city: 'Langley, VA', lat: 38.9517, lon: -77.1467, source: 'cia.gov (public HQ)' },
  { id: 'HQ-US-NSA', name: 'NSA / U.S. Cyber Command HQ', country: 'United States', cpId: 'CP-01', type: 'Cyber/Signals', city: 'Fort Meade, MD', lat: 39.1089, lon: -76.7713, source: 'nsa.gov (public HQ)' },
  { id: 'HQ-US-ODNI', name: 'Office of the Director of National Intelligence (ODNI)', country: 'United States', cpId: 'CP-01', type: 'Joint/Alliance HQ', city: 'McLean, VA', lat: 38.9325, lon: -77.1773, source: 'dni.gov (public HQ)' },
  { id: 'HQ-US-DIA', name: 'Defense Intelligence Agency (DIA HQ)', country: 'United States', cpId: 'CP-01', type: 'Intel', city: 'Washington, D.C. (JBAB)', lat: 38.8286, lon: -77.0155, source: 'dia.mil (public HQ)' },
  { id: 'HQ-US-NGA', name: 'National Geospatial-Intelligence Agency (NGA)', country: 'United States', cpId: 'CP-01', type: 'Intel', city: 'Springfield, VA', lat: 38.7544, lon: -77.1964, source: 'nga.mil (public HQ)' },
  { id: 'HQ-US-DOS', name: 'U.S. Dept. of State (Harry S. Truman Bldg)', country: 'United States', cpId: 'CP-01', type: 'Joint/Alliance HQ', city: 'Washington, D.C.', lat: 38.8947, lon: -77.0478, source: 'state.gov (public HQ)' },
  { id: 'HQ-US-DHS', name: 'U.S. Dept. of Homeland Security (St. Elizabeths)', country: 'United States', cpId: 'CP-01', type: 'Defense Ministry', city: 'Washington, D.C.', lat: 38.8535, lon: -76.9964, source: 'dhs.gov (public HQ)' },

  // NATO HQ
  { id: 'HQ-NATO', name: 'NATO Headquarters', country: 'NATO / Alliance', cpId: 'CP-11', type: 'Joint/Alliance HQ', city: 'Brussels, Belgium', lat: 50.8796, lon: 4.4269, source: 'nato.int (public HQ)' },

  // CP-37 United Kingdom
  { id: 'HQ-UK-MOD', name: 'UK Ministry of Defence (Main Building)', country: 'United Kingdom', cpId: 'CP-37', type: 'Defense Ministry', city: 'London', lat: 51.5034, lon: -0.1257, source: 'gov.uk (public HQ)' },
  { id: 'HQ-UK-MI6', name: 'SIS / MI6 (Vauxhall Cross)', country: 'United Kingdom', cpId: 'CP-37', type: 'Intel', city: 'London', lat: 51.4872, lon: -0.1243, source: 'sis.gov.uk (public HQ)' },
  { id: 'HQ-UK-MI5', name: 'MI5 — Security Service (Thames House)', country: 'United Kingdom', cpId: 'CP-37', type: 'Intel', city: 'London', lat: 51.4945, lon: -0.1268, source: 'mi5.gov.uk (public HQ)' },
  { id: 'HQ-UK-GCHQ', name: 'GCHQ (The Doughnut)', country: 'United Kingdom', cpId: 'CP-37', type: 'Cyber/Signals', city: 'Cheltenham', lat: 51.8995, lon: -2.1240, source: 'gchq.gov.uk (public HQ)' },

  // CP-38 France
  { id: 'HQ-FR-BAL', name: 'Hexagone Balard (Ministry of Armed Forces)', country: 'France', cpId: 'CP-38', type: 'Defense Ministry', city: 'Paris', lat: 48.8358, lon: 2.2756, source: 'defense.gouv.fr (public HQ)' },
  { id: 'HQ-FR-DGSE', name: 'DGSE (Mortier Barracks)', country: 'France', cpId: 'CP-38', type: 'Intel', city: 'Paris', lat: 48.8768, lon: 2.4050, source: 'dgse.gouv.fr (public HQ)' },
  { id: 'HQ-FR-DGSI', name: 'DGSI (Levallois-Perret)', country: 'France', cpId: 'CP-38', type: 'Intel', city: 'Levallois-Perret', lat: 48.8947, lon: 2.2869, source: 'interieur.gouv.fr (public HQ)' },

  // CP-39 Germany
  { id: 'HQ-DE-BMVG', name: 'BMVg (Federal Ministry of Defence)', country: 'Germany', cpId: 'CP-39', type: 'Defense Ministry', city: 'Berlin', lat: 52.5078, lon: 13.3596, source: 'bmvg.de (public HQ)' },
  { id: 'HQ-DE-BND', name: 'BND (Federal Intelligence Service HQ)', country: 'Germany', cpId: 'CP-39', type: 'Intel', city: 'Berlin', lat: 52.5335, lon: 13.3766, source: 'bnd.bund.de (public HQ)' },
  { id: 'HQ-DE-BFV', name: 'BfV (Federal Office for Constitutional Protection)', country: 'Germany', cpId: 'CP-39', type: 'Intel', city: 'Cologne', lat: 51.0156, lon: 6.8906, source: 'verfassungsschutz.de (public HQ)' },

  // CP-40 Italy
  { id: 'HQ-IT-MOD', name: 'Ministry of Defence (Palazzo Baracchini)', country: 'Italy', cpId: 'CP-40', type: 'Defense Ministry', city: 'Rome', lat: 41.9016, lon: 12.4912, source: 'difesa.it (public HQ)' },
  { id: 'HQ-IT-DIS', name: 'DIS / AISE (Italian Intelligence HQ)', country: 'Italy', cpId: 'CP-40', type: 'Intel', city: 'Rome', lat: 41.8947, lon: 12.4811, source: 'sicurezzanazionale.gov.it (public HQ)' },

  // CP-03 Russia
  { id: 'HQ-RU-MOD', name: 'Russian Ministry of Defence (Frunzenskaya)', country: 'Russia', cpId: 'CP-03', type: 'Defense Ministry', city: 'Moscow', lat: 55.7241, lon: 37.5880, source: 'Public govt reference' },
  { id: 'HQ-RU-FSB', name: 'FSB HQ (Lubyanka)', country: 'Russia', cpId: 'CP-03', type: 'Intel', city: 'Moscow', lat: 55.7602, lon: 37.6285, source: 'Public govt reference' },
  { id: 'HQ-RU-SVR', name: 'SVR (Foreign Intelligence Service HQ)', country: 'Russia', cpId: 'CP-03', type: 'Intel', city: 'Moscow (Yasenevo)', lat: 55.5882, lon: 37.5150, source: 'Public reference' },
  { id: 'HQ-RU-GRU', name: 'GRU / Main Directorate (Khoroshevskoye)', country: 'Russia', cpId: 'CP-03', type: 'Intel', city: 'Moscow', lat: 55.7764, lon: 37.5317, source: 'Public reference' },

  // CP-02 China (PRC)
  { id: 'HQ-CN-MOD', name: 'CMC / Ministry of National Defense (Bayi Bldg)', country: 'China (PRC)', cpId: 'CP-02', type: 'Defense Ministry', city: 'Beijing', lat: 39.9087, lon: 116.3227, source: 'mod.gov.cn (public reference)' },
  { id: 'HQ-CN-MSS', name: 'Ministry of State Security (MSS)', country: 'China (PRC)', cpId: 'CP-02', type: 'Intel', city: 'Beijing', lat: 39.9062, lon: 116.3972, source: 'Public reference (district level)' },

  // CP-04 Ukraine
  { id: 'HQ-UA-HUR', name: 'HUR / Defense Intelligence of Ukraine', country: 'Ukraine', cpId: 'CP-04', type: 'Intel', city: 'Kyiv', lat: 50.4712, lon: 30.5262, source: 'gur.gov.ua (public reference)' },
  { id: 'HQ-UA-SBU', name: 'SBU (Security Service of Ukraine)', country: 'Ukraine', cpId: 'CP-04', type: 'Intel', city: 'Kyiv', lat: 50.4519, lon: 30.5144, source: 'ssu.gov.ua (public HQ)' },

  // CP-05 Israel
  { id: 'HQ-IL-MOD', name: 'HaKirya (Israel Ministry of Defense / IDF HQ)', country: 'Israel', cpId: 'CP-05', type: 'Defense Ministry', city: 'Tel Aviv', lat: 32.0750, lon: 34.7894, source: 'mod.gov.il (public HQ)' },
  { id: 'HQ-IL-MOS', name: 'Mossad HQ (Glilot)', country: 'Israel', cpId: 'CP-05', type: 'Intel', city: 'Herzliya / Tel Aviv', lat: 32.1489, lon: 34.8047, source: 'Public reference (district)' },

  // CP-06 Iran
  { id: 'HQ-IR-MOD', name: 'Iran Ministry of Defense / Armed Forces HQ', country: 'Iran', cpId: 'CP-06', type: 'Defense Ministry', city: 'Tehran', lat: 35.7219, lon: 51.4044, source: 'Public reference (city)' },
  { id: 'HQ-IR-MOIS', name: 'MOIS (Ministry of Intelligence)', country: 'Iran', cpId: 'CP-06', type: 'Intel', city: 'Tehran', lat: 35.7153, lon: 51.4300, source: 'Public reference (city)' },

  // Remaining tracked countries (CP-07..CP-55) — public ministry/agency main offices
  { id: 'HQ-TW-MND', name: 'MND / NSB (Taiwan Defense & National Security)', country: 'Taiwan', cpId: 'CP-07', type: 'Defense Ministry', city: 'Taipei', lat: 25.0789, lon: 121.5450, source: 'mnd.gov.tw (public HQ)' },
  { id: 'HQ-JP-MOD', name: 'Japan Ministry of Defense (Ichigaya)', country: 'Japan', cpId: 'CP-08', type: 'Defense Ministry', city: 'Tokyo', lat: 35.6932, lon: 139.7280, source: 'mod.go.jp (public HQ)' },
  { id: 'HQ-KR-NIS', name: 'ROK MND / NIS (National Intelligence Service)', country: 'South Korea', cpId: 'CP-09', type: 'Intel', city: 'Seoul', lat: 37.4650, lon: 127.0819, source: 'nis.go.kr (public HQ)' },
  { id: 'HQ-AU-ASD', name: 'Russell Offices (Australian DoD / ASD)', country: 'Australia', cpId: 'CP-10', type: 'Cyber/Signals', city: 'Canberra', lat: -35.2974, lon: 149.1510, source: 'defence.gov.au (public HQ)' },
  { id: 'HQ-PL-MOD', name: 'Poland Ministry of National Defence / ABW', country: 'Poland / NATO East', cpId: 'CP-11', type: 'Defense Ministry', city: 'Warsaw', lat: 52.2165, lon: 21.0221, source: 'gov.pl (public HQ)' },
  { id: 'HQ-TR-MIT', name: 'MİT HQ (KALE — National Intelligence Org)', country: 'Türkiye', cpId: 'CP-12', type: 'Intel', city: 'Ankara', lat: 39.8975, lon: 32.6844, source: 'mit.gov.tr (public HQ)' },
  { id: 'HQ-SA-MOD', name: 'Saudi Ministry of Defense / GIP', country: 'Saudi Arabia', cpId: 'CP-13', type: 'Defense Ministry', city: 'Riyadh', lat: 24.6911, lon: 46.7097, source: 'Public reference' },
  { id: 'HQ-BR-ABIN', name: 'ABIN (Brazilian Intelligence Agency HQ)', country: 'Brazil', cpId: 'CP-14', type: 'Intel', city: 'Brasília', lat: -15.8058, lon: -47.9261, source: 'gov.br/abin (public HQ)' },
  { id: 'HQ-MX-CNI', name: 'SEDENA / CNI (National Intelligence Center)', country: 'Mexico', cpId: 'CP-15', type: 'Intel', city: 'Mexico City', lat: 19.3075, lon: -99.2089, source: 'gob.mx (public HQ)' },
  { id: 'HQ-CA-CSIS', name: 'CSIS / CSE (Canada Security & Signals)', country: 'Arctic / Canada–Nordics', cpId: 'CP-16', type: 'Cyber/Signals', city: 'Ottawa', lat: 45.4480, lon: -75.6030, source: 'canada.ca (public HQ)' },
  { id: 'HQ-FI-MOD', name: 'Finland Ministry of Defence / SUPO', country: 'Arctic / Canada–Nordics', cpId: 'CP-16', type: 'Defense Ministry', city: 'Helsinki', lat: 60.1653, lon: 24.9489, source: 'defmin.fi (public HQ)' },
  { id: 'HQ-PH-NICA', name: 'NICA / DND (Camp Aguinaldo)', country: 'Philippines', cpId: 'CP-17', type: 'Defense Ministry', city: 'Quezon City / Manila', lat: 14.6119, lon: 121.0575, source: 'dnd.gov.ph (public HQ)' },
  { id: 'HQ-CD-ANR', name: 'DRC Ministry of Defense / ANR', country: 'Sub-Saharan Africa / DRC', cpId: 'CP-18', type: 'Intel', city: 'Kinshasa', lat: -4.3036, lon: 15.3014, source: 'Public reference' },
  { id: 'HQ-IN-RAW', name: 'South Block (India MoD) / R&AW HQ', country: 'India', cpId: 'CP-19', type: 'Intel', city: 'New Delhi', lat: 28.6142, lon: 77.2063, source: 'mod.gov.in (public HQ)' },
  { id: 'HQ-SG-MINDEF', name: 'MINDEF / SID (Singapore Defense & Intel)', country: 'Singapore', cpId: 'CP-20', type: 'Defense Ministry', city: 'Singapore (Gombak)', lat: 1.3665, lon: 103.7582, source: 'mindef.gov.sg (public HQ)' },
  { id: 'HQ-ID-BIN', name: 'BIN (Indonesia State Intelligence Agency)', country: 'Indonesia', cpId: 'CP-21', type: 'Intel', city: 'Jakarta', lat: -6.2650, lon: 106.8442, source: 'bin.go.id (public HQ)' },
  { id: 'HQ-VN-MOD', name: 'Vietnam Ministry of National Defence', country: 'Vietnam', cpId: 'CP-22', type: 'Defense Ministry', city: 'Hanoi', lat: 21.0338, lon: 105.8400, source: 'Public reference' },
  { id: 'HQ-KZ-KNB', name: 'KNB (Kazakhstan National Security Committee)', country: 'Kazakhstan', cpId: 'CP-23', type: 'Intel', city: 'Astana', lat: 51.1282, lon: 71.4305, source: 'gov.kz (public HQ)' },
  { id: 'HQ-AR-SIDE', name: 'SIDE / Ministry of Defense (Edificio Libertador)', country: 'Argentina', cpId: 'CP-24', type: 'Defense Ministry', city: 'Buenos Aires', lat: -34.6095, lon: -58.3700, source: 'argentina.gob.ar (public HQ)' },
  { id: 'HQ-CL-MOD', name: 'Chile Ministry of Defense / ANI', country: 'Chile', cpId: 'CP-25', type: 'Defense Ministry', city: 'Santiago', lat: -33.4437, lon: -70.6536, source: 'defensa.cl (public HQ)' },
  { id: 'HQ-PE-DINI', name: 'Peru DINI / Ministry of Defense', country: 'Peru', cpId: 'CP-26', type: 'Intel', city: 'Lima', lat: -12.0947, lon: -77.0110, source: 'gob.pe (public HQ)' },
  { id: 'HQ-VE-MOD', name: 'Venezuela Ministry of Defense (Fuerte Tiuna)', country: 'Venezuela / Guyana (Essequibo)', cpId: 'CP-27', type: 'Defense Ministry', city: 'Caracas', lat: 10.4408, lon: -66.9125, source: 'Public reference' },
  { id: 'HQ-EG-GIS', name: 'Egypt GIS / Ministry of Defense', country: 'Egypt / Suez', cpId: 'CP-28', type: 'Intel', city: 'Cairo', lat: 30.0888, lon: 31.3450, source: 'Public reference' },
  { id: 'HQ-DJ-SDS', name: 'Djibouti Defense & SDS', country: 'Djibouti / Horn of Africa', cpId: 'CP-29', type: 'Intel', city: 'Djibouti City', lat: 11.5880, lon: 43.1450, source: 'Public reference' },
  { id: 'HQ-ML-ANSE', name: 'Sahel / AES Defense Ministries (Bamako)', country: 'Sahel / AES (Mali, Burkina Faso, Niger)', cpId: 'CP-30', type: 'Defense Ministry', city: 'Bamako', lat: 12.6392, lon: -8.0029, source: 'Public reference' },
  { id: 'HQ-MA-DGED', name: 'Morocco DGED / DGST', country: 'Morocco / Algeria', cpId: 'CP-31', type: 'Intel', city: 'Rabat', lat: 34.0133, lon: -6.8326, source: 'Public reference' },
  { id: 'HQ-ZA-SSA', name: 'South Africa SSA / DoD (Armscor)', country: 'South Africa', cpId: 'CP-32', type: 'Intel', city: 'Pretoria', lat: -25.8150, lon: 28.2733, source: 'gov.za (public HQ)' },
  { id: 'HQ-DK-FE', name: 'Denmark FE (Danish Defence Intelligence Service)', country: 'Greenland / Arctic (Denmark)', cpId: 'CP-33', type: 'Intel', city: 'Copenhagen', lat: 55.6914, lon: 12.5892, source: 'fe-ddis.dk (public HQ)' },
  { id: 'HQ-PG-NIO', name: 'PNG National Intelligence Organisation', country: 'Pacific Islands / COFA (PNG, Solomon Is.)', cpId: 'CP-34', type: 'Intel', city: 'Port Moresby', lat: -9.4438, lon: 147.1803, source: 'Public reference' },
  { id: 'HQ-AZ-DTX', name: 'Azerbaijan DTX (State Security Service)', country: 'Caucasus / Middle Corridor (AZ/AM/GE)', cpId: 'CP-35', type: 'Intel', city: 'Baku', lat: 40.3755, lon: 49.8251, source: 'dtx.gov.az (public HQ)' },
  { id: 'HQ-CU-MINFAR', name: 'MINFAR (Revolutionary Armed Forces Ministry)', country: 'Cuba (Republic of Cuba)', cpId: 'CP-36', type: 'Defense Ministry', city: 'Havana', lat: 23.1243, lon: -82.3854, source: 'Public reference' },
  { id: 'HQ-AE-MOD', name: 'UAE Ministry of Defense / SIA', country: 'United Arab Emirates', cpId: 'CP-41', type: 'Cyber/Signals', city: 'Abu Dhabi', lat: 24.4539, lon: 54.3773, source: 'Public reference' },
  { id: 'HQ-PK-ISI', name: 'Pakistan ISI HQ / GHQ Rawalpindi', country: 'Pakistan', cpId: 'CP-42', type: 'Intel', city: 'Islamabad / Rawalpindi', lat: 33.7024, lon: 73.0637, source: 'Public reference' },
  { id: 'HQ-BY-KGB', name: 'Belarus KGB HQ / Ministry of Defense', country: 'Belarus', cpId: 'CP-43', type: 'Intel', city: 'Minsk', lat: 53.8981, lon: 27.5549, source: 'Public reference' },
  { id: 'HQ-NG-NIA', name: 'Nigeria NIA / DSS / Defence HQ', country: 'Nigeria', cpId: 'CP-44', type: 'Intel', city: 'Abuja', lat: 9.0579, lon: 7.4951, source: 'Public reference' },
  { id: 'HQ-ET-NISS', name: 'Ethiopia NISS / INSA HQ', country: 'Ethiopia', cpId: 'CP-45', type: 'Intel', city: 'Addis Ababa', lat: 9.0192, lon: 38.7525, source: 'Public reference' },
  { id: 'HQ-CO-DNI', name: 'Colombia DNI / Ministry of Defense', country: 'Colombia', cpId: 'CP-46', type: 'Defense Ministry', city: 'Bogotá', lat: 4.6486, lon: -74.0956, source: 'mindefensa.gov.co (public HQ)' },
  { id: 'HQ-PA-CSN', name: 'Panama CSN / Ministry of Public Security', country: 'Panama', cpId: 'CP-47', type: 'Joint/Alliance HQ', city: 'Panama City', lat: 8.9553, lon: -79.5567, source: 'Public reference' },
  { id: 'HQ-KP-RGB', name: 'DPRK KPA / Ministry of National Defense', country: 'North Korea (DPRK)', cpId: 'CP-48', type: 'Defense Ministry', city: 'Pyongyang', lat: 39.0392, lon: 125.7625, source: 'Public reference (city)' },
  { id: 'HQ-NI-DID', name: 'Ejército de Nicaragua (Comandancia General)', country: 'Nicaragua', cpId: 'CP-49', type: 'Defense Ministry', city: 'Managua', lat: 12.1264, lon: -86.2683, source: 'Public reference' },
  { id: 'HQ-SY-MOD', name: 'Syria Ministry of Defense', country: 'Syria', cpId: 'CP-50', type: 'Defense Ministry', city: 'Damascus', lat: 33.5138, lon: 36.2765, source: 'Public reference (city)' },
  { id: 'HQ-YE-NSB', name: 'Yemen Ministry of Defense / Security Agencies', country: 'Yemen', cpId: 'CP-51', type: 'Defense Ministry', city: 'Aden / Sanaa', lat: 12.7855, lon: 45.0187, source: 'Public reference (city)' },
  { id: 'HQ-MM-OCMSA', name: 'Myanmar Ministry of Defence / OCMSA', country: 'Myanmar (Burma)', cpId: 'CP-52', type: 'Defense Ministry', city: 'Naypyidaw', lat: 19.7633, lon: 96.0785, source: 'Public reference (city)' },
  { id: 'HQ-SD-GIS', name: 'Sudan SAF / GIS HQ', country: 'Sudan', cpId: 'CP-53', type: 'Intel', city: 'Khartoum / Port Sudan', lat: 19.6158, lon: 37.2164, source: 'Public reference (city)' },
  { id: 'HQ-ER-NSA', name: 'Eritrea Ministry of Defense / NSA', country: 'Eritrea', cpId: 'CP-54', type: 'Defense Ministry', city: 'Asmara', lat: 15.3229, lon: 38.9251, source: 'Public reference (city)' },
  { id: 'HQ-AF-GDI', name: 'Afghanistan GDI / Ministry of Defense', country: 'Afghanistan', cpId: 'CP-55', type: 'Intel', city: 'Kabul', lat: 34.5253, lon: 69.1783, source: 'Public reference (city)' }
];
