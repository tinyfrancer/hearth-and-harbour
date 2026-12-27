# Prints

What draws the game. None of it ships: it writes `public/ink`, and that is what the page loads.
`docs/style-guide.md` says what the look is.

```bash
prints/print.sh                                  # everything, slowly
cd prints && python3 inkfolk.py smith dock_rat   # these again, into prints/out/
```

Each picture is a shape worked out by a C++ program (distance shapes, seen by a camera that writes
what it sees to a buffer) and inked by a Python one: outlines, strokes and flat tones, by day and by
lamplight.

| File                                              | What it draws                                                     |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| `lib.h`, `eng.h`, `shoot.h`, `mats.h`             | Shapes, the camera and what things are made of                    |
| `fig.h`, `poses.h`, `acts.h`, `people.h`          | A figure, how it stands, and the hero at each kind of work        |
| `beasts.h`, `beasts2.h`                           | What lives in the caves                                           |
| `hero.cpp`, `inkhero.py`, `suits.py`, `shade.py`  | The hero: every look and thing worn printed alone, with its depth |
| `folk.cpp`, `inkfolk.py`                          | Townsfolk, foes and every face                                    |
| `items.cpp`, `inkitems.py`                        | The menus' icons, on one sheet                                    |
| `work.cpp`, `inkwork.py`                          | What each kind of work is done on                                 |
| `pieces.cpp`, `ground.cpp` and `ink*.py` for both | The town, from `plans/town.json`                                  |
| `house.cpp`, `inkhouse.py`                        | The house and all that is built in it                             |
| `cave.cpp`, `props.cpp`, `doors.cpp`              | The dungeons' rooms, from `plans/kinds.json`                      |
| `inktrips.py`                                     | A strip of each room, for the picture of a trip                   |
| `title.cpp`, `titlecomp.py`                       | The title screen                                                  |
| `inkchart.py`                                     | The harbour chart                                                 |
| `ramps.py`, `inkfig.py`, `inkland.py`             | Colours, and the pen                                              |

`plans/` holds layouts written out from the game's tables when the prints were made. The rooms' are
from when dungeons were played by hand (commit 073b672 was the last of that).
