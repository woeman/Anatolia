// voices.js: lines written by Grok for each campaign (originals in grok-bank/), lightly edited to keep the game historical.
//   adv    the chancellor's word at the start of the player's turn, one a round in turn
//   chron  the chronicler's line after a round of victory, defeat or quiet (in the Chronicle)
//   dip    an envoy's offer of alliance, threat and sarcastic refusal (Diplomacy, border warnings, refusals)
//   epi    four epithets with a one-line story; the end-of-campaign screen gives the player's ruler one
// Display only: nothing here draws on the game's random numbers, so games play exactly as before.
const VOICES = {
  tur: {
    adv: ['The straits remain open, Your Majesty; history has a habit of testing that claim.',
      'Istanbul endures, as it has through every empire that mistook permanence for policy.',
      'The army is loyal, the treasury less so, an old Ottoman problem that never quite retires.',
      'Our neighbours watch the Bosporus; we would be wise to watch them in return.'],
    chron: { win: 'The enemy fleet was last seen attempting to become one with the seabed. The Sublime Porte has ordered a modest celebration and a rather less modest increase in the naval estimates.',
      loss: 'The campaign ended more abruptly than the dispatches had predicted. Historians are already at work explaining how the outcome was, in fact, a strategic necessity.',
      quiet: 'The straits remained open, the granaries remained full, and the viziers remained employed. In the annals this will be recorded as a year in which nothing of note occurred, which is itself noteworthy.' },
    dip: { offer: 'The Sublime Porte observes that our interests in the Black Sea align more closely than either of us has yet admitted. A quiet understanding would spare both our treasuries the cost of unnecessary galleys.',
      threat: 'Should your ships continue to linger near the straits, we will be obliged to remind you that the cannon at Rumeli Hisarı have not been ornamental for some centuries.',
      refuse: 'We are flattered by your proposal of eternal friendship. Unfortunately our calendar is already full of more plausible alliances.' },
    epi: [['the Strait-Laced', 'kept the Bosporus open, closed, and then somehow both at once during the same afternoon'],
      ['the Coffee-Fuelled', 'won three campaigns and lost one treasury after discovering that viziers work faster when jittery'],
      ['the Accidentally Naval', 'built a fleet to impress the Janissaries and then had to use it when the Janissaries were impressed'],
      ['the Patient Siege', 'waited so long outside one city that the defenders sent out a politely worded request to get on with it']]
  },
  irq: {
    adv: ['The rivers still dictate more than any decree, just as they did for the caliphs.',
      'Baghdad has been rebuilt before; the question is whether we learn or merely rebuild again.',
      'Grain buys time, Your Majesty, but time has never been the land between the rivers’ most reliable ally.',
      'The tribes remember every promise; it would be prudent if the palace did likewise.'],
    chron: { win: 'The opposing host discovered that the land between the rivers is more hospitable to those who are invited. The date palms, at least, appear unmoved by the change in ownership.',
      loss: 'The army returned with fewer banners and more stories. The stories, unlike the banners, have already begun to multiply.',
      quiet: 'The canals flowed, the caravans arrived, and the tax collectors found everyone at home. A year so uneventful that even the chroniclers struggled to inflate it.' },
    dip: { offer: 'The lands between the two rivers have known many masters, yet few who understood the value of shared irrigation. A pact between our houses would keep the canals open and the pretenders thirsty.',
      threat: 'Your envoys speak of peace while your scouts count our date palms. We suggest you choose one occupation before the Euphrates chooses for you.',
      refuse: 'Your offer of mutual defence is noted. We shall file it beside the other promises that arrived just before the last flood.' },
    epi: [['the Librarian', 'restored three archives and accidentally re-banned two of them for containing dangerous ideas about irrigation'],
      ['the Twin Rivers', 'managed to offend both the Tigris and the Euphrates in the same season; they have not spoken since'],
      ['the Caravan Auditor', 'personally counted every camel twice and still cannot explain where the third invoice came from'],
      ['the Brief Caliph', 'held Baghdad for nine days, which is longer than several predecessors managed before lunch']]
  },
  chn: {
    adv: ['The Middle Kingdom has outlasted every dynasty that believed itself eternal.',
      'Harmony is preferable, but the provinces have always required occasional reminders.',
      'The Great Wall kept some enemies out and others in; both outcomes remain useful.',
      'The capital listens, Your Majesty, sometimes even to advice it did not request.'],
    chron: { win: 'The barbarians have been encouraged to reconsider their maps. The Son of Heaven has graciously accepted their revised understanding of geography.',
      loss: 'The court has noted that certain frontier officials displayed an excess of initiative. Their successors have been selected for a more restful temperament.',
      quiet: 'The Middle Kingdom continued in its accustomed manner. Tribute arrived, edicts were issued, and the historians recorded that the realm remained at peace with itself, if not always with its neighbours.' },
    dip: { offer: 'The Son of Heaven has long preferred tribute to war, yet even the Middle Kingdom occasionally requires a reliable neighbour. Your banners on our northern marches would be a welcome alternative to another round of steppe negotiations.',
      threat: 'The Great Wall was not built for decoration. Should your patrols continue to treat it as a suggestion, we will demonstrate its original purpose at your expense.',
      refuse: 'We are honoured that you seek our friendship. Alas, the court is currently occupied with more distant barbarians who at least bring horses.' },
    epi: [['the Mandate-Adjacent', 'ruled while Heaven remained silent, which the court historians agreed to interpret as quiet approval'],
      ['the Canal Commuter', 'travelled the Grand Canal so often that the boatmen began charging rent'],
      ['the Polite Wall', 'extended the fortifications just far enough that the northern tribes sent a thank-you note for the new trade route'],
      ['the Examination Survivor', 'passed the imperial exams on the fourth attempt after the first three examiners retired in despair']]
  },
  jpn: {
    adv: ['The islands have never been conquered; isolation, however, is a choice we keep re-making.',
      'The emperor’s word carries weight; the shogun’s sword once carried more. The balance is delicate.',
      'Cherry blossoms fall quickly; so do unprepared fleets.',
      'We have learned from strangers before; the trick is remembering why we bothered.'],
    chron: { win: 'The opposing clan has been persuaded to adopt a more contemplative lifestyle. Their former lands now enjoy the benefits of unified administration and considerably fewer swords.',
      loss: 'The retreat was conducted with admirable order. The council has already begun the delicate work of deciding whose honour requires the most careful restoration.',
      quiet: 'The rice was planted, the swords were polished, and no one felt obliged to use either in anger. The chroniclers have noted the absence of incident with their usual economy.' },
    dip: { offer: 'The waves between our islands have carried both traders and trouble. An understanding between our houses would ensure the former continue and the latter find other shores.',
      threat: 'Your retainers have been seen measuring the depth of our harbours. We recommend they practise their swimming elsewhere, or we shall provide the lesson ourselves.',
      refuse: 'Your proposal of alliance arrives with the same tide as your last apology. We shall consider both when the sea runs dry.' },
    epi: [['the Seasonal', 'timed every major decision to coincide with the cherry blossoms, then discovered the enemy had done the same'],
      ['the Isolated Optimist', 'closed the ports, opened them, closed them again, and called the whole sequence “flexible tradition”'],
      ['the Sword Accountant', 'balanced the clan ledgers so precisely that two daimyo challenged the ruler to a duel over the rounding'],
      ['the Accidental Shogun', 'arrived at a meeting to deliver a message and left as the person everyone had agreed to obey']]
  },
  usa: {
    adv: ['The republic remains an experiment, Your Majesty, one that occasionally surprises even its authors.',
      'The assembly debates, the states resist, and somehow the machine continues; do not ask how.',
      'Manifest destiny was a slogan; the Pacific is a fact. Both require management.',
      'The treasury is large, the attention span less so, a tradition worth noting.'],
    chron: { win: 'The opposing force has been invited to reconsider its position, preferably from a greater distance. The assembly has already begun debating how best to describe the outcome in terms that will not alarm the voters.',
      loss: 'The army has returned to explain that the terrain proved more cooperative with the other side. A committee has been formed to investigate the terrain.',
      quiet: 'The frontier remained where it was left, the ports remained open, and the newspapers found other things to exaggerate. Historians will later describe this as a period of consolidation.' },
    dip: { offer: 'The republic has always preferred partners who understand that commerce travels farther than armies. A discreet arrangement would keep both our coasts busy and our rivals guessing.',
      threat: 'Your agents have been asking too many questions about our river forts. We suggest they find a new hobby before we are obliged to answer in kind.',
      refuse: 'We appreciate the spirit of your offer. Unfortunately our constitution does not currently provide for alliances with houses that still settle disputes by inheritance.' },
    epi: [['the Continental', 'crossed one mountain range to avoid a meeting and accidentally claimed everything on the other side'],
      ['the Filibuster', 'delayed a declaration of war for so long that the other side surrendered out of boredom'],
      ['the Manifestly Confused', 'marched west with great confidence and had to be gently informed that the ocean was not, in fact, optional'],
      ['the Checks-and-Balances', 'vetoed one policy three times before anyone noticed the same hand had proposed it']]
  },
  gbr: {
    adv: ['The realm is smaller than the maps in the club still claim; best not to mention it at dinner.',
      'Parliament will complain, the merchants will calculate, and the Navy will sail regardless.',
      'We have lost colonies and kept the accent; one of these has proved more durable.',
      'Your Majesty, the Continent is restless again; some habits are difficult to retire.'],
    chron: { win: 'The enemy squadron has been added to the collection. The Admiralty has expressed satisfaction and requested a modest increase in the estimates to cover the cost of paint.',
      loss: 'The expedition returned with its objectives revised and its excuses already drafted. The House has been assured that lessons will be learned, preferably by someone else.',
      quiet: 'The Channel remained wet, the colonies remained distant, and the Treasury remained unconvinced by anyone’s proposals. A year in which the realm rested, if not exactly slept.' },
    dip: { offer: 'The Channel has never been an absolute barrier to sensible arrangements. A quiet understanding would allow both our fleets to concentrate on more distant inconveniences.',
      threat: 'Your privateers have been treating our merchantmen as practice. Should this continue, we shall be forced to treat your harbours with equal enthusiasm.',
      refuse: 'Your proposal of mutual support is charming. We shall place it with the other continental suggestions that arrived just before the last subsidy ran out.' },
    epi: [['the Naval', 'won a land war largely by refusing to take part in it and letting the ships handle the correspondence'],
      ['the Tea-Based', 'resolved a dispute by ensuring both sides ran out of biscuits at the same moment'],
      ['the Map Collector', 'acquired several territories simply because they looked under-used on the club wall'],
      ['the Foggy', 'invaded the wrong coastline twice and was praised for strategic unpredictability']]
  },
  irl: {
    adv: ['The island has hosted more invaders than it has harbours; most eventually left.',
      'The chieftains listen to the high king, the high king listens to the harvest, and the rest of us listen to the weather.',
      'Staying out of a quarrel is a policy; survival is a practice. We have experience with both.',
      'Our exiles abroad send home money and opinions; only one of those improves the balance sheet.'],
    chron: { win: 'The visitors have been encouraged to take their leave. The bards have already begun the lengthy process of ensuring the correct version of events is the one that survives.',
      loss: 'The withdrawal was conducted in good order and better verse. The chroniclers note that the poems will outlast the inconvenience.',
      quiet: 'The cattle were counted, the rain continued, and no one arrived with a new set of instructions. The annalists have recorded the year as unremarkable, which they consider a form of praise.' },
    dip: { offer: 'The sea between us has carried both saints and soldiers. An understanding between our houses would ensure the former are remembered and the latter stay home.',
      threat: 'Your ships have been counting our cattle again. We recommend a different arithmetic before we begin counting your ships in return.',
      refuse: 'We are touched by your sudden interest in friendship. Perhaps we can discuss it after you have finished explaining the last three treaties.' },
    epi: [['the Neutral', 'remained so carefully uninvolved that both sides of a war sent thank-you notes and trade deals'],
      ['the Rain-Proof', 'conducted an entire campaign without anyone leaving the alehouse except to check if it was still raining'],
      ['the Exiles’ Correspondent', 'received so much advice from abroad that the island itself began to feel outnumbered']]
  },
  pak: {
    adv: ['The Indus has fed civilisations older than any border; it remains unimpressed by all of them.',
      'Lahore counts the harvest, Multan counts the caravans, and the frontier counts everything else.',
      'The valley built cities before Rome had walls; unity has been the longer project.',
      'The mountains keep some neighbours distant and others imaginative; both require watching.'],
    chron: { win: 'The passes remain in friendly hands and the caravans have resumed their complaints about the tolls. The court has ordered a modest distribution of honours and a rather larger distribution of reminders.',
      loss: 'The army has returned to explain the mountain’s preferences. The explanation is already longer than the campaign.',
      quiet: 'The rivers rose and fell on schedule, the forts remained garrisoned, and the usual rumours failed to become unusual events. The chroniclers have marked the year with a single, contented line.' },
    dip: { offer: 'The passes have always decided more than the plains. A pact between our houses would keep the caravans moving and the mountain forts pointed in the same direction.',
      threat: 'Your scouts have been mapping our river crossings with unusual diligence. We suggest they complete their sketches from a safer distance.',
      refuse: 'Your offer of alliance is noted with interest. We shall reply once we have finished counting the promises that arrived with the last monsoon.' },
    epi: [['the Pass Keeper', 'held the mountain routes so diligently that the merchants began tipping the sentries out of habit'],
      ['the Monsoon', 'timed every offensive to begin the moment the rain started, then claimed the weather as an ally'],
      ['the Dual Capital', 'governed from two cities at once and only occasionally sent the wrong decree to the wrong one'],
      ['the Frontier Accountant', 'balanced the tribal subsidies so carefully that three chiefs requested a copy of the ledger']]
  }
};
const VOICE = {
  of() { return (typeof MAPD !== 'undefined' && VOICES[MAPD.id]) || null; },
  // the chancellor's line for this round, cycling through the four
  adviser() { const v = VOICE.of(); return v ? v.adv[(Math.max(1, S.round) - 1) % v.adv.length] : ''; },
  dip(k) { const v = VOICE.of(); return v ? v.dip[k] : ''; },
  // what the player's round came to: a capture of theirs is a win, a province lost in battle a loss, neither is quiet
  roundKind(r) {
    const me = S.hi; if (me < 0) return null;
    let won = 0, lost = 0;
    for (const l of S.log) { if (l.r !== r || !/ stormed /.test(l.s)) continue; if (l.fi === me) won++; else if (l.s.includes(`taking it from §f${me}§`)) lost++; }
    return lost > won ? 'loss' : won ? 'win' : lost ? 'loss' : 'quiet';
  },
  // a chronicler's line after round r: written when the kind of round changes, or after three rounds without one
  chronicle(r) {
    const v = VOICE.of(), k = v && VOICE.roundKind(r); if (!k) return;
    const last = S.vc || { r: 0, k: '' };
    if (k === last.k && r - last.r < 3) return;
    if (k === 'quiet' && r - last.r < 3) return;
    S.vc = { r, k };
    S.log.unshift({ r, fi: -1, s: `The chronicler writes: “${v.chron[k]}”` }); if (S.log.length > 80) S.log.length = 80;
  },
  // one epithet for the player's ruler, settled by how the campaign went (no dice)
  epithet() { const v = VOICE.of(); if (!v || S.hi < 0) return null; const st = S.stats || {}; return v.epi[((st.claim || 0) + 3 * (st.atk || 0) + 7 * (st.cap || 0)) % v.epi.length]; }
};
