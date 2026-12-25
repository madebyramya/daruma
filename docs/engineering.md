# How Daruma moves

[← Back to Daruma](../README.md)

A desktop companion spends most of its life in the corner of someone else's work. The design challenge was deciding when motion earns attention. A glance acknowledges the pointer, a wobble answers a drag, and the longest animation happens when someone chooses to say goodbye.

## One surface, six pigments

Recoloring the whole illustration would tint the paper and dull the gold. [The pigment function](../doll.js) estimates how much red lacquer each pixel contains from the differences between its color channels. It keeps a neutral highlight and mixes the chosen pigment into the remaining color. Small changes in the original light still read through the new hue.

Each goal stores a design seed. [The drawing code](../landscape.js) can reconstruct the same doll after a restart. The two eyes have independent paint progress, so a blink or a glance can leave the unpainted eye untouched.

## A drag should have weight

The native window follows the pointer. The doll inside it can lean, compress and recover independently. [The spring in ritual.js](../ritual.js) updates the tilt on each frame.

```js
velocity += (-240 * (angle - target) - 10 * velocity) * dt
angle = Math.max(-11, Math.min(11, angle + velocity * dt))
```

The first term pulls the doll toward its target angle. The second damps the swing. Capping the time step at 32 milliseconds keeps a delayed frame from throwing the doll sideways. On release the doll gets a small impulse and rocks back into place. The frame loop stops once it settles.

## Where the embers come from

The first version had flames below the doll. They competed with the last piece of the face as it burned away. Lowering the flames helped, but the embers still appeared before anything had fallen.

[The farewell renderer](../farewell.js) now draws the completed doll onto a 384 × 384 canvas and samples candidate fragments inside its silhouette. For each fragment it finds when the uneven burn edge reaches that point. Only then can that fragment fall. Its height and gravity determine when it lands, glows and cools into ash.

A temporary transparent window gives sparks room to rise beyond the doll's original bounds. The user can still click through the effect. Reduced motion shortens the farewell and skips the extended particle sequence.

## The desktop boundary

| Responsibility | Implementation |
| --- | --- |
| Native windows, tray, positioning and file access | [main.cjs](../main.cjs) |
| Requests from sandboxed renderers and updates from the main process | [preload.cjs](../preload.cjs) |
| Goal transitions and fitting a doll into a display's work area | [state.cjs](../state.cjs) |
| Local state and pigment checks | [tests/state.test.cjs](../tests/state.test.cjs) |
| Desktop interactions using temporary sample goals | [tests/smoke.cjs](../tests/smoke.cjs) |

The main process routes a request by its sending window. It writes each goal to a temporary file before renaming it into place. A completed goal stays available for a keepsake until the user chooses to burn it. Deletion happens at that choice, independently of the animation finishing.
