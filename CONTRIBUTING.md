# Working on Clefling

## The layers

Each layer only knows the ones above it. Everything up to `exercises` is plain logic without a browser, which is why
the tests can check all of it in seconds.

```
src/
  core/        tiny helpers: DOM, seeded random numbers, a watchable store
  theory/      pitches, clefs, keys, intervals, chords, note values, meters
  engraving/   a score as data -> SVG markup (stems, beams, accidentals, spacing)
  audio/       piano and effects, and playing a score on the audio clock
  exercises/   makes questions and judges answers
  curriculum/  the course, the songs and the signs, all as data
  progress/    rules for stars, streaks and mastery, and saving them
  ui/          components, one view per exercise, one file per screen
  platform/    desktop app, embedding, offline support
src-tauri/     the desktop window (Tauri)
e2e/           a robot that plays every lesson in a real browser
tools/         release, README pictures, font and glyph extraction
```

## Adding things

**A song**: one entry in `src/curriculum/songs.ts`. Music is written like this, one string per phrase:

```
'D5:q G4:e A4 B4 C5 | D5:q G4 G4'
```

A pitch, then `:` and a value (`w h q e s`, with `.` for a dot) that stays until the next one. `r` is a rest, `~` a tie,
`C4+E4+G4` a chord, `|` a barline, and marks go in brackets: `G4:q(staccato)`. Only melodies in the public domain,
please. A test makes sure every bar adds up.

**A lesson**: a call to `lesson(...)` in one of the `src/curriculum/chapters-*.ts` files. It has a few cards to
explain the idea, then rounds of exercises. Questions get longer from the first round to the last by themselves. The
tests generate each round forty times and check that every question can be solved.

**A sign**: one entry in `src/curriculum/glossary.ts`. It shows up on the Signs page and in every quiz that asks for its
category. If the drawing is missing, add its name to `tools/build-assets.py` and run that.

**A kind of exercise**:

1. `src/exercises/yours.ts`: a config type, `makeYours(config, context)` and a judging function. No DOM here.
2. Add it to `ExerciseConfigs` in `src/curriculum/types.ts` and to `src/exercises/index.ts`.
3. `src/ui/exercises/yours-view.ts`: show it, and report back through the `host`. Give it a `hint`, which the robot
   uses too.
4. Add it to `VIEWS` in `src/ui/exercises/index.ts`. The compiler tells you what is still missing.

## Before a pull request

```sh
npm run check
npm run build && npm run e2e
```

`npm run e2e -- treble keyboard` runs only some parts. Set `BROWSER_PATH` to choose the browser.

## Releasing

Write a section in `CHANGELOG.md`, then run `tools/release.sh 1.2.0`. GitHub Actions builds the Windows and Linux
packages, starts each of them once, and publishes the release. To try the packages without publishing, start the
_release_ workflow by hand.
