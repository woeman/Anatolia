# Turkey Campaign: Story and Presentation Brief

**Status:** narrative proposal for the open Turkey sandbox  
**Scope:** copy and presentation guidance only; preserve the existing rules and save format  
**Source:** current Turkey campaign data in `js/maps.js`, introduction and result screens in `js/ui.js`

## Creative direction

The Turkey campaign is a deliberate **counterfactual contest between eight Anatolian political legacies**. Its houses span many centuries, so the story must say plainly that they are not being presented as literal contemporaries or as participants in one real historical war.

The emotional question is: **what makes a realm endure across Anatolia?** A capital gives authority; provinces supply food, materials and wealth; diplomacy and trade open routes; research improves a house's prospects; unrest reveals the cost of holding territory. The player's choices make the chronicle.

Keep the tone lucid, humane and historically curious. Give every house an intelligible claim to the map. Avoid a simple “one true empire” story, modern national stereotypes, invented historical quotations, or treating any people as scenery.

## Campaign framing

### Title

**The Eight Inheritances**

### Opening text

> Anatolia is not a single throne's inheritance. It is a passage between seas, plateau and highlands, and every power that held it learned that command travels only as far as roads, stores and loyalties permit.
>
> This campaign gathers eight political legacies from different centuries in a deliberate counterfactual contest. The Hittites near Hattusa, Urartu at Van, Byzantium at Constantinople, the Seljuks at Konya, Trebizond on the Black Sea, the Artuqids on the upper Tigris, the Aydınids on the Aegean, and the Ottomans at Bursa do not meet here as contemporaries of actual history. They meet to test rival strategies against the same map.
>
> A province yields what its land produces, but territory is not secured by a banner alone. Settle, bargain, study or march: Anatolia rewards a realm that can bind its distances without breaking its people.

This can be used as the Turkey campaign's short setup introduction. Keep the explicit counterfactual sentence if the copy is shortened.

## House introductions

Use one short, faction-specific line beneath the campaign title after the player chooses a house. These are new framing copy, not historical quotations.

| House | Capital | Introduction |
| --- | --- | --- |
| Ottomans | Bursa | From Bursa, a frontier dynasty seeks the crossings that could turn a foothold into a lasting power. |
| Byzantines | İstanbul | From Constantinople, defend the hinge between seas while testing how far the imperial centre can still reach. |
| Seljuks of Rûm | Konya | From Konya, bind the plateau's roads and make a central realm from scattered frontiers. |
| Trebizond | Trabzon | From Trabzon, make the Black Sea coast a lifeline rather than a boundary. |
| Artuqids | Diyarbakır | From Diyarbakır, balance the upper Tigris routes with the strength of the surrounding uplands. |
| Aydınids | İzmir | From İzmir, turn Aegean access into influence while keeping the inland routes open. |
| Hittites | Çorum | From the lands near Hattusa, give an ancient Anatolian court a reach beyond its stronghold. |
| Urartu | Van | From Van, link the eastern highlands through their passes, fortresses and productive valleys. |

The current data describes the Hittite capital as Çorum, with Hattusa near Boğazkale in that province. “Near Hattusa” preserves the historic distinction without changing the game's start location.

## Three-act story arc

This is an interpretive frame for the existing sandbox, not a new quest system.

1. **Secure the hearth.** The opening turns ask whether the house can protect its capital and establish a reliable base. The player learns the province economy and decides how quickly to settle.
2. **Bind the crossings.** As frontiers meet, the contest becomes one of routes, resources and relationships. Trade, diplomacy, research, military pressure and unrest all express different ways to hold a realm together.
3. **Make the inheritance.** The endgame asks whether the house can take every capital or finish with the strongest position when the round limit arrives. The outcome is the player's version of Anatolia's next chapter.

Use these as chapter labels or optional chronicle headings. Do not imply that a specific event, character scene or scripted turn already exists.

## Result-screen copy

Keep the current game result and scoring rules authoritative. These optional lines can sit below the existing result summary.

- **Capital victory:** “The rival capitals have yielded. Your house has made its claim felt from one shore to the other.”
- **Points victory:** “No single banner commands every road. At the last count, yours has built the strongest claim.”
- **Defeat:** “The house has lost its hold on the provinces. Its legacy remains in the roads, markets and alliances it set in motion.”

The phrases should not claim a specific historical outcome or conquest beyond the engine's actual result.

## Integration notes for Claude

- The existing introduction is in `showIntro()` in `js/ui.js`; it already has the chosen house, capital, faction blurb, rival houses, round limit and victory conditions.
- The current Turkey map and house blurbs are in `js/maps.js`; the rules and data are intentionally preserved.
- A low-risk first integration is the campaign opening paragraph plus the chosen-house line, followed by one result line selected from the already-known result type.
- Keep the introduction skippable, retain the existing `Take command` action, and do not block a campaign start on reading.
- Do not add invented historical dialogue, new mechanics, event triggers, or anachronistic claims.
- If text is added to the UI, check the existing browser test suite and verify it at phone, laptop and desktop widths. The source checkpoint lists the relevant test commands.
