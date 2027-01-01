Some of Minecraft's structures, like strongholds, nether fortresses, end cities and woodland mansions, have their layout hardcoded in Java, so datapacks cannot change how they generate. This mod rebuilds each one from templates, template pools and processor lists, and keeps its vanilla id.

It is made for datapack creators and mod creators. Any datapack, or any mod with its own data files, can replace these files to change how the structures generate, with no code needed.

## Converted structures

- **Overworld**: Swamp hut, desert pyramid, jungle temple, buried treasure, igloo, shipwreck, ocean ruins, mineshaft, stronghold, ocean monument and woodland mansion
- **Nether**: Nether fortress and nether fossil
- **Overworld and Nether**: Ruined portals
- **End**: End city
- **Features**: Dungeon, desert well (26.2 and older), end spike, end gateway and exit portal

## Editing a structure

All the files are in the mod's built-in datapack. To change one, put a file at the same path in your own datapack or mod.

- **Structure JSON**: `data/minecraft/worldgen/structure/<id>.json`. This controls where and how the structure generates.
- **Pools, processor lists and templates**: These are in the `structure_modernizer` namespace.

## Differences from vanilla

Structures generate at the same X and Z as vanilla, with the same number of chests and strongholds. Heights and layouts follow the same rules and look the same on average, but a seed will not give the exact same layout as vanilla.

Ocean monuments facing south or west are flipped compared to vanilla.

## Other mods and datapacks

If another mod or datapack changes one of these structures, that structure falls back to vanilla. The log says which structures fell back and what caused it.

The [GitHub page](https://github.com/ewanhowell5195/structure-modernizer) has the editing guide, an example, every structure id and the full compatibility details.
