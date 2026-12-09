<script setup lang="ts">
defineProps<{ studio?: boolean }>();
</script>
<template>
  <section
    :class="['loading-skeleton', { 'studio-skeleton': studio }]"
    aria-label="正在加载数据"
    aria-busy="true"
  >
    <div v-if="studio" class="workspace-entry skeleton-summary">
      <i></i><i></i><i></i>
    </div>
    <template v-else
      ><div class="skeleton-summary"><i></i><i></i><i></i></div>
      <div class="skeleton-plots">
        <div><i></i><b></b></div>
        <div><i></i><b></b></div></div
    ></template>
  </section>
</template>
