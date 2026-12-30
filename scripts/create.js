import "../src/main.js"

const input = JSON.parse(fs.readFileSync("./data/create/create.json"))

globalThis.config = input

console.log(`Creating project: ${config.id}`)

// Setup

globalThis.projectPath = path.join("projects", config.id)

if (fs.existsSync(projectPath)) {
  globalThis.project = JSON.parse(fs.readFileSync(projectPath + "/project.json"))
  globalThis.config = project.config
  ewanhowell.checkTags()
} else {
  globalThis.project = {
    config: config,
    curseforge: {},
    planetminecraft: {},
    modrinth: {}
  }
  ewanhowell.checkTags()
  fs.mkdirSync(projectPath)

  fs.cpSync("data/create/images", path.join(projectPath, "images"), { recursive: true })
  fs.cpSync("data/create/pack.png", path.join(projectPath, "pack.png"))

  if (fs.existsSync("data/create/thumbnail.png")) {
    fs.cpSync("data/create/thumbnail.png", path.join(projectPath, "thumbnail.png"))
  }

  if (fs.existsSync("data/create/logo.png")) {
    fs.cpSync("data/create/logo.png", path.join(projectPath, "logo.png"))
  }
}

if (projectType() === "map") {
  config.version = nextMapVersion(null, config.versions?.curseforge)
}
save()

const templates = path.join(projectPath, "templates")
if (!fs.existsSync(templates)) {
  fs.mkdirSync(templates)
  for (const entry of fs.readdirSync("templates")) {
    if (entry === "snippets") continue
    const src = path.join("templates", entry)
    const dest = path.join(templates, entry)
    fs.cpSync(src, dest)
  }
}

// Files

config.files = readRelease("data/create", input.gameVersions)

if (!config.files) {
  await exit()
}

const addToWebsite = ewanhowell.enabled() && !ewanhowell.listed()

if (projectType() === "mod") {
  await curseforge.prepareMod()
  await modrinth.prepareMod()
}

config.icon = await makeIcon(path.join(projectPath, "pack.png"), 400)

for (const img of config.images) {
  img.buffer = await sharp(path.join(projectPath, "images", img.file + ".png")).resize(1920, 1080, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 95 }).toBuffer()
}

const thumbnailPath = path.join(projectPath, "thumbnail.png")
if (fs.existsSync(thumbnailPath)) {
  config.images.unshift({
    name: "Project Thumbnail",
    description: `The thumbnail image for ${config.name}`,
    file: "thumbnail",
    thumbnail: true,
    buffer: await sharp(thumbnailPath).resize(1920, 1080, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 95 }).toBuffer()
  })
}

const logoPath = path.join(projectPath, "logo.png")
if (fs.existsSync(logoPath)) {
  config.images.push({
    name: "Project Logo",
    description: `The logo for ${config.name}`,
    file: "logo",
    logo: true,
    buffer: await sharp(logoPath).resize(1280, 256, { fit: "inside", withoutEnlargement: true }).toBuffer()
  })
}

if (addToWebsite) {
  await ewanhowell.addImages()
}

// CurseForge

if (supports("curseforge") && !project.curseforge.id) {
  await curseforge.createProject()
  await curseforge.uploadFiles()
  await curseforge.uploadImages()
  await curseforge.setDetails()

  console.log("CurseForge: Project fully created")
}

// Modrinth

if (supports("modrinth") && !project.modrinth.id) {
  await modrinth.createProject()
  await modrinth.uploadFiles()
  await modrinth.uploadImages()
  await modrinth.setDetails()

  console.log("Modrinth: Project fully created")
}

// Ewan Howell

if (addToWebsite) {
  ewanhowell.writeDetails()
  if (projectType() === "mod") {
    ewanhowell.addEntry()
  }

  console.log("Ewan Howell: Project fully created")
}

// Planet Minecraft

if (supports("planetminecraft") && !project.planetminecraft.id) {
  await planetminecraft.createProject()

  project.planetminecraft.live = false
  save()

  if (project.modrinth.id) {
    await modrinth.setDetails(await modrinth.approved())
  }

  console.log("Planet Minecraft: Project fully created")
}

await exit()