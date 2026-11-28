# Phase III brief: Production Artwork and Immersive Audio

Sent by Will in the project chat on 28 November 2026. The original message ends mid-sentence ("Support the"), so the text below is everything that was received. The Soundtrack Edition brief (`03-soundtrack-edition-checkpoint.md`) replaced the missing remainder.

---

ANATOLIA 81 — Phase III: Production Artwork and Immersive Audio

Act as a senior game developer, technical artist, audio engineer, Three.js specialist and UI/UX designer.

The recent artistic redevelopment of Anatolia 81 has established an excellent visual foundation. However, an independent source-code audit has identified substantial shortcomings in character artwork coverage, faction artwork, campaign artwork and audio.

We are now entering the production phase of development. Original artwork and music will be supplied separately as they are produced.

Your responsibility is to develop the technical infrastructure, improve the player experience, and ensure that these assets can be seamlessly integrated into the game.

## 1. Preserve existing functionality

Before undertaking development:

* Thoroughly examine the existing source code.
* Preserve a backup of the current playable version.
* Preserve all eight campaigns, geographical boundaries, historical characters, factions, economic mechanics, military mechanics, research, diplomacy, AI and educational functionality.
* Preserve existing save compatibility wherever possible.
* Retain the historical jade, antique gold, parchment and imperial artistic identity.
* Exercise independent creative and technical judgement wherever appropriate.

Do not unnecessarily rewrite functioning game mechanics.

## 2. Comprehensive artwork architecture

The current game has approximately 184 unique historical council characters across 224 roster entries, but only three painted character portraits: Adam Smith, Alexander the Great and Epictetus.

Only the Ottoman faction and Turkish campaign currently have dedicated cinematic paintings.

Verify these figures against the actual source code.

Develop a comprehensive artwork integration system.

Requirements:

* Create stable, unique identifiers for every historical character.
* Create a master artwork manifest covering all characters, factions, campaigns, events, research discoveries and resource illustrations.
* Automatically identify missing, existing and fallback artwork.
* Allow the same historical character's artwork to be reused across multiple campaigns.
* Remove the existing restriction that limits painted character portraits to the Turkish campaign.
* Support optional campaign-specific artwork variants where appropriate.
* Retain the existing SVG illustrations as fallbacks.
* Never incorrectly substitute one historical figure's portrait for another.
* Never represent fallback illustrations as completed commissioned artwork.

Support the *(message ends here)*
