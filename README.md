# Solid Guacamole

[![CI status](https://github.com/janabueno/solid-guacamole/actions/workflows/ci.yml/badge.svg?event=pull_request)](https://github.com/janabueno/solid-guacamole/actions/workflows/ci.yml)
[![GitHub Pages publishing status](https://github.com/janabueno/solid-guacamole/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/janabueno/solid-guacamole/actions/workflows/pages.yml)
[![Dependabot Updates status](https://github.com/janabueno/solid-guacamole/actions/workflows/dependabot/dependabot-updates/badge.svg)](https://github.com/janabueno/solid-guacamole/actions/workflows/dependabot/dependabot-updates)

A collection of small browser games. Play Minesweeper solo, or play Tic Tac Toe, Connect Four, Dots and Boxes, or Battleship with two players sharing a computer or against a bot that picks random legal moves.

Play online at <https://janabueno.github.io/solid-guacamole/>, or open [`src/index.html`](src/index.html) in a browser to play locally. No server or account is needed.

Open **Settings** with the cog in the top-right corner of the home page or a game. Press Escape or the close button to put it away. In Tic Tac Toe settings, name the Fork and Knife and Avocado players. The names appear in turn and win messages. Against the bot, you can choose your piece and which piece starts. In two-player games, Fork and Knife always starts. Name changes apply immediately to the current turn; bot piece and first-turn changes wait for the next round if a move has been made. Bot moves pause briefly so they are easier to follow.

In Connect Four, choose a column to drop a piece and try to get four in a row horizontally, vertically, or diagonally. Turn off **Play against bot** to play locally with a second player; switching modes starts a new game. In settings on the home page, Connect Four, and Dots and Boxes, choose a name and character for each player, which player you are against the bot, and which player goes first. Names update immediately; after the first move, other changes wait until the next game. The two players always use different characters. Tomato, Avocado, and Fork and Knife are available in games that use normal character artwork.

In Dots and Boxes, take turns drawing a line between two neighboring dots on a 4 by 4 grid. Closing one or two boxes claims them with your character and a P1 or P2 badge, and you draw again. When all nine boxes are claimed, the player with the most boxes wins. It uses the same **Play against bot** switch and character settings as Connect Four.

In Minesweeper, reveal all 71 safe cells on a 9 by 9 board. Your first reveal is always safe. Numbers show how many of the eight surrounding cells contain mines. Turn on **Flag mode** to mark suspected mines without uncovering them; flags alone don't win. Hitting a mine shows your exploding character on that cell and in your portrait. Characters without exploded artwork are unavailable, and Settings explains why they must be changed.

In Battleship, place five ships horizontally or vertically on a 10 by 10 board, or choose **Place fleet randomly**, then select **Ready**. Both hits and misses end your turn. Hit ships show the exploding character on both boards; target waters never show ships that have not been hit. Sink all five opposing ships to win. Turn off **Play against bot** to share a screen; pass it when the boards are covered before the next player opens their view. Battleship keeps the current characters, side, and starting player once you place a ship and requires characters with exploded artwork.

Character artwork lives in [`src/characters/`](src/characters/). Every character has normal artwork; games that show hits or explosions require a matching exploded expression. Both forms are 256 by 256 PNGs with transparent backgrounds.

On the hosted site, check **Remember my settings** and apply to save all player names and preferences across the site in a 180-day cookie in this browser. Uncheck it and apply to remove the cookie. Without it (including when opening the site from a local file), changes last only until you leave or reload the page. The site does not use this cookie for analytics.

## Running the tests

With Node.js 24 installed, run these commands from the repository root:

```sh
npm ci --ignore-scripts
npx playwright install --only-shell chromium
npm test
```

The first two commands install the locked test dependencies and the test browser. `npm test` copies the static site to `dist/`, then Playwright opens that copy in Chromium and clicks the same buttons a player would. Run `npm run lint` to check the HTML.

GitHub Actions builds and runs the browser tests on pull requests, along with HTML linting, a dependency audit, and a secret scan. See [CONTRIBUTING.md](CONTRIBUTING.md) for the change workflow.

## Publishing

Every merge to `main` publishes `src/` to GitHub Pages through [`.github/workflows/pages.yml`](.github/workflows/pages.yml). GitHub Pages is free for public repositories. To take the site down, choose **Unpublish site** in **Settings → Pages**.
