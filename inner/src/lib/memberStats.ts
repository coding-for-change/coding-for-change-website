/**
 * Where our members study and what, in percent – the bars in the talent
 * section of /partners (names: `pages.partnersUnis` / `partnersDegrees`).
 * Three bars per chart, so the two charts stand level; fold anything smaller
 * into the last one. Drawn in the order given here.
 *
 * Counted from all 43 members in the Notion member list (November 2026),
 * rounded to whole percent: TUM 33, LMU 4, other 6 (HM 3, already working 3);
 * computer science 22, information systems 7, business & other 14
 * (Management & Technology 5, BWL 3, engineering science 2, mechanical
 * engineering 2, maths 1, physics 1). STEM degrees (the figure in
 * `pages.partnersFigures`) are 35 of 43 = 81 %, shown as 80 %.
 * Each list should add up to 100.
 */
export const MEMBER_STATS = {
    universities: [
        { key: 'tum', share: 77 },
        { key: 'lmu', share: 9 },
        { key: 'other', share: 14 },
    ],
    degrees: [
        { key: 'cs', share: 51 },
        { key: 'is', share: 16 },
        { key: 'business', share: 33 },
    ],
} as const;
