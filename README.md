<p align="center"><img src="docs/images/banner.webp" alt="Mini Planet: a paper planet you can walk around" width="100%"></p>

<p align="center"><b>English</b> · <a href="README.ko.md">한국어</a></p>

<p align="center">
  <a href="https://handul.dev/en/"><img alt="Live at handul.dev" src="https://img.shields.io/badge/live-handul.dev-4b4a86?style=flat-square"></a>
  <a href="LICENSE"><img alt="Code: MIT" src="https://img.shields.io/badge/code-MIT-4c8a52?style=flat-square"></a>
  <a href="LICENSE-CHARACTERS.md"><img alt="Characters: CC BY 4.0" src="https://img.shields.io/badge/characters-CC_BY_4.0-c0584f?style=flat-square"></a>
  <img alt="Three.js: r160" src="https://img.shields.io/badge/Three.js-r160-31405f?style=flat-square">
  <img alt="npm install: not needed" src="https://img.shields.io/badge/npm_install-not_needed-31405f?style=flat-square">
</p>

# <img src="docs/images/icon.webp" width="40" align="top" alt=""> Mini Planet

A small folded-paper planet in the browser. Walk around it, read the stories left in each region, and open a project at every door. You can also turn it into your own planet.

| The start screen | Walking in winter |
| :---: | :---: |
| <img src="docs/images/home.webp" alt="The planet beside a short menu"> | <img src="docs/images/walk.webp" alt="A traveller beside a house on the snowy mountain"> |

| Item | Details |
| --- | --- |
| Address | [handul.dev](https://handul.dev/en/) |
| Made with | Three.js, and paper models folded by Blender scripts |
| Runs on | Any modern browser, on a computer or a phone |
| Access | Public |

## What it does

- **One small planet, nine kinds of country.** Meadow, forest, canyon, snow, blossom, mushroom, volcano, shore and a rose field.
- **Follow the North Star.** It always hangs over the rose at the north pole. Walk towards it and you will arrive.
- **Your own weather and hour.** The sky follows the visitor's city, season and today's moon.
- **A traveller of your own.** Pick a name, an outfit, a colour and a greeting. It stays in your browser.
- **Every house is a link.** Doors open projects, and the same links work without JavaScript.
- **Made of folded paper.** Every model is original and built by [Blender scripts](art/README.md).
- **Keyboard, touch and gamepad**, installable as an app, in Korean and English.

### Controls

| | Desktop | Mobile | Gamepad |
| --- | --- | --- | --- |
| Move | `W A S D` / arrows | Joystick | Left stick |
| Jump | `Space` | `↑` | A |
| Enter, read, board a boat | `F` | Button near the place | X |
| Greet | `E` | Tap your traveller | Y |
| Look and zoom | Drag, wheel | Drag, pinch | Right stick |

## Get started

You need [Node.js](https://nodejs.org/) 20 or newer. There are no packages to install.

```bash
npm run starter -- --yes
```

```bash
npm start
```

The first command swaps the owner's name, residents and stories for a [neutral example](examples/starter). The second opens it at `http://localhost:4175`. After that, everything you write lives in `config/`:

| File | What it holds |
| --- | --- |
| [`site.json`](config/site.json) | Name, introduction, menu, public address |
| [`agents.json`](config/agents.json) | One to six residents and how they look and talk |
| [`services.json`](config/services.json) | The project behind each door |
| [`stories.json`](config/stories.json) | The stories of the places |

[Make it yours](docs/make-it-yours.md) (Korean) walks through the rest, up to publishing at your own address.

Run `npm run check` before sending a change. It checks the settings, the code and the built site.

## Documentation

| Document | What it covers |
| --- | --- |
| [Make it yours](docs/make-it-yours.md) | Your own planet, step by step (Korean) |
| [Reference](docs/reference.md) | Every feature, setting and file, and how to deploy |
| [Paper models](art/README.md) | How the models are built (Korean) |
| [Agent status bridge](docs/hermes-integration.md) | Connecting real agents, with the [public data contract](docs/dashboard-contract.md) |

## Folders

| Path | What it holds |
| --- | --- |
| `config/` | Everything the planet says |
| `src/` | The planet, the traveller and the menus |
| `art/` | Blender scripts for the paper models |
| `assets/`, `vendor/` | Built models, pictures, fonts and Three.js |
| `examples/starter/` | A neutral planet to start from |
| `scripts/`, `tests/` | Building and checking |

## License

| Part | Terms |
| --- | --- |
| Code, landscape and the starter planet | [MIT](LICENSE) |
| Characters, stories and pictures | [CC BY 4.0](LICENSE-CHARACTERS.md): free to use with a credit |
| Other software | [Its own licenses](THIRD_PARTY.md) |

The browsing rhythm of the start screen was informed by [messenger.abeto.co](https://messenger.abeto.co). Weather comes from [Open-Meteo](https://open-meteo.com/).
