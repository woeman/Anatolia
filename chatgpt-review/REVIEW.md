# Vassalia • The first turn

**18 December 2026 · Easy game, Watch and the guided tutorial**

**Keep Easy. Make the first decision the introduction.** The moment that sold me on Vassalia was choosing Baghdad, watching my score climb and then earning gold when its number came up. A new player should get to do that in the first minute.

The most urgent fix is save protection. A separate Watch demonstration can erase a player's unfinished Easy campaign. I reproduced that in both versions using isolated storage.

[First-turn prototype](prototype.html) · [Illustrated review](Vassalia-Review.pdf) · [Replay checks](Vassalia-Checks.zip) · [File guide](NOTES.md)

> **Version note.** I played the published game after [#53](https://github.com/woeman/Anatolia/pull/53) and reviewed [#54](https://github.com/woeman/Anatolia/pull/54) separately through its source, styles and game engine. The original PDF recommended holding the merge. By the time this archive was created, #54 had landed on [main at a44801c](https://github.com/woeman/Anatolia/commit/a44801c9327d16ba540a7c8e8d2c25edd95b80ba). The findings below distinguish those builds.

## What works

- **Easy gets to the board quickly.** Starting with a house and council already chosen removes decisions a newcomer has no basis for making. Keeping the same places, products, map and underlying rules gives players knowledge they can carry into the full campaign.
- **Geography creates memorable decisions.** Anbar's phosphate supplied materials I lacked. Baghdad was worth four points and paid gold. I remembered both places because I wanted what they produced.
- **Watch and Take over belong together.** Watching one move and then playing on the same board is a strong way to teach strategy. The new pause and speed controls help. The guide's spotlight and its invitation to settle another territory independently are worth keeping too.
- **The battle odds earn trust.** I lost two armies on a 66% attack at Saladin. I understood what I'd risked and could change strategy. Apply that same clarity to purchases and scoring.

## Two complete matches

I played the [published flat atlas](https://woeman.github.io/Anatolia/play/) on desktop as the Babylonians in Iraq. Both games reached the end of round 12.

| Route | Final score | What decided it |
| --- | --- | --- |
| Watch | Characene 20, Babylonians 18 | The three-point bonus for all of Southern Iraq turned a one-point deficit into a two-point win. |
| Easy with a brief spell of Watch | Characene 18, Babylonians 16 | We each held seven territories. Characene held two capitals worth four bonus points. I held none. |

In the second game, Anbar, Baghdad, Nineveh and a market took me from 5 to 15 points in the opening round. Trading gold let me settle Najaf. When I handed control to Watch later, my house took Wasit and then lost Babil. After taking over, I had to reconstruct what had happened. One line would have helped immediately.

> Babil fell. You lost your capital's income. Baghdad is still yours.

The finish has the same problem. The numbers are there, but players have to work out the turning point themselves. A close loss is a good reason to play again if the game shows what to try next.

## What confused me

### The tutorial contradicted the board

I completed all three turns of Avicenna's guide. My route took **23 steps**, including four presses of Next before the first map action. At step 7, the guide said my score rose by one. The counter moved from **5 to 9**. Baghdad earned one point for land and three for a key location.

On my next turn I rolled 10 and Baghdad paid me. The guide used Anbar's 9 to explain dice. That missed a chance to connect my last decision to the reward. Step 18 described three turns of lost income after a conquest even though the active rules can remove that delay. Step 21 pointed to Research and Diplomacy when the available tabs were House, Standings and Help.

### Helpful controls gave conflicting directions

The live Hint sent me to Trade. The bank was inside House, below three biographies. The shorter hint in #54 removes the amount to exchange. In a replay with zero food, one material and six gold, the button to end the turn glowed while Hint recommended trading for a market in Saladin.

Across 100 Hint-led Iraq runs, the glow condition occurred in 1,998 sampled positions. The planner still suggested a trade in 553 and an attack in 273. A player who trusts the glow can miss a useful move.

### The phone layout gives too much space to controls

The title promotes New campaign above Easy, Watch, Tutorial and How to play. Each route asks the player to decide how they want to learn before they've seen the game. The repeated panels, headings and separate blocks of text give the interface the feel of a presentation.

The [Watch bar](../css/easy.css) has a minimum width of 460 CSS pixels. These are minimum overruns calculated from the stylesheets.

| Phone width | Total overrun | Clipped on each side when centred |
| ---: | ---: | ---: |
| 360 px | 100 px | 50 px |
| 393 px | 67 px | 33.5 px |
| 430 px | 30 px | 15 px |

The bar also overlaps the 60 px bottom navigation by 38 px. The four-column country picker leaves about 70 px per country at 393 px. A rival action gets roughly 420 ms at normal speed or 92 ms with fast bots before the next action can start. That is too little time to read a caption and follow a moving camera.

## What the difficulty change does

I replayed 100 matched openings per version in Iraq, resetting the random seed for each pair. The following counts are totals. Guards and markets count actions by the watched house. Rival attacks include fights between rivals.

| Watch version | Wins in 100 games | Rival attacks | Guard actions | Markets built |
| --- | ---: | ---: | ---: | ---: |
| #53 Relaxed | 28 | 909 | 1,025 | 1 |
| #54 Gentle | 95 | 0 | 1,084 | 1 |

Gentle rivals can first initiate an attack in round 13 of a 12-round game. They still defend their land. The watched house spends heavily on protection against a threat that never arrives. A beginner copying it gets almost no practice building markets.

I also tried a peaceful strategy that settled valuable land first, used the bank when needed and then built markets on likely dice numbers. The six-round experiment changed only the round limit in memory.

| Iraq practice length | Wins in 100 games | Settlements per game | Markets per game | Turns without a purchase |
| --- | ---: | ---: | ---: | ---: |
| 12 rounds | 99 | 5.36 | 8.36 | 4.58 |
| 6 rounds | 100 | 5.36 | 6.15 | 0.11 |

The short game preserved the expansion decisions and cut most of the empty turns. Winning every trial also makes it a poor test of competitive balance. These results describe automated strategies on one map. They cannot predict a newcomer's win rate or comprehension.

## Suggested changes, most important first

1. **Protect unfinished games.** Give a standalone demo its own save identity. Only clear the save belonging to the match that ended. Save immediately on Take over and protect any existing campaign. Reproduce the failure by saving Ireland in round 2, watching a separate Iraq game to completion and reloading. Ireland must still resume unchanged. Also reload immediately after takeover, before making a move.
2. **Make the advice accurate.** Calculate score changes from the board before and after a move, including region bonuses. Read the active rules and available tabs when building the guide. Have Hint and End turn check the same legal options. Keep the exact exchange and the battle odds visible.
3. **Put one useful action within reach.** Give the bottom panel a full line for the caption and a second row for Pause, speed and Take over. Allow at least 48 px per tap target and hide the competing navigation while watching. Use a two-column country picker on small screens. Keep the selected territory visible above the panel.
4. **Start with one move in Iraq.** Lead with “Play your first turn”. Start at Babil, highlight an eligible neighbour and show the cost and score before committing. For Baghdad, show “2 food · 1 material” and “+4 points”. Let players tap Settle or Show me. Use the next payout to teach dice. Keep the other countries and full campaign under Other campaigns.
5. **Teach the strategy that works under Gentle rules.** Demonstrate a key settlement, an exchange and a market. Offer battle as an optional risk. Pause before a useful choice, group rival gains together and let players replay the last move. When control returns, state what changed and why it matters.
6. **Keep purchases on the map.** If the player is one material short, offer “Trade 2 gold for 1 material” beside the unavailable market. Keep Saladin selected after the trade. Let the player confirm the separate cost of two materials and two gold before building.
7. **Trial six rounds for the first lesson.** Keep 12 rounds for repeat play. End with the decisive score difference and a link back to the relevant places. In my second game, “See the capitals” would have taught me more than another look at the entire table. Hide inactive categories such as Research.
8. **Test with five first-time players on phones.** Aim for a clear goal in 30 seconds and a meaningful move inside a minute. Ask why Baghdad earned four points and how to afford a market. Check pause, takeover, reload, resume and the final results at 360, 393 and 430 px. Verify touch and 3D performance on actual devices before extending the design across all eight maps.

## Art direction

### The Royal Seal • Entry and Watch

Use the crowned dragon for Vassalia and the lion for the Babylonian house. Let the river lead the eye from the city to the red seal. One prominent action gets the player onto the map. The engraved atlas can carry the country picker and the option to watch a move.

![Engraved title screen and a Watch prompt over Baghdad](art/royal-seal-title-and-watch.png)

### River of Kings • Taking a turn

Keep the map still while the banner rises and four points travel to the score. Use lapis brickwork, gold rosettes and the Babylonian lion to make the controls feel local to Iraq. Carry the placement of controls across countries and let their materials and heraldry change.

![Baghdad before and after settlement, with the score changing from five to nine](art/river-of-kings-settlement.png)

Download [prototype.html](prototype.html) and open it in a browser. Try **Take over → Settle Baghdad → Keep playing** to build a market. Replay and end the turn immediately to compare the two payouts. The prototype uses a scripted 8, while Baghdad paid on 10 in my tutorial. The production game should use the actual dice numbers and province boundaries.

## Evidence and limits

The [nine-page PDF](Vassalia-Review.pdf) includes both art directions and proposed layouts for the bank and final score. The [checks archive](Vassalia-Checks.zip) contains the replay code, instructions, version pins and expected results. The save test used isolated memory.

One live load stalled with a `SEATART` error and recovered on reload. I completed both matches and the tutorial on the desktop flat atlas. I inspected #54 through code, layout calculations and seeded runs. The prototype passed scripted interaction tests. Physical phone usability, WebGL performance and newcomer comprehension remain untested.
