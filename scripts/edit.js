import "../src/main.js"

const edits = [].concat(JSON.parse(fs.readFileSync("./data/edit/edit.json")))

for (const edit of edits) {
  console.log(`Editing upload for project: ${edit.id}`)

  globalThis.projectPath = path.join("projects", edit.id)
  globalThis.project = JSON.parse(fs.readFileSync(projectPath + "/project.json"))
  globalThis.config = project.config

  if (projectType() === "mod") {
    throw new Error(`"${edit.id}" is a mod, and editing mod uploads is not supported`)
  }

  const version = edit.version ?? config.version
  const versions = Object.assign({}, config.versions, edit.versions)
  const skip = edit.skip ?? []
  const changelog = edit.changelog && readChangelog(path.join("data/edit", edit.changelog))

  if (project.curseforge?.id && !skip.includes("curseforge")) {
    await curseforge.editFile(version, versions.curseforge, changelog)
  }

  if (project.modrinth?.id && !skip.includes("modrinth")) {
    await modrinth.editVersion(version, versions.modrinth, changelog)
  }

  if (edit.versions && version === config.version) {
    config.versions = versions
    save()
  }
}

await exit()
