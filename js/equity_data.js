// GTRAX v2.13 — Verified Historical Equity & ETF Datasets
// Source: Google Finance (snapshot as of 2026-12-24 close, USD)
// Zero fabricated prices;tickers outside this set are honestly labeled PRIVATE / HISTORY UNAVAILABLE.

export const EQUITY_DATA_AS_OF = '241800Z DEC 26 (Dec 24, 2026 close)';

export const EQUITY_HISTORY = {
  LMT: {
    symbol: 'LMT', name: 'Lockheed Martin Corp', exchange: 'NYSE', kind: 'Prime',
    price: 624.79, prevClose: 620.56, high52w: 692.00, low52w: 476.54,
    marketCapB: 144.33, pe: 22.19, eps: 28.15, divYield: 2.30,
    defProfile: 'Pure-Play Prime (~90%+ defense)',
    seriesStart: '2016-01-08',
    keywords: ['lockheed', 'lmt', 'f-35', 'pac-3', 'thaad', 'aegis', 'golden dome', 'munitions', 'missile'],
    thIds: ['TH-01', 'TH-02', 'TH-05', 'TH-11', 'TH-23'],
    scIds: ['SC-01', 'SC-02', 'SC-05'],
    scmIds: ['SC-M01', 'SC-M02', 'SC-M05'],
    events: [
      { date: '2022-02-11', label: 'HP-UKR 2022 Invasion' },
      { date: '2024-10-11', label: '2024 Backlog Peak' },
      { date: '2026-02-13', label: '2026 Surge / Defense Cycle' }
    ],
    points: [
      ['2016-01-08', 212.91], ['2016-11-25', 265.92], ['2017-10-20', 320.00], ['2018-02-16', 360.53],
      ['2019-01-04', 265.04], ['2019-11-29', 391.03], ['2020-02-14', 437.85], ['2020-03-27', 348.38],
      ['2020-12-31', 354.98], ['2021-11-26', 342.72], ['2022-02-11', 396.19], ['2022-03-25', 453.66],
      ['2022-11-25', 483.46], ['2023-10-13', 441.06], ['2024-01-05', 456.50], ['2024-07-26', 524.80],
      ['2024-10-11', 604.17], ['2025-02-14', 423.19], ['2025-06-13', 486.45], ['2025-10-10', 505.05],
      ['2026-01-02', 497.07], ['2026-02-13', 652.58], ['2026-05-01', 512.77], ['2026-07-24', 582.60],
      ['2026-10-09', 509.59], ['2026-11-20', 565.50], ['2026-12-24', 624.79]
    ]
  },
  RTX: {
    symbol: 'RTX', name: 'RTX Corp', exchange: 'NYSE', kind: 'Prime',
    price: 211.38, prevClose: 209.39, high52w: 226.88, low52w: 170.78,
    marketCapB: 285.24, pe: 34.34, eps: 6.16, divYield: 1.38,
    defProfile: 'Hybrid Prime / Commercial Aero (~55% defense)',
    seriesStart: '2016-01-08',
    keywords: ['rtx', 'raytheon', 'pratt', 'collins', 'patriot', 'amraam', 'sm-3', 'iron dome', 'air defense'],
    thIds: ['TH-01', 'TH-03', 'TH-05', 'TH-23'],
    scIds: ['SC-01', 'SC-03', 'SC-04'],
    scmIds: ['SC-M01', 'SC-M02', 'SC-M04'],
    events: [
      { date: '2020-03-27', label: 'COVID Aero Drawdown' },
      { date: '2022-02-11', label: 'HP-UKR 2022 Invasion' },
      { date: '2023-10-13', label: 'GTF Powder Metal Dip' }
    ],
    points: [
      ['2016-01-08', 53.32], ['2016-11-25', 64.16], ['2017-10-20', 71.33], ['2018-07-27', 79.35],
      ['2019-01-04', 63.12], ['2019-11-29', 87.49], ['2020-02-14', 90.51], ['2020-03-27', 57.30],
      ['2020-12-31', 71.51], ['2021-10-15', 90.92], ['2022-02-11', 95.27], ['2022-03-25', 102.43],
      ['2022-10-14', 82.59], ['2023-01-06', 102.46], ['2023-10-13', 73.25], ['2024-01-05', 85.38],
      ['2024-08-30', 123.34], ['2025-01-03', 115.87], ['2025-06-13', 145.69], ['2025-11-21', 169.68],
      ['2026-01-02', 187.25], ['2026-02-13', 200.06], ['2026-05-01', 173.99], ['2026-07-24', 212.79],
      ['2026-10-09', 185.97], ['2026-11-20', 190.17], ['2026-12-24', 211.38]
    ]
  },
  NOC: {
    symbol: 'NOC', name: 'Northrop Grumman Corp', exchange: 'NYSE', kind: 'Prime',
    price: 582.24, prevClose: 578.61, high52w: 774.00, low52w: 470.06,
    marketCapB: 82.72, pe: 18.37, eps: 31.70, divYield: 1.70,
    defProfile: 'Pure-Play Prime (~88%+ defense / nuclear triad)',
    seriesStart: '2016-01-08',
    keywords: ['northrop', 'noc', 'b-21', 'sentinel', 'icbm', 'stealth', 'nuclear', 'space'],
    thIds: ['TH-01', 'TH-02', 'TH-07', 'TH-23'],
    scIds: ['SC-01', 'SC-02', 'SC-06'],
    scmIds: ['SC-M01', 'SC-M05', 'SC-M06'],
    events: [
      { date: '2022-02-11', label: 'HP-UKR 2022 Invasion' },
      { date: '2023-10-13', label: '2023 Re-rating' },
      { date: '2026-03-20', label: '2026 Triad Peak' }
    ],
    points: [
      ['2016-01-08', 186.07], ['2016-11-25', 248.58], ['2017-11-24', 302.72], ['2018-02-16', 356.00],
      ['2019-01-04', 247.90], ['2019-09-06', 367.77], ['2020-01-03', 375.01], ['2020-03-27', 312.15],
      ['2020-12-31', 304.72], ['2021-10-15', 395.36], ['2022-02-11', 399.32], ['2022-05-06', 468.70],
      ['2022-11-25', 527.83], ['2023-09-01', 435.62], ['2023-10-13', 490.15], ['2024-06-14', 424.09],
      ['2024-10-11', 528.70], ['2025-02-14', 438.90], ['2025-07-25', 569.74], ['2025-10-10', 623.49],
      ['2026-01-02', 585.66], ['2026-03-20', 706.95], ['2026-05-01', 568.14], ['2026-07-24', 542.24],
      ['2026-10-09', 480.72], ['2026-11-20', 534.31], ['2026-12-24', 582.24]
    ]
  },
  GD: {
    symbol: 'GD', name: 'General Dynamics Corp', exchange: 'NYSE', kind: 'Prime',
    price: 381.32, prevClose: 379.17, high52w: 400.00, low52w: 306.77,
    marketCapB: 103.04, pe: 22.43, eps: 17.00, divYield: 1.67,
    defProfile: 'Hybrid Prime / Business Jets (~75% defense)',
    seriesStart: '2016-01-08',
    keywords: ['general dynamics', 'gd', 'columbia', 'virginia', 'submarine', 'electric boat', 'abrams', 'gulfstream', 'artillery'],
    thIds: ['TH-01', 'TH-04', 'TH-07', 'TH-23'],
    scIds: ['SC-01', 'SC-03', 'SC-05'],
    scmIds: ['SC-M03', 'SC-M05', 'SC-M07'],
    events: [
      { date: '2022-02-11', label: 'HP-UKR 2022 Invasion' },
      { date: '2024-10-11', label: '2024 Munitions Peak' },
      { date: '2026-07-24', label: '2026 Maritime High' }
    ],
    points: [
      ['2016-01-08', 130.19], ['2016-11-25', 172.08], ['2017-10-20', 213.86], ['2018-02-16', 224.19],
      ['2019-01-04', 157.77], ['2019-09-06', 192.67], ['2020-02-14', 188.06], ['2020-03-27', 130.07],
      ['2020-12-31', 148.82], ['2021-10-15', 208.06], ['2022-02-11', 213.76], ['2022-03-25', 244.36],
      ['2022-11-25', 253.77], ['2023-05-05', 211.92], ['2023-11-24', 247.83], ['2024-03-22', 281.16],
      ['2024-10-11', 299.44], ['2025-02-14', 241.94], ['2025-06-13', 283.00], ['2025-11-21', 340.34],
      ['2026-01-02', 343.40], ['2026-03-20', 345.78], ['2026-06-12', 360.22], ['2026-07-24', 386.75],
      ['2026-10-09', 331.27], ['2026-11-20', 341.50], ['2026-12-24', 381.32]
    ]
  },
  LHX: {
    symbol: 'LHX', name: 'L3Harris Technologies, Inc', exchange: 'NYSE', kind: 'Prime',
    price: 274.75, prevClose: 274.41, high52w: 379.23, low52w: 232.34,
    marketCapB: 51.16, pe: 25.61, eps: 10.73, divYield: 1.82,
    defProfile: 'Pure-Play C4ISR / Energetics (~80%+ defense)',
    seriesStart: '2016-01-08',
    keywords: ['l3harris', 'lhx', 'aerojet', 'rocketdyne', 'srm', 'c4isr', 'ew', 'optics', 'energetics'],
    thIds: ['TH-02', 'TH-05', 'TH-23'],
    scIds: ['SC-01', 'SC-02'],
    scmIds: ['SC-M02', 'SC-M04', 'SC-M05'],
    events: [
      { date: '2022-03-25', label: '2022 Post-Invasion Spike' },
      { date: '2023-10-13', label: 'Aerojet Integration Low' },
      { date: '2026-03-20', label: '2026 SRM Surge' }
    ],
    points: [
      ['2016-01-08', 85.84], ['2016-11-25', 104.79], ['2017-11-24', 143.94], ['2018-10-19', 168.93],
      ['2019-01-04', 132.92], ['2019-09-06', 214.70], ['2020-02-14', 228.55], ['2020-07-24', 171.24],
      ['2020-12-31', 189.02], ['2021-10-15', 239.07], ['2022-02-11', 222.97], ['2022-03-25', 257.85],
      ['2022-11-25', 228.68], ['2023-05-05', 187.73], ['2023-10-13', 177.24], ['2024-03-22', 211.94],
      ['2024-11-22', 248.16], ['2025-02-14', 197.61], ['2025-06-13', 256.99], ['2025-10-10', 292.34],
      ['2026-01-02', 304.48], ['2026-03-20', 352.85], ['2026-06-12', 307.79], ['2026-09-04', 256.45],
      ['2026-10-09', 236.97], ['2026-11-20', 249.89], ['2026-12-24', 274.75]
    ]
  },
  HII: {
    symbol: 'HII', name: 'Huntington Ingalls Industries Inc', exchange: 'NYSE', kind: 'Prime',
    price: 322.18, prevClose: 317.30, high52w: 460.00, low52w: 255.36,
    marketCapB: 12.70, pe: 17.34, eps: 18.58, divYield: 1.75,
    defProfile: 'Pure-Play Naval Shipbuilder (~95%+ defense)',
    seriesStart: '2022-01-07',
    dataNote: 'Verified Google Finance series returned from Jan 2022 onward.',
    keywords: ['huntington', 'hii', 'shipyard', 'navy', 'carrier', 'submarine', 'destroyer', 'aukus', 'maritime'],
    thIds: ['TH-01', 'TH-04', 'TH-12'],
    scIds: ['SC-01', 'SC-03'],
    scmIds: ['SC-M03', 'SC-M07'],
    events: [
      { date: '2024-11-01', label: '2024 Margin Reset' },
      { date: '2026-02-20', label: '2026 Naval Peak' }
    ],
    points: [
      ['2022-01-07', 192.96], ['2022-03-04', 218.04], ['2022-08-19', 235.49], ['2022-10-28', 257.36],
      ['2022-12-23', 230.07], ['2023-05-19', 200.64], ['2023-09-22', 201.08], ['2023-12-22', 256.09],
      ['2024-03-08', 293.32], ['2024-08-23', 274.51], ['2024-11-01', 189.23], ['2025-02-21', 170.29],
      ['2025-06-27', 238.65], ['2025-11-07', 309.56], ['2025-12-26', 351.13], ['2026-01-16', 425.90],
      ['2026-02-20', 437.57], ['2026-05-08', 316.28], ['2026-07-17', 269.13], ['2026-08-07', 324.48],
      ['2026-10-02', 268.54], ['2026-11-27', 304.48], ['2026-12-24', 322.18]
    ]
  },
  BA: {
    symbol: 'BA', name: 'Boeing Co', exchange: 'NYSE', kind: 'Prime',
    price: 162.22, prevClose: 161.19, high52w: 254.35, low52w: 147.97,
    marketCapB: 128.55, pe: 17.26, eps: 9.40, divYield: null,
    defProfile: 'Hybrid Commercial Aero / Defense (~35% defense)',
    seriesStart: '2016-01-08',
    keywords: ['boeing', 'ba', 'f-15', 'kc-46', 'mq-25', 'bomber', 'aircraft'],
    thIds: ['TH-01', 'TH-06', 'TH-23'],
    scIds: ['SC-01', 'SC-04'],
    scmIds: ['SC-M01', 'SC-M04'],
    events: [
      { date: '2019-02-15', label: 'Pre-MAX Grounding Peak' },
      { date: '2020-05-08', label: 'COVID Low' },
      { date: '2024-11-22', label: '2024 Strike / Quality Low' }
    ],
    points: [
      ['2016-01-08', 129.99], ['2017-01-06', 159.10], ['2017-11-24', 265.88], ['2018-07-27', 360.65],
      ['2019-02-15', 417.97], ['2019-11-29', 366.18], ['2020-02-14', 340.49], ['2020-05-08', 133.44],
      ['2020-12-31', 214.06], ['2021-03-26', 244.87], ['2022-02-11', 212.30], ['2022-10-14', 133.15],
      ['2023-07-28', 238.69], ['2024-01-05', 249.00], ['2024-11-22', 149.29], ['2025-02-14', 184.42],
      ['2025-07-25', 233.06], ['2025-11-21', 179.70], ['2026-01-02', 227.77], ['2026-02-13', 242.96],
      ['2026-05-01', 227.38], ['2026-09-04', 212.25], ['2026-10-09', 190.37], ['2026-11-20', 155.89],
      ['2026-12-24', 162.22]
    ]
  },
  BAESY: {
    symbol: 'BAESY', name: 'BAE Systems PLC - ADR', exchange: 'OTCMKTS', kind: 'Global Prime',
    price: 111.27, prevClose: 110.37, high52w: 126.00, low52w: 91.70,
    marketCapB: 83.38, pe: 31.25, eps: 3.56, divYield: 1.80,
    defProfile: 'Pure-Play UK/Allied Prime (~95%+ defense)',
    seriesStart: '2016-01-08',
    dataNote: 'Note: OTCMKTS thin-print outlier anomalies occurred in 2019 (~$2.40–$3.50); excluded here to avoid chart distortion.',
    keywords: ['bae', 'baesy', 'nato', 'europe', 'uk', 'aukus', 'munitions', 'gcap'],
    thIds: ['TH-01', 'TH-03', 'TH-04'],
    scIds: ['SC-01', 'SC-03'],
    scmIds: ['SC-M02', 'SC-M05'],
    events: [
      { date: '2022-03-04', label: 'HP-UKR 2022 Re-rating' },
      { date: '2025-07-03', label: '2025 NATO 5% Push' },
      { date: '2026-04-02', label: '2026 Backlog Peak' }
    ],
    points: [
      ['2016-01-08', 29.94], ['2017-06-02', 35.00], ['2018-05-18', 35.42], ['2018-11-30', 25.12],
      ['2020-01-10', 31.11], ['2020-07-24', 24.46], ['2020-12-24', 27.55], ['2021-11-05', 31.26],
      ['2022-03-04', 36.53], ['2022-07-01', 41.14], ['2022-12-02', 40.30], ['2023-05-05', 51.13],
      ['2023-12-29', 57.82], ['2024-05-31', 71.94], ['2024-11-08', 71.66], ['2025-03-07', 83.10],
      ['2025-07-03', 103.50], ['2025-09-19', 106.00], ['2025-12-05', 89.45], ['2026-01-16', 113.41],
      ['2026-04-02', 121.55], ['2026-06-18', 97.10], ['2026-07-31', 113.57], ['2026-10-16', 105.72],
      ['2026-11-20', 93.88], ['2026-12-24', 111.27]
    ]
  },
  MP: {
    symbol: 'MP', name: 'MP Materials Corp', exchange: 'NYSE', kind: 'Critical Minerals',
    price: 41.56, prevClose: 40.08, high52w: 76.80, low52w: 31.63,
    marketCapB: 7.41, pe: null, eps: -0.22, divYield: null,
    defProfile: 'Critical Minerals / Rare Earths (NdPr / NdFeB magnet theme)',
    seriesStart: '2020-06-26',
    keywords: ['mp', 'mp materials', 'rare earth', 'ndfeb', 'smco', 'magnet', 'mineral', 'mountain pass'],
    thIds: ['TH-02', 'TH-09', 'TH-15'],
    scIds: ['SC-02', 'SC-05'],
    scmIds: ['SC-M01', 'SC-M08', 'SC-M12'],
    events: [
      { date: '2022-04-08', label: '2022 EV/REE Peak' },
      { date: '2024-08-16', label: '2024 REE Trough' },
      { date: '2025-08-15', label: '2025 Export-Control Spike' }
    ],
    points: [
      ['2020-06-26', 9.94], ['2020-12-31', 32.17], ['2021-03-19', 45.99], ['2021-12-10', 47.26],
      ['2022-04-08', 52.48], ['2022-10-14', 27.25], ['2022-12-30', 24.28], ['2023-05-19', 21.27],
      ['2023-11-03', 16.42], ['2024-03-28', 14.30], ['2024-08-16', 11.89], ['2024-11-22', 19.64],
      ['2025-03-21', 25.90], ['2025-07-18', 63.22], ['2025-08-15', 75.03], ['2025-10-03', 71.50],
      ['2025-12-12', 56.66], ['2026-01-30', 58.77], ['2026-03-20', 50.60], ['2026-05-08', 67.43],
      ['2026-07-17', 45.24], ['2026-09-04', 54.53], ['2026-10-23', 38.30], ['2026-12-11', 35.23],
      ['2026-12-24', 41.56]
    ]
  },
  REMX: {
    symbol: 'REMX', name: 'VanEck Rare Earth and Strategic Metals ETF', exchange: 'NYSEARCA', kind: 'ETF',
    price: 47.28, prevClose: 47.56, high52w: 111.55, low52w: 41.43,
    marketCapB: null, pe: null, eps: null, divYield: null,
    defProfile: 'Strategic Metals & Rare Earths ETF Basket',
    seriesStart: '2016-01-08',
    keywords: ['remx', 'rare earth', 'ndfeb', 'lithium', 'cobalt', 'gallium', 'germanium', 'magnet'],
    thIds: ['TH-02', 'TH-09', 'TH-15'],
    scIds: ['SC-02', 'SC-05'],
    scmIds: ['SC-M01', 'SC-M08', 'SC-M12'],
    events: [
      { date: '2021-11-26', label: '2021 Metals Cycle Peak' },
      { date: '2025-05-02', label: '2025 Cycle Trough' },
      { date: '2026-05-01', label: '2026 Magnet-Ban Spike' }
    ],
    points: [
      ['2016-01-08', 37.05], ['2017-02-17', 59.88], ['2018-01-05', 95.58], ['2019-10-18', 37.05],
      ['2020-03-27', 27.30], ['2020-12-31', 65.82], ['2021-07-23', 102.38], ['2021-11-26', 120.27],
      ['2022-03-25', 116.80], ['2022-10-14', 80.11], ['2023-02-10', 88.86], ['2023-11-24', 58.06],
      ['2024-08-30', 39.89], ['2025-01-03', 40.02], ['2025-05-02', 38.20], ['2025-10-10', 69.47],
      ['2026-01-02', 76.78], ['2026-02-13', 89.70], ['2026-05-01', 106.52], ['2026-07-24', 67.51],
      ['2026-09-04', 75.66], ['2026-10-09', 60.97], ['2026-11-20', 42.06], ['2026-12-24', 47.28]
    ]
  },
  ITA: {
    symbol: 'ITA', name: 'iShares US Aerospace & Defense ETF', exchange: 'BATS', kind: 'ETF',
    price: 75.85, prevClose: 75.31, high52w: 256.60, low52w: 65.94,
    marketCapB: 1.86, pe: null, eps: null, divYield: null,
    defProfile: 'U.S. Aerospace & Defense Benchmark ETF',
    seriesStart: '2016-01-08',
    dataNote: 'Feed shows unadjusted pre-split 52W high ($256.60); historical series below is split-adjusted.',
    keywords: ['ita', 'etf', 'aerospace', 'defense', 'prime', 'budget'],
    thIds: ['TH-01', 'TH-02', 'TH-03'],
    scIds: ['SC-01', 'SC-02'],
    scmIds: ['SC-M01', 'SC-M02'],
    events: [
      { date: '2020-03-27', label: 'COVID Low' },
      { date: '2022-03-25', label: 'HP-UKR 2022 Invasion' },
      { date: '2026-07-24', label: '2026 Split-Adj Peak' }
    ],
    points: [
      ['2016-01-08', 18.74], ['2017-01-06', 23.94], ['2018-02-16', 33.80], ['2019-01-04', 28.97],
      ['2019-11-29', 38.59], ['2020-02-14', 39.68], ['2020-03-27', 24.84], ['2020-12-31', 31.57],
      ['2021-10-15', 35.98], ['2022-02-11', 35.06], ['2022-03-25', 37.65], ['2022-10-14', 31.02],
      ['2023-01-06', 37.90], ['2023-10-13', 36.22], ['2024-03-22', 43.37], ['2024-11-22', 51.50],
      ['2025-01-03', 48.73], ['2025-06-13', 60.07], ['2025-10-10', 68.68], ['2026-01-02', 74.00],
      ['2026-02-13', 78.29], ['2026-05-01', 72.09], ['2026-07-24', 80.05], ['2026-10-09', 68.88],
      ['2026-11-20', 66.17], ['2026-12-24', 75.85]
    ]
  },
  PPA: {
    symbol: 'PPA', name: 'Invesco Aerospace & Defense ETF', exchange: 'NYSEARCA', kind: 'ETF',
    price: 168.16, prevClose: 167.28, high52w: 186.30, low52w: 146.02,
    marketCapB: null, pe: null, eps: null, divYield: null,
    defProfile: 'Equal-Tilt U.S. Aerospace & Defense ETF',
    seriesStart: '2016-01-08',
    keywords: ['ppa', 'etf', 'aerospace', 'defense', 'homeland'],
    thIds: ['TH-01', 'TH-02', 'TH-03'],
    scIds: ['SC-01', 'SC-02'],
    scmIds: ['SC-M01', 'SC-M02'],
    events: [
      { date: '2022-03-25', label: 'HP-UKR 2022 Invasion' },
      { date: '2026-02-13', label: '2026 Surge Peak' }
    ],
    points: [
      ['2016-01-08', 34.10], ['2017-01-06', 42.58], ['2018-02-16', 58.06], ['2019-01-04', 49.80],
      ['2020-02-14', 73.57], ['2020-03-27', 50.89], ['2020-12-31', 67.87], ['2021-10-15', 74.91],
      ['2022-02-11', 72.04], ['2022-03-25', 79.60], ['2022-10-14', 66.43], ['2023-02-10', 80.76],
      ['2023-11-24', 87.50], ['2024-03-22', 100.39], ['2024-11-22', 121.04], ['2025-01-03', 115.69],
      ['2025-06-13', 136.67], ['2025-10-10', 152.83], ['2026-01-02', 161.15], ['2026-02-13', 176.10],
      ['2026-05-01', 165.58], ['2026-07-24', 175.26], ['2026-10-09', 155.02], ['2026-11-20', 146.33],
      ['2026-12-24', 168.16]
    ]
  },
  XAR: {
    symbol: 'XAR', name: 'SPDR S&P Aerospace & Defense ETF', exchange: 'NYSEARCA', kind: 'ETF',
    price: 241.07, prevClose: 240.08, high52w: 297.79, low52w: 204.50,
    marketCapB: null, pe: null, eps: null, divYield: null,
    defProfile: 'Equal-Weight Mid/Small-Cap Defense ETF',
    seriesStart: '2022-01-07',
    dataNote: 'Verified Google Finance series returned from Jan 2022 onward.',
    keywords: ['xar', 'etf', 'defense', 'mid-cap', 'drone', 'aerospace'],
    thIds: ['TH-01', 'TH-02', 'TH-05'],
    scIds: ['SC-01', 'SC-02'],
    scmIds: ['SC-M01', 'SC-M02'],
    events: [
      { date: '2022-09-23', label: '2022 Rate-Hike Low' },
      { date: '2026-01-16', label: '2026 Defense-Tech High' }
    ],
    points: [
      ['2022-01-07', 118.39], ['2022-03-25', 126.59], ['2022-09-23', 94.68], ['2022-12-23', 108.97],
      ['2023-03-24', 112.94], ['2023-09-22', 111.35], ['2023-12-22', 135.53], ['2024-04-12', 133.74],
      ['2024-08-23', 153.73], ['2024-11-22', 172.56], ['2025-01-31', 175.46], ['2025-04-17', 162.86],
      ['2025-07-18', 222.35], ['2025-10-17', 235.42], ['2025-12-26', 246.42], ['2026-01-16', 292.74],
      ['2026-04-02', 259.58], ['2026-07-02', 287.56], ['2026-08-07', 286.83], ['2026-10-16', 224.53],
      ['2026-11-27', 220.03], ['2026-12-24', 241.07]
    ]
  },
  SHLD: {
    symbol: 'SHLD', name: 'Global X Defense Tech ETF', exchange: 'NYSEARCA', kind: 'ETF',
    price: 66.36, prevClose: 65.98, high52w: 78.47, low52w: 55.14,
    marketCapB: null, pe: null, eps: null, divYield: null,
    defProfile: 'Global Defense-Tech, AI & Autonomous Systems ETF',
    seriesStart: '2023-09-15',
    dataNote: 'Inception Sep 2023 (MAX reflects full trading lifetime).',
    keywords: ['shld', 'defense tech', 'ai', 'autonomy', 'drone', 'palantir', 'rheinmetall'],
    thIds: ['TH-01', 'TH-02', 'TH-23'],
    scIds: ['SC-01', 'SC-02'],
    scmIds: ['SC-M01', 'SC-M04'],
    events: [
      { date: '2023-09-15', label: 'ETF Inception' },
      { date: '2026-01-16', label: '2026 Peak' }
    ],
    points: [
      ['2023-09-15', 24.85], ['2023-12-22', 27.72], ['2024-03-28', 33.20], ['2024-06-21', 33.30],
      ['2024-10-18', 38.99], ['2024-12-20', 37.75], ['2025-02-28', 42.25], ['2025-04-17', 50.59],
      ['2025-07-18', 61.91], ['2025-10-31', 68.31], ['2025-12-19', 65.08], ['2026-01-16', 77.91],
      ['2026-03-06', 77.24], ['2026-05-15', 62.34], ['2026-07-17', 60.06], ['2026-08-07', 69.04],
      ['2026-10-09', 59.87], ['2026-11-13', 59.80], ['2026-12-24', 66.36]
    ]
  },
  MCHP: {
    symbol: 'MCHP', name: 'Microchip Technology Inc', exchange: 'NASDAQ', kind: 'Dual-Use Semi',
    price: 67.30, prevClose: 66.85, high52w: 105.91, low52w: 53.42,
    marketCapB: 36.62, pe: 50.91, eps: 1.32, divYield: 2.70,
    defProfile: 'Commercial-Heavy Dual-Use (rad-hard aero/def MCUs & timing)',
    seriesStart: '2016-01-08',
    keywords: ['microchip', 'mchp', 'semiconductor', 'rad-hard', 'mcu', 'space', 'chips'],
    thIds: ['TH-02', 'TH-09', 'TH-23'],
    scIds: ['SC-02', 'SC-05'],
    scmIds: ['SC-M01', 'SC-M04', 'SC-M10'],
    events: [
      { date: '2022-01-07', label: '2022 Cycle Peak' },
      { date: '2025-05-02', label: '2025 Inventory Trough' },
      { date: '2026-06-12', label: '2026 CHIPS Recovery Peak' }
    ],
    points: [
      ['2016-01-08', 20.77], ['2017-02-17', 35.84], ['2018-06-15', 50.99], ['2019-01-04', 34.51],
      ['2020-02-14', 54.68], ['2020-03-27', 34.10], ['2020-12-31', 69.06], ['2021-11-26', 80.07],
      ['2022-01-07', 81.93], ['2022-10-14', 57.31], ['2023-07-28', 93.10], ['2024-05-03', 91.36],
      ['2024-11-22', 66.69], ['2025-01-03', 57.67], ['2025-05-02', 47.91], ['2025-07-25', 69.21],
      ['2025-11-21', 50.90], ['2026-02-13', 78.56], ['2026-03-20', 62.97], ['2026-06-12', 95.24],
      ['2026-09-04', 74.17], ['2026-10-09', 75.55], ['2026-11-20', 55.44], ['2026-12-24', 67.30]
    ]
  },
  NVDA: {
    symbol: 'NVDA', name: 'NVIDIA Corp', exchange: 'NASDAQ', kind: 'AI / Compute',
    price: 141.83, prevClose: 140.81, high52w: 243.37, low52w: 118.25,
    marketCapB: 3403.92, pe: 15.24, eps: 9.31, divYield: 0.71,
    defProfile: 'Commercial-Heavy AI Compute (~<5% direct defense; critical dual-use)',
    seriesStart: '2016-01-08',
    keywords: ['nvidia', 'nvda', 'gpu', 'ai', 'compute', 'export', 's. 6088', 'megaspeed', 'chip'],
    thIds: ['TH-02', 'TH-09', 'TH-23'],
    scIds: ['SC-02', 'SC-05'],
    scmIds: ['SC-M01', 'SC-M04', 'SC-M10'],
    events: [
      { date: '2023-06-16', label: '2023 GenAI Breakout' },
      { date: '2026-09-04', label: '2026 Peak ($230.36)' },
      { date: '2026-11-20', label: 'S. 6088 / Export Control Shock' }
    ],
    points: [
      ['2016-01-08', 0.74], ['2017-01-06', 2.58], ['2018-09-07', 6.80], ['2019-01-04', 3.40],
      ['2020-02-14', 7.24], ['2020-12-31', 13.06], ['2021-11-26', 31.50], ['2022-10-14', 11.23],
      ['2023-01-06', 14.86], ['2023-06-16', 42.69], ['2024-01-05', 49.10], ['2024-06-14', 131.88],
      ['2024-11-22', 141.95], ['2025-03-21', 117.70], ['2025-07-25', 173.50], ['2025-10-10', 183.16],
      ['2026-01-02', 188.85], ['2026-05-01', 198.45], ['2026-07-24', 206.84], ['2026-09-04', 230.36],
      ['2026-10-09', 229.28], ['2026-11-20', 125.53], ['2026-12-24', 141.83]
    ]
  },
  TSM: {
    symbol: 'TSM', name: 'Taiwan Semiconductor Mfg Co (ADR)', exchange: 'NYSE', kind: 'AI / Foundry',
    price: 348.11, prevClose: 349.85, high52w: 487.47, low52w: 298.52,
    marketCapB: 1610.27, pe: 23.42, eps: 14.87, divYield: 1.28,
    defProfile: 'Commercial Foundry / Strategic Chokepoint (~90% leading-edge logic)',
    seriesStart: '2016-01-08',
    keywords: ['tsmc', 'tsm', 'taiwan', 'foundry', 'wafer', 'hbm', 'semiconductor', 's. 6088', 'strait'],
    thIds: ['TH-02', 'TH-09', 'TH-12'],
    scIds: ['SC-02', 'SC-05'],
    scmIds: ['SC-M01', 'SC-M04', 'SC-M10'],
    events: [
      { date: '2022-10-14', label: '2022 Cycle Trough' },
      { date: '2026-10-09', label: '2026 Peak ($453.31)' },
      { date: '2026-11-20', label: 'Strait / Export Shock' }
    ],
    points: [
      ['2016-01-08', 20.81], ['2017-01-06', 29.63], ['2018-09-07', 44.88], ['2019-11-29', 53.09],
      ['2020-03-27', 46.91], ['2020-12-31', 109.04], ['2021-02-12', 138.06], ['2022-01-07', 123.50],
      ['2022-10-14', 63.92], ['2023-06-16', 104.57], ['2024-01-05', 99.61], ['2024-06-14', 172.51],
      ['2024-11-22', 190.08], ['2025-03-21', 176.73], ['2025-07-25', 245.60], ['2025-10-10', 280.66],
      ['2026-01-02', 319.61], ['2026-03-20', 329.24], ['2026-06-12', 423.93], ['2026-10-09', 453.31],
      ['2026-11-20', 318.71], ['2026-12-24', 348.11]
    ]
  },
  ASML: {
    symbol: 'ASML', name: 'ASML Holding NV', exchange: 'NASDAQ', kind: 'AI / Lithography',
    price: 1344.54, prevClose: 1365.01, high52w: 1999.96, low52w: 1061.07,
    marketCapB: 516.26, pe: 35.99, eps: 37.36, divYield: 0.69,
    defProfile: 'Commercial Lithography Monopoly (100% EUV; export-control lever)',
    seriesStart: '2016-01-08',
    keywords: ['asml', 'euv', 'duv', 'lithography', 'semiconductor', 's. 6088', 'netherlands', 'export'],
    thIds: ['TH-02', 'TH-09', 'TH-23'],
    scIds: ['SC-02', 'SC-05'],
    scmIds: ['SC-M01', 'SC-M04', 'SC-M10'],
    events: [
      { date: '2022-10-14', label: '2022 Export-Control Low' },
      { date: '2024-11-22', label: '2024 Bookings Reset' },
      { date: '2026-06-12', label: '2026 EUV Peak ($1,863)' }
    ],
    points: [
      ['2016-01-08', 80.28], ['2017-01-06', 111.12], ['2018-06-15', 214.82], ['2019-11-29', 270.62],
      ['2020-03-27', 252.62], ['2020-12-31', 487.72], ['2021-09-03', 858.11], ['2022-01-07', 756.10],
      ['2022-10-14', 379.13], ['2023-06-16', 721.88], ['2024-03-22', 979.96], ['2024-06-14', 1027.90],
      ['2024-11-22', 672.88], ['2025-02-14', 751.55], ['2025-07-25', 711.25], ['2025-11-21', 966.57],
      ['2026-01-02', 1163.78], ['2026-03-20', 1317.25], ['2026-06-12', 1863.55], ['2026-10-09', 1780.34],
      ['2026-11-20', 1266.22], ['2026-12-24', 1344.54]
    ]
  }
};

export const EQUITY_TICKERS = Object.keys(EQUITY_HISTORY);

export function normalizeTickerSymbol(raw) {
  if (!raw) return '';
  const cleaned = String(raw).toUpperCase().replace(/[^A-Z0-9.\-: ]/g, '').trim();
  const parts = cleaned.split(':');
  const base = parts[parts.length - 1].trim().split(' ')[0];
  return base;
}

export function lookupEquityData(rawTickerOrName) {
  const sym = normalizeTickerSymbol(rawTickerOrName);
  if (sym && EQUITY_HISTORY[sym]) return EQUITY_HISTORY[sym];
  if (rawTickerOrName) {
    const q = String(rawTickerOrName).toLowerCase();
    for (const entry of Object.values(EQUITY_HISTORY)) {
      if (q.includes(entry.symbol.toLowerCase()) && entry.symbol.length >= 2) {
        if (new RegExp(`\\b${entry.symbol.toLowerCase()}\\b`).test(q)) return entry;
      }
      if (q.includes(entry.name.toLowerCase().split(' ')[0]) && entry.name.toLowerCase().split(' ')[0].length >= 5) {
        return entry;
      }
    }
  }
  return null;
}
