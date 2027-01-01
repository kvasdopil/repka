# ADR - Index

Status: Active (2026-12-30)

Decisions that should not have to be made twice.

Related documents:

- [Artifact types](../mbb/artifacts.md): What belongs in an ADR and what in a spec or a plan. Read this before creating one.
- [Authoring workflows](../mbb/workflows.md): Steps for recording a decision. Read this when adding the next one.

Decisions:

- [0001 Our own renderer on three.js, no game engine](0001-own-renderer-on-three.md): Plain three.js with our own shaders; the version is pinned. Read this before adding an engine or a framework, or upgrading three.
- [0002 The built game runs straight from disk](0002-runs-straight-from-disk.md): Plain scripts and data URIs, no fetch and no modules. Read this before adding an asset or a loader.
- [0003 Bodies are sculpted by code, and the packed result is committed](0003-bodies-are-sculpted-by-code.md): Python fields in Blender; `models/` in git, raw sculpts not. Read this before changing a body.
- [0004 Pictures are generated from prompts kept in the repository](0004-pictures-from-prompts.md): One style preamble, sources committed. Read this before adding a picture.
- [0005 The middle of a scene is replayed, not stored](0005-checkpoints-by-replay.md): After a reload a scene is fast-forwarded to the last finished set, so scenes must be repeatable. Read this before adding chance or time to a scene.
- [0006 Nobody loses, and slipping makes it easier](0006-nobody-loses.md): Help starts with the first slip; doing nothing never wins. Read this before changing difficulty.
- [0007 A heavy run that obeys](0007-a-heavy-run-that-obeys.md): Weight is shown, not felt in the controls. Read this before adding momentum.
- [0008 GitHub Pages is fed by Actions, not by a branch](0008-pages-from-actions.md): Built files are never committed; the repository is public. Read this before changing the deploy.
- [0009 All sound is synthesised](0009-synthesised-sound.md): Deprecated. See 0012 for how recordings now join the mix.
- [0010 Russian lines are the keys of the other languages](0010-russian-lines-are-the-keys.md): Lines stay in the scenes; a dictionary and a check do the rest. Read this before adding a line or a language.
- [0011 The hero carries his light and his weight with him](0011-the-hero-carries-his-light.md): A key and a rim in his material, springs on top of poses. Read this before adding a lamp or an animation.
- [0012 Recorded audio in Web Audio](0012-recorded-audio.md) covers the score, the song of the disco and effects. Read this before adding a clip.
- [0013 The posing and the swagger are recorded, the steps are not](0013-poses-from-a-recording.md): Two motion capture clips, turned into our poses ahead of time. Read this before adding a recorded movement.
- [0014 Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok are generated, then finished by code](0014-a-generated-hero.md): Tripo meshes, `tools/hero.sh`, pictures, what is stiff and what hangs. Read this before changing one of these bodies.
- [0015 three's WebGPU renderer, its effects, our materials](0015-the-webgpu-renderer.md): WebGPU with WebGL 2 behind it, shaders in TSL, and what keeps the start fast. Read this before touching a shader, an effect or the warm-up.
- [0016 Visits are counted by GoatCounter, without its script](0016-goatcounter-by-hand.md): A free service, no cookies, a small script of ours, errors included. Read this before adding a counter or changing the service.
- [0017 A lost graphics card is a reload, and phones and weak computers are drawn lighter](0017-a-lost-card-is-a-reload.md): What a phone and a slow machine give up, what happens when the picture goes black, and what was measured. Read this before adding grass, fur or an effect, or moving phones back to WebGPU.
- [0018 The page comes in many small files, and the game does not wait for the last one](0018-many-small-files.md): One script for each thing, shaders during the download, sound after the start; what was measured. Read this before adding a large file or changing the order of the start.
