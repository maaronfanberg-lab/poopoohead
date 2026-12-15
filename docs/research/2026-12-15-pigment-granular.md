# Pigment: granular canvas instrument
Modeled on Beetlecrab Tempera. Sources read 2026-12-15: docs.beetlecrab.audio/tempera (emitters, tracks, modulators, effects, overlay keyboard, getting started), firmware notes to 2.3, Sound On Sound and Gearnews reviews, Truax on granular synthesis, Infinite Jukebox notes.

Documented: 8 tracks x 8 cells, 4 emitters, up to 64 placed, 16 voices, 10 modulators per voice, ~10.9 s per track, chorus/delay/reverb/patina, parameter names.
Chosen here (the manual gives no numbers): all ranges and curves, grain loudness = 1/sqrt(density) and 1/sqrt(1-0.625*taper), grain length measured in source cells.
Takes: half-beat slices compared by pitch class, loudness and brightness; adherence 1 is bit-identical to the source.
Not built: live-input grains, macros, MIDI, cell nudging, step LFO, audio follower, BPM-matched tracks, mid-side pan.
Tests: src/test.js, test2.js, test3.js (level, sweep), test_ui.py.
