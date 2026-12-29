# Solid Guacamole

A collection of small browser games. The first is tic-tac-toe for two players sharing a computer. Fork and Knife goes first, and Avocado goes second.

Open [`src/tic-tac-toe/index.html`](src/tic-tac-toe/index.html) in a browser to play. No server or account is needed.

## Running the tests

With Node.js 24 installed, run these commands from the repository root:

```sh
npm ci --ignore-scripts
npx playwright install --only-shell chromium
npm test
```

The first two commands install the locked test dependencies and the test browser. `npm test` copies the static site to `dist/`, then Playwright opens that copy in Chromium and clicks the same buttons a player would. Run `npm run lint` to check the HTML.

GitHub Actions builds and runs the browser tests on pull requests, along with HTML linting, a dependency audit, and a secret scan. See [CONTRIBUTING.md](CONTRIBUTING.md) for the change workflow.
