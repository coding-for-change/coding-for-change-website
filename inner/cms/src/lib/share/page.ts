import { escapeHtml as esc } from '../waitlistEmailTemplate';
import type { Evening } from './evening';
import { LOGO_SVG, MARK_SVG } from './logo';
import type { HostRow } from './registrations';

/**
 * The page a host company's contact opens from the share link
 * (GET /api/share/:token). One self-contained document: inline CSS and a
 * small script under a per-response nonce, no fonts or scripts from anywhere –
 * the one thing it loads is the host's logo, from our own media library – and
 * nothing stored but the sign-in cookie. Works for the three states the link
 * can be in: not valid (any more), not signed in, signed in.
 *
 * Signed in, it is the recruiter view (design canvas "Events · Website",
 * artboard "Recruiter"): the window's full height, the page itself stands
 * still, and three columns scroll on their own – the people who registered
 * (tabs Open / Invited / Waitlist / No, a search, the host's rating per
 * person), the picked person's CV in a frame of the link's own CV route, and
 * the decision: Invite / Waitlist / No, the 1–10 rating and the person's other
 * answers. Keys: ↑/↓ previous / next person, I / W / N decide, 1–9 and 0
 * (= 10) rate. Below 960px it is one column: the list, and a person's
 * decision on a view of its own, with the CV opening in a new tab.
 *
 * The decisions are stored as they always were ('admitted', 'waitlisted',
 * 'declined' – lib/share/registrations.ts); only the page says Invite and No.
 *
 * Two extras, each switched on per link in the admin (collections/ShareLinks.ts):
 * - "Waitlist": the third choice and its tab, in the order people move up,
 *   with Move up / Move down beside the decision.
 * - "1–10 rating": the rating beside each name and in the panel, and the list
 *   can be sorted by it; the waitlist goes by it first.
 *
 * Someone who gave the evening up through their own link stays in the tab of
 * what the host had decided, greyed out at its end and marked "Cancelled" with
 * the day – a late cancellation shows instead of a name that silently went.
 * Nothing can be decided on them, and their CV is not shared any more.
 *
 * "Export list (CSV)" is made in the browser from what the page holds; "All
 * CVs (ZIP)" and "CVs in this tab (ZIP)" come from the link's ZIP route.
 *
 * English only: the hosts are international teams; the registrations show
 * whatever language each person wrote in.
 */

type Base = { nonce: string; contactEmail: string; siteOrigin: string };

export type PageInput =
  | (Base & { state: 'invalid'; reason: 'missing' | 'expired' | 'blocked' })
  | (Base & { state: 'signin'; token: string; title: string; evening: Evening | null; expiresAt: Date })
  | (Base & {
      state: 'list';
      token: string;
      title: string;
      evening: Evening;
      expiresAt: Date;
      email: string;
      rows: HostRow[];
      /** The host's logo from the media library (TechTour → Company visits), same origin. */
      hostLogo: { url: string; alt: string } | null;
      /** The link shows the 1–10 rating. */
      rating: boolean;
      /** The link has a waitlist. */
      waitlist: boolean;
      /** Someone on the waitlist moves up on their own when a spot frees up. */
      movingUp: boolean;
    });

const fmtDay = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', day: 'numeric', month: 'short' });
const fmtWhen = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const STYLE = `
:root { --paper:#f1f0ea; --card:#fff; --ink:#131614; --ink2:#43463f; --muted:#5f645e; --faint:#7a7e77;
  --line:#d6d5cb; --line2:#e4e3da; --line3:#edece5; --field:#f7f6f2; --seg:#edece5; --bar:#e9e8e1; --canvas:#dcdbd2;
  --teal:#0b4643; --on-teal:#fff; --teal-key:#9ef0c0; --teal-tint:#f1f6f3; --mint:#ddf6e6; --mint-ink:#073431;
  --amber:#8a4b00; --amber-tint:#fcefd9; --red:#b42318; --red-tint:#fdecea; --outline:#9a9e97; --focus:#0b4643;
  color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --paper:#0f110f; --card:#181b19; --ink:#ecede8; --ink2:#c8cbc3;
  --muted:#9da29a; --faint:#7f847c; --line:#33372f; --line2:#2a2e28; --line3:#232722; --field:#121412; --seg:#242822;
  --bar:#1d201d; --canvas:#0b0c0b; --teal:#1f7a72; --teal-key:#b6f5d0; --teal-tint:#16302c; --mint:#163a28;
  --mint-ink:#a8f0c4; --amber:#f2b866; --amber-tint:#3a2a10; --red:#f47067; --red-tint:#3a1714; --outline:#5c6159;
  --focus:#7fd9c9; }
  .host-logo { filter:brightness(0) invert(1); } }
* { box-sizing:border-box; }
[hidden] { display:none !important; }
body { margin:0; background:var(--paper); color:var(--ink); font:15px/1.5 'Geist',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif; -webkit-text-size-adjust:100%; }
.mono, kbd { font-family:'Geist Mono',ui-monospace,'SF Mono',Menlo,Consolas,monospace; }
a { color:inherit; text-underline-offset:3px; }
a:hover { color:var(--teal); }
button { font:inherit; color:inherit; cursor:pointer; }
button:disabled { cursor:default; opacity:.45; }
:focus-visible { outline:2px solid var(--focus); outline-offset:2px; }
.vh { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
.linkish { border:0; background:none; padding:0; color:inherit; font-size:inherit; text-decoration:underline; text-underline-offset:3px; }
.btn { display:inline-flex; align-items:center; gap:7px; font-size:14px; line-height:1.25; padding:8px 14px; border-radius:999px; border:1px solid var(--line); background:var(--card); color:var(--ink); text-decoration:none; white-space:nowrap; }
.btn:hover { background:var(--field); color:var(--ink); }
.btn.dark { background:var(--ink); border-color:var(--ink); color:var(--paper); font-weight:500; padding:8px 15px; }
.btn.dark:hover { background:var(--ink2); color:var(--paper); }
.btn[aria-disabled="true"] { opacity:.45; pointer-events:none; }
.tag { display:inline-flex; align-items:center; font-size:11.5px; font-weight:500; line-height:18px; padding:0 7px; border-radius:999px; white-space:nowrap; background:var(--seg); color:var(--ink2); }
.tag.up { background:var(--mint); color:var(--mint-ink); }
.tag.wl { background:var(--amber-tint); color:var(--amber); }
.tag.gone { background:var(--red-tint); color:var(--red); }

/* ---- the bar along the top */
.topbar { flex:none; min-height:60px; padding:10px 24px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px 16px; background:var(--card); border-bottom:1px solid var(--line); }
.brand, .host, .tools { display:flex; align-items:center; gap:14px; min-width:0; }
.brand .logo { display:block; height:11px; width:auto; }
.where { font-size:12.5px; color:var(--muted); white-space:nowrap; }
.host-logo { display:block; height:22px; width:auto; max-width:150px; object-fit:contain; }
.host-name { font-weight:600; white-space:nowrap; }
.evening { font-size:14.5px; line-height:1.25; padding:8px 14px; border:1px solid var(--line); border-radius:999px; background:var(--paper); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:380px; }
.tools { gap:16px; }
.private { display:flex; align-items:center; gap:6px; font-size:13px; color:var(--muted); white-space:nowrap; }
.private svg, .btn svg, .pill svg { flex:none; }

/* ---- signed in: the whole window, nothing but the three columns scrolls */
.app { height:100vh; height:100dvh; min-height:600px; display:flex; flex-direction:column; overflow:hidden; }
.subbar { flex:none; padding:12px 20px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px 20px; background:var(--card); border-bottom:1px solid var(--line); }
.intro { display:flex; align-items:center; flex-wrap:wrap; gap:8px 12px; min-width:0; }
h1 { margin:0; font-size:21px; font-weight:500; letter-spacing:-.02em; line-height:1.3; }
.pill { display:inline-flex; align-items:center; gap:6px; font-size:13.5px; padding:4px 10px; border-radius:999px; background:var(--seg); color:var(--ink2); white-space:nowrap; }
.progress { display:flex; align-items:center; gap:12px; font-size:13.5px; white-space:nowrap; }
.progress b { font-weight:500; font-variant-numeric:tabular-nums; }
.track { width:160px; height:8px; border-radius:999px; background:var(--line2); overflow:hidden; }
.track span { display:block; width:0; height:100%; background:var(--teal); transition:width .2s; }
.progress .more { color:var(--muted); }
.cols { flex:1; min-height:0; display:grid; grid-template-columns:320px minmax(0,1fr) 300px; }

/* ---- left: who registered */
.people-col { min-height:0; display:flex; flex-direction:column; background:var(--card); border-right:1px solid var(--line); }
.list-tools { flex:none; padding:14px 14px 12px; display:flex; flex-direction:column; gap:10px; border-bottom:1px solid var(--line2); background:var(--card); }
.tabs { display:grid; grid-auto-flow:column; gap:2px; padding:3px; border-radius:10px; background:var(--seg); }
.tabs button { border:0; border-radius:8px; background:none; color:var(--ink2); font-size:13px; padding:6px 4px; white-space:nowrap; }
.tabs button[aria-pressed="true"] { background:var(--card); color:var(--ink); font-weight:500; box-shadow:0 1px 2px rgba(19,22,20,.08); }
.tabs .n { font-variant-numeric:tabular-nums; }
.find { display:flex; flex-wrap:wrap; gap:8px; }
.search { position:relative; flex:1 1 170px; min-width:0; }
.search svg { position:absolute; left:11px; top:50%; margin-top:-7.5px; color:var(--muted); pointer-events:none; }
.search input { -webkit-appearance:none; appearance:none; width:100%; font:inherit; font-size:13.5px; color:var(--ink); background:var(--field); border:1px solid var(--line2); border-radius:8px; padding:8px 10px 8px 32px; }
.find select { flex:0 0 auto; min-height:36px; font:inherit; font-size:13px; color:var(--ink); background:var(--field); border:1px solid var(--line2); border-radius:8px; padding:0 8px; }
.list-scroll { flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; }
ul.people { list-style:none; margin:0; padding:0; }
.person { border-bottom:1px solid var(--line2); }
.pick { width:100%; display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:10px; padding:12px 14px; border:0; border-radius:0; background:none; text-align:left; }
.pick:hover { background:var(--field); }
.person.sel .pick { background:var(--teal-tint); box-shadow:inset 3px 0 0 var(--teal); }
.who { display:flex; flex-direction:column; gap:2px; min-width:0; }
.name { display:flex; align-items:center; gap:6px; min-width:0; font-size:14.5px; font-weight:500; line-height:1.35; }
.nm { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.name .mark { flex:none; display:block; height:8px; width:auto; color:var(--teal); }
.sub { font-size:12.5px; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.sub .tag { margin-right:6px; vertical-align:1px; }
.side { display:flex; align-items:center; gap:6px; }
.place { font-size:12px; color:var(--amber); font-variant-numeric:tabular-nums; }
.place:empty { display:none; }
.score { min-width:26px; padding:2px 7px; border:1px solid var(--line); border-radius:6px; font-size:12.5px; text-align:center; color:var(--ink2); font-variant-numeric:tabular-nums; }
.score.none { border-color:transparent; color:var(--faint); }
.person.sel .score:not(.none) { background:var(--ink); border-color:var(--ink); color:var(--card); font-weight:600; }
.person.gone .nm { color:var(--muted); text-decoration:line-through; }
.person.gone .side { visibility:hidden; }
.empty { margin:0; padding:24px 14px; font-size:14px; color:var(--muted); }
.bulk { padding:14px; border-bottom:1px solid var(--line2); }
.notice { padding:16px 14px 20px; font-size:12.5px; line-height:1.5; color:var(--muted); }
.notice p { margin:0; }
.notice p + p { margin-top:8px; }
.notice strong { font-weight:500; color:var(--ink2); }
.list-foot { flex:none; margin:0; padding:11px 14px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 10px; white-space:nowrap; font-size:12.5px; color:var(--muted); border-top:1px solid var(--line2); background:var(--card); }
.list-foot a { color:var(--ink); }

/* ---- middle: the CV */
.cv-col { min-width:0; min-height:0; display:flex; flex-direction:column; }
.backrow { display:none; }
.head { flex:none; padding:14px 24px; display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:16px; background:var(--card); border-bottom:1px solid var(--line); }
.title { display:flex; align-items:center; flex-wrap:wrap; gap:6px 10px; min-width:0; }
.title h2 { margin:0; font-size:21px; font-weight:500; letter-spacing:-.02em; line-height:1.3; overflow-wrap:anywhere; }
.member { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; background:var(--mint); color:var(--mint-ink); font-size:12px; white-space:nowrap; }
.member .mark { display:block; height:8px; width:auto; }
.meta { margin:4px 0 0; font-size:13.5px; color:var(--ink2); }
.nav { display:flex; align-items:center; gap:8px; }
.pos { font-size:12px; color:var(--muted); white-space:nowrap; }
.round { width:36px; height:36px; padding:0; display:flex; align-items:center; justify-content:center; border:1px solid var(--line); border-radius:50%; background:var(--card); }
.round:hover:not(:disabled) { background:var(--field); }
.cvbar { flex:none; min-height:42px; padding:6px 16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px 12px; font-size:13px; color:var(--ink2); background:var(--bar); border-bottom:1px solid var(--line); }
.file { display:flex; align-items:center; gap:8px; min-width:0; }
.file svg { flex:none; }
.fname { font-size:12.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.links { display:flex; align-items:center; gap:16px; white-space:nowrap; }
.links a { color:var(--ink); }
.cv-body { position:relative; flex:1; min-height:0; background:var(--canvas); }
.cv-body iframe { position:absolute; inset:0; width:100%; height:100%; border:0; }
.cv-note { margin:0; padding:48px 24px; text-align:center; color:var(--muted); }

/* ---- right: the decision */
.decide-col { min-height:0; overflow-y:auto; overscroll-behavior:contain; display:flex; flex-direction:column; background:var(--card); border-left:1px solid var(--line); }
.panel { padding:18px 20px; display:flex; flex-direction:column; gap:10px; border-bottom:1px solid var(--line3); }
.panel h3 { margin:0; display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:13px; font-weight:600; letter-spacing:.02em; color:var(--ink2); }
.panel h3 small { font-size:13px; font-weight:400; letter-spacing:0; color:var(--muted); }
.status { font-size:11.5px; font-weight:500; line-height:18px; padding:0 8px; border-radius:999px; background:var(--seg); color:var(--ink2); }
.status.admitted { background:var(--mint); color:var(--mint-ink); }
.status.waitlisted { background:var(--amber-tint); color:var(--amber); }
.status.gone { background:var(--red-tint); color:var(--red); }
.choices { display:flex; flex-direction:column; gap:8px; }
.choice { display:flex; align-items:center; gap:8px; padding:10px 12px; border:1px solid var(--outline); border-radius:999px; background:var(--card); color:var(--ink); font-size:14px; text-align:left; }
.choice span { flex:1; }
.choice kbd { font-size:11px; color:var(--muted); }
.choice .tick { display:none; }
.choice[aria-pressed="true"] .tick { display:block; }
.choice:hover { background:var(--field); }
.choice.invite { padding:12px 16px; border-color:var(--teal); color:var(--teal); font-size:15px; font-weight:500; }
.choice.invite kbd { font-size:11.5px; }
.decide-col[data-d=""] .choice.invite, .choice.invite[aria-pressed="true"] { background:var(--teal); color:var(--on-teal); }
.decide-col[data-d=""] .choice.invite kbd, .choice.invite[aria-pressed="true"] kbd { color:var(--teal-key); }
.choice[data-d="waitlisted"][aria-pressed="true"] { background:var(--amber-tint); border-color:var(--amber); color:var(--amber); }
.choice[data-d="declined"][aria-pressed="true"] { background:var(--ink); border-color:var(--ink); color:var(--card); }
.choice[aria-pressed="true"] kbd { color:inherit; opacity:.7; }
.pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.pair .choice:only-child { grid-column:1 / -1; }
.hint { margin:0; font-size:12px; line-height:1.4; color:var(--muted); }
.wl { display:flex; flex-direction:column; gap:6px; font-size:13px; }
.wl b { font-weight:600; font-variant-numeric:tabular-nums; }
.wl span + span { display:flex; gap:6px; }
.wl button { font-size:12.5px; padding:4px 10px; border:1px solid var(--line); border-radius:999px; background:var(--card); }
.scale { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:1px; overflow:hidden; border:1px solid var(--line2); border-radius:10px; background:var(--line2); }
.scale button { padding:7px 0; border:0; border-radius:0; background:var(--card); font-size:13px; font-variant-numeric:tabular-nums; }
.scale button:hover { background:var(--field); }
.scale button[aria-pressed="true"] { background:var(--ink); color:var(--card); font-weight:600; }
dl.answers { margin:0; display:flex; flex-direction:column; gap:10px; font-size:13.5px; }
dl.answers dt { font-size:12px; color:var(--muted); }
dl.answers dd { margin:2px 0 0; white-space:pre-wrap; overflow-wrap:anywhere; }
.decide-foot { margin-top:auto; padding:12px 20px; display:flex; flex-direction:column; gap:4px; font-size:11.5px; color:var(--muted); border-top:1px solid var(--line3); }
.idle-note { display:none; margin:0; padding:24px 20px; color:var(--muted); font-size:14px; }
.idle .head, .idle .cvbar, .idle .decide-col .panel { display:none; }
.idle .idle-note { display:block; }
.toast { position:fixed; left:50%; bottom:20px; z-index:10; transform:translateX(-50%); width:max-content; max-width:calc(100vw - 32px); margin:0; padding:10px 16px; border-radius:10px; background:var(--ink); color:var(--card); font-size:14px; box-shadow:0 8px 24px rgba(0,0,0,.18); }
.toast.err { background:var(--red); color:#fff; }
.toast:empty { display:none; }

/* Narrower windows: the side columns give a little, the bar sheds its extras. */
@media (max-width:1279px) {
  .where, .evening .loc { display:none; }
}
@media (max-width:1179px) {
  .cols { grid-template-columns:272px minmax(0,1fr) 264px; }
  .private .long { display:none; }
  .find select { flex-grow:1; }
}
/* Narrow: one column. The list; a person's decision on a view of its own
   (body.detail), the CV opens in a new tab. The page scrolls as a whole. */
@media (max-width:959px) {
  .app { height:auto; min-height:0; overflow:visible; }
  .topbar { padding:12px 16px; }
  .tools { flex-wrap:wrap; gap:8px 12px; }
  .find select { flex-grow:0; }
  .subbar { padding:12px 16px; }
  .progress { flex:1 1 100%; }
  .track { flex:1; width:auto; min-width:60px; }
  .cols { display:block; }
  .people-col { border-right:0; }
  .list-tools { position:sticky; top:0; z-index:2; }
  .list-scroll { overflow:visible; }
  .cv-col, .decide-col { display:none; }
  .detail .subbar, .detail .people-col { display:none; }
  .detail .cv-col, .detail .decide-col { display:flex; }
  .detail .decide-col { border-left:0; overflow:visible; }
  .backrow { display:block; padding:12px 16px 0; background:var(--card); }
  .head { padding:12px 16px; }
  .cv-body { display:none; }
}

/* ---- not signed in, or the link does not work */
.plain .topbar { padding:10px 20px; }
.narrow { max-width:560px; margin:0 auto; padding:48px 20px 40px; }
.kicker { margin:0 0 6px; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); }
.narrow h1 { font-size:28px; }
.narrow .meta { margin-top:8px; font-size:15px; color:var(--muted); }
.card { margin-top:24px; padding:24px; background:var(--card); border:1px solid var(--line); border-radius:14px; }
.card p { margin:0 0 16px; }
label { display:block; margin:0 0 6px; font-size:14px; font-weight:600; }
input { width:100%; font:inherit; color:inherit; background:var(--card); border:1px solid var(--line); border-radius:8px; padding:10px 12px; }
input.code { font-family:'Geist Mono',ui-monospace,'SF Mono',Menlo,Consolas,monospace; font-size:22px; letter-spacing:.3em; }
.row { display:flex; flex-wrap:wrap; align-items:center; gap:12px; margin-top:12px; }
.row button[type="submit"] { padding:9px 18px; border:1px solid var(--ink); border-radius:999px; background:var(--ink); color:var(--paper); font-size:15px; font-weight:500; }
.row .linkish { color:var(--muted); font-size:14px; }
.msg { margin:12px 0 0; font-size:14px; color:var(--muted); }
.msg:empty { display:none; }
.msg.err { color:var(--red); }
.foot { max-width:560px; margin:0 auto; padding:0 20px 40px; font-size:13px; color:var(--muted); }
`;

// String.raw: the backslashes in the script (the regexes, "\r\n") reach the browser as written.
const SCRIPT = String.raw`
(() => {
  const body = document.body, base = body.dataset.base;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  async function post(path, data) {
    const res = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(data || {}) });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || 'Something went wrong – please try again.');
    return out;
  }
  const say = (el, text, err) => { if (!el) return; el.textContent = text || ''; el.classList.toggle('err', !!err); };

  // ---- sign in
  const emailForm = $('#email-form'), codeForm = $('#code-form');
  if (emailForm) {
    let email = '';
    emailForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('button', emailForm); btn.disabled = true; say($('#email-msg'), 'Sending…');
      email = $('#email').value.trim();
      try {
        await post('/code', { email });
        emailForm.hidden = true; codeForm.hidden = false;
        $('#code-to').textContent = email; $('#code').focus();
      } catch (err) { say($('#email-msg'), err.message, true); }
      btn.disabled = false;
    });
    codeForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('button[type=submit]', codeForm); btn.disabled = true; say($('#code-msg'), 'Checking…');
      try { await post('/verify', { email, code: $('#code').value }); location.reload(); }
      catch (err) { say($('#code-msg'), err.message, true); btn.disabled = false; }
    });
    $('#other-address').addEventListener('click', () => {
      codeForm.hidden = true; emailForm.hidden = false; say($('#code-msg'), ''); $('#email').focus();
    });
  }

  // ---- signed in
  const list = $('ul.people');
  if (!list) return;
  const rated = body.classList.contains('rated'), waiting = body.classList.contains('waiting');
  const wide = matchMedia('(min-width: 960px)');
  const LABEL = { '': 'Open', admitted: 'Invited', waitlisted: 'Waitlist', declined: 'No' };
  const WAS = { admitted: 'you had invited them', waitlisted: 'they were on your waitlist', declined: 'you had said no' };
  const EMPTY = { '': 'Nobody left to decide on.', admitted: 'Nobody invited yet.', waitlisted: 'Nobody on the waitlist.', declined: 'Nobody here yet.' };
  const rows = () => $$('.person', list);
  const gone = (r) => !!r.dataset.gone;
  const live = () => rows().filter((r) => !gone(r));
  const shown = () => rows().filter((r) => !r.hidden);
  const num = (r, k) => Number(r.dataset[k] || 0);
  const nameOf = (r) => $('.nm', r).textContent;
  const fold = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const fmtDay = (iso) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Berlin' });
  const toast = (text, err) => say($('#toast'), text, err);
  const tabs = $$('#tabs button'), bulk = $('#bulk'), sortMenu = $('#sort');
  let tab = '', sort = 'registered', query = '', current = null, loaded = null;

  // ---- what the list shows: one tab (a decision), narrowed by the search, in
  // the order of registration or rating – the waitlist in the order people
  // move up – and anyone who gave the evening up at the end.
  const order = (a, b) =>
    (gone(a) ? 1 : 0) - (gone(b) ? 1 : 0) ||
    (tab === 'waitlisted' ? (num(a, 'waitlist') || 1e9) - (num(b, 'waitlist') || 1e9) : sort === 'rating' ? num(b, 'score') - num(a, 'score') : 0) ||
    num(a, 'n') - num(b, 'n');
  const arrange = () => {
    const now = rows(), sorted = [...now].sort(order);
    if (sorted.every((r, i) => r === now[i])) return;
    // Moving a row out of the DOM and back takes its focus away – give it back.
    const focused = document.activeElement;
    list.append(...sorted);
    if (focused && focused !== document.activeElement && list.contains(focused)) focused.focus({ preventScroll: true });
  };
  const counts = () => {
    const ls = live(), c = (d) => ls.filter((r) => (r.dataset.decision || '') === d).length;
    tabs.forEach((b) => { $('.n', b).textContent = c(b.dataset.tab); });
    const decided = ls.length - c('');
    $('#p-decided').textContent = decided;
    $('#p-total').textContent = ls.length;
    $('#p-bar').style.width = ls.length ? (100 * decided) / ls.length + '%' : '0';
    $('#p-more').textContent = c('admitted') + ' invited' + (waiting ? ' · ' + c('waitlisted') + ' waitlist' : '');
    const cvs = ls.filter((r) => r.dataset.cv).length, all = $('#cv-all');
    $('#cv-all-n').textContent = cvs;
    if (cvs) { all.href = base + '/cvs?show=all'; all.removeAttribute('aria-disabled'); }
    else { all.removeAttribute('href'); all.setAttribute('aria-disabled', 'true'); }
  };
  const bulkReset = () => { bulk.dataset.armed = ''; bulk.disabled = false; bulk.textContent = 'Invite everyone still open'; };
  // Re-sorted only when asked (a tab, the sort, a move on the waitlist) – not
  // after each rating, or the row would jump away mid-work.
  const show = (rearrange) => {
    tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
    if (sortMenu) sortMenu.disabled = tab === 'waitlisted';
    if (rearrange) arrange();
    // The numbers count who can still be decided on; someone who gave the evening up is extra.
    let inTab = 0, vis = 0, cvs = 0, away = 0, any = 0;
    rows().forEach((r) => {
      const here = (r.dataset.decision || '') === tab, on = here && (!query || r.dataset.search.includes(query));
      r.hidden = !on;
      if (on) any++;
      if (here && gone(r)) away++;
      else if (here) { inTab++; if (on) vis++; if (r.dataset.cv) cvs++; }
    });
    const none = $('#none');
    none.hidden = any > 0;
    none.textContent = !rows().length ? 'Nobody has registered for this evening yet.' : query ? 'Nobody in this tab matches your search.' : EMPTY[tab];
    $('#shown').textContent = (query ? vis + ' of ' + inTab + ' shown' : inTab + (inTab === 1 ? ' person' : ' people')) + (away && !query ? ' · ' + away + ' cancelled' : '');
    const zip = $('#cv-tab');
    zip.hidden = !cvs;
    if (cvs) zip.href = base + '/cvs?show=' + (tab || 'open');
    $('#bulk-row').hidden = tab !== '' || !!query || !live().some((r) => !r.dataset.decision);
    bulkReset();
  };
  // A row's own marks: place on the waitlist, rating, "From the waitlist" / "Cancelled".
  const paint = (r) => {
    r.classList.toggle('gone', gone(r));
    const place = $('.place', r), score = $('.score', r), sub = $('.sub', r);
    if (place) place.textContent = !gone(r) && r.dataset.waitlist ? '#' + r.dataset.waitlist : '';
    if (score) { score.textContent = r.dataset.score || '–'; score.classList.toggle('none', !r.dataset.score); }
    const want = gone(r) ? ['gone', 'Cancelled · ' + fmtDay(r.dataset.gone)] : r.dataset.up ? ['up', 'From the waitlist'] : null;
    let tag = $('.tag', sub);
    if (!want) { if (tag) tag.remove(); return; }
    if (!tag) { tag = document.createElement('span'); sub.prepend(tag); }
    tag.className = 'tag ' + want[0]; tag.textContent = want[1];
  };
  // On the waitlist: whether they can move a place up / down – only past someone with the same rating.
  const neighbours = (r) => {
    const wl = live().filter((o) => o.dataset.decision === 'waitlisted').sort((a, b) => num(a, 'waitlist') - num(b, 'waitlist'));
    const i = wl.indexOf(r), same = (o) => !!o && (!rated || num(o, 'score') === num(r, 'score'));
    return [same(wl[i - 1]), same(wl[i + 1])];
  };
  const note = (text) => { const p = document.createElement('p'); p.className = 'cv-note'; p.textContent = text; return p; };

  // ---- the picked person: their head and CV in the middle, the decision on the right
  const fill = () => {
    const r = current;
    body.classList.toggle('idle', !r);
    $('.idle-note').hidden = !rows().length;
    if (!r) { loaded = null; $('#cv-body').replaceChildren(note($('#none').textContent || 'Nobody in this tab.')); return; }
    const name = nameOf(r), d = r.dataset.decision || '', away = gone(r);
    $('#p-name').textContent = name;
    $('#p-member').hidden = !r.dataset.member;
    const t = away ? ['gone', 'Cancelled · ' + fmtDay(r.dataset.gone)] : r.dataset.up ? ['up', 'From the waitlist'] : null;
    const tag = $('#p-tag');
    tag.hidden = !t;
    if (t) { tag.className = 'tag ' + t[0]; tag.textContent = t[1]; }
    $('#p-meta').textContent = r.dataset.meta;
    const rs = shown(), i = rs.indexOf(r), ls = rs.filter((o) => !gone(o)), at = ls.indexOf(r);
    $('#p-pos').textContent = at < 0 ? '' : at + 1 + ' / ' + ls.length;
    $('#prev').disabled = i <= 0;
    $('#next').disabled = !rs.length || i >= rs.length - 1;
    const cv = r.dataset.cv && !away ? base + '/cv/' + r.dataset.id : '';
    $('#cv-name').textContent = away ? 'CV no longer shared' : cv ? 'CV ' + name + '.pdf' : 'No CV';
    $('#cv-links').hidden = !cv;
    if (cv) { $('#cv-open').href = cv; const dl = $('#cv-download'); dl.href = cv; dl.download = 'CV ' + name + '.pdf'; }
    $('#decide-col').dataset.d = d;
    const st = $('#d-status');
    st.className = 'status ' + (away ? 'gone' : d || 'open');
    st.textContent = away ? 'Cancelled' : d === 'waitlisted' && r.dataset.waitlist ? 'Waitlist #' + r.dataset.waitlist : LABEL[d];
    $('#decision').hidden = away;
    const left = $('#gone-note');
    left.hidden = !away;
    if (away) left.textContent = name + ' gave the evening up through their own link on ' + fmtDay(r.dataset.gone) + (WAS[d] ? ' – ' + WAS[d] : '') + '. Nothing to decide any more.';
    $('#decide').setAttribute('aria-label', 'Decision for ' + name);
    $$('#decide .choice').forEach((b) => {
      const on = b.dataset.d === d;
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? 'Click again to take it back' : '';
    });
    const wl = $('#wl');
    if (wl) {
      wl.hidden = away || d !== 'waitlisted';
      if (!wl.hidden) {
        const [up, down] = neighbours(r);
        $('#wl-place').textContent = '#' + r.dataset.waitlist;
        $('#wl-up').disabled = !up; $('#wl-down').disabled = !down;
      }
    }
    const rating = $('#rating');
    if (rating) {
      rating.hidden = away;
      $('#scale').setAttribute('aria-label', 'Rating for ' + name + ', 1 to 10');
      $$('#scale button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === (r.dataset.score || ''))));
    }
    const when = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = 'Registered'; dd.textContent = r.dataset.registered; when.append(dt, dd);
    $('#answers').replaceChildren(when, ...$$(':scope > dl.answers > div', r).map((el) => el.cloneNode(true)));
  };
  const load = () => {
    const r = current;
    if (!r || !wide.matches || loaded === r) return;
    loaded = r;
    const box = $('#cv-body'), href = r.dataset.cv && !gone(r) ? base + '/cv/' + r.dataset.id : '';
    const msg = note(gone(r) ? 'They gave this evening up – their CV is not shared any more.' : href ? 'Loading the CV…' : 'No CV came with this registration.');
    box.replaceChildren(msg);
    if (!href) return;
    // A new frame each time, so the CVs don't pile up in the back button's history.
    const frame = document.createElement('iframe');
    frame.title = 'CV of ' + nameOf(r);
    // Chrome: no toolbar or page thumbnails, fit to the frame's width (other viewers ignore it).
    frame.src = href + '#toolbar=0&navpanes=0&view=FitH';
    frame.addEventListener('load', () => {
      // The route answers JSON when it cannot serve the CV – say so instead of showing that.
      try { if (frame.contentDocument && frame.contentDocument.contentType === 'application/json') { frame.remove(); msg.textContent = 'The CV could not be opened.'; } } catch (err) {}
    });
    box.append(frame);
  };
  const select = (r) => {
    if (r !== current) {
      if (current) { current.classList.remove('sel'); $('.pick', current).removeAttribute('aria-current'); }
      current = r || null;
      if (current) { current.classList.add('sel'); $('.pick', current).setAttribute('aria-current', 'true'); }
    }
    fill(); load();
  };
  // Narrow windows: a person's decision is a view of its own.
  const openDetail = () => { if (wide.matches) return; body.classList.add('detail'); window.scrollTo(0, 0); };
  const closeDetail = () => {
    body.classList.remove('detail');
    if (current && !current.hidden) { current.scrollIntoView({ block: 'center' }); $('.pick', current).focus({ preventScroll: true }); }
  };
  const step = (by) => {
    const rs = shown(), i = rs.indexOf(current), to = i < 0 ? rs[0] : rs[i + by];
    if (!to) return;
    select(to);
    if (!body.classList.contains('detail')) $('.pick', to).focus({ preventScroll: true });
    to.scrollIntoView({ block: 'nearest' });
  };
  // The picked person follows the view: someone it no longer shows makes way for its first.
  const keepInView = () => {
    if (!wide.matches) return;
    if (current && !current.hidden) { fill(); return; }
    select(shown().find((r) => !gone(r)) || shown()[0] || null);
  };

  // ---- changes: the server answers with every row as it is now
  const apply = (state) => {
    const before = shown(), at = before.indexOf(current);
    (state.rows || []).forEach((s) => {
      const r = list.querySelector('.person[data-id="' + s.id + '"]');
      if (!r) return;
      r.dataset.gone = s.withdrawnAt || '';
      r.dataset.decision = s.decision || '';
      r.dataset.score = s.score == null ? '' : String(s.score);
      r.dataset.waitlist = s.waitlist == null ? '' : String(s.waitlist);
      r.dataset.up = s.movedUpAt || '';
      paint(r);
    });
    counts(); show(tab === 'waitlisted');
    // Decided someone this tab no longer shows (e.g. under "Open"): on to the
    // one after them, so a long list goes by with one key per person.
    if (current && current.hidden) {
      const rs = shown().filter((r) => !gone(r)), next = rs.find((r) => before.indexOf(r) > at) || rs[rs.length - 1];
      if (next) {
        select(next);
        if (!body.classList.contains('detail')) $('.pick', next).focus({ preventScroll: true });
        next.scrollIntoView({ block: 'nearest' });
        return;
      }
    }
    if (current && gone(current)) loaded = null;
    fill(); load();
  };
  const change = async (path, data) => {
    const held = $$('#decide button, #scale button, #wl button');
    held.forEach((b) => (b.disabled = true));
    try { apply(await post(path, data)); toast(''); }
    catch (err) { toast(err.message, true); }
    held.forEach((b) => (b.disabled = false));
    fill();
  };
  const decideTo = (r, d) => change('/decision', { submissions: [Number(r.dataset.id)], decision: d });
  const rate = (r, v) => {
    if ((v == null ? '' : String(v)) === (r.dataset.score || '')) return;
    return change('/score', { submissions: [Number(r.dataset.id)], score: v });
  };

  list.addEventListener('click', (e) => {
    const r = e.target.closest('.person');
    if (!r) return;
    select(r); openDetail();
  });
  tabs.forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; show(true); keepInView(); }));
  if (sortMenu) sortMenu.addEventListener('change', () => { sort = sortMenu.value; show(true); if (current) fill(); });
  const q = $('#q');
  q.addEventListener('input', () => { query = fold(q.value.trim()); show(false); keepInView(); });
  $('#prev').addEventListener('click', () => step(-1));
  $('#next').addEventListener('click', () => step(1));
  $('#back').addEventListener('click', closeDetail);
  // A button pressed again takes its decision back; a key never does (see below).
  $('#decide').addEventListener('click', (e) => {
    const b = e.target.closest('.choice');
    if (!b || !current || gone(current)) return;
    decideTo(current, (current.dataset.decision || '') === b.dataset.d ? null : b.dataset.d);
  });
  if ($('#scale')) $('#scale').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !current || gone(current)) return;
    rate(current, b.getAttribute('aria-pressed') === 'true' ? null : Number(b.dataset.v));
  });
  if ($('#wl')) $('#wl').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && current) change('/waitlist', { submission: Number(current.dataset.id), direction: b.dataset.dir });
  });
  bulk.addEventListener('click', async () => {
    const open = live().filter((r) => !r.dataset.decision).map((r) => Number(r.dataset.id));
    if (!open.length) return;
    if (!bulk.dataset.armed) {
      bulk.dataset.armed = '1';
      bulk.textContent = 'Invite ' + open.length + (open.length === 1 ? ' person' : ' people') + '? Click again';
      setTimeout(() => { if (bulk.dataset.armed) bulkReset(); }, 5000);
      return;
    }
    bulk.disabled = true; toast('Saving…');
    try { apply(await post('/decision', { submissions: open, decision: 'admitted' })); toast(''); }
    catch (err) { toast(err.message, true); bulkReset(); }
  });
  $('#sign-out').addEventListener('click', async () => { await post('/sign-out').catch(() => {}); location.reload(); });

  // ---- the list as a spreadsheet, made here from what the page holds
  $('#csv').addEventListener('click', () => {
    const all = [...rows()].sort((a, b) => num(a, 'n') - num(b, 'n')), labels = [];
    const answers = all.map((r) => new Map($$(':scope > dl.answers > div', r).map((el) => {
      const k = $('dt', el).textContent;
      if (!labels.includes(k)) labels.push(k);
      return [k, $('dd', el).textContent];
    })));
    const head = ['No.', 'Name', 'Registered', 'Decision'].concat(waiting ? ['Waitlist place'] : [], rated ? ['Rating'] : [], ['Member', 'Cancelled'], labels);
    const lines = all.map((r, i) => [r.dataset.n, nameOf(r), r.dataset.registered, LABEL[r.dataset.decision || '']]
      .concat(waiting ? [gone(r) ? '' : r.dataset.waitlist] : [], rated ? [gone(r) ? '' : r.dataset.score] : [],
        [r.dataset.member ? 'yes' : '', gone(r) ? fmtDay(r.dataset.gone) : ''], labels.map((k) => answers[i].get(k) || '')));
    // Quoted, and never read as a formula by a spreadsheet.
    const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const csv = String.fromCharCode(0xfeff) + [head].concat(lines).map((l) => l.map(cell).join(',')).join('\r\n') + '\r\n';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = body.dataset.file + '.csv';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });

  // ---- keys, for going through a long list: ↑/↓ the previous / next person,
  // I / W / N decide, 1–9 and 0 (= 10) rate. Not while typing or in a menu.
  // A key only ever sets a decision – pressing I twice leaves the person
  // invited, so a double press cannot quietly undo one; taking a decision
  // back is a click.
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    if (e.key === 'Escape' && body.classList.contains('detail')) { closeDetail(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!shown().length) return;
      e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); return;
    }
    if (!current || gone(current) || (!wide.matches && !body.classList.contains('detail'))) return;
    const k = e.key.toLowerCase();
    const d = k === 'i' ? 'admitted' : k === 'n' ? 'declined' : k === 'w' && waiting ? 'waitlisted' : '';
    if (d) { e.preventDefault(); if ((current.dataset.decision || '') !== d) decideTo(current, d); return; }
    if (rated && /^[0-9]$/.test(e.key)) { e.preventDefault(); rate(current, e.key === '0' ? 10 : Number(e.key)); }
  });

  // Start on the first tab with someone in it (usually Open).
  tab = tabs.map((b) => b.dataset.tab).find((d) => live().some((r) => (r.dataset.decision || '') === d)) || '';
  counts(); show(true);
  if (wide.matches) select(shown().find((r) => !gone(r)) || shown()[0] || null); else fill();
  wide.addEventListener('change', () => {
    if (!wide.matches) return;
    body.classList.remove('detail');
    if (current) { loaded = null; load(); } else keepInView();
  });
})();
`;

const ICON = {
  lock: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  download:
    '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>',
  clock: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  search:
    '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  file: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6"/></svg>',
  up: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>',
  down: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  tick: '<svg class="tick" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};

/** "Tue 10 Nov · 19:00 · Lio Office" – the place goes first when the bar gets narrow. */
const eveningPill = (e: Evening) =>
  `<span class="evening">${esc(e.label.split(' · ')[0])}${e.time ? `<span> · ${esc(e.time)}</span>` : ''}${
    e.location ? `<span class="loc"> · ${esc(e.location)}</span>` : ''
  }</span>`;

const eveningLine = (e: Evening | null) =>
  e
    ? [e.label.split(' · ')[0], e.time, e.location].filter(Boolean).map((x) => esc(String(x))).join(' · ')
    : '';

/** What a file name may not contain on any system. */
const fileSafe = (s: string) => s.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
/** For the search: lower case, without accents – the page's script folds what is typed the same way. */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Up to three short answers (e.g. university and degree), for under the name. */
const shortAnswers = (r: HostRow) =>
  r.details
    .map((d) => d.value.trim())
    .filter((v) => v && v.length <= 60 && !v.includes('\n'))
    .slice(0, 3);

const TABS = [
  { value: '', label: 'Open' },
  { value: 'admitted', label: 'Invited' },
  { value: 'waitlisted', label: 'Waitlist' },
  { value: 'declined', label: 'No' },
] as const;

type Extras = { rating: boolean; waitlist: boolean };

const personRow = (r: HostRow, i: number, x: Extras) => {
  const day = fmtDay.format(new Date(r.registeredAt));
  const short = shortAnswers(r);
  const tag = r.withdrawnAt
    ? `<span class="tag gone">Cancelled · ${esc(fmtDay.format(new Date(r.withdrawnAt)))}</span>`
    : r.movedUpAt
      ? '<span class="tag up">From the waitlist</span>'
      : '';
  const score = !r.withdrawnAt && r.score ? String(r.score) : '';
  const side = `<span class="side"><span class="place">${!r.withdrawnAt && r.waitlist ? `#${r.waitlist}` : ''}</span>${
    x.rating ? `<span class="score${score ? '' : ' none'}">${score || '–'}</span>` : ''
  }</span>`;
  const data = {
    id: String(r.id),
    n: String(i + 1),
    decision: r.decision ?? '',
    gone: r.withdrawnAt ?? '',
    score: r.score == null ? '' : String(r.score),
    waitlist: r.waitlist == null ? '' : String(r.waitlist),
    up: r.movedUpAt ?? '',
    cv: r.hasCv ? '1' : '',
    member: r.member ? '1' : '',
    registered: day,
    meta: [...short, `registered ${day}`].join(' · '),
    search: fold([r.name, ...r.details.map((d) => d.value)].join(' ')),
  };
  const attrs = Object.entries(data)
    .map(([k, v]) => `data-${k}="${esc(v)}"`)
    .join(' ');
  const answers = r.details.length
    ? `\n  <dl class="answers" hidden>${r.details.map((d) => `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd></div>`).join('')}</dl>`
    : '';
  return `<li class="person${r.withdrawnAt ? ' gone' : ''}" ${attrs}>
  <button type="button" class="pick" aria-controls="cv-col"><span class="who"><span class="name"><span class="nm">${esc(r.name)}</span>${
    r.member ? `${MARK_SVG}<span class="vh"> (Coding for Change member)</span>` : ''
  }</span><span class="sub">${tag}${esc(short.join(' · ') || `Registered ${day}`)}</span></span>${side}</button>${answers}
</li>`;
};

const BRAND = `<div class="brand">${LOGO_SVG}<span class="where mono">/ recruiter view</span></div>`;

/** The page around a not-signed-in or not-working link: our bar, one narrow column. */
const plain = (input: PageInput, title: string, inner: string, base = '') =>
  wrap(
    input,
    title,
    `<div class="plain">
<header class="topbar">${BRAND}</header>
<main class="narrow">${inner}</main>
<footer class="foot">Coding for Change e.V. · <a href="${esc(input.siteOrigin)}/privacy">Privacy policy</a> · <a href="mailto:${esc(input.contactEmail)}">${esc(input.contactEmail)}</a></footer>
</div>`,
    `data-base="${esc(base)}"`,
  );

const wrap = (input: PageInput, title: string, inner: string, bodyAttrs: string) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${esc(title)} – Coding for Change</title>
<style nonce="${input.nonce}">${STYLE}</style>
</head>
<body ${bodyAttrs}>
${inner}
<script nonce="${input.nonce}">${SCRIPT}</script>
</body>
</html>`;

export function sharePage(input: PageInput): string {
  if (input.state === 'invalid') {
    const why =
      input.reason === 'expired'
        ? 'This link has expired.'
        : input.reason === 'blocked'
          ? 'This link has been switched off.'
          : 'This link does not work.';
    return plain(
      input,
      'Link not available',
      `<p class="kicker mono">Registrations for your evening</p>
<h1>${esc(why)}</h1>
<p class="meta">If you still need the registrations, write to <a href="mailto:${esc(input.contactEmail)}">${esc(input.contactEmail)}</a> and we will send you a new link.</p>`,
    );
  }

  const base = `/api/share/${encodeURIComponent(input.token)}`;

  if (input.state === 'signin') {
    return plain(
      input,
      input.title,
      `<p class="kicker mono">Registrations for your evening</p>
<h1>${esc(input.title)}</h1>
<p class="meta">${eveningLine(input.evening)}${input.evening ? ' · ' : ''}link valid until ${esc(fmtWhen.format(input.expiresAt))}</p>
<section class="card" aria-label="Sign in">
  <form id="email-form" novalidate>
    <p>Enter the email address Coding for Change has on file for you – we will send you a six-digit code.</p>
    <label for="email">Your email address</label>
    <input id="email" name="email" type="email" autocomplete="email" required />
    <div class="row"><button type="submit">Send me a code</button></div>
    <p class="msg" id="email-msg" role="status"></p>
  </form>
  <form id="code-form" hidden novalidate>
    <p>We sent a code to <strong id="code-to"></strong>. It works for 10 minutes.</p>
    <label for="code">Code</label>
    <input id="code" class="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required />
    <div class="row"><button type="submit">Sign in</button><button type="button" class="linkish" id="other-address">Use another address</button></div>
    <p class="msg" id="code-msg" role="status"></p>
  </form>
</section>`,
      base,
    );
  }

  const x: Extras = { rating: input.rating, waitlist: input.waitlist };
  const e = input.evening;
  // A link whose waitlist was switched off later still shows who is on it.
  const tabs = TABS.filter((t) => t.value !== 'waitlisted' || x.waitlist || input.rows.some((r) => r.decision === 'waitlisted'));
  const host = input.hostLogo
    ? `<img class="host-logo" src="${esc(input.hostLogo.url)}" alt="${esc(input.hostLogo.alt || e.company || '')}" />`
    : e.company
      ? `<span class="host-name">${esc(e.company)}</span>`
      : '';
  const anyAnswers = input.rows.some((r) => r.details.length > 0);
  const choice = (d: string, label: string, key: string, cls = '') =>
    `<button type="button" class="choice${cls}" data-d="${d}" aria-pressed="false">${ICON.tick}<span>${label}</span><kbd>${key}</kbd></button>`;
  const waitNote = x.waitlist
    ? `<p><strong>Waitlist:</strong> the people you would take if a spot frees up, the next to move up first${
        x.rating ? ' – by your rating, and within the same rating in the order you set with Move up / Move down.' : ' – change the order with Move up / Move down.'
      }${
        input.movingUp
          ? ' When someone you invited gives up the evening, the first on the waitlist moves up: we invite them and tell them right away, and you see them here as invited.'
          : ''
      }</p>`
    : '';

  return wrap(
    input,
    `Choose your guests – ${input.title}`,
    `<div class="app">
<header class="topbar">
  ${BRAND}
  <div class="host">${host}${eveningPill(e)}</div>
  <div class="tools">
    <span class="private">${ICON.lock}<span>Private link<span class="long">, please don’t forward</span></span></span>
    <button type="button" class="btn" id="csv" title="The list with every decision and answer, as a spreadsheet">Export list (CSV)</button>
    <a class="btn dark" id="cv-all" title="One ZIP file with every CV">${ICON.download}All CVs (ZIP) · <span id="cv-all-n">0</span></a>
  </div>
</header>
<div class="subbar">
  <div class="intro">
    <h1>Choose your guests</h1>
    <span class="pill">${ICON.clock}Link open until ${esc(fmtWhen.format(input.expiresAt))}</span>
  </div>
  <div class="progress"><span><b id="p-decided">0</b> of <span id="p-total">0</span> decided</span><span class="track" aria-hidden="true"><span id="p-bar"></span></span><span class="more" id="p-more"></span></div>
</div>
<div class="cols">
  <section class="people-col" aria-label="Registrations">
    <div class="list-tools">
      <div class="tabs" id="tabs" role="group" aria-label="Show">${tabs
        .map((t) => `<button type="button" data-tab="${t.value}" aria-pressed="false">${t.label} <span class="n">0</span></button>`)
        .join('')}</div>
      <div class="find">
        <div class="search">${ICON.search}<input type="search" id="q" aria-label="Search the registrations" placeholder="${
          anyAnswers ? 'Name, uni or degree' : 'Search by name'
        }" autocomplete="off" /></div>${
          x.rating
            ? `
        <select id="sort" aria-label="Order" title="Order"><option value="registered">Registered</option><option value="rating">Rating</option></select>`
            : ''
        }
      </div>
    </div>
    <div class="list-scroll">
      <ul class="people">
${input.rows.map((r, i) => personRow(r, i, x)).join('\n')}
      </ul>
      <p class="empty" id="none" hidden></p>
      <div class="bulk" id="bulk-row" hidden><button type="button" class="btn" id="bulk">Invite everyone still open</button></div>
      <aside class="notice">
        <p><strong>Please use these registrations only to decide who joins your evening and to prepare it</strong> (for example access to your building), and delete any CVs and lists you downloaded once the evening is over. Questions: <a href="mailto:${esc(input.contactEmail)}">${esc(input.contactEmail)}</a></p>
        ${waitNote}
        <p>Signed in as ${esc(input.email)} · <button type="button" class="linkish" id="sign-out">Sign out</button></p>
        <p>Coding for Change e.V. · <a href="${esc(input.siteOrigin)}/privacy">Privacy policy</a></p>
      </aside>
    </div>
    <p class="list-foot"><span id="shown"></span><a id="cv-tab" title="One ZIP file with the CVs of everyone in this tab" hidden>CVs in this tab (ZIP)</a></p>
  </section>
  <main class="cv-col" id="cv-col" aria-label="CV">
    <div class="backrow"><button type="button" class="linkish" id="back">← All registrations</button></div>
    <div class="head">
      <div>
        <div class="title"><h2 id="p-name"></h2><span class="member" id="p-member" title="Member of Coding for Change" hidden>${MARK_SVG}Member</span><span class="tag" id="p-tag" hidden></span></div>
        <p class="meta" id="p-meta"></p>
      </div>
      <div class="nav"><span class="pos mono" id="p-pos"></span><button type="button" class="round" id="prev" aria-label="Previous person" title="Previous (↑)">${ICON.up}</button><button type="button" class="round" id="next" aria-label="Next person" title="Next (↓)">${ICON.down}</button></div>
    </div>
    <div class="cvbar">
      <span class="file">${ICON.file}<span class="fname mono" id="cv-name"></span></span>
      <span class="links" id="cv-links"><a id="cv-download">Download</a><a id="cv-open" target="_blank" rel="noopener">Open in new tab ↗</a></span>
    </div>
    <div class="cv-body" id="cv-body"></div>
  </main>
  <aside class="decide-col" id="decide-col" data-d="" aria-label="Decision">
    <p class="idle-note">Pick someone on the left.</p>
    <section class="panel">
      <h3>Your decision <span class="status" id="d-status"></span></h3>
      <div class="choices" id="decision">
        <div class="choices" id="decide" role="group">
          ${choice('admitted', 'Invite', 'I', ' invite')}
          <div class="pair">${x.waitlist ? choice('waitlisted', 'Waitlist', 'W') : ''}${choice('declined', 'No', 'N')}</div>
        </div>${
          x.waitlist
            ? `
        <div class="wl" id="wl" hidden><span>Place on the waitlist: <b id="wl-place"></b></span><span><button type="button" data-dir="up" id="wl-up">Move up</button><button type="button" data-dir="down" id="wl-down">Move down</button></span></div>`
            : ''
        }
        <p class="hint">Saved right away – we let everyone know.</p>
      </div>
      <p class="hint" id="gone-note" hidden></p>
    </section>${
      x.rating
        ? `
    <section class="panel" id="rating">
      <h3><span>Rating <small>· seen only by your team and us</small></span></h3>
      <div class="scale" id="scale" role="group">${Array.from({ length: 10 }, (_, i) => `<button type="button" data-v="${i + 1}" aria-pressed="false">${i + 1}</button>`).join('')}</div>
    </section>`
        : ''
    }
    <section class="panel">
      <h3>Registration</h3>
      <dl class="answers" id="answers"></dl>
    </section>
    <div class="decide-foot mono">
      <span>I invite${x.waitlist ? ' · W waitlist' : ''} · N no</span>
      <span>↑ ↓ previous / next person</span>${x.rating ? '\n      <span>1–9, 0 = 10 rating</span>' : ''}
    </div>
  </aside>
</div>
</div>
<p class="toast" id="toast" role="status"></p>`,
    `data-base="${esc(base)}" data-file="${esc(fileSafe(`${input.title} – registrations`))}"${
      [x.rating && 'rated', x.waitlist && 'waiting'].filter(Boolean).length
        ? ` class="${[x.rating && 'rated', x.waitlist && 'waiting'].filter(Boolean).join(' ')}"`
        : ''
    }`,
  );
}
