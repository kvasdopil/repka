# Look and feel

Status: Active (2026-12-29)

What "hellish brutality" means here.

Related documents:

- [ADR 0001](../../adr/0001-own-renderer-on-three.md): Why the picture is made by our own post chain. Read this before reaching for an engine.
- [ADR 0004](../../adr/0004-pictures-from-prompts.md): The shared style prompt. Read this before generating a picture.
- [ADR 0011](../../adr/0011-the-hero-carries-his-light.md): Why Ded is lit in his own material. Read this before adding a lamp.
- [Camera](camera.md): How shots move and how talk is filmed. Read this before framing anything.

## Bodies

- Everybody is hypertrophied past reason, animals included, and feels heavy: feet leave marks and dust, landings shake the camera, muscles lag behind.
- Everything that is not gym iron looks too small next to them: doors, benches, wells, cups.
- The turnip of the finale is the only one who makes the family look small. It is shown whole from near the ground, with the hut or somebody lying there for scale, and everything it does shakes the yard.
- Ded grows. Each finished exercise makes him slightly larger and more pumped.
- Nobody this wide can put his arms straight up. A raised upper arm goes out to the side and stops about level with the shoulder, the elbow stays near a right angle, and a free fist shows its back to the side. The bar overhead, the pull-up and the roar all keep to this (`overhead` in `src/game/poses.js`). In the double biceps and the warm-up a raised arm is given by where its two halves point and not by a place for the hand (`arm` in the same file): the shoulder rises with the hand, and with a fixed place the arm folds up and the elbow drops. The archer is the one straight arm: it points to the side, only a little above the shoulder, and the fist that draws the string stays beside the face, never in front of it.
- Wrists do not break. A free fist goes straight on from the forearm, and a hand that a pose says nothing about has no direction of its own (`hold` in `src/engine/rig.js`): with one, it turns over on the way up. A fist on a bar turns round it with the forearm, and at the top of a pull-up the elbows point down (`hang` in `src/game/poses.js`).
- In a closed fist the thumb lies across the fingers. Two fists brought together touch and never pass through each other, whatever the width of the shoulders (`mostMuscular` in the same file).
- Whoever just stands keeps the hands within reach, elbows bent: hands sent further than the arms go turn the stance into two straight sticks (`spread` in `src/characters/looks.js`).
- Faces look at the audience and not over it. Where a body carries its head too far back, it is lowered for every pose at once (`chin` in the same file). A back that was modelled hollow is bent forward the same way (`stoop`), and shoulders that were modelled at the ribs are lifted to the neck (`shrugs`).
- Whoever pulls holds on to somebody: the hands close on the belt in front and go where it goes, Zhuchka has it in her teeth, and nobody's fists are in the air (`BELT` in `src/story/chain.js`, the places in `SLOT` of `src/game/cast.js`). When the one in front leans back hard, those behind lean with him. Koshka's tail goes round whoever stands behind her.
- In the splits both legs are one level line from ankle to ankle, knees and toes up, and they stay straight while the hips tremble (`split` in the same file).
- Hair, beards and cloth made of strands swing from the bone they grow on, a little late, and do not go through the chest. Ded's own hair and beard, Babka's braids and Vnuchka's braid are part of their bodies.
- There is no separate turnip in the bed. The hump under the leaves is the top of her own head, turned away from the player, and no part of her face shows before the finale (`src/characters/nape.js`).
- The turnip has the same leaves in the bed and on her head: a thick upright bunch with toothed, puckered blades that the low sun shines through, on stalks thick enough to grip (`src/characters/leaves.js`). Ded's arms do not reach the bed, so for as long as he pulls, the young leaves have stalks as long as a rope: they run through both his fists, sag between jerks and go taut when he leans back (`src/story/stalks.js`).
- Ded has fingers. A hand closes round iron, makes a fist under strain, spreads when he brakes. Push-ups are done on the knuckles, and then on the little finger (`src/engine/hands.js`).
- Ded wears a bear, Babka her kitchen: frying pans for shoulder guards, taps on her bracers, a lid for a buckle, spoons and keys on her belt. Vnuchka is dressed for a test of strength: chainmail under a crimson cowl, a lifting belt with a plate for a buckle, a record book on it, a hex nut on the end of her braid. Zhuchka is a white bulldog in a fur mantle and a spiked collar with a kettlebell for a tag, a length of chain over the shoulder, her front legs wrapped like wrists before a heavy set. Koshka is black as soot, in short thick fur that never shines like wet skin, with a mane down her nape and a bushy tail, all shoulders and no neck, with ears like horns, a crimson loincloth and broken shackles on her wrists; nothing about her is cute. Myshka is a white mouse with the back of a gorilla and fists down to her knees, in black briefs and a crimson headband, with a wrestler's black moustache; the low sun shines red through her ears and her tail and lights the white down on her shoulders. Krot is a mountain of wet black hide with a small plush head like a thimble, a long pink snout that hangs down, round black spectacles, a belly over a crimson velvet sash, and bare pink hands with ivory claws; he sits in an oxblood armchair, holds the root with two claws and a porcelain cup with roses by its ear. Iron and wood do not bend, and nothing they wear hides a face.
- Gus wears an old red motorcycle helmet with an open face, one white star on each side and none at the back, and a dark strap under the beak. He keeps it on at the disco and in his portrait.

## Eyes and hell

- In everyday life the eyes are normal. They burn only while someone trains or strains. Koshka's and Myshka's are the exception: slits that never go out (`look.ember`), yellow in the cat, white in the mouse (`look.fire`). Krot's are never seen: under load embers glow behind the black glass.
- Vnuchka's calm eyes are drawn on her skin; the balls come out when they burn (`look.drawnEyes`).
- An exercise raises hell in levels from 0 to 5 (`Stage.hell`): fire in the eyes, lava in the veins, red sky, louder music. The last step of an exercise is the highest level, and hell goes back to 0 at the end.

## Picture

- The day goes by while the tale is told, from morning to night ([The tale](tale.md)). An hour is one set of numbers in `src/world/daytime.js`, and two neighbours melt into each other. In the evening, the hour the pictures were painted for, the light is low, golden and from behind. The morning is pink and gold with long shadows from the left, noon is blue and clear. At every hour there is a thin haze, and shadows are blue and not brown, next to crimson and ochre. The grass is green with rusty patches, as in the original clip. When the whole frame turns into one brown, there is too much haze or dust, or the shade is too warm.
- Everybody in the yard is lit like the lead of a film: a warm key from the front, a cold rim from behind, wherever the camera stands. Ded gets most of it, white skin and feathers little, Мышка and Крот none. Faces, eyes and fists read at any distance. The cuts between the muscles stay dark.
- Torches are tied to the fence. By day they are bare poles; at dusk they catch fire one after another from the hut to the kennel, and Ded's window lights up. At night they carry the yard: whoever stands in it is warm against a blue sky, and a face is as easy to read as at noon.
- At night a low, torn mist drifts over the meadow behind the fence (`src/engine/mist.js`). The hilltops look out of it, torches shine through it, and none of it comes into the yard, where it would cover faces.
- The ground is worked and lived on. The bed has furrows with clods on their crests and a ragged edge of thrown-up sods under uncut grass. Feet have trodden a way along it, to the hut, the barn and the well, and through the small arch and the big one over the hill (`TRACKS` in `src/world/terrain.js`), with stones kicked to the side and puddles that mirror the sky and the torches.
- No border between two kinds of ground is a straight fade: crumbs lie in the grass and tufts stand in the soil. The turf under the blades is as green or as dry as they are.
- Bark runs along the wood, never just up: over the top of an arch, out along every bough, down the roots. Both arches carry the lines they were sculpted on (`src/world/limbs.js`); a new crooked trunk needs its own.
- Both arches hold on to the ground with roots, in moss and among fly agarics; small flowers stand in patches in the meadow (`src/world/growth.js`).
- The burrow, the planet and, by day, the disco were lit for the evening and keep that light at any hour.
- In hell the key moves below him and turns to fire. Where the sun is dim, it dims too.
- Fur is fur and not a shiny skin: one sees locks, the way they are combed, their pointed tips against the sky, and the light lies across them in bands. That goes for Koshka, Ded's bear, Zhuchka's mantle and Myshka's white down. The muscles still read through it. Only Krot is wet and bare, with plush on his skull.
- White does not burn out in the low sun: the down on Myshka's shoulders keeps its hairs.
- What is sharp stays sharp up to its edge: a face in front of a soft background wears no halo.
- A cut finds its focus at once: some lines are one word long, and a lens that searches would miss the face.
- Shouts are huge forged letters across the screen. They never cover the control the player needs next, and go to the lower edge when the picture itself is the news.

## Interface

- Every control is forged iron, scorched oak or oxblood leather with rivets. No default browser look, no flat buttons.
- A scene that only plays, for longer than about a quarter of a minute, has a plate «Пропустить» in the lower right corner, on the black bar (`ui.skip`).
- A line never touches the medal of whoever says it: there is about a letter and a half of dark wood between them, and on a phone held upright the line starts below the medal.
- A gauge is full when what it measures is full, not earlier. The loading bar has two halves that grow side by side, what has come and what is made ready: it moves from the first seconds on and ends when the game is ready.
- The pointer is a fist or a hand that says what a click will do.
- The title shows the face of Ded and the turnip on every screen, clear of the buttons and the logo. An upright phone sees the poster from its left edge, with as many of the others behind him as fit in; above it the light goes on up to the edge of the screen. Its buttons take one line each in every language, or the logo would be pushed up over his face; a screen lower than 760 px does without the hint about walking when there is a game to go back to.
- Everything fits a phone at 390 px wide. A shot of something tall has a framing of its own there: moving back alone leaves half of the picture to the sand.

## Sound

- The yard has a slow swamp blues of its own at 71 BPM: a dirty slide guitar leads, and the plucks that may pass for a balalaika only answer it. It stays level, because it plays for minutes. The workout has a song of its own, a gym metal at the same tempo about iron, necks and one more rep, and it does not wait for the steps: two bars of the riff with drums, then the growling voice, which hardly ever stops, because an exercise is over in half a minute. The steps only make it louder. The fight and the finale use the same song, and what begins hot begins with the voice. Its opening, the guitars alone, plays while Ded talks to whoever he came for, so the exercise grows out of the conversation. It comes in with the entrance or with the thing he brought, returns after the exercise, and stops when he is sent on an errand. Крот and the turnip in the finale talk over it too. A single remark, small talk and Ded's own thoughts leave the yard's music alone. The pull is a heavy guitar riff over a hard slow beat at 73 BPM, without a voice. Neither has anything of folk in it. Raising the heat within a workout keeps the music in time.
- One of these gives way to another the way a DJ does it. The old one loses its bass until its bar is over (up to four seconds), the new one comes in with its own bass on the first beat, and both glide from the old tempo to the new for a bar. From the talk to the workout and back it takes half a bar at most, and the old part is gone in a beat. A scene that changes its mind before the bar is over leaves the old one playing. The disco and silence do not wait for a bar.
- The secret disco has a hardbass song at 145.25 BPM. It grows: two bars out of a small box without lows and highs (`Music.small`, `Music.open`), ten more without a bass, dark and with few lamps, and only then everything at once. A gopnik shouts over it, and he is Gus: his beak opens on the beat. Everybody dances to it, and the lights follow the beat.
- Both languages use the same music and effects. Dialogue and shouts are text only. There are no voices, grunts or simulated speech, except in two songs: the one of the disco stays Russian in both, and the one of the workout English.
- The music leads and the effects accompany it. A heavy hit stands about 3 dB above the workout, a fast tap about 1 dB. All effects go through one fader (`EFFECTS` in `src/audio/sound.js`), because a loud one also makes the compressor push the music down. A new effect is compared with the music of the scene it is for, and a new track with the effects.
- A short impact marks a large caption. A miss sounds like a skid. Rep counts use the movement sound alone. Fast taps leave space for the beat.
- [ADR 0012](../../adr/0012-recorded-audio.md) explains how to add a recording and keep the game playable from disk.

## Comfort

- With `prefers-reduced-motion`, shaking and flashes are weaker and the camera hardly moves (`src/engine/calm.js`). New effects go through the same switch. Style sheets cut every animation short there, so anything that ends invisible needs a rule of its own.
- A machine that is too slow gets a lighter picture step by step (`src/engine/pace.js`, [ADR 0017](../../adr/0017-a-lost-card-is-a-reload.md)): first a shadow map for every second frame, less grass and fur, then fewer pixels, then no blur and no shadows of hair. Where fewer pixels do not help, they come back. A display that shows only 30 frames changes nothing.
- No sound comes from a hidden tab, and the mix never clips.
