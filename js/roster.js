// roster.js: display-only swaps of council members, applied to MAPS straight after maps.js loads.
// The rules key every seat by its ability id, never by the person's name, so a swap changes who is shown
// (name, bio, portrait) and nothing about how the game plays. maps.js itself stays the original, untouched.
// Why: Vassalia is a hobby game, and Will asked to leave out 20th-century political and militant figures
// whose memory is still contested, keeping the same seat and ability for each replacement.
const ROSTER_SWAPS = [
  { map: 'tur', list: 'gens', id: 'momentum', was: 'Mustafa Kemal Atatürk', name: 'Mithridates VI', bio: 'King of Pontus who swept the Romans out of Asia Minor in a single campaign in 88 BC.' },
  { map: 'irq', list: 'treas', id: 'smith', was: 'Muhammad Baqir al-Sadr', name: 'Hammurabi', bio: 'c. 1810–1750 BC. King of Babylon whose law code set wages, prices and the interest on loans.', ab: 'The law of prices', sh: 'Hammurabi' },
  { map: 'irl', list: 'gens', id: 'momentum', was: 'Michael Collins', name: 'Fiach McHugh O’Byrne', bio: 'Ambushed and routed an English army in the glen of Glenmalure in 1580.' },
];
for (const s of ROSTER_SWAPS) {
  const row = MAPS[s.map] && MAPS[s.map][s.list] && MAPS[s.map][s.list].find(r => r[0] === s.id && r[1] === s.was);
  if (!row) continue;
  row[1] = s.name; row[2] = s.bio;
  if (s.ab) row[3] = s.ab;
  if (s.sh) row[4] = s.sh;
}
