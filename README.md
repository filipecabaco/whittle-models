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
    adapters/      the pins of adapters shared with models: NAME.json for a model's reader,
                   orchestrator.json for the orchestrator (the weights are release assets)
    large/         recipes for large models: NAME.json, installed with `whittle large add NAME`
    evals/         eval suites: NAME.json, added with `whittle eval add NAME` (none are shared yet)
    site/          the page, built by CI with `elixir site/build.exs`

Each model is a folder in `models/`, named as the model is. That's the layout `whittle add someone/their-models` reads from any GitHub repository, and that `whittle publish` writes, so this repository is added from the same way as anyone's. It keeps the repository's own files (this README, `listed.json`, `site/`, CI) apart from the models, and it's where the models were in Whittle's own repository, so their history came with them.

How to write a model is in Whittle: `whittle guide`, `whittle make --brief "WHAT IT'S FOR"`, and [the whittle-model skill](https://github.com/filipecabaco/whittle/tree/main/priv/skills/whittle-model).

## The format

A model and the index each have a format, a number, which is 1 for now.

- In `model.json`, `"format"` is left out while it's 1. A model that needs something only a newer Whittle understands says `"format": 2`, and its listing says so too.
- At the top of `index.json` and `listed.json`, `"format": 1`. It changes only when an older Whittle would read the list wrongly. Something a Whittle can do without, such as an `"adapter"` shared with a model, or the `"orchestrator"` at the top, doesn't change it: a Whittle that doesn't know them reads the list as it always did.

A Whittle refuses a model or an index in a newer format than it reads, says so, and says how to update. Whittle 0.1.4x and before don't know about formats: they read the list from Whittle's own repository, `docs/index.json`, which is kept as it was when the models moved here, so they still add the models they knew.

## Devices

A model says which devices it runs on, in its `model.json`, as `"devices"`: `["mac"]`, `["iphone"]` or `["mac", "iphone"]`. One that doesn't say is for a Mac, as every model was before Whittle ran on a phone.

- **Each device has its own list.** CI writes `index.json` with the Mac's models, as it always did, and `iphone.json` beside it with the iPhone's: https://filipecabaco.github.io/whittle-models/iphone.json. A Mac never sees a model that's only for an iPhone, whatever version of Whittle it has.
- **A model for an iPhone only says `"format": 2`.** A Whittle from before devices refuses it as too new, so it can't be added to a Mac by its address either. A newer Whittle refuses a model for another device, and says which it's for.
- **What a phone can read is Whittle's.** An iPhone runs no programs, so a model for one reads what Whittle reads there, such as its battery, steps, calendar, sleep, photos, lights at home or whether a Focus is on. `whittle guide` lists every one. It gives how many events, reminders or photos there are, never what's in them. The app it runs in reads the phone, and only what the person has allowed.

The models only for an iPhone are `iphone`, and `iphone-activity`, `-day`, `-focus`, `-health`, `-home`, `-media`, `-motion`, `-people` and `-photos`. Their tests are what people asked a phone, and the same asked another way. CI scores them by their examples alone; `whittle test NAME` scores them with a small model picking.

## Proposing a model

1. Write it, and check it with Whittle: `whittle verify models/NAME/`, then `whittle models check .` for all of them, as CI does. `whittle add models/NAME/` and `whittle test NAME` score it with the small models on your Mac.
2. Open a pull request that adds `models/NAME/`. CI checks it with the latest Whittle, runs its tests.json where no model is needed (the rules for the clock, reminders, curl and maths), and builds the index it would be in. Tests that need a model are skipped, and CI says so.
3. Once it's merged, CI pins it at that commit and publishes the index.

Or keep it in your own repository: `whittle publish NAME` puts it in your public `whittle-models` repository, with `gh`, asking before each step, and opens a pull request here that lists it in `listed.json`, pinned to your commit. CI downloads it and checks it too.

A model that names a connector, a lab, or a key needs a closer look in review: read what it runs before merging.

## Shared adapters

A tiny model's reader (`timezone`, `schedule` and `curl` have one) is taught to read requests into a little JSON, nothing about the Mac it was taught on, so it's taught once and shared: `whittle add`, `whittle setup` and `whittle update` download it with its model, and its reader works from the first request. The orchestrator's adapter, for the medium model, is shared the same way, for the starter set's specialists.

An adapter is weights only, `adapters.safetensors`, and the `adapter_config.json` that says how they're laid on their base: nothing in it is ever run. It's too big for Git, so it's a GitHub release asset of this repository, one release per adapter, tagged `adapter-NAME-SHA8` (the first 8 of its weights' SHA-256). What's committed is its pin, `adapters/NAME.json`:

    {"base": "mlx-community/Qwen3.5-0.8B-bf16",
     "fits": "af7e2c5f864ac83e",
     "files": {"adapter_config.json":  {"url": "https://github.com/filipecabaco/whittle-models/releases/download/adapter-timezone-11fae2f3/adapter_config.json", "sha256": "...", "size": 261},
               "adapters.safetensors": {"url": ".../adapters.safetensors", "sha256": "...", "size": 7230449}},
     "score": {"tests": 27, "rules": {"right": 17}, "before": {...}, "after": {"right": 22, "through": 0}},
     "trained": "2026-12-12"}

- **`base`** is the exact model it's for, the tiny or the medium one; no other is taken.
- **`fits`** is what it was taught for: the model's reader key, from its base, reading instructions and examples, so a model whose `reads` changes doesn't take it; or, for the orchestrator, the fingerprint of the starter set's specialists, with `"specialists"` naming them.
- **`score`** is the gate it passed where it was taught: on the model's `tests.json`, at least as many right as the rules alone and nothing wrong let through; for the orchestrator, as many routed right as the decider and more compound requests.

CI checks each pin (its fields, a base Whittle shares adapters for, a GitHub release address and SHA-256 for each file, a score that passed), downloads each file from its release and checks its size and SHA-256, and puts the pin in the index: under the model's `"adapter"`, and the orchestrator's at the top, as `"orchestrator"`. One that no longer fits, as its model's reader, or a starter specialist, changed since it was taught, is said and left out of the index until it's taught again.

Whittle checks it all again: only those two files, at most 64 MB, each its size and SHA-256, a LoRA config for its base, and weights laid out as safetensors are. It's kept apart from one taught on that Mac, and used only if its base and `fits` match. One taught there (`whittle train`, `whittle orchestrator teach`) is used instead only if it scored at least as well. Offline, a model works by its rules until `whittle update`.

To publish one, on the Mac it was taught on:

    whittle models adapter timezone --out /tmp/adapters      # or: orchestrator
    gh release create adapter-timezone-SHA8 --repo filipecabaco/whittle-models --latest=false \
      --title "..." --notes "..." /tmp/adapters/timezone/adapter_config.json /tmp/adapters/timezone/adapters.safetensors
    cp /tmp/adapters/timezone.json adapters/timezone.json    # then commit, and push

`whittle models adapter` prints the exact commands. Upload the release before pushing the pin: CI downloads every adapter pinned.

## Large models

A recipe in `large/` says how to install a large model with one command, `whittle large add NAME`: which files to download from Hugging Face, pinned to a commit with each file's size and SHA-256, how much memory it needs, and how to run it (context, drafter, sampling). It's data only. It runs on llama.cpp, or on splash if it says `"runtime": "splash"`. Whittle maps each field to that program's flags itself, and the llama.cpp and splash it runs are pinned in Whittle, never here, so a recipe can't make Whittle run anything else. Whittle checks the Mac, says what it will download and asks first, then checks every file.

`whittle models check` checks each recipe, and `whittle models pin` puts them in the Mac's `index.json` as `"large"`. A Whittle that doesn't know recipes reads the list as it always did.

Before proposing one, install it and evaluate it on your Mac with `whittle eval NAME`, and say in the pull request what it measured.

## CI

`.github/workflows/ci.yml`, on macOS on Apple silicon, as that's all Whittle runs on:

- **check**, on every push and pull request, and weekly: installs the latest Whittle release, runs `whittle models check` and `whittle models pin --online`, which downloads and checks each adapter pinned, and builds the page. A Whittle release from before `whittle models` existed, or from before it checked adapters, has Whittle built from the source of its main instead. Run it by hand with a `whittle_ref` to check with any branch or commit of Whittle.
- **deploy**, on main: puts the index and the page on GitHub Pages.

The history of `models/` came from Whittle's repository, where the models were in `priv/models/` and then `models/`.
