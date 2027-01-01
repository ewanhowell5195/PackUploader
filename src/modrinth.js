function log(message) {
  console.log(`Modrinth: ${message}`)
}

function error(err, res) {
  if (typeof res === "string") {
    throw new Error(`Modrinth: ${err} - ${res}`)
  } else {
    throw new Error(`Modrinth: ${err} - ${JSON.stringify(res)}`)
  }
}

const licenses = {
  "All Rights Reserved/No License": "LicenseRef-All-Rights-Reserved",
  "Apache License 2.0": "Apache-2.0",
  'BSD 2-Clause "Simplified" License': "BSD-2-Clause",
  'BSD 3-Clause "New" or "Revised" License': "BSD-3-Clause",
  "CC Zero (Public Domain equivalent)": "CC0-1.0",
  "CC-BY 4.0": "CC-BY-4.0",
  "CC-BY-NC 4.0": "CC-BY-NC-4.0",
  "CC-BY-NC-ND 4.0": "CC-BY-NC-ND-4.0",
  "CC-BY-NC-SA 4.0": "CC-BY-NC-SA-4.0",
  "CC-BY-ND 4.0": "CC-BY-ND-4.0",
  "CC-BY-SA 4.0": "CC-BY-SA-4.0",
  "GNU Affero General Public License v3": "AGPL-3.0",
  "GNU General Public License v2": "GPL-2.0",
  "GNU General Public License v3": "GPL-3.0",
  "GNU Lesser General Public License v2.1": "LGPL-2.1",
  "GNU Lesser General Public License v3": "LGPL-3.0",
  "ISC License": "ISC",
  "MIT License": "MIT",
  "Mozilla Public License 2.0": "MPL-2.0",
  "zlib License": "Zlib"
}

const environments = {
  client_and_server: ["required", "required"],
  client_only: ["required", "unsupported"],
  client_only_server_optional: ["required", "optional"],
  singleplayer_only: ["required", "unsupported"],
  server_only: ["optional", "required"],
  server_only_client_optional: ["optional", "required"],
  dedicated_server_only: ["unsupported", "required"],
  client_or_server: ["optional", "optional"],
  client_or_server_prefers_both: ["optional", "optional"]
}

function sides() {
  switch (projectType()) {
    case "mod":
      return environments[project.config.modrinth.environment]
    case "datapack":
      return environments.server_only
    default:
      return ["required", "unsupported"]
  }
}

function packLoaders() {
  if (projectType() === "datapack") return ["datapack"]
  return packHasShaders(config.files[0].buffer) ? ["minecraft", "vanilla"] : ["minecraft"]
}

async function selectVersions(target) {
  let list = await fetch("https://api.modrinth.com/v2/tag/game_version").then(e => e.json())

  if (!target.snapshots) {
    list = list.filter(e => e.version_type === "release")
  }

  switch (target.type) {
    case "latest":
      return [list[0].version]
    case "exact":
      return [list.find(e => e.version === target.version).version]
    case "after":
      return list.slice(0, list.findIndex(e => e.version === target.version) + 1).map(e => e.version)
    case "range":
      const start = list.findIndex(e => e.version === target.version)
      const end = list.findIndex(e => e.version === target.to)
      return list.slice(Math.min(start, end), Math.max(start, end) + 1).map(e => e.version)
  }
}

function sodiumDependencies() {
  return [{
    project_id: sodiumMod.modrinth,
    dependency_type: "optional"
  }]
}

function commentButtons() {
  const sites = []
  if (project.planetminecraft?.id) {
    sites.push({ name: "Planet Minecraft", image: "planetminecraft", url: `${planetminecraft.url()}/#resource-commenting` })
  }
  if (project.curseforge?.id) {
    sites.push({ name: "CurseForge", image: "curseforge", url: `${curseforge.url()}/comments` })
  }
  if (!sites.length) {
    return ""
  }
  const buttons = sites.map(e => `<a href="${e.url}"><img src="${settings.templateDefaults.commentImages}/${e.image}.png" width="104" alt="Comment on ${e.name}"></a>`)
  return `\n\n<br>\n\n### Leave a comment!\n\n${buttons.join("&nbsp;&nbsp;&nbsp;")}`
}

export default {
  environments,
  url() {
    return `https://modrinth.com/${projectType()}/${project.modrinth.slug}`
  },
  async approved() {
    const r = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}`, {
      headers: {
        Authorization: auth.modrinth
      }
    })

    if (!r.ok) {
      error("Failed getting project details", `${r.status} ${await r.text()}`)
    }

    return (await r.json()).status === "approved"
  },
  async createProject() {
    const slug = project.modrinth.slug ?? project.config.id
    const taken = await fetch(`https://api.modrinth.com/v2/project/${slug}`, {
      headers: {
        Authorization: auth.modrinth
      }
    })

    if (taken.ok) {
      error("Cannot create project", `the slug "${slug}" is taken. Pick another one and set it as modrinth.slug in the project`)
    }

    if (taken.status !== 404) {
      error("Cannot create project", `checking whether the slug "${slug}" is free returned ${taken.status}`)
    }

    const form = makeForm({
      data: {
        slug,
        title: project.config.name,
        description: project.config.modrinth.summary ?? project.config.summary,
        categories: Object.entries(project.config.modrinth.tags).filter(e => e[1] === "featured").map(e => e[0]),
        additional_categories: Object.entries(project.config.modrinth.tags).filter(e => e[1] && e[1] !== "featured").map(e => e[0]),
        client_side: sides()[0],
        server_side: sides()[1],
        body: "placeholder",
        issues_url: project.config.github ? project.config.github.replace(/\/+$/, "") + "/issues" : undefined,
        source_url: project.config.github || undefined,
        discord_url: settings.modrinth.discord,
        license_id: licenses[project.config.modrinth.license] ?? "LicenseRef-All-Rights-Reserved",
        project_type: projectType() === "datapack" ? "mod" : projectType(),
        is_draft: true,
        initial_versions: []
      }
    })

    form.append("icon", new Blob([config.icon], {
      type: "image/png"
    }), "pack.png")

    const r = await fetch("https://api.modrinth.com/v2/project", {
      method: "POST",
      headers: {
        Authorization: auth.modrinth
      },
      body: form
    }).then(e => e.json())

    // an unlisted or archived project can hold a slug without being visible to the lookup above
    if (r.description?.includes("Slug is already taken")) {
      error("Cannot create project", `the slug "${slug}" is taken. Pick another one and set it as modrinth.slug in the project`)
    }

    if (r.error) {
      error("Failed to create project", r)
    }

    project.modrinth.id = r.id
    project.modrinth.slug = r.slug

    save()

    log("Project created")
    log(`Project URL: https://modrinth.com/project/${project.modrinth.slug}`)
  },
  async prepareMod() {
    const versionsRequest = await fetch("https://api.modrinth.com/v2/tag/game_version")
    if (!versionsRequest.ok) {
      error("Failed getting version list", await versionsRequest.text())
    }
    const names = (await versionsRequest.json()).map(e => e.version)

    const dependencies = {}
    for (const slug of new Set(config.files.flatMap(e => e.dependencies))) {
      const r = await fetch(`https://api.modrinth.com/v2/project/${slug}`)
      if (!r.ok) {
        error(`Cannot find the dependency "${slug}"`, `there is no Modrinth project with that slug (${r.status})`)
      }
      dependencies[slug] = (await r.json()).id
    }

    config.uploads ??= {}
    config.uploads.modrinth = config.files.map(file => {
      const matched = resolveGameVersions(file, "Modrinth", names)
      return {
        file,
        gameVersions: matched,
        oldest: matched[0],
        label: `${loaderNames[file.loader]} ${versionLabel(matched)}`,
        versionNumber: `${project.config.version}+${file.loader}-${versionLabel(matched)}`,
        dependencies: file.dependencies.map(slug => ({
          project_id: dependencies[slug],
          dependency_type: "required"
        }))
      }
    }).sort((a, b) => compareVersions(a.oldest, b.oldest) || a.file.loader.localeCompare(b.file.loader))

    log(`Ready to upload ${config.uploads.modrinth.map(e => `${e.file.name} (${e.label})`).join(", ")}`)
  },
  async uploadFiles() {
    if (projectType() === "mod") {
      if (!config.uploads?.modrinth) {
        await this.prepareMod()
      }

      for (const upload of config.uploads.modrinth) {
        const form = makeForm({
          data: {
            name: `${project.config.name} ${project.config.version} (${upload.label})`,
            version_number: upload.versionNumber,
            changelog: formatChangelog(upload.file.changelog ?? config.changelog ?? "Initial release", "modrinth"),
            dependencies: upload.dependencies,
            game_versions: upload.gameVersions,
            version_type: "release",
            loaders: [upload.file.loader],
            environment: project.config.modrinth.environment,
            featured: false,
            project_id: project.modrinth.id,
            file_parts: ["file"],
            primary_file: "file"
          }
        })

        form.append("file", new Blob([upload.file.buffer], {
          type: "application/java-archive"
        }), upload.file.name)

        const r = await fetch("https://api.modrinth.com/v2/version", {
          method: "POST",
          headers: {
            Authorization: auth.modrinth
          },
          body: form
        }).then(e => e.json())

        if (r.error) {
          error(`Failed to upload ${upload.file.name}`, r)
        }

        log(`Uploaded ${upload.file.name} (${upload.label})`)
      }
      return
    }

    const versions = await selectVersions(project.config.versions.modrinth)

    const form = makeForm({
      data: {
        name: project.config.name,
        version_number: project.config.version.toString(),
        changelog: formatChangelog(config.changelog ?? "Initial release", "modrinth"),
        dependencies: needsSodiumMod() ? sodiumDependencies() : [],
        game_versions: versions,
        version_type: "release",
        loaders: packLoaders(),
        featured: false,
        project_id: project.modrinth.id,
        file_parts: ["file"],
        primary_file: "file"
      }
    })

    form.append("file", new Blob([config.files[0].buffer], {
      type: "application/zip"
    }), config.files[0].name)

    const r = await fetch("https://api.modrinth.com/v2/version", {
      method: "POST",
      headers: {
        Authorization: auth.modrinth
      },
      body: form
    }).then(e => e.json())

    if (r.error) {
      error("Failed to upload pack", r)
    }

    log("Pack uploaded")
  },
  async editVersion(version, target, changelog) {
    const versionsRequest = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}/version`, {
      headers: {
        Authorization: auth.modrinth
      }
    })

    if (!versionsRequest.ok) {
      error("Failed getting project versions", `${versionsRequest.status} ${await versionsRequest.text()}`)
    }

    const existing = (await versionsRequest.json()).find(e => e.version_number === version.toString())
    if (!existing) {
      throw new Error(`Modrinth: No version ${version}`)
    }

    const body = {
      game_versions: await selectVersions(target)
    }

    if (needsSodiumMod()) {
      body.dependencies = existing.dependencies.filter(e => e.project_id !== sodiumMod.modrinth).concat(sodiumDependencies())
    }

    if (changelog !== undefined) {
      body.changelog = formatChangelog(changelog, "modrinth")
    }

    const r = await fetch(`https://api.modrinth.com/v2/version/${existing.id}`, {
      method: "PATCH",
      headers: {
        Authorization: auth.modrinth,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    })

    if (!r.ok) {
      error(`Failed to edit version ${version}`, `${r.status} ${await r.text()}`)
    }

    log(`Edited version ${version}`)
  },
  async uploadImages(images) {
    const duplicates = []
    for (const image of images ?? project.config.images) {
      if (image.thumbnail || (onWebsite() && image.logo)) continue
      const ordering = project.config.images.indexOf(image)
      const r = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}/gallery?ext=png&featured=${!!image.featured}&title=${encodeURIComponent(image.name)}&description=${encodeURIComponent(image.description)}&ordering=${ordering}`, {
        method: "POST",
        headers: {
          Authorization: auth.modrinth,
          "Content-Type": "image/png"
        },
        body: new Blob([image.buffer], {
          type: "image/jpg"
        })
      })
      if (!r.ok) {
        const message = await r.text()
        if (message.includes("duplicate gallery images")) {
          duplicates.push(image)
          continue
        }
        error(`Failed to upload image "${image.file}"`, message)
      }
      log(`Uploaded image "${image.file}"`)
    }

    if (duplicates.length) {
      const gallery = await this.getImages()
      for (const image of duplicates) {
        const existing = gallery.find(e => e.title === image.name)
        if (!existing) {
          error(`Failed to update image "${image.file}"`, "It is already in the gallery under another name")
        }
        await this.updateImage(existing.url, image, project.config.images.indexOf(image))
      }
    }

    return duplicates
  },
  async uploadIcon() {
    const r = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}/icon?ext=png`, {
      method: "PATCH",
      headers: {
        Authorization: auth.modrinth,
        "Content-Type": "image/png"
      },
      body: config.icon
    })

    if (r.error) {
      error("Failed to upload icon", r)
    }

    log("Icon set")
  },
  getImages() {
    return fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}`, {
      headers: {
        Authorization: auth.modrinth
      }
    }).then(e => e.json()).then(e => e.gallery)
  },
  async setImageDetails() {
    const gallery = await this.getImages()
    const images = project.config.images.filter(e => !e.thumbnail && !(onWebsite() && e.logo))

    if (gallery.length !== images.length) {
      error("Failed to update image details", `Modrinth has ${gallery.length} images but the project has ${images.length}, so they cannot be paired up`)
    }

    for (const [i, image] of images.entries()) {
      await this.updateImage(gallery[i].url, image, i)
    }
  },
  async updateImage(imageUrl, image, ordering) {
    const url = new URL(`https://api.modrinth.com/v2/project/${project.modrinth.id}/gallery`)
    url.searchParams.set("url", imageUrl)
    url.searchParams.set("title", image.name)
    url.searchParams.set("description", image.description)
    url.searchParams.set("featured", !!image.featured)
    url.searchParams.set("ordering", ordering)
    const r = await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: auth.modrinth
      }
    })
    if (!r.ok) {
      error(`Failed to update image "${image.file}"`, await r.text())
    }
    log(`Updated details for image "${image.file}"`)
  },
  async removeImages(images) {
    images ??= await this.getImages()
    for (const image of images) {
      const deleteRequest = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}/gallery?url=${image.url}`, {
        method: "DELETE",
        headers: {
          Authorization: auth.modrinth
        }
      })
      if (!deleteRequest.ok) {
        error(`Failed to remove image "${image.title}"`, `${deleteRequest.status} ${await deleteRequest.text()}`)
      }
      log(`Removed image "${image.title}"`)
    }
  },
  async setDetails(live) {
    const gallery = await this.getImages()

    let markdown
    let markdownPath = path.join("projects", project.config.id, "templates", "modrinth.md")
    if (fs.existsSync(markdownPath)) {
      markdown = fs.readFileSync(markdownPath, "utf-8")
    } else {
      markdown = fs.readFileSync(path.join("templates", "modrinth.md"), "utf-8")
    }

    markdown = markdown.replace(/{{\s*snippet:([a-z0-9_-]+)\s*}}/gi, (m, name) => readSnippet("modrinth", name, ".md"))

    const replacements = Array.from(markdown.matchAll(/{{\s*([a-z0-9_.\[\]]+)\s*}}/gi))

    for (const replacement of replacements) {
      let str = ""
      if (replacement[1] === "description") {
        str = formatDescription("modrinth") ?? descriptionParagraphs().map(e => formatInline(e, "modrinth") + "\n\n").join("").trim()
      } else if (replacement[1] === "images") {
        const images = project.config.images.filter(e => e.embed)
        for (const image of images) {
          const url = gallery.find(e => e.title === image.name)?.raw_url
          if (!url) {
            throw new Error(`Modrinth: Image "${image.file}" is embedded in the description but is not in the gallery`)
          }
          str += `<img src="${url}" width="600" alt="${image.name}"><br><br>\n`
        }
        str = str.trim()
      } else if (replacement[1] === "video") {
        if (project.config.video) {
          str = `<iframe src="https://www.youtube.com/embed/${project.config.video}" width="${project.config.imageWidths ?? settings.imageWidths ?? 600}" title="${project.config.name} showcase video" allowfullscreen="allowfullscreen"></iframe><br><br><br>\n\n`
        }
      } else if (replacement[1] === "comments") {
        str = commentButtons()
      } else if (replacement[1] === "logo") {
        const logo = gallery.find(e => e.title === "Project Logo")?.raw_url
        if (project.config.images.some(e => e.logo) && (logo || onWebsite())) {
          if (onWebsite()) {
            str += `<img src="https://ewanhowell.com/assets/images/${ewanhowell.folder()}/${project.config.id}/logo.webp?rnd=${Math.random()}" width="${await ewanhowell.getLogoWidth()}" alt="${project.config.name} Logo"><br>`
          } else {
            str += `<img src="${logo}" width="${project.config.logoWidth ?? settings.logoWidth ?? 700}" alt="${project.config.name} Logo"><br>`
          }
        } else {
          str = "# " + project.config.name
        }
      } else {
        str = getReplacementPath(config, replacement[1]) ?? getReplacementPath(settings.templateDefaults, replacement[1])
        if (typeof str !== "string") {
          str = "undefined"
        }
        str = formatInline(str, "modrinth")
      }
      markdown = markdown.replaceAll(replacement[0], str)
    }

    const donationTypes = {
      buyMeACoffee: {
        id: "bmac",
        name: "Buy Me A Coffee"
      },
      github: {
        id: "github",
        name: "GitHub Sponsors"
      },
      kofi: {
        id: "ko-fi",
        name: "Ko-fi"
      },
      other: {
        id: "other",
        name: "Other"
      },
      patreon: {
        id: "patreon",
        name: "Patreon"
      },
      paypal: {
        id: "paypal",
        name: "PayPal"
      }
    }

    const donationUrls = Object.entries(settings.modrinth.donation).filter(e => e[1]).map(([k, v]) => ({
      id: donationTypes[k].id,
      platform: donationTypes[k].name,
      url: v
    }))

    const r = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}`, {
      method: "PATCH",
      headers: {
        Authorization: auth.modrinth,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: project.config.name,
        description: project.config.modrinth.summary ?? project.config.summary,
        categories: Object.entries(project.config.modrinth.tags).filter(e => e[1] === "featured").map(e => e[0]),
        additional_categories: Object.entries(project.config.modrinth.tags).filter(e => e[1] && e[1] !== "featured").map(e => e[0]),
        body: markdown,
        donation_urls: donationUrls.length ? donationUrls : undefined,
        issues_url: project.config.github ? project.config.github.replace(/\/+$/, "") + "/issues" : undefined,
        source_url: project.config.github || undefined,
        discord_url: settings.modrinth.discord,
        license_id: project.config.modrinth.license ? licenses[project.config.modrinth.license] ?? "LicenseRef-All-Rights-Reserved" : undefined,
        requested_status: "approved",
        status: !live ? "processing" : undefined
      })
    })

    if (!r.ok) {
      error("Failed to write Description", await r.text())
    }

    log("Written description")
  },
  async import() {
    const dataRequest = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}`, {
      headers: {
        Authorization: auth.modrinth,
        "Content-Type": "application/json"
      }
    })
    if (!dataRequest.ok) {
      error("Failed to get project", await dataRequest.text())
    }
    const data = await dataRequest.json()

    const type = data.loaders.length && data.loaders.every(e => e === "datapack") ? "datapack" : data.project_type

    if (type !== projectType()) {
      error("Cannot import project", `"${data.title}" is a ${type}, not a ${projectType()}. Set the right type in import.json`)
    }

    config.versions.modrinth.version = data.game_versions.at(-1)

    for (const category of data.categories) {
      config.modrinth.tags[category] = "featured"
    }

    for (const category of data.additional_categories) {
      config.modrinth.tags[category] = true
    }

    config.modrinth.license = Object.entries(licenses).find(e => e[1] === data.license.id)?.[0] ?? null

    if (!project.curseforge.id) {
      config.name = data.title
      config.summary = data.description
      config.description = [data.description]
      config.video = data.body.match(/src="https:\/\/www\.youtube\.com\/embed\/([A-Za-z0-9_-]+)"/)?.[1] ?? false
      
      if (data.source_url?.includes("github.com")) {
        config.github = data.source_url
      }

      const versionsRequest = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}/version`, {
        headers: {
          Authorization: auth.modrinth,
          "Content-Type": "application/json"
        }
      })
      if (!versionsRequest.ok) {
        error("Failed to get project files", await versionsRequest.text())
      }
      const versions = await versionsRequest.json()

      config.version = versions[0]?.version_number ?? "0.0.0"

      config.versions = {
        curseforge: {
          type: "exact",
          version: data.game_versions.at(-1)
        },
        planetminecraft: {
          type: "exact",
          version: data.game_versions.at(-1)
        },
        modrinth: {
          type: "exact",
          version: data.game_versions.at(-1)
        }
      }

      const iconPath = path.join("projects", project.config.id, "pack.png")
      if (!fs.existsSync(iconPath)) {
        log(`Downloading image: pack.png`)
        await sharp(await fetch(data.icon_url).then(e => e.arrayBuffer())).png().toFile(iconPath)
      }

      if (onWebsite()) {
        const hasFeatured = data.gallery.some(e => e.featured)
        config.images = data.gallery.filter(e => e.title !== "Project Logo").map((e, i) => ({
          name: e.title,
          description: e.description || e.title,
          file: e.title.toLowerCase().replaceAll(" ", "_").replace(/[^a-z0-9_]/g, ""),
          embed: i < 3 ? true : undefined,
          featured: (hasFeatured ? e.featured : !i) ? true : undefined
        }))
        for (const image of data.gallery) {
          let name, imgPath
          if (image.title === "Project Logo") {
            name = "logo.png"
            imgPath = path.join(projectPath, name)
          } else {
            name = image.title.toLowerCase().replaceAll(" ", "_").replace(/[^a-z0-9_]/g, "") + ".png"
            imgPath = path.join(projectPath, "images", name)
          }
          log(`Downloading image: ${name}`)
          await sharp(await fetch(image.raw_url).then(e => e.arrayBuffer())).png().toFile(imgPath)
        }
      }
    }
  }
}