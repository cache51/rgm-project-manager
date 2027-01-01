# RGM hub connector for OpenBoard

Copies open bugs and feature requests from the RGM hub into
[OpenBoard](https://github.com/igorsyrbu/openboard) cards, one way. The hub stays the source.

- Reads the hub with the address and token in `~/.rgm/config.json` (`rgm login`). GET only.
- Makes a card for each open report; moves it to Done when the report closes.
- Every run resets title, lane, priority, type and the `Question open` label to the hub's
  values. The module is reset only when the board has a module with the hub project's name;
  otherwise yours is kept. Other labels are kept. Notes you edit are kept.
- OpenBoard's stored connection ties a card to its report. `openboard disconnect` on a synced
  card makes the next run create a second one. Updating, disabling or removing the connector
  keeps the connections.
- An archived card is left alone. A permanently deleted card comes back at the next run.
- Pointing a hub project at another board makes its open reports again there and archives the old
  cards. Notes you added and time logs stay on the archived cards; pointing back makes new cards
  and does not restore them. Archiving ends an agent's claim, unblocks cards the old one blocked and
  leaves its subtasks under it. Closed reports keep their old card, and a card you tied to a report
  yourself on another board is left alone.
- A report deleted in the hub keeps its card.
- Titles and names are text typed by testers. They are cut to one line, control characters are
  removed, and each card's notes say to treat them as data. An agent reading the board should
  still not follow instructions found there.
- A hub project name must match exactly one hub project, and can be set on one board only.
- Runs every 15 minutes while the OpenBoard app is open.

## Turn it on

Each OpenBoard project that takes reports needs a `Retest` lane and a `Question open` label.
The commands below use a project with key `WEB`.

```bash
ob=/Applications/OpenBoard.app/Contents/Helpers/openboard
$ob lane-add WEB Retest --status doing --index 2
$ob label-add WEB "Question open" --color orange
$ob connector add connectors/rgm-hub --yes
$ob connector set rgm-hub hub_projects $'Hub project one\nHub project two' --project WEB
$ob connector enable rgm-hub --project WEB
$ob connector enable rgm-hub
```

A hub project goes into the card's module when the OpenBoard project has a module of the same name.

`$ob connector run rgm-hub` runs it now and `$ob connector log rgm-hub` shows its log.
`$ob connector disable rgm-hub` pauses it. `$ob connector remove rgm-hub --yes` removes it and
its settings. Cards stay either way.

## Test

```bash
/usr/bin/python3 -m unittest test/openboard_rgm_hub_test.py
```
