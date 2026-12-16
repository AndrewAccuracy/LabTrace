<script setup lang="ts">
// Deterministic ridgelines so every viewport sees the same landscape.
let seed = 432
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function ridge(points: number[], rough: number) {
  const h: number[] = []
  function subdivide(a: number, b: number, n: number, r: number) {
    if (n === 0) {
      h.push(a)
      return
    }
    const m = (a + b) / 2 + (rand() - 0.5) * r
    subdivide(a, m, n - 1, r * 0.6)
    subdivide(m, b, n - 1, r * 0.6)
  }
  points.slice(1).forEach((p, i) => subdivide(points[i], p, 6, rough))
  const x = (i: number) => +((i * 1000) / h.length).toFixed(1)
  const path = 'M' + h.map((y, i) => x(i) + ',' + y.toFixed(1)).join(' ') + ' L1000 192 H0Z'
  const trees = h.flatMap((y, i) =>
    rand() > 0.36 ? [{ x: x(i), y: y + 2, s: 0.07 + rand() ** 3 * 0.56 }] : [],
  )
  return { path, trees }
}
const layers = [
  ridge([148, 144, 102, 110, 84, 73, 93, 64, 70, 40, 78, 51, 68, 47, 25, 53, 28], 22),
  ridge([172, 164, 152, 142, 107, 117, 84, 99, 116, 96, 84, 87, 65, 76, 53, 40, 62], 20),
  ridge([180, 159, 157, 154, 137, 126, 117, 137, 113, 105, 124, 109, 84, 98, 89, 62, 46], 16),
  ridge([191, 186, 182, 160, 144, 154, 152, 140, 134, 145, 129, 141, 126, 111, 86, 75, 56], 14),
  ridge([198, 189, 182, 171, 165, 161, 157, 156, 159, 163, 170, 158, 147, 135, 128, 117, 89], 9),
]
</script>
<template>
  <svg viewBox="0 0 1000 192" preserveAspectRatio="none" aria-hidden="true" class="mountains">
    <defs>
      <linearGradient id="mist" x2="0" y2="1">
        <stop stop-color="var(--mist)" stop-opacity="0" />
        <stop offset="1" stop-color="var(--mist)" />
      </linearGradient>
      <filter id="noise">
        <feTurbulence type="fractalNoise" baseFrequency=".84" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <path
        id="fir"
        d="M0 0l-7 -2 4 -2 -3 0 3 -3 -3 0 4 -4 -2 0 3 -4 -2 0 3 -9 3 9 -2 0 3 4 -2 0 4 4 -3 0 3 3 -3 0 4 2z"
      />
      <path id="bird" d="M-10 -4Q-3 -4 0 0Q2 -5 9 -7Q3 -3 0 2Q-4 -2 -10 -4" fill="var(--bird)" />
    </defs>
    <circle cx="689" cy="49" r="23" fill="var(--sun)" />
    <g v-for="({ path, trees }, i) in layers" :key="i" :fill="`var(--ridge-${i + 1})`">
      <path :d="path" />
      <template v-if="i >= 3">
        <use
          v-for="p in trees"
          :key="p.x"
          href="#fir"
          :transform="'translate(' + p.x + ' ' + p.y + ') scale(' + p.s * (i === 4 ? 1 : 0.48) + ')'"
        />
      </template>
      <rect y="43" width="1000" height="149" fill="url(#mist)" :opacity="i === 4 ? 0.82 : 0.67" />
    </g>
    <use href="#bird" transform="translate(563 54) scale(.8) rotate(12)" />
    <use href="#bird" transform="translate(533 39) scale(.56) rotate(-11)" />
    <use href="#bird" transform="translate(595 31) scale(.45)" />
    <use href="#bird" transform="translate(513 64) scale(.42) rotate(11)" />
    <rect
      width="1000"
      height="192"
      filter="url(#noise)"
      opacity=".12"
      style="mix-blend-mode: multiply"
    />
  </svg>
</template>
