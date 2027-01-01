import { getHtml, getBuffer, makePost } from "./puppeteer.js"
import { JSDOM } from "jsdom"

let token

function log(message) {
  console.log(`Planet Minecraft: ${message}`)
}

function error(err, res, crash = true) {
  if (!crash) {
    if (typeof res === "string") {
      console.error(`Planet Minecraft: ${err} - ${res}`)
    } else {
      console.error(`Planet Minecraft: ${err} - ${JSON.stringify(res)}`)
    }
    return
  }
  if (typeof res === "string") {
    throw new Error(`Planet Minecraft: ${err} - ${res}`)
  } else {
    throw new Error(`Planet Minecraft: ${err} - ${JSON.stringify(res)}`)
  }
}

function ratelimited(r) {
  if (r.status === 302) {
    throw new Error(`Planet Minecraft: You are ratelimited, or your authentication has expired`)
  }
}

function loggedIn(html) {
  return html.includes('name="member_id"')
}

const loggedOutMessage = "You are not logged in to Planet Minecraft, your pmc_autologin cookie has probably expired"

function addToQueue(entry) {
  let queue = []
  if (fs.existsSync("data/queue.json")) {
    queue = JSON.parse(fs.readFileSync("data/queue.json")).filter(e => !(e.type === "planetminecraft" && e.id === config.id))
  }
  queue.push({
    id: config.id,
    type: "planetminecraft",
    ...entry
  })
  fs.writeFileSync("data/queue.json", JSON.stringify(queue, null, 2))
}

const paths = {
  resourcepack: { manage: "texture-packs", page: "texture-pack", maxImages: 15 },
  map: { manage: "projects", page: "project", maxImages: 20 },
  mod: { manage: "mods", page: "mod", maxImages: 10 }
}

function manageUrl(page) {
  return `https://www.planetminecraft.com/account/manage/${paths[projectType()].manage}/${page}`
}

async function request(body, referrer, json = true) {
  referrer ??= project.planetminecraft.id
  const { status, text } = await makePost(manageUrl(referrer), "https://www.planetminecraft.com/ajax.php", auth.planetminecraft, {
    "x-pmc-csrf-token": token,
    cookie: auth.planetminecraft,
    Referer: manageUrl(referrer)
  }, body)

  const r = {
    status,
    ok: status >= 200 && status < 300,
    text: async () => text,
    json: async () => JSON.parse(text)
  }

  if (!r.ok) {
    error("Failed request", await r.text())
  }

  if (json) {
    return r.json()
  }
  return r
}

const resolutions = {
  "8": 6,
  "16": 1,
  "32": 2,
  "64": 3,
  "128": 4,
  "256": 5,
  "512": 7,
  "1024": 8,
  "2048": 9,
  "4096": 10
}

const categories = {
  Experimental: 26,
  PvP: 154,
  Realistic: 25,
  Simplistic: 23,
  Themed: 24,
  Unreleased: 86,
  Other: 27
}

const mapCategories = {
  "3D Art": 10,
  "Air Structure": 18,
  "Challenge / Adventure": 87,
  Complex: 42,
  Educational: 117,
  "Environment / Landscaping": 15,
  "Land Structure": 11,
  Minecart: 21,
  Music: 85,
  "Nether Structure": 16,
  Piston: 88,
  "Pixel Art": 9,
  "Redstone Device": 14,
  "Underground Structure": 12,
  "Water Structure": 13,
  Other: 17
}

const modCategories = {
  Aesthetic: 54,
  Fix: 53,
  Functional: 55,
  "New Content": 56,
  Program: 101,
  Server: 57,
  Other: 59
}

function category() {
  const type = projectType()
  if (type === "resourcepack") {
    return categories[project.config.planetminecraft.category] ?? 27
  }
  const id = (type === "map" ? mapCategories : modCategories)[project.config.planetminecraft.category]
  if (!id) {
    throw new Error(`Planet Minecraft: Unknown ${type} category "${project.config.planetminecraft.category}"`)
  }
  return id
}

async function modGameVersion() {
  let versions = config.uploads?.modrinth?.flatMap(e => e.gameVersions)
  if (!versions && project.modrinth.id) {
    const r = await fetch(`https://api.modrinth.com/v2/project/${project.modrinth.id}`)
    if (!r.ok) {
      error("Failed to fetch the mod's Minecraft versions from Modrinth", await r.text())
    }
    versions = (await r.json()).game_versions
  }
  if (!versions?.length) {
    throw new Error("Planet Minecraft: Cannot work out the mod's newest Minecraft version, it needs to be on Modrinth")
  }
  return versions.filter(e => /^\d+(\.\d+)*$/.test(e)).sort(compareVersions).at(-1)
}

export default {
  url() {
    return `https://www.planetminecraft.com/${paths[projectType()].page}/${project.planetminecraft.slug}`
  },
  async getProject(allowLoggedOut) {
    const { status, html } = await getHtml(manageUrl(project.planetminecraft.id), auth.planetminecraft)

    ratelimited({ status })

    if (status >= 400) {
      error("Failed to fetch project", html)
    }

    if (!loggedIn(html)) {
      if (allowLoggedOut) return null
      error(loggedOutMessage)
    }

    const $ = load(html)

    token = $("#core-csrf-token").attr("content")

    return $
  },
  async getProjectDom() {
    const { status, html } = await getHtml(manageUrl(project.planetminecraft.id), auth.planetminecraft)

    ratelimited({ status })

    if (status >= 400) {
      error("Failed to fetch project", html)
    }

    if (!loggedIn(html)) {
      error(loggedOutMessage)
    }

    const document = new JSDOM(html).window.document

    token = document.getElementById("core-csrf-token").getAttribute("content")

    return document
  },
  async createProject() {
    // Get New Project

    const { status, html } = await getHtml(manageUrl("item/new"), auth.planetminecraft)

    ratelimited({ status })

    if (status >= 400) {
      error("Failed to fetch a new project", html)
    }

    if (!loggedIn(html)) {
      error(loggedOutMessage)
    }

    const $ = load(html)

    token = $("#core-csrf-token").attr("content")

    project.planetminecraft.id = parseInt($("[name=resource_id]").val())

    save()

    log("Fetched new project")

    // Get Tags

    const tags = []

    for (const tag of project.config.planetminecraft.tags) {
      const r = await request(makeForm({
        module: "tools/tags",
        target_type: "resource",
        item_subject: $("[name=subject_id]").val(),
        target_id: project.planetminecraft.id,
        term: tag,
        action: "tagAdd"
      }), "item/new")
      if (r.status !== "success") {
        error(`Failed to get tag "${tag}"`, r)
      }
      tags.push(load(r.tag_html)(".tag").attr("data-tag-id"))
      log(`Fetched custom tag "${tag}"`)
    }

    await this.uploadImages()

    // Create Project

    const r = await request(await this.createForm($, tags), "item/new")
    if (r.status !== "success") {
      error("Failed to create project", r)
    }

    project.planetminecraft.slug = r.forward.split("/")[1]

    save()

    log(`Project URL: ${this.url()}`)
  },
  async createForm($, tags, keepVersion) {
    let downloadLink
    if (onWebsite() || ewanhowell.hasPage()) {
      downloadLink = `https://ewanhowell.com/minecraft/${project.config.id}`
    } else if (project.modrinth.id && settings.planetminecraft.prefer === "modrinth") {
      downloadLink = modrinth.url()
    } else if (project.curseforge.id) {
      downloadLink = curseforge.url()
    } else {
      downloadLink = modrinth.url()
    }

    const pack = projectType() === "resourcepack"

    const form = makeForm({
      member_id: $("[name=member_id]").val(),
      resource_id: project.planetminecraft.id,
      subject_id: $("[name=subject_id]").val(),
      group: $("[name=group]").val(),
      module: $("[name=module]").val(),
      module_task: $("[name=module_task]").val(),
      server_id: "",
      title: project.config.name,
      op0: pack ? resolutions[project.config.planetminecraft.resolution] ?? 1 : undefined,
      progress: project.config.planetminecraft.progress ?? 100,
      youtube: project.config.video ? project.config.video : undefined,
      description: await this.getDescription(),
      wid1: 1,
      wfile1: 1,
      wurl1: downloadLink,
      wtitle1: "Download here",
      wid0: 0,
      wfile0: 0,
      wurl0: settings.planetminecraft?.website?.link ?? "",
      wtitle0: settings.planetminecraft?.website?.title ?? "",
      credit: project.config.planetminecraft.credit ?? "",
      item_tag: "",
      tag_ids: tags.join(),
      allowcomments: 1,
      saved_data: "",
      "folder_id[]": category()
    })

    if (projectType() === "map") {
      return form
    }

    // Minecraft version number
    if (keepVersion) {
      form.append("op1", $("#op1").val())
    } else {
      const versions = $("#op1 option").map((_, option) => ({
        id: $(option).val(),
        name: $(option).text().slice(10)
      })).get().filter(e => e.name !== "Bedrock" && e.name !== "Dungeons")

      if (!pack) {
        const version = await modGameVersion()
        const option = versions.find(e => e.name === version)
        if (!option) {
          error(`Minecraft ${version} is not in the game version list yet`, versions.slice(0, 5).map(e => e.name).join(", "))
        }
        form.append("op1", option.id)
      } else {
        switch (project.config.versions.planetminecraft.type) {
          case "latest":
            form.append("op1", versions[0].id)
            break
          case "exact":
            form.append("op1", versions.find(e => e.name === project.config.versions.planetminecraft.version).id)
            break
        }
      }
    }

    if (!pack) {
      return form
    }

    const modifies = {
      armor: 37,
      art: 35,
      environment: 30,
      font: 31,
      gui: 34,
      items: 33,
      misc: 38,
      mobs: 36,
      particles: 41,
      terrain: 32,
      audio: 152,
      models: 153
    }

    for (const [item, on] of Object.entries(project.config.planetminecraft.modifies)) {
      if (!on) continue
      form.append("folder_id[]", modifies[item]) // Modifies content section
    }

    return form
  },
  async uploadImages() {
    const form = makeForm({
      module: "tools/media",
      myaction: "create",
      modern: true,
      media_id: "new",
      media_key: "image_key",
      connect_id: project.planetminecraft.id
    })

    const max = paths[projectType()].maxImages
    let images = project.config.images.filter(e => !(e.logo && (onWebsite() || project.curseforge.id || project.modrinth.id)))

    if (images.length > max) {
      console.error(`Too many images! Planet Minecraft supports a maximum of ${max} images for a ${projectType()}. Some will not be uploaded`)
      const keep = new Set(images.filter(e => e.thumbnail || e.featured || e.embed).slice(0, max))
      for (const image of images) {
        if (keep.size >= max) break
        keep.add(image)
      }
      images = images.filter(e => keep.has(e))
    }

    const ids = []
    for (const image of images) {
      const r = await request(form, "item/new")
      if (!r.media_id) {
        error(`Failed to create image "${image.file}"`, r)
      }
      const imageForm = makeForm({
        module: "tools/media",
        myaction: "save",
        modern: true,
        media_id: r.media_id,
        media_key: "image_key",
        connect_id: project.planetminecraft.id,
        title: `${image.name} - ${image.description}`
      })
      imageForm.append("filename", new Blob([image.buffer], {
        type: "image/jpeg"
      }), image.file + ".jpg")
      const r2 = await request(imageForm, "item/new")
      if (r2.status !== "success") {
        error(`Failed to upload image "${image.file}"`, r2)
      }
      ids.push(r.media_id)
      log(`Uploaded image "${image.file}"`)
    }

    await this.updateOrder(ids)
  },
  async updateOrder(ids) {
    // without an explicit order every image shares position 1, and listings pick any of them as the primary image
    await request(makeForm({
      module: "tools/media",
      myaction: "update_order",
      modern: true,
      media_key: "image_key",
      connect_id: project.planetminecraft.id,
      order: ids.join()
    }), "item/new", false)
    log("Set the image order")
  },
  async removeImages() {
    const $ = await this.getProject()
    const images = $(".image_list > .thumbnail[id]").map((i, e) => {
      const img = $(e)
      const id = img.data("media-item-id")
      return {
        id,
        title: img.data("caption")?.split(" - ")[0] || id
      }
    }).get()
    for (const image of images) {
      const deleteRequest = await request(makeForm({
        module: "tools/media",
        myaction: "delete",
        modern: true,
        media_id: image.id,
        media_key: "image_key",
        connect_id: project.planetminecraft.id
      }), undefined, false)
      if (!deleteRequest.ok) {
        error(`Failed to remove image "${image.title}"`, deleteRequest)
      }
      log(`Removed image "${image.title}"`)
    }
  },
  async getDescription() {
    const document = await this.getProjectDom()

    // Planet Minecraft strips parentheses out of image captions
    const imageData = Array.from(document.querySelectorAll(".image_list > .thumbnail")).map(e => ({
      url: e.dataset.fullFilename,
      title: e.dataset.caption?.split(" - ")[0].replaceAll("(", "").replaceAll(")", "")
    }))

    let logo
    if (project.config.images.some(e => e.logo)) {
      if (project.curseforge.id) {
        const images = await curseforge.getMedia()
        logo = images.find(e => e.type === 1 && (e.title === "logo.jpg" || e.title === "Project Logo"))?.url
      } else if (project.modrinth.id) {
        const images = await modrinth.getImages()
        logo = images.find(e => e.title === "Project Logo")?.raw_url
      } else {
        logo = imageData.find(e => e.title === "Project Logo")?.url
      }
    }

    let bbcode
    let bbcodePath = path.join("projects", project.config.id, "templates", "planetminecraft.bbcode")
    if (fs.existsSync(bbcodePath)) {
      bbcode = fs.readFileSync(bbcodePath, "utf-8")
    } else {
      bbcode = fs.readFileSync(path.join("templates", "planetminecraft.bbcode"), "utf-8")
    }

    bbcode = bbcode.replace(/{{\s*snippet:([a-z0-9_-]+)\s*}}/gi, (m, name) => readSnippet("planetminecraft", name, ".bbcode"))

    const replacements = Array.from(bbcode.matchAll(/{{\s*([a-z0-9_.\[\]]+)\s*}}/gi))

    for (const replacement of replacements) {
      let str = ""
      if (replacement[1] === "description") {
        str = formatDescription("planetminecraft") ?? descriptionParagraphs().map(e => formatInline(e, "planetminecraft")).join("\n\n")
      } else if (replacement[1] === "images") {
        const images = project.config.images.filter(e => e.embed)
        const imageList = []
        for (const image of images) {
          const url = imageData.find(e => e.title === image.name.replaceAll("(", "").replaceAll(")", ""))?.url
          if (!url) {
            throw new Error(`Planet Minecraft: Image "${image.file}" is embedded in the description but is not in the gallery`)
          }
          imageList.push(`[img width=${project.config.imageWidths ?? settings.imageWidths ?? 600}]${url}[/img]`)
        }
        str = imageList.join("\n\n")
      } else if (replacement[1] === "logo") {
        if (project.config.images.some(e => e.logo) && (logo || onWebsite())) {
          if (onWebsite()) {
            str = `[img width=${await ewanhowell.getLogoWidth()}]https://ewanhowell.com/assets/images/${ewanhowell.folder()}/${project.config.id}/logo.webp[/img]`
          } else {
            str = `[img width=${project.config.logoWidth ?? settings.logoWidth ?? 700}]${logo}[/img]`
          }
        } else {
          str = `[style b size=48px]${project.config.name}[/style]`
        }
      } else {
        str = getReplacementPath(config, replacement[1]) ?? getReplacementPath(settings.templateDefaults, replacement[1])
        if (typeof str !== "string") {
          str = "undefined"
        }
        str = formatInline(str, "planetminecraft")
      }
      bbcode = bbcode.replaceAll(replacement[0], str)
    }

    return bbcode
  },
  async submitLog(args) {
    const logForm = makeForm({
      log_title: `Update ${releaseName(args.version)}`,
      content: formatChangelog(args.changelog, "planetminecraft"),
      module: "public/resource/manage",
      module_plugin: "log",
      module_plugin_task: "create",
      submit_log: "SAVE LOG",
      member_id: args.memberId,
      resource_id: project.planetminecraft.id
    })

    const logRequest = await request(logForm, args.id)

    if (logRequest.status !== "success") {
      if (logRequest.feedback?.includes("Hit current daily update limit")) {
        if (args.queued) {
          log("You have reached the daily Planet Minecraft update limit. No more queued Planet Minecraft updates will be processed")
          return
        }
        log("You have reached the daily Planet Minecraft update limit. Your update has been added to the update queue")
        addToQueue({
          version: args.version,
          changelog: args.changelog,
          versions: config.versions?.planetminecraft
        })
        return
      }
      error("Failed to submit update log", logRequest, false)
      return
    } else {
      log("Submit update log")
    }
    return true
  },
  async versionUpdate() {
    const $ = await this.getProject(true)

    if (!$) {
      log(`${loggedOutMessage}. Your update has been added to the update queue`)
      addToQueue({
        version: config.version,
        changelog: config.changelog,
        versions: config.versions?.planetminecraft
      })
      return
    }

    // Make Log

    const logSuccess = await this.submitLog({
      version: config.version,
      changelog: config.changelog,
      memberId: $("[name=member_id]").val()
    })

    if (!logSuccess) {
      return
    }

    // Update Version

    const form = await this.createForm($, $("#item_tags > div").map((i, e) => $(e).data("tag-id")).get())

    form.append("live", 1)

    const r = await request(form)
    if (r.status !== "success") {
      error("Failed to update project version", r)
    }

    log("Updated project version")
  },
  async updateDetails() {
    const $ = await this.getProject()

    const form = await this.createForm($, $("#item_tags > div").map((i, e) => $(e).data("tag-id")).get(), true)
    
    if (data.live) {
      form.append("live", 1)
    }

    const r = await request(form)
    if (r.status !== "success") {
      error("Failed to update project details", r)
    }

    log("Updated project details")
  },
  async import() {
    const document = await this.getProjectDom()

    const pack = projectType() === "resourcepack"
    const category = document.getElementById("folder_id[]").value

    config.planetminecraft.category = Object.entries(pack ? categories : mapCategories).find(e => e[1] == category)[0]
    config.planetminecraft.progress = parseInt(document.getElementById("progress").value)
    config.planetminecraft.credit = document.querySelector('input[name="credit"]').value

    if (pack) {
      const resolution = document.getElementById("op0").value
      config.planetminecraft.resolution = Object.entries(resolutions).find(e => e[1] == resolution)[0]

      for (const check of document.querySelectorAll("#main_folder_modified .folder-item")) {
        const input = check.querySelector("input")
        const label = check.querySelector("label").textContent.toLowerCase()
        config.planetminecraft.modifies[label] = input.checked || 0
      }
    }

    config.planetminecraft.tags = Array.from(document.querySelectorAll("#item_tags .tag")).map(e => e.textContent.trim())

    if (!project.curseforge.id && !project.modrinth.id) {
      config.name = document.querySelector('[name="title"]').value
      config.video = document.querySelector('[name="youtube"]').value || false

      if (pack) {
        const version = document.getElementById("op1").selectedOptions[0].textContent.slice(10)

        config.versions = {
          curseforge: {
            type: "exact",
            version: version
          },
          planetminecraft: {
            type: "exact",
            version: version
          },
          modrinth: {
            type: "exact",
            version: version
          }
        }
      }

      if (!onWebsite()) {
        const fileCounts = {}
        const imageData = Array.from(document.querySelectorAll(".image_list > .thumbnail")).map((e, i) => {
          const url = e.dataset.fullFilename
          const basename = url?.split("/").at(-1).replace(/\.\w+$/, "").replace(/_[sl]$/, "")
          let file = basename?.replace(/^\d+-/, "").replaceAll("-", "_") || basename || (url ? `image_${i + 1}` : undefined)
          if (file) {
            fileCounts[file] = (fileCounts[file] ?? 0) + 1
            if (fileCounts[file] > 1) file = `${file}_${fileCounts[file]}`
          }
          const caption = e.dataset.caption
          const special = caption === "Project Thumbnail" || caption === "Project Logo"
          const hasSeparator = !special && caption?.includes(" - ")
          return {
            file,
            url,
            title: special ? caption : hasSeparator ? caption.split(" - ")[0] : undefined,
            description: hasSeparator ? caption.split(" - ").slice(1).join(" - ") : special ? undefined : caption
          }
        }).filter(e => e.url)

        config.images = imageData.filter(e => e.title !== "Project Thumbnail" && e.title !== "Project Logo").map((e, i) => ({
          name: e.title || `Image #${i + 1}`,
          description: e.description || e.title || `Image #${i + 1}`,
          file: e.file,
          embed: i < 3 ? true : undefined,
          featured: i ? undefined : true
        }))

        for (const image of imageData) {
          let name, imgPath
          if (image.title === "Project Thumbnail") {
            name = "thumbnail.png"
            imgPath = path.join(projectPath, name)
          } else if (image.title === "Project Logo") {
            name = "logo.png"
            imgPath = path.join(projectPath, name)
          } else {
            name = image.file + ".png"
            imgPath = path.join(projectPath, "images", name)
          }
          log(`Downloading image: ${name}`)
          try {
            const { buffer } = await getBuffer(image.url, auth.planetminecraft)
            await sharp(buffer).png().toFile(imgPath)
          } catch (e) {
            log(`Failed to download image: ${name} - ${e.message}`)
          }
        }
      }
    }
  },
  async queue(entry) {
    log(`Processing queue entry for: ${config.id}`)

    const $ = await this.getProject(true)

    if (!$) {
      log(`${loggedOutMessage}. No queued Planet Minecraft updates will be processed`)
      return true
    }

    const logSuccess = await this.submitLog({
      ...entry,
      memberId: $("[name=member_id]").val(),
      queued: true
    })

    if (!logSuccess) {
      return true
    }

    const form = await this.createForm($, $("#item_tags > div").map((i, e) => $(e).data("tag-id")).get())

    form.append("live", 1)

    const r = await request(form)
    if (r.status !== "success") {
      error("Failed to update project version, please do it manually", r)
    }

    log("Updated project version")
  }
}