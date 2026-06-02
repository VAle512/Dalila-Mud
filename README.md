# Dalila Mud

This repository contains the server sources (Node front-end + CircleMUD C engine), the Dalila world files, and a few development tools.

## Quick start (Docker)

Docker is the only requirement on the host — no toolchain, no `make`, no manual configuration.

```bash
git clone <repo> && cd Dalila-Mud
docker compose up --build
# open http://localhost:4000
```

### Environment variables (`web` service)

| Var        | Default     | Description                                   |
|------------|-------------|-----------------------------------------------|
| `PORT`     | `4000`      | HTTP port of the front-end                    |
| `MUD_HOST` | `circlemud` | Hostname of the CircleMUD process             |
| `MUD_PORT` | `6888`      | Internal telnet port of the CircleMUD process |

Only port `4000` is published. The MUD's telnet port (`6888`) stays internal to the compose network.

## Architecture

Two services on the same compose network:

* **`web`** — Node 18 / Express / Socket.io. Serves the terminal page and acts as a telnet ↔ websocket bridge. Strips telnet IAC negotiation and forwards ANSI-coded output to the browser, which renders it with `ansi_up` client-side.
* **`circlemud`** — Multi-stage Debian build of the C engine in `DalilaMudCircle/`. Listens on port `6888` only on the internal network. The named volume `mud-data` mounts `/app/lib` to persist player files and world state across restarts.

## Current project status

Both services are **working**. Opening http://localhost:4000 takes you to the Dalila title screen and lets you create a new character.

Booting the C engine end-to-end required patching several format drifts between the data files in `lib/` (written against a newer engine version that was never published) and the source in `DalilaMudCircle/src/` (an older CircleMUD base). Summary of changes:

**C source patches** (`DalilaMudCircle/src/`):
* `db.c` zone loader: accepts the optional extra long-name `~` line and handles both the 4-field (vanilla) and 5-field (Dalila) numeric format.
* `db.c` room loader: new `case 'F':` that skips Dalila's extended bitvector section (10 ints). Used by 92 of 166 `.wld` files.
* `db.c` `check_start_rooms`: fixed an off-by-one that did an OOB write to `r_mortal_start_room[NUM_STARTROOMS+1]`.
* `db.c` `random_mobiles`: early-return when wilderness anchor rooms are missing (avoids a segfault from `real_room(-1)`).
* `db.c` `old_player_restore`: NULL-check `fopen` before `fread` (the file does not exist on a fresh boot).
* `config.c`: `use_wilderness = NO` — the `wild_table` and most `.map` files referenced by the index are missing.

**Stub data files created** (under `DalilaMudCircle/lib/`):
* `misc/pray`, `misc/messages`, `misc/socials`: empty files / single `$` terminator. The loaders require the file to exist but accept empty content.
* `corpse/index`: `$` stub.
* `etc/old_players`: empty file. Without it the engine refuses all new logins.

**Index files pruned** (entries referencing missing files):
* `lib/world/wld/index`: removed `43.wld`, `411-414.wld`.
* `lib/world/mob/index`: removed `230.mob`.
* `lib/world/wild/index.{map,wld}`: kept only zone `20900` (the only one actually on disk).

**Non-fatal warnings** still in the boot log:
* `Non riesco ad aprire il file degli eserciti` — the "eserciti" subsystem is not initialised.
* `Non riesco a calcolare l'inizio o la fine della wilderness` — repeated, comes from `use_wilderness=NO`.
* `SYSERR: error in zone file: Invalid vnum, cmd disabled` on various zones — zone reset commands (`M`/`O`) pointing at non-existent vnums; the MUD disables them and carries on.
* Several `loading in game with no equipment` lines — equipment files for some NPCs are missing.

None of these block basic gameplay. Resolving them would require reconstructing missing game data.

## Directory layout

* `dalilamud.js` — Node entrypoint, telnet bridge
* `views/`, `public/js/nothing.js` — terminal front-end
* `DalilaMudCircle/src/` — MUD C source
* `DalilaMudCircle/lib/world/` — rooms, mobs, shops, zones
* `cnf/` — files used by the old `configure` script (not used under Docker)
* `bin/` — output of the C build
* `export/` — PHP/Node tools to export world files (not runtime)
* `doc/` — historical documentation

### Happy Mudding ^^
