import "../src/main.js"

globalThis.data = { live: true }

const pending = fs.readdirSync("projects").map(id => path.join("projects", id)).filter(dir => {
  const file = path.join(dir, "project.json")
  return fs.existsSync(file) && JSON.parse(fs.readFileSync(file)).planetminecraft?.live === false
})

if (!pending.length) {
  console.log("No Planet Minecraft projects are waiting to go live")
  await exit()
}

for (const dir of pending) {
  globalThis.projectPath = dir
  globalThis.project = JSON.parse(fs.readFileSync(path.join(dir, "project.json")))
  globalThis.config = project.config

  const onCurseforge = project.curseforge?.id && await curseforge.approved()
  const onModrinth = project.modrinth?.id && await modrinth.approved()

  if (!onCurseforge && !onModrinth) {
    console.log(`${config.name}: Waiting on CurseForge or Modrinth approval`)
    continue
  }

  if (fs.existsSync(path.join(dir, "logo.png"))) {
    config.images.push({ name: "Project Logo", file: "logo", logo: true })
  }

  await planetminecraft.updateDetails()

  delete project.planetminecraft.live
  save()

  if (onModrinth) {
    await modrinth.setDetails(true)
  }

  console.log(`${config.name}: Live on Planet Minecraft`)
}

await exit()
