// ---------- the Market tab: everything you can trade, in one place ----------
// Your stores, a one-press trade that pays for your next move, the bank, loans, and swaps with other houses.
// The rules (rates, what a rival accepts) all live in engine.js; this file only draws them.
let trQty = 1; // how many goods to take from the bank in one go
const MOVES = [['claim', 'Settle land', 'settle', me => claimCost(me)], ['army', 'Raise an army', 'raise an army', me => recruitCost(me)], ['market', 'Build a market', 'build a market', me => marketCost(me)]];
function renderTrade() {
  const el = $('#trade');
  if (S.hi < 0) { el.innerHTML = ''; return; }
  const me = S.hi, f = S.f[me], r = tradeRate(me), can = myTurn(), tp = tributePreview(me) || {}, de = diceExpect(me);
  const max = Math.floor(f.res[trGive] / r); trQty = Math.max(1, Math.min(trQty, Math.max(1, max)));
  const ok = can && max >= 1 && trGive !== trGet;
  const why = !can ? waitWhy() : max < 1 ? `You need ${r} ${RN[trGive]} to trade. You have ${f.res[trGive]}.` : '';
  const next = x => (tp[x] || 0) - (x === 'G' ? (tp.debt || 0) + (tp.prem || 0) : 0);
  const pals = tradePartners(me);
  const rate = f.treas === 'smith' ? `${esc(personOf(f, 'treas').sh)} gets you 2 for 1.` : pals.length ? `Your trade pact with ${esc(COACH.the(S.f[pals[0]].name))} gets you 2 for 1.` : R('diplo') ? 'Sign a trade pact in Diplomacy and the bank gives you 2 for 1.' : '';
  const row = ([k, name, verb, c]) => {
    const co = c(me), tr = HINT.plan(me, co), pay = tr && !tr.length;
    return `<div class="mkmove${pay ? ' ready' : ''}"><div><b>${name}</b>${cost(co)}</div>${pay ? '<span class="mkok">You can pay for this now</span>'
      : tr ? `<button data-act="mktfor" data-k="${k}" ${can ? '' : `disabled title="${esc(waitWhy())}"`}>Trade ${esc(HINT.tradeWords(me, tr))}</button>` : `<span class="mut small">${esc(need(me, co))}</span>`}</div>`;
  };
  el.innerHTML = `${pageHero('Market', '64% 58%', 'market')}
  <div class="mkstores">${RES.map(x => `<div class="mkstore" data-r="${x}">${icon(x, 34)}<b>${f.res[x]}</b><span>${RN[x]}</span><em>${next(x) >= 0 ? '+' : ''}${next(x)} next turn</em><em class="mut">dice pay about ${de[x].toFixed(1)} a round</em></div>`).join('')}</div>
  <h3 class="orn">Pay for a move</h3>
  <div class="mkmoves">${MOVES.map(row).join('')}</div>
  <h3 class="orn">The bank</h3>
  <p class="mkrate"><b>${r} for 1</b> <span class="mut">${rate}</span></p>
  <div class="mkbank">
    <div class="tr"><span class="lbl">You give</span>${RES.map(x => `<button class="chip" data-act="give" data-r="${x}" aria-pressed="${trGive === x}">${icon(x, 20)}${RN[x]}</button>`).join('')}</div>
    <div class="tr"><span class="lbl">You get</span>${RES.map(x => `<button class="chip" data-act="get" data-r="${x}" aria-pressed="${trGet === x}" ${x === trGive ? 'disabled' : ''}>${icon(x, 20)}${RN[x]}</button>`).join('')}</div>
    <div class="mkdeal"><span class="mkside">${icon(trGive, 30)}<b>${r * trQty}</b></span><span class="mkarrow" aria-hidden="true">${uic('chev', 26)}</span><span class="mkside">${icon(trGet, 30)}<b>${trQty}</b></span>
      <span class="mkqty"><button class="ghost icon" data-act="tqty" data-n="-1" aria-label="Trade for one less" ${trQty > 1 ? '' : 'disabled'}>${uic('minus', 16)}</button><button class="ghost icon" data-act="tqty" data-n="1" aria-label="Trade for one more" ${trQty < max ? '' : 'disabled'}>${uic('plus', 16)}</button></span></div>
    <button class="mkgo" data-act="trade" ${ok ? '' : `disabled title="${esc(why)}"`}>Trade ${r * trQty} ${RN[trGive]} for ${trQty} ${RN[trGet]}</button>${!ok && why ? `<p class="mut small why">${why}</p>` : ''}
  </div>
  ${(f.loans || []).length || loanOK(me) ? `<h3 class="orn">Loans</h3><div class="row"><span class="small">${(f.loans || []).length ? `${f.loans.length} loan${f.loans.length > 1 ? 's' : ''}, ${f.loans.reduce((a, b) => a + b, 0)} Gold left to repay` : 'No debts'}${f.insured ? ' · insured this turn' : ''}</span>${loanOK(me) ? `<button class="ghost" data-act="loan" ${can ? '' : `disabled title="${waitWhy()}"`}>Borrow 5 Gold</button>` : ''}</div>` : ''}
  ${swapSection()}`;
}
// swaps with other houses: what they hold, and whether they would say yes, before you ask
function swapSection() {
  if (!R('diplo') || !S.rel || !S.rel.length) return '';
  const me = S.hi, can = myTurn(), others = S.f.map((x, j) => j).filter(j => j !== me && S.f[j].alive); if (!others.length) return '';
  const j = others.includes(swapF.to) ? swapF.to : others[0], x = S.f[j], same = swapF.gr === swapF.wr;
  const person = !!x.pname, short = S.f[me].res[swapF.gr] < swapF.gn; // a friend's stores stay private: they check the swap on their own turn
  const v = same ? { ok: false, why: 'pick two different goods' } : person ? { ok: !short, human: true } : judgeSwap(me, j, { [swapF.gr]: swapF.gn }, { [swapF.wr]: swapF.wn });
  const cover = short ? `you only have ${S.f[me].res[swapF.gr]} ${RN[swapF.gr]}` : x.res[swapF.wr] < swapF.wn ? `they only have ${x.res[swapF.wr]} ${RN[swapF.wr]}` : v.why;
  const word = v.ok ? v.human ? person ? `If ${x.pname} can cover it, they will answer on their turn.` : 'They will answer on their turn.' : 'They would accept this.' : `No deal: ${cover}.`;
  const num = (k, cur) => `<select data-sw="${k}" aria-label="How many">${[1, 2, 3, 4, 5, 6].map(n => `<option ${cur === n ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const good = (k, cur) => `<select data-sw="${k}" aria-label="Which good">${RES.map(r => `<option value="${r}" ${cur === r ? 'selected' : ''}>${RN[r]}</option>`).join('')}</select>`;
  return `<h3 class="orn">Swap with a house</h3>
  <div class="mkhouses">${others.map(k => `<button class="chip" data-act="swto" data-j="${k}" aria-pressed="${k === j}">${crest(S.f[k], 22)}${esc(S.f[k].pname || S.f[k].name)}</button>`).join('')}</div>
  ${person ? '' : `<p class="mkhold"><span>${esc(x.name)} hold${isPeople(x.name) ? '' : 's'}</span>${RES.map(r => `<span class="cost">${icon(r, 18)}${x.res[r]}<span class="sr"> ${RN[r]}</span></span>`).join('')}</p>`}
  <div class="swapform mkswap"><label>Give<span>${num('gn', swapF.gn)}${good('gr', swapF.gr)}</span></label><label>Get<span>${num('wn', swapF.wn)}${good('wr', swapF.wr)}</span></label></div>
  <p class="mkverdict ${v.ok ? 'good' : 'bad'}">${v.ok ? '✓' : '✕'} ${esc(word)}</p>
  <button data-act="pswap" ${can && v.ok ? '' : `disabled title="${esc(can ? word : waitWhy())}"`}>Offer the swap</button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || !S || S.hi < 0) return; const a = b.dataset.act;
  if (a === 'tqty') { trQty += +b.dataset.n; renderTrade(); }
  else if (a === 'swto') { swapF.to = +b.dataset.j; renderTrade(); }
  else if (a === 'mktfor') { const m = MOVES.find(x => x[0] === b.dataset.k); act(() => { if (tryAfford(S.hi, m[3](S.hi))) { SFX.play('trade'); toast(`Traded. You can now ${m[2]}.`); } }); }
  else if (a === 'gomarket') { if (sideTab !== 'market') openTab('market'); }
});
document.addEventListener('change', e => { if (e.target.closest('[data-sw]')) renderTrade(); });

// ---------- Standings: every house's strengths, plainly ----------
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const plural = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + 's'}`;
// how much a rival threatens you now: armies on the shared border against yours there, and any pact between you
function threatOf(me, j) {
  if (!S.f[j].alive) return { k: 'gone', w: 'Out of the game' };
  if (!borders(me, j)) return { k: 'calm', w: 'No shared border' };
  const [m, t] = borderArms(me, j), face = `${plural(t, 'army', 'armies')} facing your ${m}`;
  if (relOf(me, j)) return { k: 'pact', w: `Pact holds · ${face}` };
  return t >= m * 1.5 && t - m >= 2 ? { k: 'high', w: `Danger · ${face}` } : t > m ? { k: 'mid', w: `Watch · ${face}` } : { k: 'calm', w: `Safe for now · ${face}` };
}
// what in their council or research changes a battle with them, in a few words
function fightNotes(j) {
  const f = S.f[j], n = [], M = MARSH.find(m => m.id === f.marsh);
  if (M) n.push(`<b>${esc(M.name)}</b>: ${esc(M.tx[0].toLowerCase() + M.tx.slice(1))}`);
  if (hasT(j, 'steel')) n.push('Steel: +1 to attacks'); if (hasT(j, 'nat')) n.push('Nationalism: +1 to defence');
  return n.join(' ');
}
function renderRivals() {
  const me = S.hi, rk = ranking(), st = S.f.map((f, i) => f.alive ? COACH.stats(i) : null), alive = st.filter(Boolean);
  const BARS = [['land', MAPD.units[0].toUpperCase() + MAPD.units.slice(1), x => x], ['armies', 'Armies', x => x], ['income', 'Goods a round', x => x.toFixed(1)], ...(R('research') ? [['tech', 'Research', x => x]] : [])];
  const top = k => Math.max(1, ...alive.map(s => s[k])), mine = me >= 0 ? st[me] : null;
  const place = me >= 0 ? rk.findIndex(x => x.i === me) + 1 : 0, lead = rk[0];
  const best = s => { const w = BARS.filter(([k]) => s[k] === top(k) && s[k] > 0 && alive.filter(o => o[k] === s[k]).length === 1); return w.length ? `Strongest in ${w.map(x => x[1].toLowerCase()).join(' and ')}` : ''; };
  const line = !mine ? '' : place === 1 ? `You lead by ${plural(rk[0].s.total - (rk[1] ? rk[1].s.total : 0), 'point')}. Expect the others to come for you.` : `You are ${ord(place)} of ${rk.length}, ${plural(lead.s.total - mine.score, 'point')} behind ${esc(S.f[lead.i].pname || COACH.the(S.f[lead.i].name))}.`;
  const card = ({ i, s }, n) => {
    const f = S.f[i], x = st[i], you = i === me, t = me >= 0 && !you ? threatOf(me, i) : null;
    return `<article class="rv${you ? ' you' : ''}${f.alive ? '' : ' dead'}" style="--own:${f.col}"><header><span class="rvn">${n + 1}</span>${crest(f, 38)}<div><b>${esc(f.pname || f.name)}${you ? ' <span class="mut">(you)</span>' : ''}</b><span class="mut small">${x && best(x) || esc(P[f.cap].n)}</span></div><span class="rvs"><b>${s.total}</b><em>points</em></span></header>
    ${x ? `<dl class="rvb">${BARS.map(([k, l, fmt]) => `<dt>${l}</dt><dd title="${esc(f.name)}: ${fmt(x[k])} ${l.toLowerCase()}${mine && !you ? `. You: ${fmt(mine[k])}` : ''}"><span class="rvt"><i style="width:${(100 * x[k] / top(k)).toFixed(1)}%"></i>${mine && !you ? `<u style="left:${(100 * mine[k] / top(k)).toFixed(1)}%"></u>` : ''}</span><b>${fmt(x[k])}</b></dd>`).join('')}</dl>` : ''}
    ${t && f.alive ? `<p class="rvw ${t.k}"><i aria-hidden="true"></i>${t.w}</p><p class="small mut rvf">${fightNotes(i)}</p>` : ''}</article>`;
  };
  $('#rivals').innerHTML = `${pageHero('Standings', '86% 40%', 'standings')}${line ? `<p class="rvline">${line}</p>` : ''}
  ${mine && alive.length > 1 ? '<p class="small mut rvkey"><u></u> marks where you stand on each bar</p>' : ''}
  <div class="rvs-list">${rk.map(card).join('')}</div>
  <details class="hmore"><summary>Compare in a table</summary><div><table class="stack"><thead><tr><th>House</th><th class="n">${MAPD.units[0].toUpperCase() + MAPD.units.slice(1, 4)}.</th><th class="n">Armies</th><th class="n">Goods</th><th class="n">Score</th></tr></thead><tbody>${rk.map(({ i, s }) => { const f = S.f[i]; return `<tr class="${f.alive ? '' : 'dead'}"><td>${fn(i)}<br><span class="mut small">${esc(personOf(f, 'treas').sh)}, ${esc((MARSH.find(m => m.id === f.marsh) || MARSH[0]).name)}, ${esc(personOf(f, 'ch').sh)}</span></td><td class="n">${s.prov}</td><td class="n">${COACH.armiesOf(i)}</td><td class="n">${total(i)}</td><td class="n"><b>${s.total}</b></td></tr>`; }).join('')}</tbody></table></div></details>`;
  const ch = $('#chronHero'), chk = MAPD.id; if (ch.dataset.k !== chk) { ch.dataset.k = chk; ch.innerHTML = pageHero('Chronicle', '30% 62%', 'chronicle'); }
}
