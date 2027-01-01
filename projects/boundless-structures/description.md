This mod raises the limits on structure blocks and jigsaw structures, so your datapacks and mods can go a lot bigger. Large structures also generate and place faster.

## Structure blocks

- **Size and offset**: Unlimited, up from 48 blocks
- **Corner detection**: Works in any loaded chunk, up from 80 blocks
- **Outline**: Shows within 96 blocks of any part of it, instead of 96 blocks from the structure block

Detect tells you when a corner might be in a chunk that is not loaded. If there is not enough memory to save a structure, you get a message instead of a crash.

## Jigsaw structures

- **`size`**: 256, up from 20
- **`max_distance_from_center`**: 1024 blocks, up from 128
- **Template pool `weight`**: 1000, up from 150
- **`exclusion_zone` `chunk_count`**: 128 chunks, up from 16
- **Jigsaw block Levels**: 256, up from 20
- **`/place jigsaw` depth**: 256, up from 20

Structures no longer get cut off 8 chunks from where they start.

To use the higher limits in a datapack, put the bigger numbers in your structure's JSON. A datapack that goes over the vanilla limits will not load without this mod.

## Servers

Install the mod on the server. Players can join without it, and will still see the bigger structures.

Players only need the mod themselves to use the higher limits in the structure block and jigsaw block screens.

The [GitHub page](https://github.com/ewanhowell5195/boundless-structures) has a datapack example and the vanilla limits on older versions.
