# whittle-models

The shared models for [Whittle](https://github.com/filipecabaco/whittle), a harness for local AI on your Mac. `whittle search` lists them, `whittle add NAME` adds one, and `whittle setup` offers the starter set from them. Whittle ships no models of its own: every one is here, or listed here from its author's own repository.

The list Whittle reads is https://filipecabaco.github.io/whittle-models/index.json, and the page beside it, https://filipecabaco.github.io/whittle-models/, shows every model. CI builds both on every push to main.

## Models and labs are untrusted, and pinned

Anyone can propose a model, so being listed here isn't being trusted.

- **Pinned.** The index names, for each model, a commit and the SHA-256 of its `model.json` and of every other file in its folder. Whittle downloads those files at that commit, and adds nothing that's changed since. A model here is pinned to the commit that last changed its folder.
- **Checked twice.** CI checks every model with the latest Whittle, as `whittle add` would, and a bit more. Whittle checks it again when it's added, wherever it came from.
- **Asked first.** `whittle add` shows every command a model could run, what its lab runs, and what that installs, and asks. A lab is someone else's code: it runs in a sandbox, with no network, nothing of yours to read and only a folder of its own to write, and it's only ever agreed to by someone at a terminal, never a script or an agent.

The checks, and the rules for labs, live in Whittle (`whittle models check`, `whittle verify`, `whittle add`), not here, so they're the same everywhere.

## The layout

    models/NAME/
      model.json   what it's for, its instructions or commands, its harness and its route (required)
      lab/         the program that tries each answer, for a model that writes code
      skills/      its own skills, each a folder with a SKILL.md
      tests.json   its tests: a request, and what tries the answer
      README.md    anything else to say about it
    listed.json    models kept in other repositories, listed by `whittle publish`
    site/          the page, built by CI with `elixir site/build.exs`

Each model is a folder in `models/`, named as the model is. That's the layout `whittle add someone/their-models` reads from any GitHub repository, and that `whittle publish` writes, so this repository is added from the same way as anyone's. It keeps the repository's own files (this README, `listed.json`, `site/`, CI) apart from the models, and it's where the models were in Whittle's own repository, so their history came with them.

How to write a model is in Whittle: `whittle guide`, `whittle make --brief "WHAT IT'S FOR"`, and [the whittle-model skill](https://github.com/filipecabaco/whittle/tree/main/priv/skills/whittle-model).

## The format

A model and the index each have a format, a number, which is 1 for now.

- In `model.json`, `"format"` is left out while it's 1. A model that needs something only a newer Whittle understands says `"format": 2`, and its listing says so too.
- At the top of `index.json` and `listed.json`, `"format": 1`. It changes only when an older Whittle would read the list wrongly. Something a Whittle can do without, such as an `"adapter"` shared with a model, which a listing can carry already, doesn't change it.

A Whittle refuses a model or an index in a newer format than it reads, says so, and says how to update. Whittle 0.1.4x and before don't know about formats: they read the list from Whittle's own repository, `docs/index.json`, which is kept as it was when the models moved here, so they still add the models they knew.

## Proposing a model

1. Write it, and check it with Whittle: `whittle verify models/NAME/`, then `whittle models check .` for all of them, as CI does. `whittle add models/NAME/` and `whittle test NAME` score it with the small models on your Mac.
2. Open a pull request that adds `models/NAME/`. CI checks it with the latest Whittle, runs its tests.json where no model is needed (the rules for the clock, reminders and curl), and builds the index it would be in. Tests that need a model are skipped, and CI says so.
3. Once it's merged, CI pins it at that commit and publishes the index.

Or keep it in your own repository: `whittle publish NAME` puts it in your public `whittle-models` repository, with `gh`, asking before each step, and opens a pull request here that lists it in `listed.json`, pinned to your commit. CI downloads it and checks it too.

A model that names a connector, a lab, or a key needs a closer look in review: read what it runs before merging.

## CI

`.github/workflows/ci.yml`, on macOS on Apple silicon, as that's all Whittle runs on:

- **check**, on every push and pull request, and weekly: installs the latest Whittle release, runs `whittle models check` and `whittle models pin --online`, and builds the page. A Whittle release from before `whittle models` existed has Whittle built from the source of its main instead. Run it by hand with a `whittle_ref` to check with any branch or commit of Whittle.
- **deploy**, on main: puts the index and the page on GitHub Pages.

The history of `models/` came from Whittle's repository, where the models were in `priv/models/` and then `models/`.
