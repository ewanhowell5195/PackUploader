import "../src/main.js"

globalThis.config = JSON.parse(fs.readFileSync("./data/update/update.json"))

if (config.changelog !== undefined) {
  console.error("Error: the changelog goes in data/update/changelog.md, not update.json")
  await exit()
}

console.log(`Uploading update for project: ${config.id}`)

// Setup

globalThis.projectPath = path.join("projects", config.id)

globalThis.project = JSON.parse(fs.readFileSync(projectPath + "/project.json"))

if (projectType() === "map") {
  config.version = nextMapVersion(project.config.version, config.versions?.curseforge)
}

if (project.config.version === config.version) {
  console.error(`Error: "${config.id}" is already at version ${config.version}`)
  await exit()
}

const files = readRelease("data/update", config.gameVersions, config.changelogs)

if (!files) {
  await exit()
}

const changelog = readChangelog("data/update/changelog.md")
const skip = config.skip ?? []
const version = config.version
const versions = config.versions

globalThis.config = project.config

config.files = files
config.version = version

if (projectType() === "mod") {
  if (project.curseforge.id && !skip.includes("curseforge")) {
    await curseforge.prepareMod()
  }

  if (project.modrinth.id && !skip.includes("modrinth")) {
    await modrinth.prepareMod()
  }
} else {
  config.versions = versions
}

save()

config.changelog = changelog

// Updates

if (project.curseforge.id && !skip.includes("curseforge")) {
  await curseforge.uploadFiles()
}

if (project.modrinth.id && !skip.includes("modrinth")) {
  await modrinth.uploadFiles()
}

if (project.planetminecraft.id && !skip.includes("planetminecraft")) {
  await planetminecraft.versionUpdate()
}

await exit()