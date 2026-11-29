# Sharing Vassalia with friends

Vassalia can be played from a web link, hosted free by GitHub Pages. Once it's set up, the address is:

**https://woeman.github.io/Anatolia/**

That opens a landing page with the title art, a short description and a **Play in your browser** button. The game itself is at https://woeman.github.io/Anatolia/play/ and the single-file download at https://woeman.github.io/Anatolia/download/Vassalia.html.

## One-time setup (about 5 minutes)

1. Open the Pages settings for the repository: https://github.com/woeman/Anatolia/settings/pages
2. Under **Build and deployment**, find **Source**. Click the drop-down (it probably says "Deploy from a branch") and choose **GitHub Actions**. That's all on this page; there's no Save button for this choice.
3. Merge the pull request that adds the website (the green **Merge pull request** button, then **Confirm merge**).
4. Open the Actions tab: https://github.com/woeman/Anatolia/actions. A run called **Publish the game website** starts on its own. It takes about 3 to 5 minutes. A yellow dot means it's running, and a green tick means it's done.
5. Open https://woeman.github.io/Anatolia/ and press **Play in your browser**. If it works for you, send the link to your friends.

If you merged before doing step 2, the first run will fail with a red cross. That's fine: do step 2, then go to https://github.com/woeman/Anatolia/actions/workflows/pages.yml, click **Run workflow**, and then the green **Run workflow** button in the box that opens.

## After that

- **Updates publish themselves.** Every time a change is merged into `main`, the website is rebuilt and republished within a few minutes. Friends may need to refresh the page to see it.
- **Saves stay in each player's own browser.** Each friend has their own progress, kept in the browser they play in.
- **Online play is hidden on the website.** It only works inside claude.ai, so the website leaves that part of the setup screen out. Everyone plays their own games against the computer.
- **Anyone with the link can play.** The repository is already public, so this doesn't share anything new, but the link isn't private.
- **If you rename the repository**, the address changes to match (for example `https://woeman.github.io/Vassalia/`). GitHub doesn't redirect old Pages addresses, so send friends the new link.
- **Limits.** GitHub Pages allows sites up to 1 GB and about 100 GB of downloads a month. A first visit downloads about 100 MB of art and music, so that's roughly a thousand first visits a month, far more than a group of friends needs. Return visits mostly come from the browser's cache.

## To take the site down

Open https://github.com/woeman/Anatolia/settings/pages and click **Unpublish site** (in the box at the top showing the address). Turning it back on is step 2 again, then **Run workflow** as above.

## How it works

- `.github/workflows/pages.yml` runs on every push to `main` (and on demand). It runs `python3 tools/build-site.py _site` and publishes `_site/`.
- `tools/build-site.py` copies the landing page from `site/`, then the game into `play/`: `index.html`, `css/`, `fonts/`, `js/`, `assets/` and `audio/music/`. Concept art, screenshots, the untouched recordings in `audio/originals/`, the original file, tests and tools are not published. It also copies `dist/Vassalia.html` into `download/` for offline play.
- The website uses the multi-file build rather than the single 80 MB file, so the game starts after loading only what the first screen needs, and paintings, music and 3D models arrive as they're used. Served from the web, the game also loads the sculpted 3D landmarks, which a page opened straight from disk can't.
- To preview the site on your own computer: `python3 tools/build-site.py`, then `python3 -m http.server -d _site 8000` and open http://localhost:8000/.
