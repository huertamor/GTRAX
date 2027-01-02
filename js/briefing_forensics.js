// GTRAX — Video & Briefing Forensics Module (ARC-064)
// Strictly static / client-side safe OSINT framework aligned with ARC-050 / ARC-051.
// Zero live ASR/API calls. Zero automated emotion, micro-expression, or vocal-stress lie detection.
import { esc, state, showToast } from './utils.js?v=3.0b11';

const STATUS_BADGE_CLASS = {
  'Verified': 'border-[#2F7D57] bg-[#102019] text-[#54A47D]',
  'Unverified Claim': 'border-[#9E7A38] bg-[#221B10] text-[#D4AD5A]',
  'Disputed': 'border-[#9E3A41] bg-[#1F0F12] text-[#E07A80]',
  'Contradicted': 'border-[#9E3A41] bg-[#2A0D10] text-[#F4D5D7]',
  'Pending VOD': 'border-[#5D7F9E] bg-[#131D26] text-[#8BB4D9]',
  'Post-00:10:50 Pending': 'border-[#5D7F9E] bg-[#131D26] text-[#8BB4D9]'
};

const FALLBACK_DATA = {
  version: '1.0.0',
  revision: 'ARC-064',
  charterRef: 'Start Here!A116:C120',
  updatedUtc: '2026-12-28T15:36:00Z',
  guardrail:
    "HARD GUARDRAIL: No automated facial-emotion, micro-expression, or vocal-stress 'deception / lie detection' scoring. All assessments evaluate strictly observable consistency against primary records and prior documented posture.",
  rubricLayers: [
    {
      layer: 1, code: 'L1', title: 'Transcript & Claim Audit', tag: 'ARC-050 / ARC-051',
      summary: 'Timestamped transcription + speaker diarization. Cross-check every concrete claim, number, unit, and timeframe against primary records (NOTAMs, treaty/legal texts, official readouts, wire flashes, imagery). Tag each as Verified, Unverified Claim, Disputed, or Contradicted.'
    },
    {
      layer: 2, code: 'L2', title: 'In-Frame Presence & Protocol Signals', tag: 'Public Principals Only',
      summary: 'Document who is physically in frame, who is notably absent, standing/seating order, uniforms/ranks, and visual props (maps, briefing boards, teleprompter vs. unscripted Q&A). Focus strictly on verifiable institutional signaling.'
    },
    {
      layer: 3, code: 'L3', title: 'Audio/Visual Integrity & Provenance', tag: 'Chain of Custody',
      summary: 'Verify original source/feed, check for jump-cuts, audio splices, lip-sync anomalies, lighting/reflection mismatches, or cropped/staged backdrops. Explicitly note when livestream VOD or captions are incomplete or unavailable.'
    },
    {
      layer: 4, code: 'L4', title: 'Observable Delivery & Consistency Shifts', tag: 'Posture Delta',
      summary: 'Track hedging language, topic pivots, unscripted deviations from prepared remarks, and direct wording divergences across co-officials in the same briefing or prior official posture.'
    }
  ],
  cases: []
};

function badgeHtml(label) {
  const cls = STATUS_BADGE_CLASS[label] || 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]';
  return `<span class="inline-flex items-center px-1.5 py-0.5 border text-[9px] font-mono uppercase tracking-wider ${cls}">${esc(label)}</span>`;
}

function buildExportEntry(formEl, format) {
  const val = (name) => (formEl.querySelector(`[name="${name}"]`)?.value || '').trim();
  const entry = {
    schema: 'gtrax.briefing_forensics.v1',
    revision: 'ARC-064',
    loggedUtc: new Date().toISOString(),
    title: val('title') || 'Untitled Official Briefing',
    sourceUrl: val('url'),
    scenarioId: val('scenario') || 'UNASSIGNED',
    dtg: val('dtg') || 'PENDING DTG',
    disposition: val('disposition') || 'Pending VOD',
    guardrailConfirmed: true,
    deceptionScoringExcluded: true,
    layers: {
      L1_transcriptClaimAudit: val('l1'),
      L2_inFrameProtocolSignals: val('l2'),
      L3_avIntegrityProvenance: val('l3'),
      L4_deliveryConsistencyShifts: val('l4')
    }
  };
  if (format === 'json') {
    return JSON.stringify(entry, null, 2);
  }
  return [
    `### Briefing Forensics Log — ${entry.title}`,
    `- **URL:** ${entry.sourceUrl || 'N/A'}`,
    `- **DTG:** \`${entry.dtg}\` | **Scenario:** \`${entry.scenarioId}\` | **Status:** \`${entry.disposition}\``,
    `- **Guardrail:** Observable consistency only (no emotion/lie-detection scoring).`,
    '',
    `1. **L1 Transcript & Claim Audit (ARC-050/051):** ${entry.layers.L1_transcriptClaimAudit || '_Pending_'}`,
    `2. **L2 In-Frame Presence & Protocol Signals:** ${entry.layers.L2_inFrameProtocolSignals || '_Pending_'}`,
    `3. **L3 Audio/Visual Integrity & Provenance:** ${entry.layers.L3_avIntegrityProvenance || '_Pending_'}`,
    `4. **L4 Observable Delivery & Consistency Shifts:** ${entry.layers.L4_deliveryConsistencyShifts || '_Pending_'}`
  ].join('\n');
}

export function renderBriefingForensics() {
  const container = document.getElementById('tab-forensics');
  if (!container) return;

  const bf = (state.data && state.data.briefingForensics) || FALLBACK_DATA;
  const layers = Array.isArray(bf.rubricLayers) && bf.rubricLayers.length ? bf.rubricLayers : FALLBACK_DATA.rubricLayers;
  const cases = Array.isArray(bf.cases) ? bf.cases : [];

  const rubricCardsHtml = layers.map(l => `
    <div class="border border-[#1E1E24] bg-[#08080A] p-3 flex flex-col gap-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono uppercase tracking-wider text-[#8BB4D9]">${esc(l.code || `L${l.layer}`)}</span>
        <span class="text-[9px] font-mono uppercase tracking-wider text-[#6E6E7A]">${esc(l.tag || '')}</span>
      </div>
      <h3 class="text-xs font-semibold text-[#E8E8EC] tracking-wide">${esc(l.title)}</h3>
      <p class="text-[11px] leading-relaxed text-[#A0A0AC]">${esc(l.summary)}</p>
    </div>
  `).join('');

  const casesHtml = cases.length ? cases.map(c => `
    <article class="border border-[#2A2A32] bg-[#08080A] overflow-hidden">
      <div class="px-3.5 py-3 border-b border-[#1E1E24] bg-[#0D0D10] flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[9px] font-mono uppercase text-[#E8E8EC]">${esc(c.testNumber || c.id)}</span>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[9px] font-mono uppercase text-[#8E8E98]">${esc(c.scenarioId || '')}</span>
            <span class="text-[10px] font-mono text-[#6E6E7A]">${esc(c.dtg || c.date || '')}</span>
            ${c.feedRowRef ? `<span class="text-[10px] font-mono text-[#5E5E68]">• ${esc(c.feedRowRef)}</span>` : ''}
          </div>
          <h3 class="text-sm font-semibold text-[#E8E8EC]">${esc(c.title)}</h3>
        </div>
        <div class="flex flex-wrap items-center gap-1">
          ${(c.badges || [c.overallStatus]).filter(Boolean).map(badgeHtml).join('')}
        </div>
      </div>

      <div class="p-3.5 space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div class="font-mono text-[#8E8E98]">
            SOURCE: <a href="${esc(c.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="text-[#8BB4D9] underline hover:text-[#E8E8EC]">${esc(c.sourceLabel || c.sourceUrl)}</a>
          </div>
          <span class="text-[9px] font-mono uppercase tracking-wider text-[#6E6E7A]">UNCLASSIFIED // PUBLIC OSINT FEED</span>
        </div>

        ${c.processingLimitation ? `
          <div class="border border-[#5D7F9E]/60 bg-[#101820] px-3 py-2 text-[11px] text-[#C5D8EA] leading-snug">
            <span class="font-mono uppercase text-[9px] tracking-wider text-[#8BB4D9] mr-1.5">[L3 LIMITATION]</span>${esc(c.processingLimitation)}
          </div>
        ` : ''}

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div class="border border-[#1E1E24] bg-[#050507] p-3 space-y-2">
            <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">L2 // In-Frame Public Principals</div>
            <ul class="space-y-1.5">
              ${(c.inFramePrincipals || []).map(p => `
                <li class="text-[11px] leading-snug border-l-2 border-[#2A2A32] pl-2.5">
                  <span class="font-semibold text-[#E8E8EC]">${esc(p.name)}</span>
                  <span class="text-[#8E8E98]"> — ${esc(p.role)}</span>
                  ${p.protocolNote ? `<div class="text-[10px] text-[#6E6E7A]">${esc(p.protocolNote)}</div>` : ''}
                </li>
              `).join('')}
            </ul>
          </div>

          <div class="border border-[#1E1E24] bg-[#050507] p-3 space-y-2">
            <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">L4 // Observable Consistency Shifts</div>
            <div class="space-y-2">
              ${(c.consistencyShifts || []).map(s => `
                <div class="border border-[#1E1E24] bg-[#0A0A0E] p-2 space-y-1">
                  <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <span class="text-[11px] font-semibold text-[#E8E8EC]">${esc(s.title)}</span>
                    ${badgeHtml(s.status || 'Disputed')}
                  </div>
                  <p class="text-[11px] text-[#A0A0AC] leading-snug">${esc(s.detail)}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="border border-[#1E1E24] bg-[#050507] p-3 space-y-2">
          <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">L1 // Primary-Record Anchors &amp; Claim Status</div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
            ${(c.primaryRecordAnchors || []).map(a => `
              <div class="border border-[#1E1E24] bg-[#0A0A0E] px-2.5 py-2 flex flex-col gap-1">
                <div class="flex items-start justify-between gap-2">
                  <span class="text-[11px] font-semibold text-[#E8E8EC]">${esc(a.label)}</span>
                  ${badgeHtml(a.status)}
                </div>
                <p class="text-[10.5px] text-[#9A9AA6] leading-snug">${esc(a.detail)}</p>
              </div>
            `).join('')}
          </div>
        </div>

        ${(c.timestampAudit || []).length ? `
          <div class="border border-[#1E1E24] bg-[#050507] p-3 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">L1 / L3 // CBS News 10:56 Timestamped Transcript Audit (00:00:20–00:10:50)</div>
              <span class="text-[9px] font-mono uppercase text-[#6E6E7A]">POST-00:10:50 CAPTIONS PENDING (CNBC / CNN / FOX 13)</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-[10.5px]">
                <thead>
                  <tr class="border-b border-[#1E1E24] text-[9px] font-mono uppercase text-[#6E6E7A]">
                    <th class="py-1.5 pr-2 whitespace-nowrap">Timestamp</th>
                    <th class="py-1.5 pr-2">Segment / Claim</th>
                    <th class="py-1.5 pr-2 whitespace-nowrap">Status</th>
                    <th class="py-1.5">Audit Note</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#16161B]">
                  ${c.timestampAudit.map(t => `
                    <tr>
                      <td class="py-1.5 pr-2 font-mono text-[#8BB4D9] whitespace-nowrap align-top">${esc(t.ts)}</td>
                      <td class="py-1.5 pr-2 font-semibold text-[#E8E8EC] align-top">${esc(t.label)}</td>
                      <td class="py-1.5 pr-2 whitespace-nowrap align-top">${badgeHtml(t.status || 'Unverified Claim')}</td>
                      <td class="py-1.5 text-[#9A9AA6] leading-snug align-top">${esc(t.detail)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}

        ${(c.row98QaUpdates || []).length || (c.oobVerificationBlock || []).length ? `
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
            ${(c.row98QaUpdates || []).length ? `
              <div class="border border-[#1E1E24] bg-[#050507] p-3 space-y-2">
                <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">R98 // Post-Remarks Q&amp;A Updates</div>
                <div class="space-y-1.5">
                  ${c.row98QaUpdates.map(q => `
                    <div class="border border-[#1E1E24] bg-[#0A0A0E] p-2 space-y-1">
                      <div class="flex flex-wrap items-center justify-between gap-1.5">
                        <span class="text-[11px] font-semibold text-[#E8E8EC]">${esc(q.item)}</span>
                        ${badgeHtml(q.status || 'Unverified Claim')}
                      </div>
                      <p class="text-[10.5px] text-[#9A9AA6] leading-snug">${esc(q.detail)}</p>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            ${(c.oobVerificationBlock || []).length ? `
              <div class="border border-[#1E1E24] bg-[#050507] p-3 space-y-2">
                <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">L2 // Generals, Secretaries &amp; Build-Up Verification</div>
                <div class="space-y-1.5">
                  ${c.oobVerificationBlock.map(o => `
                    <div class="border border-[#1E1E24] bg-[#0A0A0E] p-2 space-y-1">
                      <div class="flex flex-wrap items-center justify-between gap-1.5">
                        <span class="text-[11px] font-semibold text-[#E8E8EC]">${esc(o.principal)}</span>
                        ${badgeHtml(o.status || 'Verified')}
                      </div>
                      <div class="text-[9.5px] font-mono uppercase text-[#6E6E7A]">${esc(o.role || '')}</div>
                      <p class="text-[10.5px] text-[#9A9AA6] leading-snug">${esc(o.detail)}</p>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${(c.corroboratingLinks || []).length ? `
          <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-[#1E1E24]">
            <span class="text-[9px] font-mono uppercase tracking-wider text-[#6E6E7A]">CORROBORATING LINKS:</span>
            ${c.corroboratingLinks.map(lk => `
              <a href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer" class="text-[10px] font-mono px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#8BB4D9] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(lk.label)} ↗</a>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </article>
  `).join('') : `<div class="border border-[#1E1E24] bg-[#08080A] p-4 text-xs text-[#8E8E98]">No seeded briefing forensics cases found in snapshot.json.</div>`;

  container.innerHTML = `
    <div class="border border-[#1E1E24] bg-[#08080A] p-3.5 flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1 max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-sm font-semibold uppercase tracking-wider text-[#E8E8EC]">Video &amp; Briefing Forensics</h2>
          <span class="px-1.5 py-0.5 border border-[#5D7F9E] bg-[#131D26] text-[9px] font-mono uppercase text-[#8BB4D9]">${esc(bf.revision || 'ARC-069')}</span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono uppercase text-[#8E8E98]">STATIC OSINT // CLIENT-SIDE</span>
        </div>
        <p class="text-[11px] text-[#9A9AA6] leading-relaxed">
          Evidence-bounded 4-layer audit framework for official press conferences, televised addresses, and public testimony. Charter: <code class="text-[#C7C7CF]">${esc(bf.charterRef || 'Start Here!A116:C120')}</code>. Placed adjacent to <strong>Weekday Feed</strong> and <strong>PDB</strong> to bridge breaking monitoring with structured briefing triage.
        </p>
      </div>
      <div class="flex items-center gap-2 text-[10px] font-mono">
        <div class="border border-[#1E1E24] bg-[#0D0D10] px-2.5 py-1.5 text-center">
          <div class="text-[#E8E8EC] font-semibold">${layers.length}</div>
          <div class="text-[#6E6E7A] text-[9px] uppercase">Layers</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] px-2.5 py-1.5 text-center">
          <div class="text-[#E8E8EC] font-semibold">${cases.length}</div>
          <div class="text-[#6E6E7A] text-[9px] uppercase">Cases</div>
        </div>
      </div>
    </div>

    <div class="border border-[#9E3A41]/70 bg-[#1A0D10] px-3.5 py-2.5 text-[11px] text-[#F4D5D7] leading-snug flex flex-wrap items-center justify-between gap-2">
      <span><strong class="font-mono uppercase text-[10px] tracking-wider text-[#E07A80] mr-1.5">Method Guardrail:</strong>${esc(bf.guardrail || FALLBACK_DATA.guardrail)}</span>
      <span class="px-1.5 py-0.5 border border-[#9E3A41] bg-[#2A0D10] text-[9px] font-mono uppercase shrink-0">NO LIE-DETECTION SCORING</span>
    </div>

    <section class="space-y-2">
      <div class="flex items-center justify-between">
        <h3 class="text-[11px] font-mono uppercase tracking-wider text-[#8E8E98]">4-Layer Forensics Rubric (ARC-050 / ARC-051 Aligned)</h3>
        <span class="text-[9px] font-mono text-[#5E5E68]">NO AUTOMATED ASR / LIVE API CALLS</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">${rubricCardsHtml}</div>
    </section>

    <section class="space-y-2">
      <h3 class="text-[11px] font-mono uppercase tracking-wider text-[#8E8E98]">Audited Briefing Cases</h3>
      <div class="space-y-3">${casesHtml}</div>
    </section>

    <section class="border border-[#1E1E24] bg-[#08080A] p-3.5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Analyst Checklist &amp; Log Export Helper</h3>
          <p class="text-[10.5px] text-[#8E8E98]">Client-side only — prepare a structured JSON or Markdown entry for Sheet / Archive logging. Nothing leaves your browser.</p>
        </div>
        <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono uppercase text-[#6E6E7A]">Local Draft</span>
      </div>

      <form id="vbf-export-form" class="space-y-2.5 text-[11px]">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">Briefing URL (YouTube / Official Feed)</label>
            <input name="url" type="url" placeholder="https://www.youtube.com/live/..." class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] font-mono text-[11px]" />
          </div>
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">Briefing Title</label>
            <input name="title" type="text" placeholder="e.g., DoD / State Dept. Press Briefing" class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] text-[11px]" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">DTG (UTC)</label>
            <input name="dtg" type="text" placeholder="281600Z DEC 26" class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] font-mono text-[11px]" />
          </div>
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">Scenario ID</label>
            <input name="scenario" type="text" placeholder="SC-23" class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] font-mono text-[11px]" />
          </div>
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">Disposition Status</label>
            <select name="disposition" class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] font-mono text-[11px]">
              <option value="Pending VOD">Pending VOD</option>
              <option value="Verified">Verified</option>
              <option value="Unverified Claim">Unverified Claim</option>
              <option value="Disputed">Disputed</option>
              <option value="Contradicted">Contradicted</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">L1 — Transcript &amp; Claim Audit</label>
            <textarea name="l1" rows="2" placeholder="Timestamped claims vs. primary records (NOTAM, legal text, official readout)..." class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] text-[11px]"></textarea>
          </div>
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">L2 — In-Frame Presence &amp; Protocol Signals</label>
            <textarea name="l2" rows="2" placeholder="Public principals in frame, notable absences, uniforms/ranks, props..." class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] text-[11px]"></textarea>
          </div>
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">L3 — Audio/Visual Integrity &amp; Provenance</label>
            <textarea name="l3" rows="2" placeholder="Original feed check, jump-cuts, splice anomalies, caption/VOD gaps..." class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] text-[11px]"></textarea>
          </div>
          <div>
            <label class="block text-[9px] font-mono uppercase text-[#8E8E98] mb-1">L4 — Observable Delivery &amp; Consistency Shifts</label>
            <textarea name="l4" rows="2" placeholder="Hedging, pivots, deviations from prepared remarks, co-official divergence..." class="w-full px-2.5 py-1.5 bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] text-[11px]"></textarea>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <button type="button" id="vbf-copy-json" class="px-3 py-1.5 border border-[#5D7F9E] bg-[#131D26] hover:bg-[#1B2A36] text-[#E8E8EC] text-[10px] font-mono uppercase tracking-wider">Copy JSON</button>
          <button type="button" id="vbf-copy-md" class="px-3 py-1.5 border border-[#2F7D57] bg-[#102019] hover:bg-[#162C22] text-[#E8E8EC] text-[10px] font-mono uppercase tracking-wider">Copy Markdown</button>
          <button type="reset" id="vbf-reset-btn" class="px-3 py-1.5 border border-[#2A2A32] bg-[#0D0D10] hover:bg-[#15151A] text-[#8E8E98] text-[10px] font-mono uppercase tracking-wider">Clear</button>
        </div>
        <textarea id="vbf-output-preview" readonly rows="5" placeholder="Generated JSON or Markdown log preview will appear here..." class="hidden w-full px-2.5 py-1.5 bg-[#050507] border border-[#1E1E24] text-[#C7C7CF] font-mono text-[10px]"></textarea>
      </form>
    </section>
  `;

  const formEl = container.querySelector('#vbf-export-form');
  const previewEl = container.querySelector('#vbf-output-preview');
  const handleCopy = async (format) => {
    if (!formEl) return;
    const text = buildExportEntry(formEl, format);
    if (previewEl) {
      previewEl.value = text;
      previewEl.classList.remove('hidden');
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${format.toUpperCase()} briefing forensics entry.`, 'success');
    } catch (_) {
      if (previewEl) { previewEl.focus(); previewEl.select(); }
      showToast(`Preview ready — copy manually (${format.toUpperCase()}).`, 'info');
    }
  };
  container.querySelector('#vbf-copy-json')?.addEventListener('click', () => handleCopy('json'));
  container.querySelector('#vbf-copy-md')?.addEventListener('click', () => handleCopy('md'));
  container.querySelector('#vbf-reset-btn')?.addEventListener('click', () => {
    if (previewEl) { previewEl.value = ''; previewEl.classList.add('hidden'); }
  });
}
