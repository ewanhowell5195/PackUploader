globalThis.settings = (await import("../settings.json", { with: { type: "json" } })).default
globalThis.auth = (await import("../auth.json", { with: { type: "json" } })).default
globalThis.sharp = (await import("sharp")).default
globalThis.load = (await import("cheerio")).load
globalThis.path = await import("node:path")
globalThis.fs = await import("node:fs")
globalThis.zlib = await import("node:zlib")

globalThis.curseforge = (await import("./curseforge.js")).default
globalThis.planetminecraft = (await import("./planetminecraft.js")).default
globalThis.modrinth = (await import("./modrinth.js")).default
globalThis.ewanhowell = (await import("./ewanhowell.js")).default
const markdownFormats = (await import("./markdown.js")).default

const { closeBrowser } = await import("./puppeteer.js")
globalThis.exit = async (code = 0) => {
  await closeBrowser()
  process.exit(code)
}

globalThis.makeForm = data => {
  const form = new FormData
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue
    if (typeof v === "object") {
      form.append(k, JSON.stringify(v))
    } else {
      form.append(k, v)
    }
  }
  return form
}

globalThis.makeIcon = async (file, size) => {
  const icon = await sharp(file).resize(size, size, { kernel: "nearest" }).png().toBuffer()

  // Modrinth rejects icons over 256KiB, and a palette costs far less than it saves
  if (icon.length <= 256 * 1024) {
    return icon
  }

  return sharp(file).resize(size, size, { kernel: "nearest" }).png({ compressionLevel: 9, palette: true }).toBuffer()
}

globalThis.getReplacementPath = (obj, path) => path.replace(/\[(\d+)\]/g, ".$1").split(".").reduce((o, k) => (o && k in o ? o[k] : undefined), obj)

globalThis.sodiumMod = {
  slug: "vanilla-shaders-for-sodium",
  curseforge: 1872534,
  modrinth: "8GOsZoxD",
  note: "If you use Sodium, you also need [Vanilla Shaders for Sodium](https://ewanhowell.com/minecraft/vanilla-shaders-for-sodium) for this pack to work properly."
}

globalThis.needsSodiumMod = () => !!project.config.requirements?.sodium

globalThis.descriptionParagraphs = () => project.config.description.concat(needsSodiumMod() ? sodiumMod.note : [])

globalThis.readDescription = () => {
  const file = path.join("projects", project.config.id, "description.md")
  return fs.existsSync(file) ? readMarkdown(file) : undefined
}

globalThis.formatDescription = platform => {
  const description = readDescription()
  if (!description) return
  return markdownFormats[platform]([description].concat(needsSodiumMod() ? sodiumMod.note : []).join("\n\n"), { headingSize: 24 })
}

globalThis.formatInline = (str, platform) => {
  if (platform === "modrinth") return str
  const r = {
    curseforge: {
      boldItalic: t => `<strong><em>${t}</em></strong>`,
      bold: t => `<strong>${t}</strong>`,
      italic: t => `<em>${t}</em>`,
      underline: t => `<span style="text-decoration: underline;">${t}</span>`,
      link: (t, url) => `<a href="${url}" target="_blank">${t}</a>`
    },
    planetminecraft: {
      boldItalic: t => `[b][i]${t}[/i][/b]`,
      bold: t => `[b]${t}[/b]`,
      italic: t => `[i]${t}[/i]`,
      underline: t => `[u]${t}[/u]`,
      link: (t, url) => `[url=${url}]${t}[/url]`
    }
  }[platform]
  if (!r) return str
  const links = []
  str = str.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, url) => `\u0000${links.push(r.link(t, url)) - 1}\u0000`)
  str = str.replace(/\*\*\*(.+?)\*\*\*/g, (_, t) => r.boldItalic(t))
  str = str.replace(/\*\*(.+?)\*\*/g, (_, t) => r.bold(t))
  str = str.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, (_, t) => r.italic(t))
  str = str.replace(/__(.+?)__/g, (_, t) => r.underline(t))
  return str.replace(/\u0000(\d+)\u0000/g, (_, i) => links[i])
}

globalThis.formatChangelog = (changelog, platform) => markdownFormats[platform](changelog)

globalThis.readMarkdown = file => {
  const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").replaceAll("\r\n", "\n").trim()
  if (!text) {
    throw new Error(`${file} is empty`)
  }
  return text
}

globalThis.readZip = buffer => {
  let end = buffer.length - 22
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end--
  if (end < 0) throw new Error("not a valid zip")
  const count = buffer.readUInt16LE(end + 10)
  const entries = new Map
  let offset = buffer.readUInt32LE(end + 16)
  for (let i = 0; i < count; i++) {
    const nameLength = buffer.readUInt16LE(offset + 28)
    entries.set(buffer.toString("utf8", offset + 46, offset + 46 + nameLength), {
      method: buffer.readUInt16LE(offset + 10),
      compressedSize: buffer.readUInt32LE(offset + 20),
      header: buffer.readUInt32LE(offset + 42)
    })
    offset += 46 + nameLength + buffer.readUInt16LE(offset + 30) + buffer.readUInt16LE(offset + 32)
  }
  return entries
}

globalThis.readZipFile = (buffer, entry) => {
  const start = entry.header + 30 + buffer.readUInt16LE(entry.header + 26) + buffer.readUInt16LE(entry.header + 28)
  const data = buffer.subarray(start, start + entry.compressedSize)
  return entry.method === 0 ? data : zlib.inflateRawSync(data)
}

globalThis.packHasShaders = buffer => Array.from(readZip(buffer).keys()).some(name => /(^|\/)assets\/[^/]+\/shaders\//.test(name))

globalThis.validatePack = (buffer, folder) => {
  const entries = readZip(buffer)
  const mcmeta = entries.get("pack.mcmeta")
  if (!mcmeta) {
    console.error("Error: pack.zip has no pack.mcmeta in its root")
    return false
  }
  const meta = JSON.parse(readZipFile(buffer, mcmeta).toString("utf8").replace(/^﻿/, ""))
  const allowed = new Set(["pack.mcmeta", "pack.png", folder].concat((meta.overlays?.entries ?? []).map(e => e.directory)))
  const extra = Array.from(new Set(Array.from(entries.keys()).map(name => name.split("/")[0]))).filter(name => !allowed.has(name))
  if (extra.length) {
    console.error(`Error: pack.zip has unexpected root entries: ${extra.join(", ")}`)
    return false
  }
  return true
}

globalThis.projectTypes = {
  resourcepack: ["curseforge", "modrinth", "planetminecraft"],
  mod: ["curseforge", "modrinth", "planetminecraft"],
  map: ["curseforge", "planetminecraft"],
  datapack: ["curseforge", "modrinth"]
}

globalThis.projectType = () => {
  const type = project.config.type ?? "resourcepack"
  if (!projectTypes[type]) {
    throw new Error(`Unknown project type "${type}", use one of: ${Object.keys(projectTypes).join(", ")}`)
  }
  return type
}

globalThis.supports = platform => projectTypes[projectType()].includes(platform)

globalThis.releaseName = version => projectType() === "map" ? version : `v${version}`

globalThis.nextMapVersion = (previous, target) => {
  if (target?.type !== "exact" || !target.version) {
    throw new Error(`Maps target a single game version, set versions.curseforge to { "type": "exact", "version": "<game version>" }`)
  }
  const match = previous?.match(/^(.+?)(?: - v(\d+)\.(\d+))?$/)
  if (match?.[1] !== target.version) {
    return target.version
  }
  return match[2] ? `${target.version} - v${match[2]}.${Number(match[3]) + 1}` : `${target.version} - v1.1`
}

globalThis.onWebsite = () => ewanhowell.enabled() && projectType() !== "mod"

globalThis.readSnippet = (platform, name, extension) => {
  for (const file of [path.join("templates", "snippets", platform, projectType(), name + extension), path.join("templates", "snippets", platform, name + extension)]) {
    if (fs.existsSync(file)) {
      return fs.readFileSync(file, "utf-8")
    }
  }
  return "undefined"
}

globalThis.compareVersions = (a, b) => {
  const x = a.split(".")
  const y = b.split(".")
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const difference = (Number(x[i]) || 0) - (Number(y[i]) || 0)
    if (difference) return difference
  }
  return 0
}

function checkVersion(version, range) {
  if (!/^\d+(\.\d+)*$/.test(version)) {
    throw new Error(`Unsupported Minecraft version "${version}" in "${range}"`)
  }
  return version
}

function fabricMatcher(predicate) {
  if (Array.isArray(predicate)) {
    const matchers = predicate.map(fabricMatcher)
    return version => matchers.some(matches => matches(version))
  }
  const tests = predicate.trim().split(/\s+/).map(part => {
    if (part === "*") return () => true
    const [, operator = "=", target] = part.match(/^(>=|<=|>|<|=|~|\^)?(.+)$/)
    if (/^\d+(\.\d+)*(\.[xX*])$/.test(target) && operator === "=") {
      const prefix = target.split(".").slice(0, -1).join(".")
      return version => version === prefix || version.startsWith(prefix + ".")
    }
    checkVersion(target, predicate)
    const parts = target.split(".")
    switch (operator) {
      case "=": return version => compareVersions(version, target) === 0
      case ">=": return version => compareVersions(version, target) >= 0
      case "<=": return version => compareVersions(version, target) <= 0
      case ">": return version => compareVersions(version, target) > 0
      case "<": return version => compareVersions(version, target) < 0
      case "~": return version => compareVersions(version, target) >= 0 && compareVersions(version, `${parts[0]}.${Number(parts[1] ?? 0) + 1}`) < 0
      case "^": return version => compareVersions(version, target) >= 0 && compareVersions(version, `${Number(parts[0]) + 1}`) < 0
    }
  })
  return version => tests.every(matches => matches(version))
}

function mavenMatcher(range) {
  const compact = range.replace(/\s+/g, "")
  const parts = compact.match(/[\[(][^\])]*[\])]|[^,\[\]()]+/g) ?? []
  if (parts.join(",") !== compact) {
    throw new Error(`Unsupported Minecraft version range "${range}"`)
  }
  const tests = parts.map(part => {
    if (!/^[\[(]/.test(part)) {
      checkVersion(part, range)
      return version => compareVersions(version, part) >= 0
    }
    const inner = part.slice(1, -1)
    if (!inner.includes(",")) {
      checkVersion(inner, range)
      return version => compareVersions(version, inner) === 0
    }
    const [low, high] = inner.split(",")
    if (low) checkVersion(low, range)
    if (high) checkVersion(high, range)
    return version => {
      const above = !low || (part[0] === "[" ? compareVersions(version, low) >= 0 : compareVersions(version, low) > 0)
      const below = !high || (part.at(-1) === "]" ? compareVersions(version, high) <= 0 : compareVersions(version, high) < 0)
      return above && below
    }
  })
  return version => tests.some(matches => matches(version))
}

function readModsToml(text) {
  const dependencies = []
  let current
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*\[\[\s*dependencies\./.test(line)) {
      current = {}
      dependencies.push(current)
    } else if (/^\s*\[/.test(line)) {
      current = undefined
    } else if (current) {
      const pair = line.match(/^\s*(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s#]+))/)
      if (pair) current[pair[1]] = pair[2] ?? pair[3] ?? pair[4]
    }
  }
  return dependencies
}

globalThis.loaderNames = {
  fabric: "Fabric",
  neoforge: "NeoForge",
  forge: "Forge"
}

const dependencySlugs = {
  fabric: "fabric-api"
}

function readJar(name, buffer) {
  const entries = readZip(buffer)
  const fabric = entries.get("fabric.mod.json")
  const toml = ["META-INF/neoforge.mods.toml", "META-INF/mods.toml"].find(e => entries.has(e))
  if (fabric) {
    const depends = JSON.parse(readZipFile(buffer, fabric).toString("utf8").replace(/^﻿/, "")).depends ?? {}
    if (!depends.minecraft) {
      throw new Error(`${name} does not depend on a Minecraft version in its fabric.mod.json`)
    }
    return {
      name,
      buffer,
      loader: "fabric",
      range: [].concat(depends.minecraft).join(" || "),
      matches: fabricMatcher(depends.minecraft),
      dependencies: Object.keys(depends).filter(e => !["minecraft", "java", "fabricloader"].includes(e)).map(e => dependencySlugs[e] ?? e)
    }
  }
  if (toml) {
    const dependencies = readModsToml(readZipFile(buffer, entries.get(toml)).toString("utf8"))
    const minecraft = dependencies.find(e => e.modId === "minecraft")
    if (!minecraft?.versionRange) {
      throw new Error(`${name} does not depend on a Minecraft version in its ${toml}`)
    }
    return {
      name,
      buffer,
      loader: dependencies.some(e => e.modId === "forge") ? "forge" : "neoforge",
      range: minecraft.versionRange,
      matches: mavenMatcher(minecraft.versionRange),
      dependencies: dependencies.filter(e => (e.type ?? (e.mandatory === "true" ? "required" : "optional")) === "required" && !["minecraft", "neoforge", "forge", "java"].includes(e.modId)).map(e => e.modId)
    }
  }
  throw new Error(`${name} has no fabric.mod.json, META-INF/neoforge.mods.toml or META-INF/mods.toml`)
}

globalThis.readRelease = (dir, gameVersions = {}, changelogs = {}) => {
  const type = projectType()
  if (type === "resourcepack" || type === "datapack") {
    const buffer = fs.readFileSync(path.join(dir, "pack.zip"))
    if (!validatePack(buffer, type === "datapack" ? "data" : "assets")) return
    return [{ name: `${project.config.name}.zip`, buffer }]
  }
  if (type === "map") {
    const buffer = fs.readFileSync(path.join(dir, "map.zip"))
    const names = Array.from(readZip(buffer).keys())
    const roots = Array.from(new Set(names.map(e => e.split("/")[0])))
    if (!names.includes("level.dat") && !(roots.length === 1 && names.includes(`${roots[0]}/level.dat`))) {
      console.error("Error: map.zip has no level.dat in its root or in a single world folder")
      return
    }
    return [{ name: `${project.config.name}.zip`, buffer }]
  }
  if (!modrinth.environments[project.config.modrinth?.environment]) {
    console.error(`Error: modrinth.environment must be one of: ${Object.keys(modrinth.environments).join(", ")}`)
    return
  }
  const jars = fs.readdirSync(dir).filter(e => e.endsWith(".jar"))
  if (!jars.length) {
    console.error(`Error: ${dir} has no .jar files`)
    return
  }
  for (const [key, names] of [["gameVersions", gameVersions], ["changelogs", changelogs]]) {
    const unknown = Object.keys(names).filter(e => !jars.includes(e))
    if (unknown.length) {
      console.error(`Error: ${key} names files that are not in ${dir}: ${unknown.join(", ")}`)
      return
    }
  }
  return jars.map(name => Object.assign(readJar(name, fs.readFileSync(path.join(dir, name))), { gameVersions: gameVersions[name], changelog: changelogs[name] }))
}

globalThis.resolveGameVersions = (file, platform, versions) => {
  if (file.gameVersions) {
    const missing = file.gameVersions.filter(e => !versions.includes(e))
    if (missing.length) {
      throw new Error(`${platform}: ${file.name} is set to Minecraft ${missing.join(", ")}, which ${platform} does not list`)
    }
    return file.gameVersions.slice().sort(compareVersions)
  }
  const matched = versions.filter(e => /^\d+(\.\d+)*$/.test(e) && file.matches(e)).sort(compareVersions)
  if (!matched.length) {
    throw new Error(`${platform}: ${file.name} declares Minecraft "${file.range}", which matches no release ${platform} lists`)
  }
  return matched
}

globalThis.versionLabel = versions => versions.length > 1 ? `${versions[0]}-${versions.at(-1)}` : versions[0]

globalThis.save = () => {
  const clone = structuredClone({ ...project, config: { ...project.config, files: undefined, uploads: undefined } })
  delete clone.config.icon
  delete clone.config.files
  delete clone.config.gameVersions
  delete clone.config.uploads
  clone.config.images = clone.config.images.filter(e => {
    delete e.buffer
    return !e.logo && !e.thumbnail
  })
  fs.writeFileSync(path.join(projectPath, "project.json"), JSON.stringify(clone, null, 2))
}