# Into the Picture: how to build a world

A game for children of about 5 to 8, in the browser, three.js r188, plain ES modules, no build step, no downloaded assets.
The child solves a 40-piece jigsaw. The jigsaw picture IS the live 3D world seen from the first camera key of `flight`.
When solved, the picture comes alive and the camera flies through that world for about 30 s, then into an exit; a
puffy wipe covers the screen and the next world begins. The child can tap things during the flight and they react.

Journey 1: meadow -> forest -> reef -> peaks -> sky (finale). Journey 2: town -> race -> jungle (finale).
The finished worlds in `src/worlds/` set the quality bar: study `meadow` and `sky` (code and `shots/*/strip.png`) before you start.

**Several pictures per world.** On later visits the camera stops at another moment of the flight and THAT view becomes the
puzzle. So besides t=0, plan three or four more moments (spread out, the last at least 8 s before the end) that are complete
pictures by themselves: a clear hero in the frame, no dull 8 x 5 cells, nothing important cut off, and still fine if the
camera rests there for a second. List them in your report as `stops: [0, ...]` seconds.

**Original designs only.** The game is on a public website: no characters, logos, names, costumes or signature props from any
existing brand, show or game. Invent your own.

## Files
- You own ONLY `src/worlds/<id>.js` (you may split into `src/worlds/<id>/*.js`). Others are working in the same folder
  right now: do not edit any other file, do not run git, do not install packages. If the kit has a bug, work around it
  in your files and mention it in your report.
- `src/kit.js` : the modelling kit. READ IT ALL FIRST. `src/worlds/_demo.js` : a tiny complete example of the contract.
- `src/engine/stage.js` : how `env` becomes sky, fog, sun, shadows, post. `src/engine/path.js`: the camera rail.

## Contract (default export)
`id, name, theme:{felt,accent}` (felt = table colour behind the puzzle, must contrast with the picture; accent = UI colour)
`wipe:[light,dark]` colours of the puffs that cover the screen when LEAVING this world, `fov` (vertical, ~50)
`env` sky/fog/sun/hemi/shadow/bloom/exposure (see createWorld)
`arrive:{duration,keys}` 4-6 s glide that ends EXACTLY on the first flight key (same p and look)
`flight:{duration,keys,easeOut?,bank?}` keys `{p,look,speed?}`; about 8-14 keys, 28-34 s
`async build(ctx)` -> `{tappables:[{object,radius,offset?,maxDist?,onTap}], update(t,dt,camera), dispose?}`
ctx: `scene, sun, hemi, fog, sky` (sky dome uniforms top/mid/hor/bot/sunC/sunD/k: animate them for mood changes),
`renderer`, `sfx(name)`, `await ctx.tick()` (call between build steps so no block exceeds ~40 ms; the next world is built
while the child is dragging puzzle pieces).
Sounds: pop boing chirp moo baa oink quack woof meow squeak ribbit bell sparkle splash bubble whoosh honk giggle twinkle
growl drum snore whale crystal toot hoot neigh cluck purr slide cheer vroom beep skid crate roar rattle
Tie story beats to the camera's position on the path, not to `t` (the camera may pause for minutes, and its speed can be 0.5x to 4x); `meadow.js` shows how.
Animate from `t` only (deterministic, no Math.random; use rng(seed)), and never allocate per frame.

## Look at your work: this is the job
`node tools/shot.mjs <id> puzzle|strip|at|arrive|look|tap|check` (read the header of that file). It prints PNG paths:
open them with Read and LOOK. Iterate many times: model close-ups with `look`, the picture with `puzzle`, the ride with
`strip` and `at`. Never judge a model from code. Run independent shots at the same time as separate parallel tool calls
(at most 3 at once, the GPU is shared with four other builders).

## Quality bar: a storybook a child wants to climb into. NOT low effort.
- **Art direction**: soft vinyl-toy / clay, rounded chunky forms, saturated harmonious palette with a clear key colour,
  gradients baked in vertex colours (darker, cooler at the bottom; lighter, warmer on top). No bare primitives posing as
  things, no flat empty ground, no repeated identical props without variation, no grey.
- **Composition**: foreground framing, a hero landmark in the middle distance, layered background silhouettes fading into
  coloured fog, sky with interest. Detail density comparable to a Nintendo/Pixar short diorama.
- **Characters**: at least 5 different modelled creatures/characters with body, limbs, face, eyes (kit `eyes`), cheeks,
  idle life (breathing, blinking, looking, walking on loops) and a delightful tap reaction with a sound. Build them from
  many blended parts and check each in close-up. Feet on the ground; nothing floating or interpenetrating.
- **The flight tells a small story**: something new to see every ~3-4 s, near passes under/over/through things, scale
  changes, one big "wow" moment about two thirds in, surprises timed with the camera (drive them from camera position).
  Every frame of `strip 12` should be a good picture: never blank sky/ground, never nose against a wall.
- **The puzzle picture** (flight t=0) gets cut in 8 x 5 square pieces: every cell needs distinct colour/detail so a child
  can place it. Avoid big areas of plain sky, grass or water: put clouds, birds, balloons, hills, flowers, patterns there.
  Creatures should be big enough to recognise. This picture is the cover of the world: make it gorgeous.
- **Camera**: smooth and calm. `check` must show maxTurnDegPerSec <= 32, no unwanted entries under clearance (> 0.8 from
  solids), and speed fitting the scale of the world. The last ~2 s head into the exit (the wipe covers the final 1.6 s).
- **Budget** (it must run on an iPad): <= 170 draw calls incl. shadow pass, <= 900k triangles as reported by `check`,
  median frame <= 9 ms, buildMs <= 1500. Merge static things, instance repeats, low `detail` for small/far things,
  `cast:false` for tiny or distant things. Points/particles are cheap.
- `check` prints "console clean".

## Report back (short)
What is in the world, the story beats with their seconds, final `check` numbers, anything unfinished or that you are not happy with.
