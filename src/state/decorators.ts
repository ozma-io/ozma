import { createDecorator } from 'vue-facing-decorator'
import type { ComponentPublicInstance } from 'vue'

type Mapping = 'state' | 'getters' | 'dispatch' | 'commit'

export function namespace(path: string) {
  const map = (mapping: Mapping, name: string) =>
    createDecorator((options, key) => {
      if (mapping === 'dispatch' || mapping === 'commit') {
        options.methods ??= {}
        options.methods[key] = function invokeStoreMethod(
          this: ComponentPublicInstance,
          payload?: unknown,
        ) {
          return this.$store[mapping](path ? `${path}/${name}` : name, payload)
        }
      } else {
        options.computed ??= {}
        options.computed[key] = function readStoreValue(
          this: ComponentPublicInstance,
        ) {
          if (mapping === 'getters') {
            return this.$store.getters[path ? `${path}/${name}` : name]
          }
          const state = path
            .split('/')
            .filter(Boolean)
            .reduce((scope, part) => scope[part], this.$store.state)
          return state[name]
        }
      }
    })

  return {
    State: (name: string) => map('state', name),
    Getter: (name: string) => map('getters', name),
    Action: (name: string) => map('dispatch', name),
    Mutation: (name: string) => map('commit', name),
  }
}

export const { Action } = namespace('')
