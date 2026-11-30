<script setup lang="ts">
defineProps<{ studio?: boolean }>();
</script>
<template>
  <section
    :class="['loading-skeleton', { 'studio-skeleton': studio }]"
    aria-label="正在加载数据"
    aria-busy="true"
  >
    <template v-if="studio"
      ><div class="skeleton-studio-banner"><i></i><i></i><i></i></div>
      <div class="skeleton-studio-bench">
        <div><i v-for="n in 16" :key="n"></i></div>
        <aside><i></i><i></i><i></i></aside></div
    ></template>
    <template v-else
      ><div class="skeleton-summary"><i></i><i></i><i></i></div>
      <div class="skeleton-plots">
        <div><i></i><b></b></div>
        <div><i></i><b></b></div></div
    ></template>
  </section>
</template>
