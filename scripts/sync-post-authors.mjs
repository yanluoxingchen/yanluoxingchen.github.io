#!/usr/bin/env node
/**
 * 把文章里新填的 author_custom 收录进 data/authors.json，并把文章规范化。
 *
 * 输入示例（Pages CMS 保存的 YAML front matter）：
 *   author: FXTWink
 *   author_custom: 张三
 *
 * 结果：
 *   author: "张三"
 *   （author_custom 被移除，张三被追加到作者名单）
 *
 * 脚本不依赖第三方包，供 GitHub Actions 和本地测试直接运行。
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const DEFAULT_AUTHOR = 'FXTWink'
const POSTS_DIRECTORY = 'content/posts'
const AUTHORS_FILE = 'data/authors.json'

function readPostFiles(directory) {
  if (!existsSync(directory)) return []
  const files = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...readPostFiles(fullPath))
    else if (entry.isFile() && /\.md$/i.test(entry.name) && !/^_index\.md$/i.test(entry.name)) files.push(fullPath)
  }
  return files.sort()
}

/**
 * 只拆出 YAML front matter。保留 BOM 和原文件的换行风格。
 */
function readDocument(source) {
  const bom = source.startsWith('\uFEFF') ? '\uFEFF' : ''
  const text = bom ? source.slice(1) : source
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const lines = text.split(/\r?\n/)
  if (lines[0] !== '---') return null
  const closingIndex = lines.indexOf('---', 1)
  if (closingIndex < 1) return null
  return { bom, eol, lines, closingIndex }
}

function writeDocument(document) {
  return document.bom + document.lines.join(document.eol)
}

/** 找出 front matter 顶层的某个字段（只处理本脚本管理的两个单行字段）。 */
function findField(document, name) {
  for (let index = 1; index < document.closingIndex; index += 1) {
    const match = /^([A-Za-z0-9_-]+):(.*)$/.exec(document.lines[index])
    if (match && match[1] === name) return { index, raw: match[2] }
  }
  return null
}

/**
 * 读取 YAML 单行标量：支持纯文本、单引号字符串和 JSON 风格的双引号字符串。
 * Pages CMS 保存的姓名通常是纯文本，遇到需要转义的字符时才会加引号。
 */
function parseScalar(raw, fieldName, relativePath) {
  let value = raw.trim()
  if (!value || value === '~' || value === 'null' || value === 'Null' || value === 'NULL') return ''

  if (value.startsWith('"')) {
    let escaped = false
    let closing = -1
    for (let index = 1; index < value.length; index += 1) {
      const character = value[index]
      if (escaped) escaped = false
      else if (character === '\\') escaped = true
      else if (character === '"') {
        closing = index
        break
      }
    }
    if (closing === -1) throw new Error(`${relativePath}: ${fieldName} 的双引号没有闭合`)
    try {
      return JSON.parse(value.slice(0, closing + 1))
    } catch {
      throw new Error(`${relativePath}: 无法解析 ${fieldName} 的双引号字符串，请只填写作者姓名`)
    }
  }

  if (value.startsWith("'")) {
    const match = /^'((?:[^']|'')*)'/.exec(value)
    if (!match) throw new Error(`${relativePath}: ${fieldName} 的单引号没有闭合`)
    return match[1].replace(/''/g, "'")
  }

  // 纯文本 YAML 中，空白后的 # 才是注释。
  const comment = value.search(/\s#/)
  if (comment !== -1) value = value.slice(0, comment).trimEnd()
  return value
}

function cleanAuthor(value, relativePath, fieldName) {
  const name = value.trim()
  if (/[\r\n\t]/.test(name)) throw new Error(`${relativePath}: ${fieldName} 只能填写一行作者姓名`)
  if (name.length > 100) throw new Error(`${relativePath}: ${fieldName} 超过 100 个字符，请检查是否填错`)
  return name
}

/**
 * 执行同步。repoRoot 可指向临时测试目录；不会依赖 git 或网络。
 * @returns {{scannedPosts: number, updatedPosts: string[], addedAuthors: string[], authors: string[]}}
 */
export function syncPostAuthors(repoRoot) {
  const authorsPath = path.join(repoRoot, AUTHORS_FILE)
  if (!existsSync(authorsPath)) throw new Error(`找不到作者名单：${AUTHORS_FILE}`)

  let rows
  try {
    rows = JSON.parse(readFileSync(authorsPath, 'utf8'))
  } catch (error) {
    throw new Error(`作者名单 ${AUTHORS_FILE} 不是有效的 JSON：${error.message}`)
  }
  if (!Array.isArray(rows)) throw new Error(`${AUTHORS_FILE} 必须是对象数组`)

  const authors = []
  const known = new Set()
  for (const [index, row] of rows.entries()) {
    if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.name !== 'string' || !row.name.trim()) {
      throw new Error(`${AUTHORS_FILE} 第 ${index + 1} 行缺少 name 字段`)
    }
    const name = row.name.trim()
    if (known.has(name)) throw new Error(`${AUTHORS_FILE} 中存在重复作者：${name}`)
    known.add(name)
    authors.push(row)
  }

  const postFiles = readPostFiles(path.join(repoRoot, POSTS_DIRECTORY))
  const updatedPosts = []
  const addedAuthors = []
  let scannedPosts = 0

  for (const postFile of postFiles) {
    const relativePath = path.relative(repoRoot, postFile).split(path.sep).join('/')
    const document = readDocument(readFileSync(postFile, 'utf8'))
    if (!document) {
      console.warn(`跳过没有 YAML front matter 的文件：${relativePath}`)
      continue
    }
    scannedPosts += 1

    const authorField = findField(document, 'author')
    const customField = findField(document, 'author_custom')
    const author = authorField
      ? cleanAuthor(parseScalar(authorField.raw, 'author', relativePath), relativePath, 'author')
      : ''
    const customAuthor = customField
      ? cleanAuthor(parseScalar(customField.raw, 'author_custom', relativePath), relativePath, 'author_custom')
      : ''

    let changed = false
    if (customField) {
      // 无论是否为新作者，规范化后都只保留 author 字段。
      document.lines.splice(customField.index, 1)
      document.closingIndex -= 1
      changed = true
    }

    if (customAuthor) {
      // 上一段可能删除了 author_custom，重新定位以免它原本排在 author 前。
      const currentAuthorField = findField(document, 'author')
      if (currentAuthorField) {
        document.lines[currentAuthorField.index] = `author: ${JSON.stringify(customAuthor)}`
      } else {
        // author_custom 在当前 front matter 里，移除后不会影响前面 authorField 的索引。
        const insertAt = document.closingIndex
        document.lines.splice(insertAt, 0, `author: ${JSON.stringify(customAuthor)}`)
        document.closingIndex += 1
      }
      changed = true
    }

    const effectiveAuthor = customAuthor || author || DEFAULT_AUTHOR
    if (!known.has(effectiveAuthor)) {
      known.add(effectiveAuthor)
      authors.push({ name: effectiveAuthor })
      addedAuthors.push(effectiveAuthor)
    }

    if (changed) {
      writeFileSync(postFile, writeDocument(document), 'utf8')
      updatedPosts.push(relativePath)
    }
  }

  if (addedAuthors.length > 0) {
    writeFileSync(authorsPath, `${JSON.stringify(authors, null, 2)}\n`, 'utf8')
  }

  return {
    scannedPosts,
    updatedPosts,
    addedAuthors,
    authors: authors.map((row) => row.name),
  }
}

function isMainModule() {
  if (!process.argv[1]) return false
  return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
}

if (isMainModule()) {
  try {
    const repoRoot = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'))
    const result = syncPostAuthors(repoRoot)
    console.log(`已扫描 ${result.scannedPosts} 篇文章，作者名单共 ${result.authors.length} 人。`)
    if (result.addedAuthors.length) console.log(`新增作者：${result.addedAuthors.join('、')}`)
    if (result.updatedPosts.length) console.log(`已规范化：${result.updatedPosts.join('、')}`)
    if (!result.addedAuthors.length && !result.updatedPosts.length) console.log('作者和文章无需更新。')
  } catch (error) {
    console.error(`同步作者失败：${error.message}`)
    process.exitCode = 1
  }
}
