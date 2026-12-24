import { computed, defineComponent, h } from 'vue'
import { useStore } from 'vuex'

import TabbedModal from './TabbedModal.vue'
import { modalPortals } from './ModalPortal'

export default defineComponent({
  name: 'ModalPortalTarget',
  inheritAttrs: false,
  setup() {
    const store = useStore()
    const modalTabs = computed(() =>
      Array.from(modalPortals.values(), (tab) => tab.value).sort(
        (a, b) => a.order - b.order,
      ),
    )

    let closing = false
    async function closeAll() {
      if (closing) return
      closing = true
      const tabs = modalTabs.value.slice().reverse()
      try {
        await store.dispatch(
          'staging/submitIfNeeded',
          { errorOnIncomplete: true },
          { root: true },
        )
        const remaining = new Set(modalTabs.value.map((tab) => tab.key))
        tabs.forEach((tab) => {
          if (remaining.has(tab.key)) tab.close()
        })
      } finally {
        closing = false
      }
    }

    return () =>
      h(TabbedModal, {
        modalTabs: modalTabs.value,
        overlayBlurEnabled: modalTabs.value[0]?.overlayBlurEnabled ?? true,
        show: modalTabs.value.length > 0,
        width: '90%',
        minWidth: 1140,
        height: '95%',
        onClose: closeAll,
        onTabClose: (index: number) => modalTabs.value[index]?.close(),
        onGoBack: () => modalTabs.value[0]?.goBack(),
      })
  },
})
