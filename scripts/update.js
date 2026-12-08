import "../src/main.js"

globalThis.config = JSON.parse(fs.readFileSync("./data/update/update.json"))

console.log(`Uploading update for project: ${config.id}`)

// Setup

globalThis.projectPath = path.join("projects", config.id)

globalThis.project = JSON.parse(fs.readFileSync(projectPath + "/project.json"))

if (project.config.version === config.version) {
  console.error(`Error: "${config.id}" is already at version ${config.version}`)
  await exit()
}

const pack = fs.readFileSync("data/update/pack.zip")

if (!validatePack(pack)) {
  await exit()
}

project.config.version = config.version
project.config.versions = config.versions

const changelog = config.changelog
const skip = config.skip ?? []

globalThis.config = project.config

save()

config.changelog = changelog
config.pack = pack

// Updates

if (project.curseforge.id && !skip.includes("curseforge")) {
  await curseforge.uploadPack()
}

if (project.modrinth.id && !skip.includes("modrinth")) {
  await modrinth.uploadPack()
}

if (project.planetminecraft.id && !skip.includes("planetminecraft")) {
  await planetminecraft.versionUpdate()
}

await exit()