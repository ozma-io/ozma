<i18n>
    {
        "en": {
            "not_found": "Page not found"
        },
        "ru": {
            "not_found": "Страница не найдена"
        },
        "es": {
            "not_found": "La página no está encontrada"
        }
    }
</i18n>

<template>
  <p>
    {{ $t('not_found') }}
  </p>
</template>

<script lang="ts">
import { toNative, Component, Vue } from 'vue-facing-decorator'

@Component
export class NotFound extends Vue {}

export default toNative(NotFound)
</script>
