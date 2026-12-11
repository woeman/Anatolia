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

// The second batch from Grok (originals in grok-bank/), lightly edited the same way:
//   ev      five event cards; on a 7 with "Events on a 7" on, the house that rolled sometimes draws one.
//           fx: G gold (a loss never goes below 0), a +1 army at the capital / -1 army from the largest stack, rp research
//   msg     a messenger's report after your own attack: win, loss (nothing destroyed), draw (lost, but took some with you)
//   tips    three tips, one shown on the campaign introduction
//   treaty  absurd clauses, one read out when you sign a pact
const VOICES2 = {
  tur: {
    ev: [{ n: 'Silk Road revival', t: 'Caravan traffic returns to the old trade routes.', fx: { G: 2 } },
      { n: 'Earthquake in the east', t: 'A tremor damages roads and storehouses near the frontier, and repair crews are pulled from the ranks.', fx: { a: -1 } },
      { n: 'Scholars in Istanbul', t: 'A circle of learned men presents new writings on navigation and medicine.', fx: { rp: 1 } },
      { n: 'Janissary review', t: 'The household troops are mustered and found in excellent order.', fx: { a: 1 } },
      { n: 'Bosphorus toll', t: 'Busier shipping through the strait brings unexpected customs revenue.', fx: { G: 2 } }],
    msg: { win: 'The janissaries held the ridge and the enemy’s supply wagons are now ours. The toll collectors are already arguing over who gets to count the coin.',
      loss: 'We were winning until the river rose and took the left flank with it. The general says it was tactics; the river says it was Tuesday.',
      draw: 'Both sides claim the hill, both sides have left the hill, and a flock of sheep now holds the strategic ground. The sheep are not accepting envoys.' },
    tips: ['Control the straits and you control the trade. A toll on the Bosphorus has filled treasuries for centuries.',
      'Anatolia is bigger than it looks. Moving an army from the Aegean coast to the eastern highlands takes longer than a glance suggests.',
      'Earthquakes are not just flavour. Anatolia sits on great fault lines, so keep some gold aside for sudden repairs.'],
    treaty: ['The Bosphorus shall belong to whichever house first herds a goat across it while the animal wears a miniature fez and refuses to look back at the Asian shore.',
      'In memory of the Janissaries, the defeated house shall each year surrender one ceremonial kettle-drum and host a moustache-waxing contest judged by the victor’s eldest vizier.',
      'All claims to the walls of Constantinople shall be settled by a baklava-eating race; the first house to finish three trays without spilling a drop of syrup may repaint the walls the colour of its favourite Turkish delight.']
  },
  irq: {
    ev: [{ n: 'Euphrates flood', t: 'The river rises higher than expected and enriches the fields.', fx: { G: 2 } },
      { n: 'Caravan from the south', t: 'A trading party arrives from the gulf with rare spices and news.', fx: { G: 1 } },
      { n: 'Sandstorm', t: 'A fierce storm delays messengers and scatters a patrol.', fx: { a: -1 } },
      { n: 'House of Wisdom', t: 'Copyists finish a new set of astronomical tables and ask for more lamps and parchment.', fx: { rp: 1 } },
      { n: 'Date harvest', t: 'The palm groves yield an especially sweet crop, and the surplus is sold in the markets.', fx: { G: 1 } }],
    msg: { win: 'The southern marshes swallowed their cavalry and our archers did the rest. The date merchants are already composing victory songs of questionable accuracy.',
      loss: 'We held the canal until their engineers arrived with better shovels. Our engineers would like it noted that they asked for better shovels last season.',
      draw: 'The battle stopped while both armies watched a dust storm. When it cleared, everyone had set up camp in the wrong place and no one wants to move first.' },
    tips: ['The rivers are the real prize. The strip between the Tigris and Euphrates has fed cities for five thousand years; neglect the canals and the fields go quiet.',
      'Baghdad grew where the caravan roads met the rivers. Hold the crossings and the trade comes to you.',
      'The south is marsh and the west is desert. Armies that treat the whole land as one kind of ground learn the difference the hard way.'],
    treaty: ['The Tigris shall pass to the house that grows a date palm tall enough for a camel to hide behind on the far bank within one lunar year; otherwise the river stays shared with the goats.',
      'The ruined ziggurat shall go to whichever house recites the most lines of the Epic of Gilgamesh while balancing a clay tablet on its head and standing on one sandal.',
      'At every full moon the defeated house shall send a caravan of the finest dates, with a singing boatman who praises the victor’s ancestors until the camels arrive.']
  },
  chn: {
    ev: [{ n: 'Grand Canal traffic', t: 'Barges move freely along the great waterway once more.', fx: { G: 2 } },
      { n: 'Imperial examination', t: 'A new round of examinations brings talented officials from the provinces.', fx: { rp: 1 } },
      { n: 'Yellow River shift', t: 'The river changes course and floods low fields, and soldiers are sent to help the villages.', fx: { a: -1 } },
      { n: 'Porcelain kilns', t: 'The kilns at Jingdezhen fire a fine batch, and foreign merchants pay high prices.', fx: { G: 2 } },
      { n: 'Wall garrison drill', t: 'Border troops complete a hard training cycle, and the court takes note.', fx: { a: 1 } }],
    msg: { win: 'The Grand Canal stayed open, the grain moved, and their raiders are now explaining themselves to our new governor. The governor is taking notes.',
      loss: 'The wall held, the gate did not, and someone has misplaced the key. Reinforcements are coming; the locksmith is coming faster.',
      draw: 'Both commanders declared victory at the same hour, then found they had been fighting over a mapping error. The real objective is three li to the east and still empty.' },
    tips: ['The Grand Canal moved grain and taxes north long before railways. Keep it open and the capital eats; block it and the capital complains.',
      'The coast is long, but most people and farmland hug the great rivers. A raid on the coast hurts; a flood on the Yellow River hurts more.',
      'The examinations produced officials for over a thousand years. Research is not only for weapons; a capable government makes everything else go further.'],
    treaty: ['The contested stretch of the Great Wall shall go to the house whose envoy first walks its length balancing a vase of tea on their head while reciting Tang poetry, without spilling a drop.',
      'All silk merchants travelling between the houses shall dress as dragons, and the house whose dragon dances most convincingly to wind and drums wins the market rights.',
      'The jade mines shall go to the winner of a tea-ceremony duel: the most perfect cup, served blindfolded, with chopsticks held between the toes.']
  },
  jpn: {
    ev: [{ n: 'Rice tribute', t: 'The autumn rice collection beats expectations in several domains.', fx: { G: 2 } },
      { n: 'Sword school', t: 'A renowned fencing master takes on students, and skilled retainers join the ranks.', fx: { a: 1 } },
      { n: 'Dutch learning', t: 'Scholars in Nagasaki translate a European treatise on fortification.', fx: { rp: 1 } },
      { n: 'Typhoon season', t: 'A late typhoon damages coastal storehouses and delays shipments.', fx: { G: -1 } },
      { n: 'Tea ceremony', t: 'A formal gathering of lords eases old tensions, and gifts are exchanged.', fx: { G: 1 } }],
    msg: { win: 'The ashigaru kept their ranks on the muddy slope and the enemy’s charge became a slide. The tea is already being prepared; the boasts will take longer.',
      loss: 'We had them until the tide turned and took our boats with it. The admiral is composing a poem about impermanence, and also about replacement boats.',
      draw: 'Night fell, both sides withdrew to count heads, and morning showed that each army had captured the other’s baggage train by mistake. Talks begin after breakfast.' },
    tips: ['Four main islands mean four sets of problems. Honshu holds most of the people and rice; neglect Kyushu or Hokkaido and they may find ideas of their own.',
      'Rice was currency, tax and status for centuries. A good harvest fills the storehouses; a bad one empties the ranks faster than any battle.',
      'The islands have little iron of their own, so many swords and ships depended on what could be bought or taken from elsewhere.'],
    treaty: ['The coastal fortress shall belong to the house whose samurai composes a perfect haiku while performing a tea ceremony, cutting the leaves with a katana mid-pour.',
      'All envoys crossing the border shall walk backwards in reversed armour, or the peace is void and an extra cask of sake is owed.',
      'Fishing rights shall be settled by a race of origami boats folded from the treaty paper; the first to reach the shrine afloat claims the catch for a generation.']
  },
  usa: {
    ev: [{ n: 'Frontier survey', t: 'Surveyors finish maps of the western lands, and settlers move with more confidence.', fx: { rp: 1 } },
      { n: 'Cotton boom', t: 'A strong harvest and high prices fill the southern warehouses.', fx: { G: 2 } },
      { n: 'Canal opening', t: 'A new stretch of canal opens and inland transport gets cheaper.', fx: { G: 1 } },
      { n: 'Militia muster', t: 'The state militias drill through the summer and the rolls grow.', fx: { a: 1 } },
      { n: 'River flood', t: 'Spring rains overflow a great river, and levees need urgent repair.', fx: { G: -1 } }],
    msg: { win: 'The militia held the river crossing and their regulars are now looking for a different river. The local newspaper has printed the headline; the facts will follow.',
      loss: 'We were ahead until the powder got wet and the speeches got longer. The powder is drying; the speeches, unfortunately, are not.',
      draw: 'Both sides advanced, both sides retreated, and a herd of cattle wandered through the middle claiming neutrality. The cattle are the only ones with a clear objective.' },
    tips: ['The interior is vast and the rivers run the right way. The Mississippi carried settlers and goods inland long before railways; use the waterways or watch your rivals do it.',
      'Thirteen colonies became a continental power in under a century. Expansion looks easy on the map until you count the miles from the Atlantic ports to the western claims.',
      'Cotton, wheat and timber each took a turn paying for everything else. Lean too hard on one and a price drop can empty the treasury overnight.'],
    treaty: ['The contested town of Libertyburg shall go to the house whose envoy recites the whole Declaration of Independence while balancing on a single eagle feather.',
      'All disputes over the Mississippi shall be settled by an apple-pie contest in the style of the thirteen colonies, judged by a panel of very hungry village elders.']
  },
  gbr: {
    ev: [{ n: 'Woollen exports', t: 'Orders for fine cloth arrive early from the Continent, and the mills run extra shifts.', fx: { G: 2 } },
      { n: 'Naval review', t: 'The fleet assembles at Spithead and is found in good order.', fx: { a: 1 } },
      { n: 'Royal Society paper', t: 'A paper on steam engines is read before the learned society.', fx: { rp: 1 } },
      { n: 'Coal strike', t: 'Miners in the north stop work, and fuel shipments are delayed a fortnight.', fx: { G: -1 } },
      { n: 'East India dividend', t: 'The company declares a healthy dividend after a good trading season.', fx: { G: 2 } }],
    msg: { win: 'The ships kept the sea lane open and their convoy is now our convoy. The prize court is already warming up its quills.',
      loss: 'We held the dockyard until the fog lifted and showed we were outnumbered and also slightly lost. The fog has been thanked in dispatches.',
      draw: 'The fleets spent the afternoon manoeuvring into perfect positions, then the wind died. Everyone is now drifting in a very professional manner, awaiting orders from the weather.' },
    tips: ['An island with a long coastline is a natural dockyard. Keep the shipyards busy and the sea lanes open.',
      'Coal and iron lay close together in the north and the Midlands. The head start was partly an accident of geology, so guard those regions.',
      'The realm’s reach was a trading network as much as a set of flags. Lose the merchant fleet and distant holdings become very expensive ornaments.'],
    treaty: ['The Channel Islands shall belong to the house whose monarch hosts a full afternoon tea without once pouring the milk in first.',
      'The disputed highlands shall go to the house whose piper plays a stirring march from start to finish while being chased by a herd of angry sheep.',
      'The Thames shall flow only towards the house that makes the most faithful copy of Magna Carta using quills from geese raised on royal estates.']
  },
  irl: {
    ev: [{ n: 'Linen markets', t: 'The linen halls report brisk sales, and weavers take on extra hands.', fx: { G: 2 } },
      { n: 'Harbour improvement', t: 'A deeper berth is finished at a western port.', fx: { G: 1 } },
      { n: 'Hedge school', t: 'Travelling teachers keep up their lessons, and a few bright students are noted.', fx: { rp: 1 } },
      { n: 'Storm damage', t: 'Atlantic gales tear the roofs from warehouses along the coast.', fx: { G: -1 } },
      { n: 'Fair day', t: 'A busy country fair brings farmers and dealers together, and cattle prices are strong.', fx: { G: 1 } }],
    msg: { win: 'The coastal battery spoke once and their landing boats reconsidered their life choices. The lighthouse keeper has been promoted to temporary hero.',
      loss: 'We had the high ground until the rain turned it into low ground. The rain has been added to the list of enemy commanders.',
      draw: 'Both sides claimed the crossroads, then found a local farmer had moved it while improving his lane. The farmer is open to discussion after milking.' },
    tips: ['The island is green for a reason: it rains. The rain makes the soil rich, but it also slows your roads and your soldiers in a wet season.',
      'Dublin and the east have always faced Britain, and the west has always faced the Atlantic. Treat the whole island as one harbour and you will leak ships and gold.',
      'Linen, beef and butter each became export strengths. A small island can punch above its weight if the ports stay open.'],
    treaty: ['The disputed bogs shall go to the house whose champion finds the end of a rainbow while carrying a full keg of stout without spilling a drop.',
      'The coastal rights shall go to the first house to dance a full jig across the Giant’s Causeway without falling into the sea.']
  },
  pak: {
    ev: [{ n: 'Indus irrigation', t: 'A new canal branch brings water to dry fields, and the first crop looks promising.', fx: { G: 2 } },
      { n: 'Busy docks', t: 'More shipping through the port raises customs receipts.', fx: { G: 1 } },
      { n: 'Mountain passes', t: 'Surveyors mark a safer route through the northern hills, and caravans begin to use it.', fx: { rp: 1 } },
      { n: 'Monsoon delay', t: 'The rains come late and some early plantings fail.', fx: { G: -1 } },
      { n: 'Garrison reinforcement', t: 'More troops are posted to a key frontier fort.', fx: { a: 1 } }],
    msg: { win: 'The pass stayed closed to them and open to our supply mules. The mules are insufferable and have earned it.',
      loss: 'We held the fort until their guns found the range and ours found a different priority. Repairs are under way; explanations are still being drafted.',
      draw: 'The battle paused when both commanders realised they were attacking the same allied outpost by mistake. Apologies have been exchanged; the outpost would like a quieter week.' },
    tips: ['The Indus is the spine of the land. Every power in the valley has lived or died by how well the river and its canals were kept; a drought upstream is a crisis downstream.',
      'The north is mountains, the south is desert and coast. Armies that march straight across without the passes or the rivers arrive late and hungry.',
      'The coast is the land’s window on the sea. Almost everything not grown or mined comes through a port; keep the docks working and the treasury notices.'],
    treaty: ['The Indus shall belong to the house that cooks a biryani spicy enough to make a panel of Mughal court cooks weep with joy.',
      'The oasis shall go to the house that plants the most trees in the disputed desert during a sandstorm.']
  }
};
for (const k in VOICES2) Object.assign(VOICES[k], VOICES2[k]);
Object.assign(VOICE, {
  tip() { const v = VOICE.of(); return v && v.tips ? v.tips[Math.floor(Math.random() * v.tips.length)] : ''; },
  report(r) { const v = VOICE.of(); return v && v.msg ? v.msg[r.won ? 'win' : r.lostD ? 'draw' : 'loss'] : ''; },
  treaty(a, b) { const v = VOICE.of(); return v && v.treaty ? v.treaty[(S.stats.pacts + a + b) % v.treaty.length] : ''; }
});

// Gemini paintings for each country card, in deck order (written out so the single-file build can inline them)
const EVART = {
  tur: ['assets/events/tur-0.webp', 'assets/events/tur-1.webp', 'assets/events/tur-2.webp', 'assets/events/tur-3.webp', 'assets/events/tur-4.webp'],
  irq: ['assets/events/irq-0.webp', 'assets/events/irq-1.webp', 'assets/events/irq-2.webp', 'assets/events/irq-3.webp', 'assets/events/irq-4.webp'],
  chn: ['assets/events/chn-0.webp', 'assets/events/chn-1.webp', 'assets/events/chn-2.webp', 'assets/events/chn-3.webp', 'assets/events/chn-4.webp'],
  jpn: ['assets/events/jpn-0.webp', 'assets/events/jpn-1.webp', 'assets/events/jpn-2.webp', 'assets/events/jpn-3.webp', 'assets/events/jpn-4.webp'],
  usa: ['assets/events/usa-0.webp', 'assets/events/usa-1.webp', 'assets/events/usa-2.webp', 'assets/events/usa-3.webp', 'assets/events/usa-4.webp'],
  gbr: ['assets/events/gbr-0.webp', 'assets/events/gbr-1.webp', 'assets/events/gbr-2.webp', 'assets/events/gbr-3.webp', 'assets/events/gbr-4.webp'],
  irl: ['assets/events/irl-0.webp', 'assets/events/irl-1.webp', 'assets/events/irl-2.webp', 'assets/events/irl-3.webp', 'assets/events/irl-4.webp'],
  pak: ['assets/events/pak-0.webp', 'assets/events/pak-1.webp', 'assets/events/pak-2.webp', 'assets/events/pak-3.webp', 'assets/events/pak-4.webp'],
};

// Grok's third batch (grok-bank/vassalia-{tax-excuses,decrees,rumours,endings}.md), lightly edited:
// no modern politics or brands, and nothing that mocks a people or a faith
const VOICES3 = {
  tur: {
    tax: ['The Janissaries seized our entire barley crop for the Persian campaign, and the receipt was later eaten by a stray cat in the barracks.', 'Our baklava ingredients were diverted to the sultan’s kitchen for a royal feast, leaving only crumbs and a promissory note that blew into the Bosphorus.', 'The goat meant to settle our tithe wandered off near the Cilician Gates and was reportedly taken by bandits, receipt and all.'],
    decree: ['By imperial firman, all cats residing within the walls of Topkapı Palace shall henceforth hold the honorary rank of Pasha and be entitled to silk cushions and daily servings of fresh fish.', 'The Sultan ordains that every Tuesday be a Day of Profound Rest, during which all members of the Divan must nap before the throne while the Janissaries play soft ney flutes.', 'Henceforth, no one in Istanbul may eat baklava without first bowing three times toward the nearest tulip garden, in honour of the Tulip Era.'],
    rumour: ['The old gunner swears the sultan’s new bronze pieces can throw a ball farther than a man can ride in a day; he also swears he once out-drank a janissary, so calibrate accordingly.', 'A silk merchant claims the mountain passes are clear until the first snow, and that the snow arrives earlier every year he fails to sell his stock.', 'Someone at the next table insists the grand vizier’s favourite cat has been seen wearing a tiny turban; the strategic implications remain unclear.'],
    end: { win: 'Thus did the banners of the Sublime Porte once more cast their shadow across the straits, and the chronicles record that the old empire had remembered how to make the world tremble. The sultans of old would have recognised the method; they might have been less impressed by the cost.', loss: 'The armies that had marched under the crescent were broken upon the hills, and the chronicler notes only that the city gates stood open to those who had never been invited. History has a habit of repeating itself when the treasury is empty and the allies are elsewhere.' },
  },
  irq: {
    tax: ['The Euphrates flooded our date palms just after harvest, and the tax scroll was used as a makeshift raft by a fleeing fisherman.', 'Our sheep were promised to the governor’s wedding feast, and the last of the wool went into rugs so fine no collector would dare tax them.', 'Scholars from Baghdad measuring the old ziggurat trampled the wheat, and their letter from the caliph somehow exempted the whole field from the grain levy.'],
    decree: ['The Caliph decrees that every date palm in Baghdad shall be addressed as “Most Noble Palm of the Two Rivers” at harvest, lest the harvest be considered incomplete.', 'All boatmen on the Tigris and Euphrates must recite at least one original poem to the waters before setting sail, to keep the rivers’ favour.', 'All camels in the service of the court shall wear miniature ceremonial turbans and kneel only when the court poet begins a verse.'],
    rumour: ['A boatman says the canals north of the city have been dredged and will take loaded barges again, provided you do not mind the occasional unpaid toll collector.', 'Two scholars are arguing whether the ruins to the west hold treasure or merely better-quality bricks; both have already hired diggers.', 'A date-seller claims the stars foretell a year of plenty, then quietly raises the price of his dates.'],
    end: { win: 'From the banks of the Tigris the word went forth that the land between the rivers had risen again, and the cities that had slept under foreign flags now answered to their own. The canals still needed dredging; the arguments about who would pay for it had merely changed their language.', loss: 'The columns that had set out to reclaim the ancient roads were scattered, and the chronicler writes that the dust settled once more upon the ziggurats. Those who had promised a new golden age were last seen negotiating the terms of their own departure.' },
  },
  chn: {
    tax: ['The rice paddies flooded with dragon tears after the New Year fireworks, so the harvest is underwater and the tax ledger floated away.', 'The silk tax was already paid to the magistrate’s cousin, who mistook our grain for a wedding gift.', 'A band of wandering poets recited the entire Analects over our tea fields, and the leaves absorbed so much wisdom they are now too dignified for market.'],
    decree: ['The Son of Heaven proclaims that all pandas within the Forbidden City shall be styled “Honourable Minister of Bamboo” and granted a formal audience once each lunar month.', 'Every court official is commanded to invent a new tea ceremony for the Empress Dowager under each full moon, and the most harmonious shall receive an extra silk robe.', 'No candidate may sit the final imperial examination until he has walked the length of the hall three times with a bowl of rice balanced on his head.'],
    rumour: ['A tea-broker whispers that the northern granaries are fuller than the official reports admit, and that the officials who wrote the reports have already left for the south.', 'An old soldier claims the new repeating crossbows jam if you look at them proudly; he demonstrates with a chopstick and a piece of string.', 'A fortune-teller announces that the emperor will live another forty years, then asks whether anyone would like to buy a longer prediction.'],
    end: { win: 'The Middle Kingdom had spoken, and the maps were redrawn in ink that would not fade; the chronicles declare that the mandate had been renewed by those who understood both silk and steel. The horsemen beyond the walls discovered that the walls had moved.', loss: 'The host that had marched under the dragon banner faltered, and the chronicler records that the celestial order was briefly interrupted by more earthly arithmetic. The tea still steamed in the capital; the ledgers in the ministries did not.' },
  },
  jpn: {
    tax: ['The rice tax was eaten by the village’s pet kappa, who demanded a cucumber offering and then the remaining grain as interest.', 'The daimyo’s samurai tested their new swords on the tax barrels, turning the grain into confetti for the cherry blossom festival.', 'A sudden typhoon carried the entire tax payment to the spirit world, where the ancestors are now arguing over the receipts.'],
    decree: ['By edict, all koi in the palace ponds shall be addressed as “Honourable Lord of the Scales” and granted safe passage from any net or hook.', 'Every cherry blossom in the capital must be bowed to three times and hailed as “Lady of Fleeting Beauty” before anyone may pluck a single petal.', 'Henceforth, every samurai must compose a short haiku in praise of the lord’s favourite tea before drawing his sword in any formal duel.'],
    rumour: ['A fisherman says the straits are thick with fog until mid-morning, and that any fleet foolish enough to sail earlier will spend the day apologising to rocks.', 'Two ronin are debating whether the new matchlocks are worth the noise; one has already sold his sword to buy one and is having second thoughts.', 'A sake-seller insists a white fox was seen bowing outside the castle gate; he is charging extra for the story.'],
    end: { win: 'The shogun’s banners flew from every castle keep, and the chronicles note that the islands had once more shown the world the price of distance. The samurai of old would have approved the discipline; they might have questioned the rice accounts.', loss: 'The fleet that had sailed under the daimyo’s banners was driven back, and the chronicler observes that the home islands stayed untouched only because the invaders preferred easier arithmetic. The cherry blossoms fell on schedule; the repair bills did not.' },
  },
  usa: {
    tax: ['The tea was already dumped in Boston Harbor to protest the last tax, so we considered this year’s levy prepaid, and the receipt sank with the crates.', 'Our corn was claimed by a flock of wild turkeys that ate the tax receipt for dessert before flying off toward Plymouth.', 'We were too busy drafting the Declaration of Independence to count the coins, and the receipt got lost among the parchment and quill pens.'],
    decree: ['By proclamation, every bald eagle in the capital shall be saluted with a hand over the heart and addressed as “Commander of the Skies”.', 'On every Independence Day, at least one citizen in each town must balance a small liberty bell on their head while reciting the Preamble backwards.', 'From this day the president’s lawn shall host an annual Wig Day, when every visitor must wear a powdered wig while discussing the Constitution.'],
    rumour: ['A riverman claims the western trails are open and dry, and that the only thing more common than bison is people who have already claimed the best camping spots.', 'An engineer at the bar is explaining, at length, why the new ironclad will float; the bartender has started charging him by the diagram.', 'A newspaper boy shouts that the president has grown a second beard; sales are brisk.'],
    end: { win: 'From coast to coast the word was carried that the young republic had settled the argument, and the chronicles record another chapter in a long and loud book. The markets opened higher the next morning; the soldiers opened fewer letters from home.', loss: 'The expedition that had set out to tame the frontier returned lighter than it left, and the chronicler notes that the assembly had discovered the bill. Liberty, it appeared, still rang; it simply rang on someone else’s tab.' },
  },
  gbr: {
    tax: ['The sheep ate the barley, the dog ate the receipt, and then the king claimed the mutton for a royal banquet before we could object.', 'Our village’s wool was requisitioned against the Armada, and the tax ledger was used as kindling for the victory bonfires on the cliffs.', 'The tax collector’s horse ate half the grain and then galloped off with the remaining sack toward the nearest inn, receipt still in the saddlebag.'],
    decree: ['By royal decree, all swans upon the Thames shall be addressed as “Your Majesty” and given little crowns of river reeds.', 'Every afternoon tea must begin with a formal toast to the weather, and any mention of sunshine shall be punished with an extra round of scones.', 'Henceforth, the ravens at the Tower of London shall be knighted as “Sir Guardian of the Crown” and consulted before any major royal decision.'],
    rumour: ['A dockworker says the Baltic timber ships are late again, and that anyone needing masts should either wait or learn to like shorter ones.', 'Two clerks are arguing over whether the new income tax will ruin the country or merely ruin their evening; both have already ruined several glasses.', 'A sailor claims a mermaid off the Lizard told him the winner of next week’s horse fair; he is currently between berths.'],
    end: { win: 'Once more the lion had roared across the waves, and the chronicles declare that the old realm had found, if not its youth, at least its memory of how to collect the rent. The sun still set; it merely set on a slightly larger ledger.', loss: 'The regiments that had marched out under the union flag came home under rather fewer of them, and the chronicler remarks that the old alliances had proved less steadfast than advertised. Tea was still served; the conversation around it was shorter.' },
  },
  irl: {
    tax: ['The rain rotted the oats, the oats went to the pig, and the pig has strong views on taxation.', 'Our cows were borrowed for a cattle raid by the neighbours across the river, who left a poem about the old kings instead of the animals.', 'A travelling poet borrowed the collector’s ledger, swearing he would bring it back after one more verse, and he is still on the verse.'],
    decree: ['By order of the High King, every shamrock in the realm shall be addressed as “Your Verdant Grace” and may not be trampled without a formal apology to the fairy court.', 'Henceforth, every oat harvest shall begin with a procession in which the finest sheaf is crowned “Lord of the Barn” and granted a small estate of soil.', 'No warrior may enter battle without first composing a short poem in praise of the High King’s harp, on pain of dancing a jig for the enemy.'],
    rumour: ['A drover says the mountain tracks are firm enough for cattle but not for cannon, and that anyone who disagrees is welcome to try with their own cannon.', 'Two fiddlers are composing a tune about the last great cattle raid; they have reached the third verse and still cannot agree who won.', 'A publican insists the fairy fort behind the stables grants victory to anyone who leaves a coin; the coin jar is suspiciously full.'],
    end: { win: 'The green had been planted where the maps had long been grey, and the chronicles record that the island had reminded the larger powers what a small people can do with a long memory. The rain continued; the toasts were drier.', loss: 'The columns that had set out to settle old scores were themselves settled, and the chronicler notes that the mist closed once more over the fields. The songs were still sung; the verses about this particular year were shorter.' },
  },
  pak: {
    tax: ['The Indus changed course overnight and carried our wheat tax toward the sea, along with the only copy of the receipt, written on a palm leaf.', 'Our camels were taken by a caravan bound for the Silk Road, and the caravan master swore the tax was already paid to a mountain spirit near the Khyber Pass.', 'The Mughal tax collector’s elephant stepped on the grain sacks, then ate the remaining rice and the receipt as a snack before the monsoon arrived.'],
    decree: ['The Emperor of the Indus decrees that every camel in the capital shall bow three times to the rising sun and thereafter be greeted as “Brother of the Dawn”.', 'Every mango grove shall be a royal sanctuary, its fruit reserved first for the court poets, who must recite an ode before anyone may eat.', 'All elephants in the imperial stables are raised to honorary vizier and must be consulted, through their mahouts, on matters of monsoon strategy.'],
    rumour: ['A camel-driver claims the high passes will stay open another month, unless it rains, in which case they will stay open for the people who brought ropes.', 'Two merchants are debating the best route around the tax post; both routes appear to involve the same cousin.', 'A storyteller announces that the mountains themselves have chosen a side; he declines to say which side until the hat has gone round.'],
    end: { win: 'From the passes the word went out that the banners of the Indus had claimed their due, and the chronicles declare that the land of five rivers had written its name in the ledgers of the powerful. The mountains remained indifferent; the neighbours were less so.', loss: 'The host that had marched under the green banner was turned aside, and the chronicler records that the frontier had once more proved larger than the map. The bazaars reopened on schedule; the recruiting drums stayed silent.' },
  },
};
for (const k in VOICES3) if (VOICES[k]) Object.assign(VOICES[k], VOICES3[k]);
// a villager's excuse, a royal decree and a tavern rumour: picked by round so a reload shows the same one
Object.assign(VOICE, {
  pick(key, n) { const v = VOICE.of(), a = v && v[key]; return a && a.length ? a[((n % a.length) + a.length) % a.length] : ''; },
  excuse() { return VOICE.pick('tax', S.round + (S.stats ? S.stats.claim : 0)); },
  decree() { return VOICE.pick('decree', S.round); },
  rumour() { return VOICE.pick('rumour', Math.floor(S.round / 3) - 1); },
  ending(won) { const v = VOICE.of(); return v && v.end ? v.end[won ? 'win' : 'loss'] : ''; },
});
