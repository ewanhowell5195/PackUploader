This mod adds a world type with every structure laid out in it, each with its own structure block. You can resize them, change their loot tables, and edit and move their entities, then save them straight into your datapack or mod.

## Making a world

On the create world screen, hold Alt while clicking World Type to get Structure Studio. Click Customize to pick the datapack or mod to save into, or to filter which structures are in the world.

The world is always Creative with commands enabled. Structures from datapacks show up too.

## Filtering

Filter the world down to the structures you want, with a list of what matches as you type. You can combine filters with AND and OR, and filter by:

- **Name**: The structure's name or folder, eg `village/plains/`
- **Block**: The blocks in the structure. Tags and block states work too, eg `#beds` or `oak_stairs[half=top]`
- **Entity**: The entities in the structure. Tags work too, eg `#zombies`
- **Loot Table**: The loot tables its containers use
- **Loot Item**: The items that can drop from its loot tables
- **Size**: How many blocks its longest side is
- **Starter Piece**: The pieces a structure starts generating from

To change the filter of a world you already have, use `/structurestudio filter`.

## Editing

Entities, fluids and blocks are frozen, so nothing moves, flows or falls while you edit.

- **Resizing**: Look at a corner of a structure's outline and drag the arrows. If it grows into its neighbours, it gets moved to a free space.
- **Loot tables**: Open a chest, barrel or other loot container and go to the Loot Table tab. It shows a preview of the loot.
- **Editing entities**: Right click an entity with an empty hand to edit its name, equipment, properties and NBT. For chest minecarts and chest boats, sneak and right click.
- **Moving entities**: Drag the arrows and ring at an entity's feet to move and rotate it. Hold sneak to move it without snapping.

## Saving

Pick your datapack folder or your mod's project folder, and structures save straight into it. Until you pick one, they only save to the world. You can change the folder later with `/structurestudio folder`.

Open a structure block to save its structure, or to discard your changes. The name above a structure block turns red when it has unsaved changes.

## Commands

- `/structurestudio tp group <name>`: Teleport to a group of structures, eg `village`
- `/structurestudio tp structure <name>`: Teleport to a structure
- `/structurestudio unsaved`: List the structures with unsaved changes
- `/structurestudio saveall`: Save every structure with unsaved changes
- `/structurestudio folder`: Pick the folder to save into
- `/structurestudio filter`: Change which structures are in the world
- `/structurestudio cleanup`: Reset the world, laying every structure out again from its file. Anything not saved is lost, so it lists the unsaved structures first
- `/locate structure <name>`: Teleport to a structure. For a generated structure, eg `village_plains`, you pick from the pieces it starts with

## In other worlds

These work in any world:

- Resize structures by dragging the corners of their outline, instead of typing in the size.
- Structure voids are invisible and you can click straight through them, until you hold a structure void.
- The markers for barriers and light blocks no longer flicker, and show up straight away.

The [GitHub page](https://github.com/ewanhowell5195/structure-studio) goes into more detail on each part.
