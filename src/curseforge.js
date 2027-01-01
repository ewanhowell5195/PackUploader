function log(message) {
  console.log(`CurseForge: ${message}`)
}

async function error(err, req, nonFatal) {
  const message = `CurseForge: ${err} - ${await req.text()}`
  if (nonFatal) {
    console.error(message)
    return
  }
  throw new Error(message)
}

const categories = {
  "16x": 393,
  "32x": 394,
  "64x": 395,
  "128x": 396,
  "256x": 397,
  "512x and Higher": 398,
  "Data Packs": 5193,
  "Font Packs": 5244
}

const subCategories = {
  animated: 404,
  dataPacks: 5193,
  fontPacks: 5244,
  medieval: 402,
  modSupport: 4465,
  modern: 401,
  photoRealistic: 400,
  steampunk: 399,
  traditional: 403,
  miscellaneous: 405
}

const modCategories = {
  addons: 426,
  addonsAppliedEnergistics2: 4545,
  addonsBloodMagic: 4485,
  addonsBuildcraft: 432,
  addonsCraftTweaker: 4773,
  addonsCreate: 6484,
  addonsFarmersDelight: 10754,
  addonsForestry: 433,
  addonsGalacticraft: 5232,
  addonsIndustrialCraft: 429,
  addonsIntegratedDynamics: 6954,
  addonsKubeJS: 5314,
  addonsRefinedStorage: 9049,
  addonsSkyblock: 6145,
  addonsThaumcraft: 430,
  addonsThermalExpansion: 427,
  addonsTinkersConstruct: 428,
  addonsTwilightForest: 7669,
  adventureAndRpg: 422,
  apiAndLibrary: 421,
  armorToolsAndWeapons: 434,
  bugFixes: 6821,
  cosmetic: 424,
  education: 5299,
  food: 436,
  horror: 10775,
  magic: 419,
  mapAndInformation: 423,
  mcreator: 4906,
  miscellaneous: 425,
  performance: 6814,
  redstone: 4558,
  serverUtility: 435,
  storage: 420,
  technology: 412,
  technologyAutomation: 4843,
  technologyEnergy: 417,
  technologyFarming: 416,
  technologyGenetics: 418,
  technologyItemTransport: 415,
  technologyPlayerTransport: 414,
  technologyProcessing: 413,
  twitchIntegration: 4671,
  utilityQoL: 5191,
  worldGen: 406,
  worldGenBiomes: 407,
  worldGenDimensions: 410,
  worldGenMobs: 411,
  worldGenOresAndResources: 408,
  worldGenStructures: 409
}

const mapCategories = {
  adventure: 248,
  creation: 249,
  gameMap: 250,
  moddedWorld: 4464,
  parkour: 251,
  puzzle: 252,
  survival: 253
}

const datapackCategories = {
  tech: 6951,
  utility: 6953
}

const types = {
  resourcepack: {
    classId: 12,
    path: "texture-packs",
    main: categories,
    additional: subCategories
  },
  mod: {
    classId: 6,
    path: "mc-mods",
    main: modCategories,
    additional: modCategories
  },
  map: {
    classId: 17,
    path: "worlds",
    main: mapCategories,
    additional: mapCategories
  },
  datapack: {
    classId: 6945,
    path: "data-packs",
    main: datapackCategories,
    additional: datapackCategories
  }
}

const loaders = {
  fabric: 7499,
  neoforge: 10150,
  forge: 7498
}

const environments = {
  client: 9638,
  server: 9639
}

const environmentSides = {
  client_only: ["client"],
  singleplayer_only: ["client"],
  dedicated_server_only: ["server"]
}

function environmentVersions() {
  return (environmentSides[project.config.modrinth.environment] ?? ["client", "server"]).map(e => environments[e])
}

function primaryCategory() {
  const id = types[projectType()].main[project.config.curseforge.mainCategory]
  if (!id) {
    throw new Error(`CurseForge: Unknown main category "${project.config.curseforge.mainCategory}" for a ${projectType()}`)
  }
  return id
}

function additionalCategories() {
  const table = types[projectType()].additional
  return Object.entries(project.config.curseforge.additionalCategories).filter(e => e[1]).map(([name]) => {
    if (!table[name]) {
      throw new Error(`CurseForge: Unknown additional category "${name}" for a ${projectType()}`)
    }
    return table[name]
  })
}

function selectVersions(list, target) {
  if (!target.snapshots) {
    list = list.filter(e => !e.name.toLowerCase().endsWith("snapshot"))
  }

  switch (target.type) {
    case "latest":
      return [list[0].id]
    case "exact":
      return [list.find(e => e.name === target.version).id]
    case "after":
      return list.slice(0, list.findIndex(e => e.name === target.version) + 1).map(e => e.id)
    case "range":
      const start = list.findIndex(e => e.name === target.version)
      const end = list.findIndex(e => e.name === target.to)
      return list.slice(Math.min(start, end), Math.max(start, end) + 1).map(e => e.id)
  }
}

async function gameVersions() {
  const headers = {
    "X-Api-Token": auth.curseforge.token
  }

  const typesRequest = await fetch("https://minecraft.curseforge.com/api/game/version-types", { headers })
  if (!typesRequest.ok) {
    await error("Failed getting version types", typesRequest)
  }
  const minecraft = new Set((await typesRequest.json()).filter(e => e.slug.startsWith("minecraft-")).map(e => e.id))

  const versionsRequest = await fetch("https://minecraft.curseforge.com/api/game/versions", { headers })
  if (!versionsRequest.ok) {
    await error("Failed getting version list", versionsRequest)
  }

  return (await versionsRequest.json()).filter(e => minecraft.has(e.gameVersionTypeID) && /^\d+(\.\d+)*(-snapshot)?$/i.test(e.name)).sort((a, b) => {
    const order = compareVersions(b.name.replace(/-snapshot$/i, ""), a.name.replace(/-snapshot$/i, ""))
    return order || /snapshot/i.test(a.name) - /snapshot/i.test(b.name)
  })
}

async function uploadVersions() {
  if (projectType() !== "resourcepack") {
    return gameVersions()
  }

  const versionsRequest = await fetch(`https://authors.curseforge.com/_api/project-files/${project.curseforge.id}/create-project-file-form-data`, {
    headers: {
      cookie: auth.curseforge.cookie
    }
  })

  if (!versionsRequest.ok) {
    await error("Failed getting version list", versionsRequest)
  }

  return versionsRequest.json().then(e => e.versionsData[0].flatMap(e => e.choices))
}

const licenses = {
  "Academic Free License v3.0": 3,
  "Ace3 Style BSD": 162,
  "All Rights Reserved": 1,
  "Apache License version 2.0": 14,
  "Apple Public Source License version 2.0 (APSL)": 15,
  "Attribution-NonCommercial-ShareAlike 4.0 International": 22004,
  "BSD License": 5,
  "Common Development and Distribution License (CDDL)": 550,
  "Creative Commons 4.0": 22002,
  "Creative Commons Attribution-NonCommercial 3.0 Unported": 22001,
  "Eclipse Public License - v 2.0": 22003,
  "GNU Affero General Public License version 3 (AGPLv3)": 10,
  "GNU General Public License version 2 (GPLv2)": 6,
  "GNU General Public License version 3 (GPLv3)": 7,
  "GNU Lesser General Public License version 2.1 (LGPLv2.1)": 8,
  "GNU Lesser General Public License version 3 (LGPLv3)": 9,
  "ISC License (ISCL)": 18,
  "Microsoft Public License (Ms-PL)": 16,
  "Microsoft Reciprocal License (Ms-RL)": 17,
  "MIT License": 4,
  "Mozilla Public License 1.0 (MPL)": 11,
  "Mozilla Public License 1.1 (MPL 1.1)": 13,
  "Mozilla Public License 2.0": 22000,
  "PolyForm Shield License 1.0.0": 22005,
  "Public Domain": 2,
  "WTFPL": 4184,
  "zlib/libpng License": 12
}

async function sodiumRelations() {
  if (!needsSodiumMod()) {
    return
  }
  if (!await curseforge.approved(sodiumMod.curseforge)) {
    log(`Skipped adding ${sodiumMod.slug} as an optional dependency, it is not approved on CurseForge yet`)
    return
  }
  return {
    projects: [{
      slug: sodiumMod.slug,
      type: "optionalDependency"
    }]
  }
}

export default {
  async createProject() {
    // Icon Upload

    const iconForm = new FormData()
    iconForm.append("file", new Blob([config.icon], {
      type: "image/png"
    }), "pack.png")

    const iconRequest = await fetch("https://authors.curseforge.com/_api/projects/game/432/upload-avatar", {
      method: "POST",
      headers: {
        cookie: auth.curseforge.cookie
      },
      body: iconForm
    })

    if (!iconRequest.ok) {
      await error("Icon upload failed", iconRequest)
    }

    const iconURL = await iconRequest.text()

    log("Icon uploaded")

    // Project Creation

    const projectCreationRequest = await fetch("https://authors.curseforge.com/_api/projects", {
      method: "POST",
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: project.config.curseforge.name ?? project.config.name,
        avatarUrl: iconURL,
        summary: project.config.summary,
        description: "placeholder",
        primaryCategoryId: primaryCategory(),
        subCategoryIds: additionalCategories(),
        allowComments: true,
        allowDistribution: projectType() === "mod",
        gameId: 432,
        classId: types[projectType()].classId,
        descriptionType: 1,
        licenseId: licenses[project.config.curseforge.license] ?? 1
      })
    })

    if (!projectCreationRequest.ok) {
      await error("Project creation failed", projectCreationRequest)
    }

    project.curseforge.id = await projectCreationRequest.json().then(e => e.id)

    save()

    log("Project created")

    // Get Project Details

    const projectRequest = await fetch(`https://authors.curseforge.com/_api/projects/${project.curseforge.id}`, {
      headers: {
        cookie: auth.curseforge.cookie
      }
    })

    if (!projectRequest.ok) {
      await error("Failed getting project details", projectRequest)
    }

    project.curseforge.slug = await projectRequest.json().then(e => e.slug)

    save()

    log(`Project URL: ${this.url()}`)

    await new Promise(fulfil => setTimeout(fulfil, 5000))
  },
  url() {
    return `https://www.curseforge.com/minecraft/${types[projectType()].path}/${project.curseforge.slug}`
  },
  async approved(id = project.curseforge.id) {
    const r = await fetch(`https://authors.curseforge.com/_api/projects/${id}`, {
      headers: {
        cookie: auth.curseforge.cookie
      }
    })

    if (!r.ok) {
      await error("Failed getting project details", r)
    }

    // 4 is the author API's Approved status
    return (await r.json()).status === 4
  },
  async prepareMod() {
    const versions = await gameVersions()
    const names = versions.map(e => e.name)

    config.uploads ??= {}
    config.uploads.curseforge = config.files.map(file => {
      const matched = resolveGameVersions(file, "CurseForge", names)
      return {
        file,
        oldest: matched[0],
        label: `${loaderNames[file.loader]} ${versionLabel(matched)}`,
        gameVersions: matched.map(name => versions.find(e => e.name === name).id).concat(loaders[file.loader], environmentVersions()),
        relations: file.dependencies.length ? {
          projects: file.dependencies.map(slug => ({
            slug,
            type: "requiredDependency"
          }))
        } : undefined
      }
    }).sort((a, b) => compareVersions(a.oldest, b.oldest) || a.file.loader.localeCompare(b.file.loader))

    log(`Ready to upload ${config.uploads.curseforge.map(e => `${e.file.name} (${e.label})`).join(", ")}`)
  },
  async uploadFiles() {
    let uploads = config.uploads?.curseforge

    if (projectType() === "mod" && !uploads) {
      await this.prepareMod()
      uploads = config.uploads.curseforge
    }

    if (!uploads) {
      uploads = [{
        file: config.files[0],
        gameVersions: selectVersions(await uploadVersions(), project.config.versions.curseforge),
        relations: await sodiumRelations()
      }]
    }

    for (const upload of uploads) {
      const form = makeForm({
        metadata: {
          displayName: `${project.config.name} - ${releaseName(project.config.version)}${upload.label ? ` (${upload.label})` : ""}`,
          changelog: formatChangelog(upload.file.changelog ?? config.changelog ?? "Initial release", "curseforge"),
          changelogType: "html",
          gameVersions: upload.gameVersions,
          releaseType: "release",
          relations: upload.relations
        }
      })
      form.append("file", new Blob([upload.file.buffer], {
        type: upload.file.name.endsWith(".jar") ? "application/java-archive" : "application/zip"
      }), upload.file.name)

      let uploadRequest
      for (let attempt = 0; attempt < 5; attempt++) {
        uploadRequest = await fetch(`https://minecraft.curseforge.com/api/projects/${project.curseforge.id}/upload-file`, {
          method: "POST",
          headers: {
            "X-Api-Token": auth.curseforge.token
          },
          body: form
        })
        // CurseForge can refuse files with error 1006 for a while after a project is created
        if (uploadRequest.ok || !(await uploadRequest.clone().text()).includes('"errorCode":1006')) break
        log(`${upload.file.name} was refused, retrying`)
        await new Promise(fulfil => setTimeout(fulfil, 5000 * (attempt + 1)))
      }

      if (!uploadRequest.ok) {
        await error(`Failed to upload ${upload.file.name}`, uploadRequest)
      }

      log(`Uploaded ${upload.file.name}${upload.label ? ` (${upload.label})` : ""}`)
    }
  },
  async editFile(version, target, changelog) {
    const headers = {
      cookie: auth.curseforge.cookie
    }

    const name = `${project.config.name} - ${releaseName(version)}`

    const filesRequest = await fetch(`https://authors.curseforge.com/_api/project-files?${new URLSearchParams({
      filter: `{"projectId": ${project.curseforge.id}}`,
      range: "[0, 199]",
      sort: '["DateCreated", "DESC"]'
    })}`, { headers })

    if (!filesRequest.ok) {
      await error("Failed to get project files", filesRequest)
    }

    const file = (await filesRequest.json()).find(e => e.displayName === name)
    if (!file) {
      throw new Error(`CurseForge: No file named "${name}"`)
    }

    const fileRequest = await fetch(`https://authors.curseforge.com/_api/project-files/${project.curseforge.id}/files/${file.id}`, { headers })

    if (!fileRequest.ok) {
      await error(`Failed to get ${name}`, fileRequest)
    }

    const body = Object.assign(await fileRequest.json(), {
      gameVersions: selectVersions(await uploadVersions(), target),
      includeDefaultProjectRelations: true,
      addedProjectRelations: [],
      removedProjectRelations: []
    })

    if (changelog !== undefined) {
      body.changelog = formatChangelog(changelog, "curseforge")
      body.changelogType = 1
    }

    const editRequest = await fetch(`https://authors.curseforge.com/_api/project-files/${project.curseforge.id}/files/${file.id}`, {
      method: "PUT",
      headers: Object.assign({ "Content-Type": "application/json" }, headers),
      body: JSON.stringify(body)
    })

    if (!editRequest.ok) {
      await error(`Failed to edit ${name}`, editRequest)
    }

    const relations = await sodiumRelations()
    if (relations) {
      const relationsRequest = await fetch(`https://minecraft.curseforge.com/api/projects/${project.curseforge.id}/update-file`, {
        method: "POST",
        headers: {
          "X-Api-Token": auth.curseforge.token
        },
        body: makeForm({
          metadata: {
            fileID: file.id,
            relations
          }
        })
      })

      if (!relationsRequest.ok) {
        await error(`Failed to set the relations of ${name}`, relationsRequest)
      }
    }

    log(`Edited ${name}`)
  },
  async uploadImages() {
    for (const image of project.config.images) {
      if (image.thumbnail) continue
      if (onWebsite() && image.logo) continue
      try {
        const imageForm = new FormData()
        imageForm.append("id", project.curseforge.id)
        if (image.logo) {
          imageForm.append("files", new Blob([image.buffer], {
            type: "image/png"
          }), image.file + ".png")
        } else {
          imageForm.append("files", new Blob([image.buffer], {
            type: "image/jpeg"
          }), image.file + ".jpg")
        }

        let imagesRequest
        for (let attempt = 0; attempt < 5; attempt++) {
          imagesRequest = await fetch(`https://authors.curseforge.com/_api/image-attachments/image/${project.curseforge.id}`, {
            method: "POST",
            headers: {
              cookie: auth.curseforge.cookie
            },
            body: imageForm
          })
          if (imagesRequest.status !== 429) break
          log(`Image "${image.file}" was throttled, retrying`)
          await new Promise(fulfil => setTimeout(fulfil, 5000 * (attempt + 1)))
        }

        if (!imagesRequest.ok) {
          await error(`Image "${image.file}" failed to upload`, imagesRequest).catch(e => console.error(e.message))
          continue
        }

        log(`Image "${image.file}" uploaded`)
      } catch (err) {
        console.error(`CurseForge: Image "${image.file}" failed to upload - ` + JSON.stringify(err))
      }
    }

    const imageData = await this.getMedia()

    for (const image of project.config.images) {
      if (image.thumbnail) continue
      if (onWebsite() && image.logo) continue
      const data = imageData.find(e => e.type === 1 && (image.logo ? e.title === "logo.png" : e.title === image.file + ".jpg"))
      if (!data) {
        log(`Image "${image.file}" not found in uploaded media, skipping metadata update`)
        continue
      }
      const r = await fetch(`https://authors.curseforge.com/_api/image-attachments/${project.curseforge.id}`, {
        method: "PUT",
        headers: {
          cookie: auth.curseforge.cookie,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: image.name,
          description: image.description,
          id: data.id,
          isFeatured: image.logo ? false : true,
          type: 1
        })
      })
      if (r.ok) {
        log(`Updated metadata for image "${image.file}"`)
      } else {
        await error(`Failed to update metadata for image "${image.file}"`, r, true)
      }
    }

    await this.setMediaOrder()
  },
  async setMediaOrder() {
    const position = media => {
      if (media.type === 2) return -1
      const index = project.config.images.findIndex(e => media.title === e.name || media.title === e.file + ".jpg")
      return index === -1 ? project.config.images.length : index
    }
    const media = (await this.getMedia()).sort((a, b) => position(a) - position(b))

    const orderRequest = await fetch(`https://authors.curseforge.com/_api/image-attachments/${project.curseforge.id}/update-display-order`, {
      method: "PUT",
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(media.map((e, i) => ({ ...e, displayIndex: i + 1 })))
    })
    if (!orderRequest.ok) {
      await error("Failed to set the gallery order", orderRequest)
    }

    log("Set the gallery order")
  },
  async setImageDetails() {
    const existing = (await this.getMedia()).filter(e => e.type === 1 && e.title !== "logo.png" && e.title !== "Project Logo")
    const images = project.config.images.filter(e => !e.thumbnail && !e.logo)

    if (existing.length !== images.length) {
      throw new Error(`CurseForge: has ${existing.length} images but the project has ${images.length}, so they cannot be paired up`)
    }

    for (const [i, image] of images.entries()) {
      const r = await fetch(`https://authors.curseforge.com/_api/image-attachments/${project.curseforge.id}`, {
        method: "PUT",
        headers: {
          cookie: auth.curseforge.cookie,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: image.name,
          description: image.description,
          id: existing[i].id,
          isFeatured: true,
          type: 1
        })
      })
      if (!r.ok) {
        await error(`Failed to update metadata for image "${image.file}"`, r)
      }
      log(`Updated metadata for image "${image.file}"`)
    }
  },
  async uploadIcon() {
    const iconForm = new FormData()
    iconForm.append("id", project.curseforge.id)
    iconForm.append("file", new Blob([config.icon], {
      type: "image/png"
    }), "pack.png")

    const iconRequest = await fetch(`https://authors.curseforge.com/_api/projects/${project.curseforge.id}/upload-avatar`, {
      method: "POST",
      headers: {
        cookie: auth.curseforge.cookie
      },
      body: iconForm
    })
    if (!iconRequest.ok) {
      await error("Failed to upload icon", iconRequest)
    }

    log("Icon uploaded")

    const updateRequest = await fetch(`https://authors.curseforge.com/_api/projects/${project.curseforge.id}/update-details`, {
      method: "PUT",
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: project.config.curseforge.name ?? project.config.name,
        avatarUrl: await iconRequest.text(),
        slug: project.curseforge.slug,
        allowComments: true,
        enableProjectPages: false,
        primaryCategoryId: primaryCategory(),
        summary: project.config.summary
      })
    })
    if (!updateRequest.ok) {
      await error("Failed to upload icon", updateRequest)
    }

    log("Icon set")
  },
  async getMedia() {
    const mediaDataRequest = await fetch(`https://authors.curseforge.com/_api/image-attachments/${project.curseforge.id}?filter=%7B%7D&range=%5B0%2C99%5D&sort=%5B%22id%22%2C%22DESC%22%5D`, {
      headers: {
        cookie: auth.curseforge.cookie
      }
    })

    if (!mediaDataRequest.ok) {
      await error("Failed to get media data", mediaDataRequest)
    }

    return mediaDataRequest.json()
  },
  async removeImages() {
    const images = await this.getMedia()
    for (const image of images) {
      if (image.type !== 1) continue
      const deleteRequest = await fetch(`https://authors.curseforge.com/_api/image-attachments/${project.curseforge.id}/${image.id}/1`, {
        method: "DELETE",
        headers: {
          cookie: auth.curseforge.cookie
        }
      })
      if (!deleteRequest.ok) {
        await error(`Failed to remove image "${image.title}"`, deleteRequest)
      }
      log(`Removed image "${image.title}"`)
    }
  },
  async setDetails() {
    const sourceRequest = await fetch(`https://authors.curseforge.com/_api/project-source/source/${project.curseforge.id}`, {
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      }
    })
    if (!sourceRequest.ok) {
      await error("Failed to get GitHub link", sourceRequest)
    }
    const existingGithub = (await sourceRequest.json()).sourceHostUrl

    if (project.config.github && existingGithub !== project.config.github) {
      const r = await fetch(`https://authors.curseforge.com/_api/project-source/${project.curseforge.id}/update`, {
        method: "PUT",
        headers: {
          cookie: auth.curseforge.cookie,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          sourceHostUrl: project.config.github,
          sourceHost: 3,
          packagerMode: 1
        })
      })
      if (!r.ok) {
        await error("Failed to update GitHub link", r)
      }
      log("GitHub link updated")
    } else if (existingGithub && !project.config.github) {
      const r = await fetch(`https://authors.curseforge.com/_api/project-source/${project.curseforge.id}/update`, {
        method: "PUT",
        headers: {
          cookie: auth.curseforge.cookie,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          sourceHostUrl: null,
          sourceHost: 1,
          packagerMode: 1
        })
      })
      if (!r.ok) {
        await error("Failed to remove GitHub link", r)
      }
      log("GitHub link removed")
    }

    const socialTypes = {
      mastodon: 1,
      discord: 2,
      website: 3,
      facebook: 4,
      twitter: 5,
      instagram: 6,
      patreon: 7,
      twitch: 8,
      reddit: 9,
      youtube: 10,
      tiktok: 11,
      pinterest: 12,
      github: 13,
      bluesky: 14
    }

    const licenseRequest = await fetch(`https://authors.curseforge.com/_api/project-license/${project.curseforge.id}/update`, {
      method: "PUT",
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        licenseId: licenses[project.config.curseforge.license] ?? 1
      })
    })
    if (licenseRequest.ok) {
      log("License set")
    } else {
      await error("Failed to set license", licenseRequest, true)
    }

    const donationTypes = {
      none: -1,
      paypal: 1,
      paypalHosted: 2,
      patreon: 6,
      github: 7,
      kofi: 8,
      buyMeACoffee: 9
    }

    const updateRequest = await fetch(`https://authors.curseforge.com/_api/projects/${project.curseforge.id}/update-details`, {
      method: "PUT",
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: project.config.curseforge.name ?? project.config.name,
        slug: project.curseforge.slug,
        allowComments: true,
        enableProjectPages: false,
        primaryCategoryId: primaryCategory(),
        subCategoryIds: additionalCategories(),
        summary: project.config.summary,
        donationTypeId: donationTypes[settings.curseforge.donation.type],
        donationIdentifier: settings.curseforge.donation.type === "none" ? "" : settings.curseforge.donation.value,
        links: Object.entries(settings.curseforge.socials).filter(e => e[1]).map(([k, v]) => ({
          type: socialTypes[k],
          url: v
        }))
      })
    })
    if (!updateRequest.ok) {
      await error("Failed to upload details", updateRequest)
    }

    log("Details updated")

    const imageData = await this.getMedia()
    let skip
    const existingVideos = imageData.filter(e => e.type === 2)
    for (const existing of existingVideos) {
      const id = existing.url.split("?")[0].split("/").at(-1)
      if (project.config.video === id && !skip) {
        skip = true
      } else {
        const deleteRequest = await fetch(`https://authors.curseforge.com/_api/image-attachments/${project.curseforge.id}/${existing.id}/2`, {
          method: "DELETE",
          headers: {
            cookie: auth.curseforge.cookie
          }
        })
        const mode = project.config.video === id && skip ? "duplicate" : "old"
        if (!deleteRequest.ok) {
          await error(`Failed to remove ${mode} video "https://youtu.be/${id}"`, deleteRequest)
        }
        log(`Removed ${mode} video "https://youtu.be/${id}"`)
      }
    }
    if (project.config.video && !skip) {
      const videoRequest = await fetch(`https://authors.curseforge.com/_api/image-attachments/external-link/${project.curseforge.id}`, {
        method: "POST",
        headers: {
          cookie: auth.curseforge.cookie,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: `${project.config.name} Video`,
          url: `https://www.youtube.com/embed/${project.config.video}`,
          thumbnailUrl: `https://img.youtube.com/vi/${project.config.video}/maxresdefault.jpg`
        })
      })
      if (!videoRequest.ok) {
        await error("Failed to update video", videoRequest)
      }

      log(`Video updated`)

      const videoData = await videoRequest.json()

      const metadataRequest = await fetch(`https://authors.curseforge.com/_api/image-attachments/${project.curseforge.id}`, {
        method: "PUT",
        headers: {
          cookie: auth.curseforge.cookie,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: `${project.config.name} Video`,
          id: videoData.result.attachmentId,
          isFeatured: true,
          type: 2
        })
      })
      if (metadataRequest.ok) {
        log(`Updated metadata for video`)
      } else {
        await error("Failed to update metadata for video", metadataRequest, true)
      }

      await this.setMediaOrder()
    }

    let html
    let htmlPath = path.join("projects", project.config.id, "templates", "curseforge.html")
    if (fs.existsSync(htmlPath)) {
      html = fs.readFileSync(htmlPath, "utf-8")
    } else {
      html = fs.readFileSync(path.join("templates", "curseforge.html"), "utf-8")
    }

    html = html.replace(/{{\s*snippet:([a-z0-9_-]+)\s*}}/gi, (m, name) => readSnippet("curseforge", name, ".html"))

    const replacements = Array.from(html.matchAll(/{{\s*([a-z0-9_.\[\]]+)\s*}}/gi))

    for (const replacement of replacements) {
      let str = ""
      if (replacement[1] === "description") {
        str += formatDescription("curseforge") ?? descriptionParagraphs().map(e => `<p>${formatInline(e, "curseforge").replaceAll("\n", "<br>")}</p>`).join("")
      } else if (replacement[1] === "images") {
        const images = project.config.images.filter(e => e.embed)
        for (const image of images) {
          const url = imageData.find(e => e.type === 1 && (e.title === image.file + ".jpg" || e.title === image.name))?.url
          if (!url) {
            throw new Error(`CurseForge: Image "${image.file}" is embedded in the description but is not in the gallery`)
          }
          str += `<br><img src="${url}" width="${project.config.imageWidths ?? settings.imageWidths ?? 600}" alt="${image.name}"><br>`
        }
      } else if (replacement[1] === "logo") {
        const logo = imageData.find(e => e.type === 1 && (e.title === "logo.png" || e.title === "Project Logo"))?.url
        if (project.config.images.some(e => e.logo) && (logo || onWebsite())) {
          if (onWebsite()) {
            str = `<img src="https://ewanhowell.com/assets/images/${ewanhowell.folder()}/${project.config.id}/logo.webp" width="${await ewanhowell.getLogoWidth()}" alt="${project.config.name} Logo"><br><br>`
          } else {
            str = `<img src="${logo}" width="${project.config.logoWidth ?? settings.logoWidth ?? 700}" alt="${project.config.name} Logo"><br><br>`
          }
        } else {
          str = `<h1 style="font-size: 3ic; font-weight: 700; text-decoration: underline; display: inline-block;">${project.config.name}</h1>`
        }
      } else {
        str = getReplacementPath(config, replacement[1]) ?? getReplacementPath(settings.templateDefaults, replacement[1])
        if (typeof str !== "string") {
          str = "undefined"
        }
        str = formatInline(str, "curseforge")
      }
      html = html.replaceAll(replacement[0], str)
    }

    const r = await fetch(`https://authors.curseforge.com/_api/projects/description/${project.curseforge.id}`, {
      method: "PUT",
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        description: html,
        descriptionType: 1
      })
    })

    if (!r.ok) {
      await error("Failed to write description", r)
    }

    log("Written description")
  },
  async import() {
    const projectRequest = await fetch(`https://authors.curseforge.com/_api/projects/${project.curseforge.id}`, {
      headers: {
        cookie: auth.curseforge.cookie
      }
    })
    if (!projectRequest.ok) {
      await error("Failed getting project details", projectRequest)
    }
    const data = await projectRequest.json()

    if (data.classId !== types[projectType()].classId) {
      throw new Error(`CurseForge: "${data.name}" is in ${data.className}, which is not where a ${projectType()} goes. Set the right type in import.json`)
    }

    const sourceRequest = await fetch(`https://authors.curseforge.com/_api/project-source/source/${project.curseforge.id}`, {
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      }
    })
    if (!sourceRequest.ok) {
      await error("Failed to get GitHub link", sourceRequest)
    }

    const licenseRequest = await fetch(`https://authors.curseforge.com/_api/project-license/license/${project.curseforge.id}`, {
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      }
    })
    if (!licenseRequest.ok) {
      await error("Failed to get license", licenseRequest)
    }
    const license = (await licenseRequest.json()).licenseId

    const filesRequest = await fetch(`https://authors.curseforge.com/_api/project-files?${new URLSearchParams({
      filter: `{"projectId": ${project.curseforge.id}}`,
      range: "[0, 0]",
      sort: '["DateCreated", "DESC"]'
    })}`, {
      headers: {
        cookie: auth.curseforge.cookie,
        "Content-Type": "application/json"
      }
    })
    if (!filesRequest.ok) {
      await error("Failed to get project files", filesRequest)
    }
    const files = await filesRequest.json()

    const media = await this.getMedia()

    config.name = data.name
    config.summary = data.summary
    config.description = [data.summary]
    config.video = media.find(e => e.type === 2)?.url.split("?")[0].split("/").at(-1) ?? false
    config.github = (await sourceRequest.json()).sourceHostUrl ?? false
    
    const gameVersion = files[0]?.gameVersions[0]?.Label ?? null
    if (!files[0]) config.version = "0.0.0"
    if (projectType() === "map") {
      config.versions = {
        curseforge: {
          type: "exact",
          version: gameVersion
        }
      }
      if (files[0]) {
        config.version = files[0].displayName.startsWith(`${data.name} - `) ? files[0].displayName.slice(data.name.length + 3) : gameVersion
      }
    } else {
      config.versions = {
        curseforge: {
          type: "exact",
          version: gameVersion
        },
        planetminecraft: {
          type: "exact",
          version: gameVersion
        },
        modrinth: {
          type: "exact",
          version: gameVersion
        }
      }
    }

    const table = types[projectType()]
    config.curseforge.mainCategory = Object.entries(table.main).find(e => e[1] === data.primaryCategoryId)[0]
    config.curseforge.additionalCategories = Object.fromEntries(Object.entries(table.additional).map(([k, v]) => [k, data.subCategoryIds.includes(v) || 0]))
    config.curseforge.license = Object.entries(licenses).find(e => e[1] === license)[0]

    log(`Downloading image: pack.png`)
    await sharp(await fetch(data.avatarUrl).then(e => e.arrayBuffer())).png().toFile(path.join("projects", project.config.id, "pack.png"))
    
    if (!onWebsite()) {
      config.images = media.filter(e => e.type === 1 && e.title !== "Project Thumbnail" && e.title !== "Project Logo").map((e, i) => ({
        name: e.title || e.url.split("/").at(-1).split(".").slice(0, -1).join(".").split("-").slice(0, -1).join("_").split("_").map(e => e.charAt(0).toUpperCase() + e.slice(1)).join(" "),
        description: e.description || e.title,
        file: e.title.toLowerCase().replaceAll(" ", "_").replace(/[^a-z0-9_]/g, "") || e.url.split("/").at(-1).split(".").slice(0, -1).join(".").split("-").slice(0, -1).join("_"),
        embed: i < 3 ? true : undefined,
        featured: i ? undefined : true
      }))
      for (const image of media.filter(e => e.type === 1)) {
        let name, imgPath
        if (image.title === "Project Thumbnail") {
          name = "thumbnail.png"
          imgPath = path.join(projectPath, name)
        } else if (image.title === "Project Logo") {
          name = "logo.png"
          imgPath = path.join(projectPath, name)
        } else {
          name = image.title.toLowerCase().replaceAll(" ", "_").replace(/[^a-z0-9_]/g, "") + ".png"
          imgPath = path.join(projectPath, "images", name)
        }
        log(`Downloading image: ${name}`)
        await sharp(await fetch(image.url).then(e => e.arrayBuffer())).png().toFile(imgPath)
      }
    }
  }
}