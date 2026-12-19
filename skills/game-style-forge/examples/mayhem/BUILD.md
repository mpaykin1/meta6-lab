# Mayhem City — Volume candidate

Open `MayhemCity.html` directly. It is the complete standalone Mayhem City
game, based on V30 Focus Resume, plus the dedicated vehicle/actor visual pass.
It is **not** a Playgama release, whole-game art acceptance, or certification
that Documents opens it on a physical iPhone.

- Source baseline SHA-256: `a87dfa6fe3a40c728596f4611e26904eae14ce94954f9ba5cb0f1d9093468bca`.
- Candidate SHA-256: `fb253341b49e639d6380157971478e8d07206bef9d628f4d05661bcb4e84f84a`.
- Author-provided video is not redistributed or embedded.
- Reproduce from the exact user-owned baseline: first run
  `python3 source/apply_people.py BASELINE.html PEOPLE.html`; then run
  `python3 source/apply_cars.py PEOPLE.html MayhemCity.html`.
  The scripts reject unexpected source anchors and do not overwrite their input.
- Read [the plan](../../references/mayhem-volume-plan.md) and
  [the acceptance rubric](../../references/vehicle-actor-volume-rubric.json)
  before labeling an art match. One night pursuit does not cover the whole game.
