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

  const waiting = []
  if (project.curseforge?.id && !await curseforge.approved()) waiting.push("CurseForge")
  if (project.modrinth?.id && !await modrinth.approved()) waiting.push("Modrinth")

  if (waiting.length) {
    console.log(`${config.name}: Waiting on ${waiting.join(" and ")} approval`)
    continue
  }

  if (fs.existsSync(path.join(dir, "logo.png"))) {
    config.images.push({ name: "Project Logo", file: "logo", logo: true })
  }

  await planetminecraft.updateDetails()

  delete project.planetminecraft.live
  save()

  console.log(`${config.name}: Live on Planet Minecraft`)
}

await exit()
