# V12.1 exact native release gate

SHA-256 `17ef67716ebc17fe2a1c4c65b498760fe4fa4f8bb4892f6000b3b99ab2a33757`, 3,212,222 bytes. One and only one original beige pickup with cab roof and fully open rear bed, as in the owner's references. No alternate cooked model. Runtime source comparison confirms byte-for-byte equality of original body, original guard, world muzzle/orientation and lighting code, warm audio core and clinger-silence code; see `same-source-blocks.json`. The sole changes add a common native E exit, safe original braking before opening, exterior view retention, original-seat return, held-input clear, and contextual cues.

## Both prior roles, 1366×584 owner-like viewport

- Exact original V12 regression reproduced with released T and E: gunner kept driving from 1.87 to 3.32 m/s and no walker appeared.
- Exact V12.1 prior **Driver**, and separately prior **Gunner**, opened the original door on one real E without a state fixture, rendered the original truck, guard and walking driver, and did not require T afterwards. Gunner's request at 1.87 m/s waited in the seated state; real speed reached 0.316 m/s before entering the same manual walking state with bot=false. Moving/paused driver E still does not open the door.
- In both cases native W and ArrowLeft moved the driver independently. Held ArrowUp and deliberate mouse click operated concurrently, genuine crawler hit and trace from the physical gun barrel in both. Driver route walker travel during this test 0.92 m, rounds 60→58; gunner route 0.66 m, rounds 60→59. Only the original close crawler initial position was seeded after valid exits/movement; no automated hit, patched collision or exit fixture. Releasing LMB stops fire. Returning through the real door restores the prior seat with no rewards or extra ammo.
- Independent cabin V → seated gunner role button → one E proves valid departure restores top-down; deliberately pressing V outside leaves it top-down. Manual seated V remains a separate view choice, not a vehicle change.

## Actual visible weapon, not a moving crosshair

Two trusted mouse movements off UI at (330,346) and (1000,192) rotated the visible original weapon mesh by 128.7° in world space. Its actual muzzle displaced 1.804 m with the rear gunner still at the same position. Both same-frame submissions include actual original truck, visible guard body, separate walking driver, and weapon primitives. No rounds spent from moving the mouse. Native unretouched screenshots at both angles visually show the contrasting dark barrel and gunner against the original light beige bed, plus the separate driver. No material/exposure changes were needed.

All exact V12.1 routes finished with zero HTTP requests or JS errors. This is real Chromium/WebGL2 with software GPU and desktop input, not a hardware iPhone or complete campaign claim.
