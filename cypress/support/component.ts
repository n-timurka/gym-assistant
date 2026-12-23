import { mount } from 'cypress/vue'
import { createRouter, createMemoryHistory } from 'vue-router'
import { IonicVue } from '@ionic/vue'
import { resetComponentMocks } from './componentMocks'

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css'
import '@ionic/vue/css/normalize.css'
import '@ionic/vue/css/structure.css'
import '@ionic/vue/css/typography.css'
import '@ionic/vue/css/padding.css'
import '@ionic/vue/css/float-elements.css'
import '@ionic/vue/css/text-alignment.css'
import '@ionic/vue/css/text-transformation.css'
import '@ionic/vue/css/flex-utils.css'
import '@ionic/vue/css/display.css'

import '../../src/theme/variables.css'

type MountParams = Parameters<typeof mount>
type ComponentMountOptions = NonNullable<MountParams[1]> & { route?: string }

declare global {
  namespace Cypress {
    interface Chainable {
      mount(component: MountParams[0], options?: ComponentMountOptions): Chainable
    }
  }
}

beforeEach(() => {
  resetComponentMocks()
})

Cypress.Commands.add('mount', (component, options: ComponentMountOptions = {}) => {
  const { route, ...mountOptions } = options
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/exercises/:id', component: { template: '<div />' } },
      { path: '/workouts/:id', component: { template: '<div />' } },
      { path: '/programs/:id', component: { template: '<div />' } },
      { path: '/:pathMatch(.*)*', component: { template: '<div />' } },
    ],
  })
  mountOptions.global = mountOptions.global || {}
  mountOptions.global.plugins = [
    [IonicVue, { animated: false }],
    router,
    ...(mountOptions.global.plugins || []),
  ]
  if (route) {
    return cy.wrap(router.push(route), { log: false }).then(() => mount(component, mountOptions))
  }
  return mount(component, mountOptions)
})
