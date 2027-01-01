import { Marked } from "marked"

const markdown = new Marked({
  breaks: true,
  tokenizer: {
    html() {},
    tag() {}
  }
})

const bbcodeTags = /\[(?=\/?(?:\*|b|i|u|s|sup|sub|url|list|mi|mn|rm|cft|hr|left|center|right|justify|small|size|color|bgcolor|style|h[1-5]|quote|code|spoiler|table|thead|tbody|tfoot|tr|td|th|img|simg|youtube|yt|gallery|video|audio|poll)\b[^\]]*\]|\/?\*\])/gi

function bbcodeText(text) {
  return text.replace(bbcodeTags, "[\u200b")
}

function bbcodeInline(tokens) {
  return tokens.map(token => {
    switch (token.type) {
      case "strong":
        return `[b]${bbcodeInline(token.tokens)}[/b]`
      case "em":
        return `[i]${bbcodeInline(token.tokens)}[/i]`
      case "del":
        return `[s]${bbcodeInline(token.tokens)}[/s]`
      case "link":
        return `[url=${token.href}]${bbcodeInline(token.tokens)}[/url]`
      case "image":
        return `[img]${token.href}[/img]`
      case "br":
        return "\n"
      default:
        return token.tokens ? bbcodeInline(token.tokens) : bbcodeText(token.text)
    }
  }).join("")
}

function bbcodeList(token, options) {
  const items = token.items.map(item => `[*]${item.task ? item.checked ? "☑ " : "☐ " : ""}${bbcodeBlocks(item.tokens, options)}[/*]\n`)
  return `[list${token.ordered ? "=1" : ""}]\n${items.join("")}[/list]`
}

function bbcodeBlock(token, options) {
  switch (token.type) {
    case "heading":
      return options.headingSize ? `[size=${options.headingSize}px][b]${bbcodeInline(token.tokens)}[/b][/size]` : `[b]${bbcodeInline(token.tokens)}[/b]`
    case "list":
      return bbcodeList(token, options)
    case "blockquote":
      return bbcodeBlocks(token.tokens, options)
    case "table":
      return [token.header].concat(token.rows).map(row => row.map(cell => bbcodeInline(cell.tokens)).join(" | ")).join("\n")
    default:
      return token.tokens ? bbcodeInline(token.tokens) : bbcodeText(token.text)
  }
}

function bbcodeBlocks(tokens, options = {}) {
  let out = ""
  let previous
  for (const token of tokens) {
    if (["space", "hr", "def", "checkbox"].includes(token.type)) continue
    if (previous?.type === "list") {
      if (options.headingSize) out += "\n"
    } else if (previous) {
      out += token.type === "list" || previous.type === "heading" ? "\n" : "\n\n"
    }
    out += bbcodeBlock(token, options)
    previous = token
  }
  return out
}

function escapeTags(line) {
  return line.split(/(`+[^`]*`+)/).map((part, i) => i % 2 ? part : part.replace(/(?<!\\)<(?=[a-z/!?])(?!https?:|mailto:)/gi, "\\<")).join("")
}

export default {
  curseforge: text => markdown.parse(text).trim(),
  modrinth(text) {
    const lines = text.split("\n")
    let fence
    return lines.map((line, i) => {
      const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1]
      if (fence) {
        if (marker?.startsWith(fence)) fence = undefined
        return line
      }
      if (marker) {
        fence = marker
        return line
      }
      const breaks = line.trim() && lines[i + 1]?.trim() && !line.endsWith("\\")
      return escapeTags(line.trimEnd()) + (breaks ? "  " : "")
    }).join("\n")
  },
  planetminecraft: (text, options) => bbcodeBlocks(markdown.lexer(text), options)
}
