<div align="center">

<img src="public/icon.svg" width="96" alt="">

# Clefling

**Learn to read sheet music by writing it.**

[Try it in your browser](https://dansaren.github.io/clefling/) &nbsp;·&nbsp;
[Download](https://github.com/DanSaren/clefling/releases/latest) &nbsp;·&nbsp;
[Put it on your website](#put-it-on-your-website)

[![check](https://github.com/DanSaren/clefling/actions/workflows/check.yml/badge.svg)](https://github.com/DanSaren/clefling/actions/workflows/check.yml)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-2a4a98)](LICENSE)

<img src="docs/place.png" width="820" alt="Placing the notes of a phrase on the treble staff">

</div>

Most apps show you a note and ask for its name. Clefling turns that around: it says _C D G G F C A_, and you put
the notes where they belong. Every note sounds as you place it, mistakes are explained ("That is E. Go 3 steps
higher."), and the notes you miss come back more often.

## What you learn

| Chapter                       |                                                               |
| ----------------------------- | ------------------------------------------------------------- |
| The high staff, the low staff | Treble and bass clef, line by line                            |
| How long a note lasts         | Note values, rests, dots, 4/4, 3/4 and 6/8                    |
| Feeling the beat              | Tapping rhythms with a metronome, tempo words                 |
| Beyond the staff              | Ledger lines, octaves, the grand staff, writing by ear        |
| Sharps, flats, naturals       | Accidentals, and how long they last                           |
| Keys                          | Key signatures in both clefs, reading in a key, minor keys    |
| Signs of expression           | Dynamics, articulation, ornaments, repeats and jumps          |
| Intervals and chords          | From seconds to seventh chords and inversions                 |
| Real pages                    | Alto and tenor clef, and whole melodies from Petzold to Grieg |

That is 65 lessons, plus free practice, twelve melodies to hear and write out, and a reference of 66 signs that you
can listen to. Note names can be shown as C D E, with the German and Nordic H, or as Do Re Mi.

<p align="center"><img src="docs/home.png" width="49%" alt="The course: each chapter is a line of music"> <img src="docs/song.png" width="49%" alt="Writing out the Minuet in G at night"></p>

## Install

**Windows** (10 or 11): download
[Clefling-windows-setup.exe](https://github.com/DanSaren/clefling/releases/latest/download/Clefling-windows-setup.exe)
and open it. It installs for your user, without administrator rights. The installer is not signed, so Windows may show
a blue "protected your PC" box: choose _More info_, then _Run anyway_.

**Linux** (any distribution, x86_64):

```sh
curl -fsSL https://raw.githubusercontent.com/DanSaren/clefling/main/install.sh | sh
```

This puts Clefling in your home folder and your menu. Run it again to update, or `clefling --uninstall` to remove it.
Prefer a package? There are `.AppImage`, `.deb` and `.rpm` files on the
[releases page](https://github.com/DanSaren/clefling/releases/latest).

**Anything else**: open the [web version](https://dansaren.github.io/clefling/). After the first visit it works offline,
and your browser can install it as an app.

## Put it on your website

Two lines, on any page:

```html
<script src="https://dansaren.github.io/clefling/embed.js" async></script>
<clef-ling></clef-ling>
```

The app runs in its own frame, so it cannot disturb your page, and grows with its content. Options:

```html
<!-- Open a lesson, or any other page: the part after # in the address -->
<clef-ling start="lesson/bass-spaces" theme="dark"></clef-ling>

<!-- Keep a fixed height instead of growing -->
<clef-ling fixed style="height: 700px"></clef-ling>

<script>
  document.addEventListener('clefling-complete', (event) => {
    console.log(event.detail); // { lesson: 'bass-spaces', title, accuracy: 0.96, stars: 3 }
  });
</script>
```

A plain `<iframe src="https://dansaren.github.io/clefling/?theme=light">` works as well.

**Hosting it yourself?** Clefling is a static site: no server, no database, no tracking. Pick what suits you:

- Unpack [clefling-web.zip](https://github.com/DanSaren/clefling/releases/latest/download/clefling-web.zip) into any
  folder of your site, and point `embed.js` there.
- Or take [clefling.html](https://github.com/DanSaren/clefling/releases/latest/download/clefling.html), the whole app in
  one file. It even runs from a USB stick.
- Or fork this repository and switch on GitHub Pages (source: GitHub Actions). Every push publishes your own copy.

**Do I need Docker?** No. A container would only wrap a web server around files that any web server can already
deliver. If your site runs on containers anyway, there is one:

```sh
docker build -t clefling https://github.com/DanSaren/clefling.git
docker run -d -p 8080:8080 clefling
```

## Light by design

- About 75 kB of JavaScript (compressed), no frameworks and no runtime dependencies.
- The music is engraved by Clefling itself as a few SVG shapes, so there is no music font to load.
- The piano is calculated, not sampled: a few milliseconds per tone, then kept.
- Following your pointer redraws one ghost note, not the page. At rest, nothing runs.
- The desktop app uses the web view your system already has instead of bringing a browser along.

## Develop

You need [Node.js](https://nodejs.org) 22.18 or newer.

```sh
git clone https://github.com/DanSaren/clefling.git
cd clefling
npm install
npm run dev        # http://localhost:5173, reloads as you type
npm run check      # lint, types and tests
npm run build && npm run e2e   # plays every lesson in a real browser
```

The desktop app also needs [Rust and Tauri's system packages](https://v2.tauri.app/start/prerequisites/):
`npm run desktop` to try it, `npm run desktop:build` to package it.

[CONTRIBUTING.md](CONTRIBUTING.md) shows how the code is laid out, and how to add a lesson, a song, a sign or a new
kind of exercise. Most of them are a few lines of data.

## Licence

[MIT](LICENSE). The shapes of the musical signs come from [Bravura](https://github.com/steinbergmedia/bravura), and the
text is set in [Grenze Gotisch](https://github.com/Omnibus-Type/Grenze-Gotisch) and
[Alegreya Sans](https://github.com/huertatipografica/Alegreya-Sans), all under the
[SIL Open Font License](licenses). The melodies are in the public domain.
