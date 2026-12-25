// ---------- the council's minds: who explains a move, what they say, and what they think of you ----------
// The treasurer speaks for land and markets, the marshal for armies, the chancellor for research and pacts. Lines belong
// to abilities, not people, because each campaign seats its own people (maps.js, roster.js). Opinions run from -10 to 10
// and live on the house (S.f[i].mood), so they are saved with the game. They change what is said and shown and nothing
// else: no rule, die or rival reads them. js/counsel.js does the showing; there is no screen code here.
const MIND = (() => {
  const SEATS = ['treas', 'marsh', 'ch'], MAX = 10;
  const TOPIC = { claim: ['treas', 'land'], market: ['treas', 'market'], end: ['treas', 'end'], army: ['marsh', 'army'], march: ['marsh', 'march'], attack: ['marsh', 'attack'], tech: ['ch', 'tech'], pnap: ['ch', 'pact'], ptrade: ['ch', 'pact'], accept: ['ch', 'pact'] };
  // each counsellor's own way of putting it; `no` is the kind of move they would rather not see, and what they mutter about it
  // where there are two lines, the round picks one
  const LINES = {
    smith: { land: ['Land first. A good trader still needs something to sell.', 'Everyone gains when idle ground is put to use, and we gain first.'], market: ['Put a market where people already pass, and it pays you while you sleep.', 'More stalls, more hands, more wares. That is all wealth is.'], end: 'Knowing when to stop spending is a trade like any other.', no: ['army', 'Soldiers eat and sell nothing.'] },
    ricardo: { land: ['Take the ground that yields most, and leave the rest to others.', 'Good soil goes first, and the late buyer pays rent on the rest.'], market: ['This is what we do better than anyone. Do more of it.', 'Two dull markets will outearn one brilliant raid.'], end: 'A poor purchase is worse than none. Keep the goods.', no: ['army', 'That is a market we did not build.'] },
    malthus: { land: ['Land runs out before mouths do. Take it while there is some.', 'I have done the sums. There is less left than you think.'], market: ['When the land is gone, we must get more from what we have.', 'Growth on paper is easy. This is growth we can eat.'], end: 'Leave something in the barn. Lean rolls always come.', no: ['attack', 'War spends in a day what we saved in a season.'] },
    keynes: { land: ['Spend now. Goods sitting in a chest build nothing.', 'In the long run the map is full. Buy now.'], market: ['One builder paid today keeps ten people busy tomorrow.', 'Build it. The money comes back around.'], end: 'I dislike an idle purse, but there is nothing worth buying.', no: ['pact', 'Peace is pleasant, but it lets everyone sit on their hands.'] },
    tax: { land: ['Every new province is one more name in the tax book.', 'I have already drawn up the forms for it.'], market: ['A busy market is the easiest thing in the world to tax.', 'I do love a trade that keeps receipts.'], end: 'The books balance. Close them for today.', no: ['army', 'More wages for me to find.'] },
    granary: { land: ['Fields first. A full store forgives many mistakes.', 'More fields, fewer hungry winters.'], market: ['Put the surplus to work before it spoils.', 'Grain that is sold beats grain that is counted.'], end: 'Save it. My stores are safe, and next turn we buy better.', no: ['attack', 'An army on the march empties a granary.'] },
    interest: { land: ['Think of it as a loan to yourself. It pays every round.', 'The sooner it is ours, the more payments we collect.'], market: ['A small, steady return, and it never stops.', 'I would lend on this one myself.'], end: 'Let the money rest. It grows a little by itself.', no: ['army', 'Armies pay no interest.'] },
    catchup: { land: ['We grow by taking what the leaders have overlooked.', 'One more like this and they will start to notice us.'], market: ['They have more land, so we must earn more from ours.', 'Small gains, often. That is how the gap closes.'], end: 'Patience. We gain on them even while we wait.', no: ['attack', 'We are not rich enough to gamble.'] },
    hayek: { land: ['Settle it, then let the people there find its best use.', 'We cannot know what it will become, which is why we should own it.'], market: ['Nobody can plan a market. We can only make room for one.', 'Prices will tell us more than any minister.'], end: 'Do nothing. It is often the wisest order a ruler gives.', no: ['army', 'Every garrison is one more thing run from the palace.'] },
    friedman: { land: ['Buy what lasts. Coin buys less every year, and land does not.', 'Own the thing itself, not a promise of it.'], market: ['Open the gates and let them trade.', 'Give people something to trade and stand well back.'], end: 'There is no free purchase. Today the price is wrong.', no: ['army', 'Somebody has to pay for that, and it is us.'] },
    alex: { army: ['I would rather ride, but a border must hold while we do.', 'Give me one more line of spears and I will stop asking.'], march: 'Move. An army standing still wins nothing.', attack: 'The odds are ours and so is the hour. Go.', no: ['pact', 'We could have beaten them instead.'] },
    belisarius: { army: ['A wall is cheapest before the enemy reaches it.', 'I have held worse ground with less, but let us not repeat it.'], march: 'Shift the line before you lengthen it.', attack: 'I prefer to defend, but this one is a gift.', no: ['attack', 'We leave our own wall to storm theirs.'] },
    alp: { army: ['My levies ask for no Gold. Call them up.', 'One word from you and the villages will arm themselves.'], march: 'They have legs. Use them.', attack: 'They came to fight, and here the numbers favour us.', no: ['market', 'Stalls and awnings never stopped a raid.'] },
    mehmed: { army: ['Every siege begins with a camp that cannot be broken.', 'Dig in here first. Great walls fall to patient camps.'], march: 'Bring the guns up now, and argue about targets later.', attack: 'Walls fall to whoever counts properly. I have counted.', no: ['pact', 'A treaty is a wall I am not allowed to breach.'] },
    pincer: { army: ['Two strong points beat one long line.', 'I need an anvil here before I can swing the hammer.'], march: 'Get around them. The front door is for guests.', attack: 'They are looking the wrong way. Strike.', no: ['pact', 'You have signed away half my encirclement.'] },
    momentum: { army: ['Build up here, and the next push will not stop at one.', 'Fill the tank before you drive.'], march: 'Keep them moving. Speed is worth another army.', attack: 'Hit once and keep going before they recover.', no: ['pact', 'We had speed, and you reached for a pen.'] },
    castle: { army: ['Hold the strong places and the rest follows.', 'Another garrison, and they will try somebody else’s gate.'], march: 'Bring them inside the walls where they count.', attack: 'I rarely say this. Open the gates and take it.', no: ['attack', 'Better to let them break on our walls.'] },
    plunder: { army: ['Guard our own chests first. Then we visit theirs.', 'It would be embarrassing if they robbed us first.'], march: 'Closer to them means closer to their stores.', attack: 'Their stores are full and their guard is thin.', no: ['pact', 'All those lovely full stores, and we shake hands.'] },
    hobbes: { tech: ['Order is built one good rule at a time.', 'Knowledge is a kind of power, and I am in favour of power.'], pact: ['Men keep the peace when breaking it costs more.', 'I trust no one, which is why I want it in writing.'], no: ['march', 'Leave a province unwatched and it forgets its ruler.'] },
    locke: { tech: ['People improve what they are allowed to keep. This helps them.', 'A mind starts empty. So does a province. Fill both.'], pact: ['A fair bargain binds better than a garrison.', 'Both sides must gain, or it will not last.'], no: ['attack', 'That land already belonged to somebody.'] },
    confucius: { tech: ['Learn first, and the rest needs less force.', 'A house that studies does not decline.'], pact: ['Treat a neighbour well and you may sleep well.', 'Good manners at the border save soldiers in the field.'], no: ['attack', 'A good ruler should not need to.'] },
    machiavelli: { tech: ['Know more than your rivals, and do not mention it.', 'It is better to be feared, and better still to be informed.'], pact: ['Sign it. A promise is useful for as long as it is useful.', 'Befriend them until it is more useful not to.'], no: ['pact2', 'You need not take every hand that is held out.'] },
    khaldun: { tech: ['Knowledge keeps a house together when its first fire fades.', 'Houses rise on spirit, and last on learning.'], pact: ['Strong bonds win wars before they start.', 'A house alone grows old quickly. Find it company.'], no: ['market', 'Comfort softens a people faster than defeat.'] },
    concord: { tech: ['A wiser court is a calmer neighbour.', 'Share a little of this and you will never lack friends.'], pact: ['Ask kindly. The worst they can say is no.', 'Every war I prevented began with a visit like this.'], no: ['attack', 'I had almost brought them to the table.'] },
    codifier: { tech: ['Write it down once, and it works for every reign after.', 'Good. One more thing nobody will need to argue about.'], pact: ['Put it in writing, with dates and seals.', 'I have the draft ready. You need only sign.'], no: ['attack', 'Conquered people bring me a hundred new disputes.'] },
    virtue: { tech: ['Teach the people well, and they will govern themselves.', 'Begin with yourself, then your house, then the realm.'], pact: ['Keep your word and others learn to keep theirs.', 'Offer friendship first. It costs nothing to be decent.'], no: ['attack', 'Win them by example, not by the sword.'] },
    mill: { tech: ['Let ideas argue freely, and use the ones that survive.', 'Even a wrong idea is useful if it makes us test the right one.'], pact: ['The most good for the most people, and no blood spilt.', 'Everyone is better off, which is the whole test.'], no: ['attack', 'I count the harm as well as the points.'] },
    rousseau: { tech: ['An educated people is harder to rule and worth more.', 'Teach them to think, and be ready to be questioned.'], pact: ['Free peoples make better friends than subjects.', 'Let us agree as equals. It is rarer than you suppose.'], no: ['market', 'We were happier before somebody built a stall.'] },
  };
  const topicOf = m => TOPIC[m.kind], seatOf = m => topicOf(m)[0];
  const who = (me, seat) => { const f = S.f[me]; return seat === 'marsh' ? MARSH.find(x => x.id === f.marsh) || MARSH[0] : personOf(f, seat); };
  const keyOf = x => x.k || x.id, nameOf = x => x.sh || x.name;
  // does this counsellor dislike the move? Machiavelli's kind asks for pacts gladly but distrusts the ones offered to us
  const minds = (x, m) => { const l = LINES[x.id], n = l && l.no[0]; return !!n && (n === 'pact2' ? m.kind === 'accept' : n === topicOf(m)[1]); };
  const dissent = (me, m) => SEATS.filter(s => s !== seatOf(m) && minds(who(me, s), m));

  // ---------- opinions ----------
  // a seat's opinion belongs to the person in it, so a newcomer starts afresh
  const mood = (me, seat) => { const e = (S.f[me].mood || {})[seat]; return e && e.k === keyOf(who(me, seat)) ? e.v : 0; };
  const word = v => v >= 7 ? 'Devoted' : v >= 3 ? 'Pleased with you' : v > -3 ? 'Undecided' : v > -7 ? 'Put out' : 'Exasperated';
  // one step up and one step down for each counsellor each turn at most, so a busy turn does not swing anybody far
  function shift(me, seat, d) {
    const f = S.f[me], t = S.round; if (!f.heard || f.heard.t !== t) f.heard = { t, l: [] };
    const tag = seat + (d > 0 ? '+' : '-'); if (f.heard.l.includes(tag)) return false; f.heard.l.push(tag);
    const v = mood(me, seat); if (v * d >= 5 && t % 2) return false; // strong feelings harden slowly
    const n = Math.max(-MAX, Math.min(MAX, v + d)); (f.mood = f.mood || {})[seat] = { k: keyOf(who(me, seat)), v: n }; return n !== v;
  }
  // would taking this counsellor's advice now still raise their opinion?
  const room = (me, seat) => { const f = S.f[me], v = mood(me, seat); return v < MAX && !(v >= 5 && S.round % 2) && !(f.heard && f.heard.t === S.round && f.heard.l.includes(seat + '+')); };
  // you followed the advice (or went another way): who is pleased and who is put out. Ending a turn is nobody's victory.
  function judge(me, m, followed) {
    if (m.kind === 'end') return []; const out = [], add = (seat, d) => { if (shift(me, seat, d)) out.push({ seat, d, x: who(me, seat), own: seat === seatOf(m) }); };
    add(seatOf(m), followed ? 1 : -1); for (const s of dissent(me, m)) add(s, followed ? -1 : 1); return out;
  }

  // ---------- telling whether the advice was taken ----------
  const same = (a, b) => !!a && !!b && a.kind === b.kind && a.p === b.p && a.j === b.j && a.id === b.id;
  const note = (me, m) => ({ S, me, round: S.round, m, a: m.p >= 0 ? S.pv[m.p].a : 0, r: m.from >= 0 ? S.pv[m.from].a + ready(m.from) : 0, rel: m.j >= 0 ? relOf(me, m.j) : 0, sig: sig(me) });
  // the player's own position: it changes when they act, and not when they only trade or look around
  const sig = me => { const l = ownList(me); return [l.length, l.reduce((a, p) => a + S.pv[p].a * 97 + ready(p), 0), l.reduce((a, p) => a + (S.pv[p].mk ? 1 : 0), 0), scoreOf(me).tech, S.f.map((f, j) => j === me ? '' : relOf(me, j)).join(''), COACH.askedNow().size].join(); };
  function done(n) {
    const { m, me } = n, v = m.p >= 0 ? S.pv[m.p] : null;
    return m.kind === 'claim' ? v.o === me : m.kind === 'army' || m.kind === 'march' ? v.a > n.a : m.kind === 'market' ? !!v.mk : m.kind === 'tech' ? hasT(me, m.id)
      : m.kind === 'attack' ? v.o === me || S.pv[m.from].a + ready(m.from) < n.r : m.kind === 'accept' ? relOf(me, m.j) > n.rel : m.kind === 'end' ? false : COACH.askedNow().has(m.j) || relOf(me, m.j) > n.rel;
  }

  // ---------- why: the counsellor's word, then the reckoning behind it ----------
  const sum = c => RES.reduce((a, r) => a + (c[r] || 0), 0), n1 = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + 's'}`;
  // goods a piece of land should pay you from your next turn to the last: every living house's roll can bring its number up
  function pays(p, per) { return per * pips(S.pv[p].num) / 36 * S.f.filter(f => f.alive).length * (S.maxRounds - S.round); }
  const goods = x => n1(Math.max(1, Math.round(x)), 'good');
  function reckon(me, m) {
    const left = S.maxRounds - S.round, f = S.f[me];
    if (m.kind === 'claim') {
      const c = sum(claimCost(me)), g = pays(m.p, isKey(m.p) ? 2 : 1) + (isKey(m.p) ? left : 0);
      return left < 1 || g < 1 ? 'There is little time for it to pay you back, but the point counts, and goods left in store do not.' : `It costs ${n1(c, 'good')} and should pay you about ${goods(g)} before the end, as well as its points.${g > c ? ' The later you take it, the less it pays.' : ''}`;
    }
    if (m.kind === 'market') {
      const c = sum(marketCost(me)), g = pays(m.p, (f.treas === 'ricardo' ? 2 : 1) + (f.ch === 'locke' ? 1 : 0) + (hasT(me, 'rail') ? 1 : 0));
      return `It costs ${n1(c, 'good')} for a point nobody can take without taking the land.${left > 0 && g >= 1 ? ` It should also pay about ${goods(g)} more before the end.` : ''}`;
    }
    if (m.kind === 'army') return m.why === 'revolt' ? 'Losing it would waste everything you paid to take it. One more army is the cheaper choice.'
      : m.why === 'spare' ? `${R('events') && f.treas !== 'granary' ? 'Raiders halve any store above 10, so spend it first. ' : ''}An army at least protects points you already have.`
      : `An army costs ${n1(sum(recruitCost(me)), 'good')}. Losing the land costs you its points and gives them to a rival, so the gap moves twice.`;
    if (m.kind === 'march') return m.why === 'danger' ? 'It does the work of a new army and costs nothing. Your goods stay free for land.' : 'Armies far from a border guard nothing. Moving them up costs nothing.';
    if (m.kind === 'attack') return `We lose about ${100 - Math.round(m.pr * 100)} times in 100, and that risk is worth it. A win moves the gap twice, because you gain what they lose.`;
    if (m.kind === 'tech') return 'Research points buy nothing else, so waiting gains you nothing. The sooner you have it, the more turns it works for you.';
    if (m.kind === 'accept') return 'A quiet border needs fewer armies, and those goods go into land instead.';
    if (m.kind === 'pnap' || m.kind === 'ptrade') return 'If they refuse, you have lost nothing. If they agree, you have one less border to pay for.';
    return `Nothing on offer is worth its price this turn.${R('events') && f.treas !== 'granary' && COACH.stats(me).goods <= 10 ? ' With 10 goods or fewer, raiders leave your store alone.' : ''}`;
  }
  function why(me, m) {
    const seat = seatOf(m), x = who(me, seat), v = mood(me, seat), l = LINES[x.id];
    const lead = v <= -7 ? 'We see things very differently, you and I. ' : v <= -3 ? 'We have not agreed much lately, but here it is. ' : v >= 7 ? 'We think alike, you and I. ' : '';
    return { seat, x, v, room: room(me, seat), line: lead + (l ? [].concat(l[topicOf(m)[1]]).reduce((a, t, i, all) => i === S.round % all.length ? t : a, '') : ''), reckon: reckon(me, m), against: dissent(me, m).map(s => { const y = who(me, s); return { seat: s, x: y, line: LINES[y.id].no[1] }; }) };
  }
  const NO = { army: 'raising armies', attack: 'attacks', pact: 'pacts', pact2: 'accepting pacts', market: 'markets', march: 'moving garrisons' };
  const dislikes = x => LINES[x.id] ? NO[LINES[x.id].no[0]] : '';
  return { SEATS, LINES, TOPIC, seatOf, who, nameOf, mood, word, judge, dissent, same, note, sig, done, why, dislikes };
})();
