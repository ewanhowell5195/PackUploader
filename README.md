# PackUploader
Easily upload resource packs, mods, maps and datapacks to **CurseForge**, **Planet Minecraft**, and **Modrinth**, all at the same time!

PackUploader is an automation tool that streamlines the process of publishing Minecraft resource packs, mods, maps and datapacks across multiple platforms simultaneously. Instead of manually uploading to each site individually, configure your project once and deploy everywhere with a single command.

## Showcase Video

[![YouTube Video](https://img.youtube.com/vi/aaxGk7OHAeg/maxresdefault.jpg)](https://www.youtube.com/watch?v=aaxGk7OHAeg)

## Features
- **Multi-platform deployment** - Upload to CurseForge, Modrinth, and Planet Minecraft, all at once
- **Template system** - Create dynamic descriptions that adapt to each platform's formatting
- **Version management** - Support version ranges and automatically target multiple Minecraft versions at once
- **Project synchronization** - Keep project details, images, and descriptions in sync across platforms
- **Import existing projects** - Bring your current projects into the system for unified management

## Important Disclaimers

**Unofficial Tool:** This is a community-created automation tool and is not officially supported by CurseForge or Planet Minecraft. CurseForge and Planet Minecraft functionality relies on reverse-engineered website interactions, while Modrinth uses the official API. Use at your own discretion.

**Personal Tool:** This tool was built for my personal workflow and remains primarily designed for my use. I've made it available for others to use, but some features and defaults may reflect my specific needs and preferences.

**All Platforms Required:** You must have accounts and configure authentication for all three platforms (CurseForge, Planet Minecraft, and Modrinth) during setup, even if you don't plan to use all of them initially.

## Table of Contents
- [First Time Setup](#first-time-setup)
  - [Installation](#installation)
  - [Authentication](#authentication)
  - [Configuration](#configuration)
- [Description Templates](#description-templates)
- [Creating Projects](#creating-projects)
- [Importing Projects](#importing-projects)
- [Updating Projects](#updating-projects)
- [Editing Uploads](#editing-uploads)
- [Editing Project Details](#editing-project-details)
- [The Queue](#the-queue)
- [Going Live](#going-live)

---

# First Time Setup

## Installation
1. [Download and install Node.js](https://nodejs.org/en/download) 
2. [Download this repository as a ZIP](https://github.com/ewanhowell5195/PackUploader/archive/refs/heads/main.zip)
3. Extract the ZIP to a folder of your choice
4. Open a terminal in that folder
5. Run `npm i` to install all required dependencies

The scripts are run via launcher files in the `run` folder. Windows users use the `.bat` files (e.g. `run\create.bat`). macOS/Linux users use the matching `.sh` files (e.g. `./run/create.sh`), and may need to mark them executable once with `chmod +x run/*.sh`. Throughout the rest of this README, wherever a `.bat` file is mentioned, use the corresponding `.sh` file instead if you're on macOS or Linux.

## Authentication
The `auth.json` file stores your authentication tokens and cookies, allowing the program to interact with the websites on your behalf.

Cookies must be provided in the format:
```
CookieName=CookieValue
```
Example:
```
CobaltSession=hguoewhguoewhudofewhfuioewhfuopewufjeiwohgoewpgwe
```

If multiple cookies are required, separate them with `; `:
```
CookieName1=CookieValue1; CookieName2=CookieValue2
```
Example:
```
CobaltSession=hguoewhguoewhudofewhfuioewhfuopewufjeiwohgoewpgwe; AuthorsUser=fheuiwlgiojgoegiwefioehguiwehofwejgewuifgewiuofghueiwgviuew
```

<details>
  <summary><strong>CurseForge Setup</strong></summary>

You will need:
- `token`
- `CobaltSession` cookie
- `AuthorsUser` cookie

### Token
1. Go to [CurseForge API Tokens](https://authors-old.curseforge.com/account/api-tokens)
2. Create a new API token
3. Add this to your `auth.json`

### Cookies
1. Go to [CurseForge Authors](https://authors.curseforge.com/) and log in
2. Open your browser's developer tools
   - **Firefox:** Storage tab
   - **Chrome:** Application tab
3. Under **Cookies**, select the site
4. Copy the `CobaltSession` and `AuthorsUser` names and values into your `auth.json`

</details>

<details>
  <summary><strong>Modrinth Setup</strong></summary>

You will need:
- `token`

### Token
1. Go to [Modrinth Personal Access Tokens](https://modrinth.com/settings/pats)
2. Create a new token.
3. Enable the following scopes for the token:
   - Create Projects
   - Read Projects
   - Write Projects
   - Create Versions
   - Read Versions
   - Write Versions
4. Set the expiry date some time far in the future
5. Paste it into your `auth.json`

</details>

<details>
  <summary><strong>Planet Minecraft Setup</strong></summary>

You will need:
- `pmc_autologin` cookie

### Cookie
1. Go to [Planet Minecraft](https://www.planetminecraft.com/) and log in
2. Open your browser's developer tools.
   - **Firefox:** Storage tab
   - **Chrome:** Application tab
3. Under **Cookies**, select the site
4. Copy the `pmc_autologin` name and value into your `auth.json`

</details>

## Configuration

After setting up authentication, you need to configure your settings in `settings.json`:

Not all settings are described here, only ones that need clarification.

First, change `"ewan": true` to `"ewan": false` to disable ewanhowell.com support.

### Image Widths
There are two image width options:
- `logoWidth`: The width that project logos will be when included in project descriptions
- `imageWidths`: The width that project images will be when included in project descriptions

These can also both be set per project by including them in a projects config JSON.

### Site settings

<details>
  <summary><strong>CurseForge Settings</strong></summary>

**Donation Settings:**
- Set the donation `type` to one of: `none`, `paypal`, `paypalHosted`, `patreon`, `github`, `kofi`, `buyMeACoffee`
- Set the `value` to your username/ID for the chosen platform

**Social Links:**
Configure your social media links. **Important:** Links must match CurseForge's expected formats or this will fail. For example, use direct Discord invite links (like `https://discord.gg/xxxxx`) rather than custom redirect URLs.

</details>

<details>
  <summary><strong>Planet Minecraft Settings</strong></summary>

**Website Link:** This is displayed underneath the primary download button as a secondary button. If not provided, no website link will be shown.
- `link`: URL to your website/social media
- `title`: Display text for the link

**Platform Preference:**
- `prefer`: Set to either `"curseforge"` or `"modrinth"` to determine which platform Planet Minecraft should link to as the primary download

**Note:** Planet Minecraft does not host the actual pack file - it redirects users to your preferred platform for downloads. This allows you to benefit from CurseForge/Modrinth creator reward systems.

</details>

<details>
  <summary><strong>Template Defaults</strong></summary>

These are default values used in project description templates. When you use template tags like `{{ youtube }}` in your descriptions, they'll be replaced with these values.

Configure things that will be staying the same across all your project descriptions, for example social media links and icon URLs. I strongly recommend NOT using my icon URLs in case I change them in the future.

</details>

### Clean Up
Before creating your first project, you may want to remove the existing project folders in `/projects/` - these are my personal projects. You can delete them or keep them as references for configuration examples.

---

# Description Templates

PackUploader uses a templating system to generate project descriptions for each platform. Templates allow you to create dynamic content that automatically pulls from your project configuration and settings.

## Template Files

There are three template files in the `templates/` folder:
- `curseforge.html` - HTML template for CurseForge descriptions  
- `modrinth.md` - Markdown template for Modrinth descriptions
- `planetminecraft.bbcode` - BBCode template for Planet Minecraft descriptions

The templates included in the repository can be used as references for creating your own.

## Setting Up Templates

**Recommendation:** Write your descriptions directly on each platform first to ensure they look good, then extract the source code for your templates. Replace static content with template variables so it can be dynamically inserted.

### CurseForge
1. Use the WYSIWYG editor to create your description
2. Click the triple dot button, then "Source Code" to get the raw HTML
3. Copy this stripped-down HTML into `curseforge.html`
4. Replace static content with template variables (e.g., replace your project name with `{{ name }}`)
5. Note: HTML is used for CurseForge, but not all HTML features will work

### Modrinth
1. Write your description in the Markdown editor
2. Copy the markdown directly into `modrinth.md`
3. Replace static content with template variables

### Planet Minecraft  
1. Create your description using the editor
2. Click the "BBCode Source" button to get the raw BBCode
3. Copy this into `planetminecraft.bbcode`
4. Replace static content with template variables

## Template Variables

Templates use `{{ var }}` syntax to insert dynamic content. You can use any property from your project configuration or from the `templateDefaults` section of your `settings.json`, including JSON paths.

### Standard Examples:
- `{{ name }}` - Project name
- `{{ summary }}` - Project summary  
- `{{ curseforge.license }}` - CurseForge license setting
- `{{ id }}` - Project ID

### Special Variables:
These variables have special handling and are not standard text insertion:
- `{{ logo }}` - Logo image (or project name as text if no logo)
- `{{ description }}` - Project description paragraphs (formatted for each platform)
- `{{ images }}` - Embedded project images
- `{{ video }}` - YouTube video embed (Modrinth only - CurseForge and Planet Minecraft use native video support)
- `{{ comments }}` - Buttons linking to the comments on Planet Minecraft and CurseForge, for whichever of them the project is uploaded to (Modrinth only). Their images (`planetminecraft.png` and `curseforge.png`) load from `commentImages` in `templateDefaults`

## Inline Formatting

Template variable values support inline markdown formatting that is automatically converted to each platform's native format:

| Syntax | CurseForge (HTML) | Modrinth (Markdown) | Planet Minecraft (BBCode) |
|---|---|---|---|
| `*text*` | `<em>` | passthrough | `[i]` |
| `**text**` | `<strong>` | passthrough | `[b]` |
| `***text***` | `<strong><em>` | passthrough | `[b][i]` |
| `__text__` | underline `<span>` | passthrough | `[u]` |

This works in both `{{ description }}` paragraphs and standard template variables.

## Snippets

Snippets are reusable components shared across projects. They're formatted as `{{ snippet:snippetname }}` and loaded from the `templates/snippets/` folder:

- `templates/snippets/curseforge/snippetname.html`
- `templates/snippets/modrinth/snippetname.md`  
- `templates/snippets/planetminecraft/snippetname.bbcode`

Snippets are merged into the template before variables are replaced, and can use template variables themselves.

A snippet in `templates/snippets/<platform>/<type>/` replaces the one in `templates/snippets/<platform>/` for projects of that [type](#project-types). The included `mod`, `map` and `datapack` headers say what is being linked to.

## Example Template

Here's an example CurseForge template using snippets and variables:

```html
<div style="text-align: center; font-family: Arial">
  {{ snippet:header }}
  <br>
  {{ description }}
  {{ images }}
  <br>
  {{ snippet:footer }}
</div>
```

With a corresponding header snippet:

```html
{{ logo }}
<h2 style="font-weight: 700; font-size: 32px">{{ summary }}</h2>
<a href="https://ewanhowell.com/resourcepacks/{{ id }}" target="_blank" style="font-size: 20px; line-height: 40px; color: #1EA1F1; display: block;">View the pack on my website!</a>
```

## Markdown Descriptions

For a longer description, add a `description.md` to the project folder (`/projects/yourprojectid/`). It replaces the `description` paragraphs, and is converted to each platform's format. Use headings, lists, links, bold, italic and inline code.

## Per-Project Templates

Once projects are created, templates are copied into individual project folders. This allows you to customize templates for specific projects without affecting others.

**For Unique Project Descriptions:** If you need custom descriptions for a specific project, it's recommended to:
1. Create the project first using the create script with your standard templates
2. Modify the templates in the project folder (`/projects/yourprojectid/templates/`)  
3. Use the details script to update the descriptions

This approach saves you from having to edit your main templates for one project, then change them back afterward.

---

# Creating Projects

Used for creating new projects on all platforms.

## Usage
1. Navigate to the `data/create/` folder
2. Configure your project settings (see configuration details below)
3. Add your required files (release files, pack.png, create.json)
4. Double-click `run\create.bat` to create and upload the project

Your project will have been created and uploaded. You will now have a project folder within the `/projects/` directory with all your project information.

Note: Planet Minecraft projects are created in draft state by default. You must manually set them to live on the Planet Minecraft website once your CurseForge/Modrinth projects get moderator approved.

### Alternative Usage
If you already have a project imported but it's missing from some platforms (e.g., exists on CurseForge and Planet Minecraft but not Modrinth), you can use this script to create it on the missing platforms. In this case:
- Only the release files and `create.json` are required in the create folder
- Only the `id` field in `create.json` is used - everything else is ignored
- All other configuration comes from the existing project folder and its `project.json` file

## Project Types
Set `type` in `create.json` to one of these. Without it, the project is a resource pack.

| Type | Platforms | Release files |
|---|---|---|
| `resourcepack` | CurseForge, Modrinth, Planet Minecraft | `pack.zip` |
| `mod` | CurseForge, Modrinth, Planet Minecraft | Every `.jar` in the folder |
| `map` | CurseForge, Planet Minecraft | `map.zip`, with `level.dat` in its root or in a single world folder |
| `datapack` | CurseForge, Modrinth | `pack.zip` |

A resource pack whose `pack.zip` contains a `shaders` folder is uploaded to Modrinth with the Vanilla Shader loader as well as Minecraft, so it is listed as a shader too.

### Mods
Each `.jar` is uploaded as its own file. Its loader, Minecraft versions and required dependencies are read from its `fabric.mod.json`, `META-INF/neoforge.mods.toml` or `META-INF/mods.toml`, so `versions` is not used. Fabric, NeoForge and Forge are supported. A required dependency is linked by its mod ID, which must be its slug on CurseForge and Modrinth (eg `fabric-api`), except the old Fabric API mod ID `fabric`, which links to `fabric-api`.

To set a file's Minecraft versions yourself, add `gameVersions` to `create.json` or `update.json`, listing exact version IDs per file:
```json
"gameVersions": {
  "mymod-fabric-26.3-1.0.0.jar": ["26.3", "26.3.1"]
}
```

To give some files a different changelog, add `changelogs` to `update.json`. Files not listed get `changelog.md`:
```json
"changelogs": {
  "mymod-fabric-26.3-1.1.0.jar": "No changes on 26.3"
}
```

On CurseForge, mod projects allow third party distribution, so they can be included in modpacks.

Planet Minecraft only takes one game version, so a mod is listed under the newest Minecraft version its files support on Modrinth.

### Maps
A map targets a single game version, so `versions.curseforge` must use `"exact"`. Leave `version` out of `create.json` and `update.json`: the first release for a game version is versioned as the game version (eg `26.4`), and each later release for the same game version adds `- v1.1`, `- v1.2` and so on. Files are named `<name> - <version>` and Planet Minecraft update logs `Update <version>`.

## Required Files
- `create.json` - Main configuration file for your project
- The release files for your [project type](#project-types)
- `pack.png` - Project icon (recommended 512x512px)
- At least one image in the `images/` folder (CurseForge and Modrinth will reject projects without images)

## Optional Files
- `logo.png` - Logo image for your project description (replaces `{{ logo }}` template tag). If not provided, `{{ logo }}` becomes the project name as text. Logo images are uploaded as the last image in your project gallery. On CurseForge the image will not be marked as featured so will not appear in CurseForge's main image carousel.
- `thumbnail.png` - Thumbnail image (used on Planet Minecraft as the project thumbnail)
- `images/` - Folder containing additional project images (must be PNG format)

**Note:** `thumbnail.png` is only used on Planet Minecraft. It is not uploaded to CurseForge or Modrinth.

## Configuration (create.json)

The `create.json` file contains all settings for your project. You can see an example in the repository.

**Important:** All properties are required even if set to `false` - this helps you remember available options for future use.

### Template System
Any property in `create.json` can be used in description templates:
- `{{ summary }}` - Inserts the project summary
- `{{ curseforge.license }}` - Inserts the CurseForge license
- You can add custom properties for your own template tags

### Basic Settings
- `id` - Unique project identifier (used for URLs)
- `name` - Display name of your project
- `summary` - Short description
- `description` - Array of description paragraphs (each array entry is a paragraph, use `\n` for newlines within paragraphs)
- `requirements` - `false`, or `{ "level": "required" | "optional", "fabric": [...] }` where `fabric` lists the Modrinth slugs of the Fabric mods that replace OptiFine, eg `["entity-model-features", "entitytexturefeatures"]` (used only for ewanhowell.com). For a pack that replaces the terrain shaders, add `"sodium": true`, on its own or alongside `level`. It links [Vanilla Shaders for Sodium](https://ewanhowell.com/minecraft/vanilla-shaders-for-sodium) at the end of the description and adds it as an optional dependency on CurseForge and Modrinth
- `video` - YouTube video ID only (not full URL), or `false` if none
- `github` - Repository URL, or `false` if none
- `version` - Version number for this release (not used by maps, see [Maps](#maps))
- `website` - Mods only, `{ "tags": [...] }` where `tags` lists the project's tags on ewanhowell.com, eg `["pack-dev", "worldgen"]` (not needed when `ewan` is `false`)

### Version Targeting
Configure which Minecraft versions your pack supports on each platform. Mods do not use this, and maps only use `curseforge`.

**Version Types:**
- `"latest"` - Uses the latest available version on that platform
- `"exact"` - Specific version (provide `"version"` field)
- `"after"` - All versions from specified version onwards (provide `"version"` field, CurseForge/Modrinth only)
- `"range"` - Version range from one version to another (provide `"version"` and `"to"` fields, CurseForge/Modrinth only)

**Additional Options:**
- `snapshots: true/false` - Include/exclude snapshot versions (CurseForge/Modrinth only)

**Examples:**
```json
"versions": {
  "curseforge": {
    "type": "after",
    "version": "1.20",
    "snapshots": false
  },
  "planetminecraft": {
    "type": "exact",
    "version": "1.21"
  },
  "modrinth": {
    "type": "range",
    "version": "1.20",
    "to": "1.21",
    "snapshots": true
  }
}
```

**Note:** Use version IDs exactly as they appear on each platform, not the game's version names. For example, CurseForge uses `1.21.9-snapshot` for snapshots rather than the game's `25w34a`. Don't include "Minecraft" in version IDs (use `"1.21"` not `"Minecraft 1.21"`).

### Images Configuration
Configure your project images in the `images` array. Each image object supports:

- `name` - Display name for the image (required)
- `description` - Description text for the image (encouraged, use empty string `""` if none)
- `file` - Filename without the .png extension (required)
- `embed` - Whether to include this image in the project description via the `{{ images }}` template section
- `featured` - Whether to use as the featured image on Modrinth (the image shown in gallery view on the resource packs page)

**Example:**
```json
"images": [
  {
    "name": "House",
    "description": "A wooden house next to a larger house",
    "file": "house",
    "featured": true,
    "embed": true
  },
  {
    "name": "Farm",
    "description": "A farm with scarecrows in it", 
    "file": "farm",
    "embed": true
  }
]
```

### CurseForge Settings

<details>
  <summary>Main Category: Choose one of</summary>

- `16x`
- `32x`
- `64x`
- `128x`
- `256x`
- `512x and Higher`
- `Data Packs`
- `Font Packs`

</details>

**Additional Categories:** Enable relevant secondary categories (use `0` for false, `true` for true - `false` is still supported, but using `0` makes the enabled categories stand out more)

For mods, maps and datapacks, `mainCategory` and the `additionalCategories` keys both come from these lists:

<details>
  <summary>Mod categories</summary>

- `addons`, `addonsAppliedEnergistics2`, `addonsBloodMagic`, `addonsBuildcraft`, `addonsCraftTweaker`, `addonsCreate`, `addonsFarmersDelight`, `addonsForestry`, `addonsGalacticraft`, `addonsIndustrialCraft`, `addonsIntegratedDynamics`, `addonsKubeJS`, `addonsRefinedStorage`, `addonsSkyblock`, `addonsThaumcraft`, `addonsThermalExpansion`, `addonsTinkersConstruct`, `addonsTwilightForest`
- `adventureAndRpg`
- `apiAndLibrary`
- `armorToolsAndWeapons`
- `bugFixes`
- `cosmetic`
- `education`
- `food`
- `horror`
- `magic`
- `mapAndInformation`
- `mcreator`
- `miscellaneous`
- `performance`
- `redstone`
- `serverUtility`
- `storage`
- `technology`, `technologyAutomation`, `technologyEnergy`, `technologyFarming`, `technologyGenetics`, `technologyItemTransport`, `technologyPlayerTransport`, `technologyProcessing`
- `twitchIntegration`
- `utilityQoL`
- `worldGen`, `worldGenBiomes`, `worldGenDimensions`, `worldGenMobs`, `worldGenOresAndResources`, `worldGenStructures`

</details>

<details>
  <summary>Map categories</summary>

- `adventure`
- `creation`
- `gameMap`
- `moddedWorld`
- `parkour`
- `puzzle`
- `survival`

</details>

<details>
  <summary>Datapack categories</summary>

- `tech`
- `utility`

</details>

<details>
  <summary>License: Choose one of</summary>

- `Academic Free License v3.0`
- `Ace3 Style BSD`
- `All Rights Reserved`
- `Apache License version 2.0`
- `Apple Public Source License version 2.0 (APSL)`
- `Attribution-NonCommercial-ShareAlike 4.0 International`
- `BSD License`
- `Common Development and Distribution License (CDDL)`
- `Creative Commons 4.0`
- `Creative Commons Attribution-NonCommercial 3.0 Unported`
- `Eclipse Public License - v 2.0`
- `GNU Affero General Public License version 3 (AGPLv3)`
- `GNU General Public License version 2 (GPLv2)`
- `GNU General Public License version 3 (GPLv3)`
- `GNU Lesser General Public License version 2.1 (LGPLv2.1)`
- `GNU Lesser General Public License version 3 (LGPLv3)`
- `ISC License (ISCL)`
- `Microsoft Public License (Ms-PL)`
- `Microsoft Reciprocal License (Ms-RL)`
- `MIT License`
- `Mozilla Public License 1.0 (MPL)`
- `Mozilla Public License 1.1 (MPL 1.1)`
- `Mozilla Public License 2.0`
- `PolyForm Shield License 1.0.0`
- `Public Domain`
- `WTFPL`
- `zlib/libpng License`

</details>

### Modrinth Settings

**Tags:** Enable relevant tags (use `0` for false, `true` for true, `"featured"` for featured tags - you can have up to 3 featured tags). Mods and datapacks use Modrinth's mod categories, eg `worldgen` or `utility`.

**Environment:** Required for mods. Where the mod needs to be installed, one of: `client_and_server`, `client_only`, `client_only_server_optional`, `singleplayer_only`, `server_only`, `server_only_client_optional`, `dedicated_server_only`, `client_or_server`, `client_or_server_prefers_both`. See [Modrinth's environments](https://modrinth.com/news/article/new-environments/#new-system). It also sets CurseForge's file environment: `client_only` and `singleplayer_only` are Client, `dedicated_server_only` is Server, and the rest are both.

<details>
 <summary>License: Choose one of</summary>

- `All Rights Reserved/No License`
- `Apache License 2.0`
- `BSD 2-Clause "Simplified" License`
- `BSD 3-Clause "New" or "Revised" License`
- `CC Zero (Public Domain equivalent)`
- `CC-BY 4.0`
- `CC-BY-NC 4.0`
- `CC-BY-NC-ND 4.0`
- `CC-BY-NC-SA 4.0`
- `CC-BY-ND 4.0`
- `CC-BY-SA 4.0`
- `GNU Affero General Public License v3`
- `GNU General Public License v2`
- `GNU General Public License v3`
- `GNU Lesser General Public License v2.1`
- `GNU Lesser General Public License v3`
- `ISC License`
- `MIT License`
- `Mozilla Public License 2.0`
- `zlib License`

</details>

If a project is imported with a license that PackUploader doesn't support (e.g. a custom `LicenseRef-*` license set on the Modrinth website), `modrinth.license` is set to `null`. In this state, subsequent updates leave the license field untouched on Modrinth, preserving the original custom license. Set the field to one of the supported names above if you want PackUploader to manage it.

### Planet Minecraft Settings

<details>
  <summary>Category: Choose one of</summary>

- `Experimental`
- `PvP`
- `Realistic`
- `Simplistic`
- `Themed`
- `Unreleased`
- `Other`

</details>

<details>
  <summary>Map category: Choose one of</summary>

- `3D Art`
- `Air Structure`
- `Challenge / Adventure`
- `Complex`
- `Educational`
- `Environment / Landscaping`
- `Land Structure`
- `Minecart`
- `Music`
- `Nether Structure`
- `Piston`
- `Pixel Art`
- `Redstone Device`
- `Underground Structure`
- `Water Structure`
- `Other`

</details>

<details>
  <summary>Mod category: Choose one of</summary>

- `Aesthetic`
- `Fix`
- `Functional`
- `New Content`
- `Program`
- `Server`
- `Other`

</details>

Resolution and Modifies are for resource packs only.

<details>
  <summary>Resolution: Choose one of</summary>

- `8`
- `16`
- `32`
- `64`
- `128`
- `256`
- `512`
- `1024`
- `2048`
- `4096`

</details>

**Progress:** Completion percentage of your pack (0-100)

**Credit:** Credits text for your pack

**Modifies:** Features your pack changes in-game (use `0` for false, `true` for true)

**Tags:** Array of tag strings for your pack

---

# Importing Projects

Used for importing existing projects from platforms into your local system. Resource packs, maps and datapacks can be imported, mods cannot.

## Usage
1. Navigate to the `data/` folder
2. Configure your `import.json` file (see configuration below)
3. Double-click `run\import.bat` to import the project

After importing, your project will appear in `/projects/yourprojectid/`. Check this folder to ensure everything looks correct and make any required changes.

## Configuration (import.json)

Configure which platforms to import from using project IDs and slugs:

```json
{
  "id": "f8thful",
  "curseforge": {
    "id": 364688,
    "slug": "f8thful"
  },
  "modrinth": {
    "id": "ZrW0og1b",
    "slug": "f8thful"
  },
  "planetminecraft": {
    "id": 4595209,
    "slug": "f8thful-the-complete-vanilla-8x8-resource-pack"
  }
}
```

### Settings
- `id` - Your local project identifier. This determines the folder name in `/projects/` and is how you'll reference this project in other scripts
- For each platform: provide both the `id` and `slug` for the project
- If the project doesn't exist on a platform yet, set that platform's `id` to `null`
- For a map, add `"type": "map"` and leave out `modrinth`
- For a datapack, add `"type": "datapack"` and leave out `planetminecraft`

### Finding Project IDs
**CurseForge:** Found in the sidebar of your project page, or in the URL on the project management page

**Modrinth:** On your project page, click the triple dot menu and select "Copy ID"

**Planet Minecraft:** Found in the URL when editing your project

### After Importing
- Check your project folder in `/projects/yourprojectid/` 
- Verify all information imported correctly
- Add your description. Due to the complexity of descriptions, they cannot be nicely imported. You must add it yourself after importing
- Add missing files like `thumbnail.png` or `logo.png` if desired
- Use the create script to add the project to any missing platforms

---

# Updating Projects

Used for uploading updates to existing projects on all platforms.

## Usage
1. Navigate to the `data/update/` folder
2. Add your required files (release files, update.json, changelog.md)
3. Configure your `update.json` file (see configuration below)
4. Write the [changelog](#changelog-changelogmd) in `changelog.md`
5. Double-click `run\update.bat` to upload the update

## Required Files
- The release files for your [project type](#project-types)
- `update.json` - Update configuration file
- `changelog.md` - Description of changes in this update

## Configuration (update.json)

Configure your update settings:

```json
{
  "id": "better-bows",
  "version": "1.2.0",
  "versions": {
    "curseforge": {
      "type": "after",
      "version": "1.20.2",
      "snapshots": false
    },
    "modrinth": {
      "type": "after",
      "version": "1.20.2",
      "snapshots": false
    },
    "planetminecraft": {
      "type": "latest"
    }
  }
}
```

### Settings
- `id` - Your project identifier (must match existing project)
- `version` - New version number for this release (not used by maps, see [Maps](#maps))
- `versions` - Minecraft version targeting (same format as create script)
- `skip` - Optional list of platforms to leave out of this update, e.g. `["planetminecraft"]`
- `gameVersions`: optional, mods only, see [Mods](#mods)
- `changelogs`: optional, mods only, see [Mods](#mods)

## Changelog (changelog.md)

Written in Markdown, and converted to HTML for CurseForge and BBCode for Planet Minecraft:

```md
Updated for **1.21.8**

### Added
- Spectral arrows and tipped arrows in the crossbow
- Multishot shows three arrows
```

- Every new line is kept as a line break
- HTML is not supported, and is shown as text
- On Planet Minecraft, headings are shown as bold text, and code, quotes and tables as plain text

---

# Editing Uploads

Used for changing the Minecraft versions or changelog of a release that is already uploaded to CurseForge and Modrinth, without uploading a new file. It also adds the optional dependency to packs with `requirements.sodium`. Not available for mods.

## Usage
1. Configure `data/edit/edit.json` (see configuration below)
2. Double-click `run\edit.bat` to edit the uploads

## Configuration (edit.json)

```json
{
  "id": "borderlined",
  "versions": {
    "curseforge": {
      "type": "range",
      "version": "26.4",
      "to": "26.4.1"
    },
    "modrinth": {
      "type": "range",
      "version": "26.4",
      "to": "26.4.1"
    }
  }
}
```

`edit.json` can also be a list of these, to edit several projects in one run.

### Settings
- `id` - Your project identifier (must match existing project)
- `version` - Optional, the release to edit. Defaults to the project's current version
- `versions` - Optional, Minecraft version targeting (same format as create script). Platforms left out use the project's saved targeting. When editing the current version, the new targeting is saved to the project
- `changelog` - Optional, the name of a file in `data/edit/` to replace the release's changelog with, e.g. `"changelog.md"`. Written the same way as the [update changelog](#changelog-changelogmd)
- `skip` - Optional list of platforms to leave out, e.g. `["modrinth"]`

---

# Editing Project Details

Used for updating project information like description, name, summary, social links, categories, and images.

## Usage
1. Navigate to your project folder in `/projects/yourprojectid/`
2. Make any desired changes to your project files
3. Configure `data/details.json` (see configuration below)
4. Double-click `run\details.bat` to update the project details

### What Gets Updated
This script updates project information such as description, name, categories, social links, and more. If `images` is set to `true`, it will also reupload project icons and images across all platforms.

### Before Running
Make all desired changes to your project files in the `/projects/yourprojectid/` folder, then run the details script to sync these changes across all platforms.

## Configuration (details.json)

```json
{
  "id": "f8thful",
  "images": false,
  "live": true
}
```

### Settings
- `id` - Your project identifier (must match existing project)
- `images` - Set to `true` to also reupload project icon and images across all platforms. Set to `"details"` to only update image titles and descriptions on CurseForge and Modrinth; Planet Minecraft images are always reuploaded
- `live` - If the Modrinth project is not yet approved, this must be set to `false` to prevent crashes, otherwise set to `true`. Also controls Planet Minecraft's live/draft status so it stays hidden until the Modrinth project is approved. Does nothing for CurseForge.

---

# The Queue

Planet Minecraft has a limit of how many project updates you can submit per day. If you are submitting updates and you reach this limit, these updates will be submit on CurseForge and Modrinth, but queued for Planet Minecraft. You can then process the queue once your limit has been reset to submit those updates.

The same happens if your Planet Minecraft `pmc_autologin` cookie has expired. The update is queued, and you can process the queue after putting a fresh cookie in your `auth.json`.

## Usage
1. Have a project be added to the queue. You will be told when this happens
1. Double-click `run\queue.bat` to process your queue

---

# Going Live

New Planet Minecraft projects are created as drafts, and are marked with `"live": false` in the `planetminecraft` section of their `project.json`. Set it on a project by hand to add one that was made some other way.

Running `run\live.bat` checks every marked project, and sets it live on Planet Minecraft once its CurseForge or Modrinth project is approved. Projects still waiting on both are listed.