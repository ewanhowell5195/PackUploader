Sodium normally ignores packs that replace the terrain shaders (`terrain.vsh`, `terrain.fsh`, or the `light.glsl` and `fog.glsl` includes). This mod makes Sodium use the pack's vanilla shaders instead, so the pack works without any changes, and Sodium no longer warns about it.

This is not a way to edit Sodium's own shaders. Packs made for vanilla work as they are, with no Sodium specific files needed.

## Terrain modes

The mode is in Sodium's video settings, on the Terrain page under Vanilla Shaders for Sodium.

- **Fast (default)**: Runs the pack's shaders on Sodium's terrain. This is a lot faster, but some packs might look slightly different to vanilla.
- **Exact**: Builds terrain the same way vanilla does, so packs look exactly as they should. This is slower and uses more memory.

If a pack looks wrong in Fast, switch to Exact.

Without a pack that replaces the terrain shaders, neither mode does anything and Sodium renders as normal.
