const sitePath = "E:/Programming/GitHub/ewanhowell/public/assets"

function error(err) {
  throw new Error(`Ewan Howell: ${err}`)
}

function readIndex() {
  return JSON.parse(fs.readFileSync(path.join(sitePath, "json", "minecraft.json")))
}

function titleCase(id) {
  return id.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
}

function hasThumbnail() {
  return fs.existsSync(path.join("projects", project.config.id, "thumbnail.png"))
}

function folder() {
  return { map: "maps", mod: "mods", datapack: "datapacks" }[projectType()] ?? "resourcepacks"
}

export default {
  folder,
  enabled() {
    return !!settings.ewan && !project.ewanhowell?.ignore
  },
  getDescription() {
    const templatePath = path.join("projects", project.config.id, "templates", "ewanhowell.md")
    if (!fs.existsSync(templatePath)) {
      return readDescription() ?? project.config.description.join("\n\n")
    }

    let text = fs.readFileSync(templatePath, "utf-8")

    for (const replacement of Array.from(text.matchAll(/{{\s*([a-z0-9_.\[\]]+)\s*}}/gi))) {
      let str
      if (replacement[1] === "description") {
        str = readDescription() ?? project.config.description.join("\n\n")
      } else {
        str = getReplacementPath(project.config, replacement[1]) ?? getReplacementPath(settings.templateDefaults, replacement[1])
        if (typeof str !== "string") {
          str = "undefined"
        }
      }
      text = text.replaceAll(replacement[0], str)
    }

    return text.trim()
  },
  listed() {
    return fs.existsSync(path.join(sitePath, "json", folder(), project.config.id + ".json"))
  },
  hasPage() {
    return this.enabled() && this.listed()
  },
  cover() {
    if (projectType() !== "mod" || hasThumbnail()) return
    const images = project.config.images.filter(e => !e.logo)
    return images.length > 1 ? images.find(e => e.featured) : undefined
  },
  gallery() {
    const cover = this.cover()
    return project.config.images.filter(e => !e.thumbnail && !e.logo && e !== cover)
  },
  checkTags() {
    if (projectType() !== "mod" || !this.enabled() || this.listed()) return
    const known = Object.keys(readIndex().tags)
    const tags = project.config.website?.tags
    if (!tags?.length || tags.some(e => !known.includes(e))) {
      error(`website.tags must list one or more of: ${known.join(", ")}`)
    }
  },
  addEntry() {
    const index = readIndex()
    if (index.entries.some(e => e.id === project.config.id)) return

    index.entries.splice(index.entries.findLastIndex(e => e.type === "mod") + 1, 0, {
      id: project.config.id,
      name: project.config.name === titleCase(project.config.id) ? undefined : project.config.name,
      type: "mod",
      image: this.gallery()[0].file,
      cover: !!this.cover() || hasThumbnail() || undefined,
      tags: project.config.website.tags,
      released: new Date().toLocaleDateString("en-CA"),
      versions: index.versions.filter(version => project.config.files.some(file => file.gameVersions?.includes(version) ?? file.matches(version)))
    })

    fs.writeFileSync(path.join(sitePath, "json", "minecraft.json"), JSON.stringify(index, null, 2) + "\n")
  },
  writeDetails() {
    const dataPath = path.join(sitePath, "json", folder(), project.config.id + ".json")
    
    let data = {}
    if (fs.existsSync(dataPath)) {
      data = JSON.parse(fs.readFileSync(dataPath))
    }

    data.subtitle = project.config.summary
    data.description = this.getDescription()
    delete data.optifine
    if (projectType() === "mod") {
      if (project.config.files) {
        data.loaders = Array.from(new Set(project.config.files.map(e => e.loader))).sort()
      }
      data.galleryCover = !!this.cover() || undefined
    }
    data.requirements = project.config.requirements || undefined
    data.video = project.config.video || undefined
    data.images = this.gallery().map(e => e.file)
    const links = (data.links ?? []).filter(e => e.icon !== "github")
    if (project.config.github) {
      links.push({ text: "GitHub", link: project.config.github, icon: "github" })
    }
    data.links = links.length ? links : undefined
    data.downloads ??= [{}]
    Object.assign(data.downloads[0], {
      modrinth: project.modrinth?.slug ? modrinth.url() : undefined,
      curseforge: project.curseforge?.slug ? curseforge.url() : undefined
    })
    if (projectType() === "mod" && project.curseforge?.id) {
      data.downloads[0].curseforgeId = project.curseforge.id
    }

    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2))
  },
  removeImages() {
    const imgPath = path.join(sitePath, "images", folder(), project.config.id, "images")

    // some packs have an image the site card points at that is not in the gallery, so only clear what is
    const managed = new Set(this.gallery().map(e => e.file + ".webp"))

    fs.readdirSync(imgPath).filter(f => managed.has(f)).forEach(f => fs.unlinkSync(path.join(imgPath, f)))
  },
  async addImages() {
    const imgPath = path.join(sitePath, "images", folder(), project.config.id)
    fs.mkdirSync(path.join(imgPath, "images"), { recursive: true })

    // the website build only makes thumbnails that are missing
    for (const name of this.gallery().map(e => e.file).concat("cover")) {
      for (const thumbs of ["thumbs", "thumbs/small"]) {
        fs.rmSync(path.join(imgPath, thumbs, name + ".avif"), { force: true })
      }
    }

    for (const img of this.gallery()) {
      await sharp(path.join("projects", project.config.id, "images", img.file + ".png")).resize(1920, 1080, { fit: "inside", withoutEnlargement: true }).webp({ quality: 95 }).toFile(path.join(imgPath, "images", img.file + ".webp"))
    }

    const iconPath = path.join("projects", project.config.id, "pack.png")
    if (fs.existsSync(iconPath)) {
      await sharp(iconPath).resize(128, 128, { withoutEnlargement: true }).webp({ quality: 95, withoutEnlargement: true }).toFile(path.join(imgPath, "icon.webp"))
    }

    const logoPath = path.join("projects", project.config.id, "logo.png")
    if (fs.existsSync(logoPath)) {
      await sharp(logoPath).resize(1280, 256, { fit: "inside", withoutEnlargement: true }).webp({ quality: 95 }).toFile(path.join(imgPath, "logo.webp"))
    }

    const cover = this.cover()
    if (cover || hasThumbnail()) {
      await sharp(path.join("projects", project.config.id, cover ? path.join("images", cover.file + ".png") : "thumbnail.png")).resize(1280, 720, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 95 }).toFile(path.join(imgPath, "cover.jpg"))
    }
  },
  async import() {
    const info = JSON.parse(fs.readFileSync(path.join(sitePath, "json", "minecraft.json"))).entries.find(e => e.id === config.id)
    const data = JSON.parse(fs.readFileSync(path.join(sitePath, "json", folder(), config.id + ".json")))
    config.name = info.name ?? titleCase(info.id)
    config.summary = data.subtitle
    if (/^#+ /m.test(data.description)) {
      delete config.description
      fs.writeFileSync(path.join(projectPath, "description.md"), data.description + "\n")
    } else {
      config.description = data.description.split("\n").filter(Boolean)
    }
    config.requirements = data.requirements ?? false
    config.video = data.video ?? false
    if (!config.github) {
      const repoName = config.id.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join("")
      const res = await fetch(`https://github.com/ewanhowell5195/${repoName}`, { redirect: "manual" })
      config.github = res.headers.get("location") || (res.ok ? `https://github.com/ewanhowell5195/${repoName}` : false)
    }
    if (data.images) {
      config.images = data.images.map((e, i) => ({
        name: e.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
        description: e.split("_").join(" ").replace(/^./, c => c.toUpperCase()),
        file: e,
        embed: i < 3 ? true : undefined,
        featured: info.image === e ? true : undefined
      }))
      if (!config.images.some(e => e.featured)) {
        config.images[0].featured = true
      }
    } else {
      config.images = []
    }
    for (const img of config.images) {
      await sharp(path.join(sitePath, "images", folder(), config.id, "images", img.file + ".webp")).png().toFile(path.join(projectPath, "images", img.file + ".png"))
    }
    const logoPath = path.join(sitePath, "images", folder(), config.id, "logo.webp")
    if (fs.existsSync(logoPath)) {
      await sharp(logoPath).png().toFile(path.join(projectPath, "logo.png"))
    }
  },
  async getLogoWidth() {
    const requestedWidth = project.config.logoWidth ?? settings.logoWidth ?? 700
    const meta = await sharp(path.join(sitePath, "images", folder(), config.id, "logo.webp")).metadata()
    return Math.min(requestedWidth, Math.floor(meta.width * Math.min(1280 / meta.width, 256 / meta.height, 1)))
  }
}