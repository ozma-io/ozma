import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import ts from 'typescript'
import {
  parse,
  type ElementNode,
  type TemplateChildNode,
} from 'vue/compiler-sfc'

// vue-facing-decorator always gives a class component an `emits` list, empty
// unless the component declares it. Vue 3 passes a parent's listener for an
// event missing from that list on to the component's root, so an event the
// component re-emits from its root child reached the parent twice, and some
// listeners received raw child or DOM events. Vue 2 never passed listeners on,
// so every event a class component emits must be declared.

const srcDir = fileURLToPath(new URL('../src', import.meta.url))

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.(vue|ts)$/.test(entry.name) ? [path] : []
  })

const emitPattern = /\$emit\(\s*(['"`])([^'"`]+)\1/g

function templateExpressions(nodes: TemplateChildNode[]): string[] {
  return nodes.flatMap((node): string[] => {
    if (node.type === 5 && 'content' in node.content) {
      return [node.content.content]
    }
    if (node.type !== 1) return []
    const element = node as ElementNode
    const fromProps = element.props.flatMap((prop) =>
      prop.type === 7 && prop.exp && 'content' in prop.exp
        ? [prop.exp.content]
        : [],
    )
    return [...fromProps, ...templateExpressions(element.children)]
  })
}

interface ScriptInfo {
  isClassComponent: boolean
  emitted: string[]
  declared: string[]
}

function scriptInfo(code: string, fileName: string): ScriptInfo {
  const source = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest)
  const info: ScriptInfo = {
    isClassComponent: false,
    emitted: [],
    declared: [],
  }

  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === '$emit'
    ) {
      const [name] = node.arguments
      info.emitted.push(
        name && ts.isStringLiteralLike(name) ? name.text : '<dynamic name>',
      )
    }
    if (
      ts.isDecorator(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'Component'
    ) {
      info.isClassComponent = true
    }
    if (
      ts.isDecorator(node) &&
      ts.isCallExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      node.expression.expression.text === 'Component'
    ) {
      info.isClassComponent = true
      const [options] = node.expression.arguments
      if (options && ts.isObjectLiteralExpression(options)) {
        for (const property of options.properties) {
          if (
            ts.isPropertyAssignment(property) &&
            property.name.getText(source) === 'emits' &&
            ts.isArrayLiteralExpression(property.initializer)
          ) {
            for (const element of property.initializer.elements) {
              if (ts.isStringLiteralLike(element)) {
                info.declared.push(element.text)
              }
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return info
}

function undeclaredEmits(path: string): string[] {
  const code = readFileSync(path, 'utf8')
  let script = code
  let templateEmits: string[] = []
  if (path.endsWith('.vue')) {
    const { descriptor } = parse(code, { filename: path })
    script = descriptor.script?.content ?? ''
    const ast = descriptor.template?.ast
    templateEmits = templateExpressions(ast ? ast.children : []).flatMap(
      (expression) =>
        Array.from(expression.matchAll(emitPattern), (match) => match[2]),
    )
  }
  const info = scriptInfo(script, path)
  if (!info.isClassComponent) return []
  const declared = new Set(info.declared)
  return [...new Set([...templateEmits, ...info.emitted])]
    .filter((name) => !declared.has(name))
    .sort()
}

test('class components declare every event they emit', () => {
  const missing = Object.fromEntries(
    sourceFiles(srcDir)
      .map((path) => [path.slice(srcDir.length + 1), undeclaredEmits(path)])
      .filter(([, names]) => names.length > 0),
  )
  expect(missing).toEqual({})
})
