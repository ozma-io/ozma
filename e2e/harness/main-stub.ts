import { createStore } from 'vuex'

// Stands in for src/main.ts on harness pages. Some modules import the app's
// store from there, and loading the real entry would boot the whole app.
export const store = createStore({
  modules: { auth: { namespaced: true, state: { current: null } } },
})

// The mounted root component; links.ts reads it only when a link is followed.
export const app = null
