// artwork-spec.js: what images each kind of subject can have, where they go and what replaces them when missing.
// Shared by the game (browser) and tools/scan-artwork.js (Node). Sizes are the delivery targets in ARTWORK-SPEC.md.
const ART_SPEC = {
  kinds: {
    character: {
      title: 'Historical characters (council)', folder: 'characters', required: ['avatar'],
      slots: {
        avatar: { size: '512×512, face centred, for a circular crop', aspect: 1 },
        card: { size: '1200×900 (4:3), head and shoulders, no text', aspect: 4 / 3 },
        full: { size: '1200×1600 (3:4), optional full figure for the council screen', aspect: 3 / 4 },
      },
      fallback: 'The original drawn emblem medallion for the person (art.js emblemIcon / seatArt), labelled as an emblem.',
    },
    house: {
      title: 'Houses (factions)', folder: 'houses', required: ['scene'],
      slots: {
        scene: { size: '1920×1080 (16:9), plus scene-1024.webp; keep the subject in the middle 60%', aspect: 16 / 9 },
        crest: { size: '512×512 transparent PNG or WebP, optional painted crest', aspect: 1 },
      },
      fallback: 'The original drawn house banner (art.js houseArt) and the heraldic shield.',
    },
    campaign: {
      title: 'Campaigns', folder: 'campaigns', required: ['title'],
      slots: {
        title: { size: '1920×1080 (16:9), plus title-1024.webp; left third kept calm for the menu', aspect: 16 / 9 },
        victory: { size: '1920×1080 (16:9), optional', aspect: 16 / 9 },
        defeat: { size: '1920×1080 (16:9), optional', aspect: 16 / 9 },
        research: { size: '1536×512 (3:1) banner for the Research panel, optional; subject in the middle band', aspect: 3 },
        diplomacy: { size: '1536×512 (3:1) banner for the Diplomacy panel, optional', aspect: 3 },
        standings: { size: '1536×512 (3:1) banner for the Standings panel, optional', aspect: 3 },
        chronicle: { size: '1536×512 (3:1) banner for the Chronicle, optional', aspect: 3 },
        help: { size: '1536×512 (3:1) banner for How to play, optional', aspect: 3 },
      },
      fallback: 'The original drawn campaign scene (art.js mapArt).',
    },
    event: {
      title: 'Events (on a 7)', folder: 'events', required: ['image'],
      slots: { image: { size: '1200×675 (16:9)', aspect: 16 / 9 } },
      fallback: 'No picture: the event is announced in text only.',
    },
    research: {
      title: 'Research discoveries', folder: 'research', required: ['image'],
      slots: { image: { size: '800×800 (1:1)', aspect: 1 } },
      fallback: 'No picture: the discovery is announced in text only.',
    },
    resource: {
      title: 'Resources', folder: 'resources', required: ['icon'],
      slots: { icon: { size: '256×256 transparent PNG or WebP', aspect: 1 } },
      fallback: 'The drawn vector resource icon.',
    },
  },
};
if (typeof module !== 'undefined') module.exports = ART_SPEC;
