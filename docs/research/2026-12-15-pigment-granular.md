# Pigment: granular canvas instrument
Modeled on Beetlecrab Tempera. Sources read 2026-12-15: docs.beetlecrab.audio/tempera (emitters, tracks, modulators, effects, overlay keyboard, getting started), firmware notes to 2.3, Sound On Sound and Gearnews reviews, Truax on granular synthesis, Infinite Jukebox notes.

Documented: 8 tracks x 8 cells, 4 emitters, up to 64 placed, 16 voices, 10 modulators per voice, ~10.9 s per track, chorus/delay/reverb/patina, parameter names.
Chosen here (the manual gives no numbers): all ranges and curves, grain loudness = 1/sqrt(density) and 1/sqrt(1-0.625*taper), grain length measured in source cells.
Takes: half-beat slices compared by pitch class, loudness and brightness; adherence 1 is bit-identical to the source.
Not built: live-input grains, macros, MIDI, cell nudging, step LFO, audio follower, BPM-matched tracks, mid-side pan.
Tests: src/test.js, test2.js, test3.js (level, sweep), test_ui.py.

## Curve lanes (Motion > Curves)
After Stride Engine (stridehub.io, Dubspot first look, AltWire review, product screenshot). Documented: Chaos, Neuro, Reflector, Sample & Hold, Prism, Bloom, Mutate, Shuffle, lane lock, 2-32 bars, Smooth/Depth/Floor/Ceiling.
Chosen here: Chaos is a real Lorenz orbit cut at a near return so it loops; Drift appears only in the screenshot, so its settling behavior is a guess.
src/test4.js: with no lanes the engine output is bit-identical to the previous version.
