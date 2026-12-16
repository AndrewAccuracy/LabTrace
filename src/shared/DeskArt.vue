<!-- 工作区页头插图。teaching 为真时使用书本图案。 -->
<script setup lang="ts">
defineProps<{ teaching?: boolean }>()
// The page edges fan out from the book spine. Both engravings follow the current theme.
</script>
<template>
  <svg
    class="desk-art"
    viewBox="0 0 346 140"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <defs>
      <pattern
        id="etch"
        width="4"
        height="4"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(35)"
      >
        <path d="M0 0V4" stroke-width="1.2" />
      </pattern>
    </defs>
    <g stroke-width=".8">
      <path d="M2 118H344M26 123H72M281 123H323" opacity=".55" />
      <path
        v-for="(point, i) in [
          [44, 63],
          [305, 55],
          [78, 20],
          [282, 97],
          [230, 12],
          [18, 102],
        ]"
        :key="i"
        :transform="'translate(' + point + ') scale(' + (i % 2 ? 0.55 : 1) + ')'"
        d="M-6 0 Q0 0 0 -8 Q0 0 6 0 Q0 0 0 8 Q0 0 -6 0"
        fill="currentColor"
      />
    </g>
    <g v-if="!teaching">
      <path d="M62 104H309M101 45H279M34 83H123M177 4V133" stroke-dasharray="2 4" opacity=".55" />
      <circle cx="177" cy="65" r="59" stroke-dasharray="1 4" />
      <circle cx="177" cy="65" r="51" fill="var(--soft)" stroke-width="1.3" />
      <g transform="translate(177 65) rotate(21)" stroke-width=".7">
        <ellipse v-for="r in [9, 19, 29, 38, 45, 49]" :key="r" :rx="r" ry="51" />
        <path
          v-for="i in 11"
          :key="i"
          :d="
            'M' +
            -Math.sqrt(2601 - ((i - 6) * 8) ** 2) +
            ' ' +
            (i - 6) * 8 +
            'h' +
            2 * Math.sqrt(2601 - ((i - 6) * 8) ** 2)
          "
        />
        <path d="M0 -57V57" />
      </g>
      <g transform="rotate(-13 177 65)">
        <ellipse cx="177" cy="65" rx="117" ry="26" stroke-width="1.25" />
        <ellipse cx="177" cy="65" rx="131" ry="32" stroke-dasharray="3 4" />
        <circle cx="288" cy="57" r="12" fill="var(--card)" />
        <circle cx="288" cy="57" r="12" fill="url(#etch)" />
        <circle cx="67" cy="74" r="5" fill="var(--display)" />
        <circle cx="216" cy="90" r="3" fill="var(--card)" />
      </g>
      <path d="M72 33Q136 39 208 79T286 112" stroke-dasharray="2 3" />
      <circle cx="97" cy="37" r="8" fill="var(--display)" stroke="none" />
      <circle cx="269" cy="104" r="4" fill="var(--ink)" stroke="none" />
    </g>
    <g v-else>
      <circle cx="171" cy="69" r="38" stroke="none" fill="#d88f43" opacity=".85" />
      <g transform="translate(171 69)">
        <path
          v-for="i in 37"
          :key="i"
          d="M0 -43V-51"
          :transform="'rotate(' + (i * 5 - 95) + ')'"
          stroke-width=".8"
        />
      </g>
      <path
        d="M64 114L80 76Q136 65 170 90Q220 64 267 77L283 114L180 118Q171 127 160 118Z"
        fill="var(--brand)"
        stroke-width="2"
      />
      <g v-for="side in [1, -1]" :key="side" :transform="'translate(170 0) scale(' + side + ' 1)'">
        <path d="M0 88Q42 62 93 76L106 112Q45 106 0 118Z" fill="var(--card)" />
        <path
          v-for="i in 8"
          :key="i"
          :d="'M0 116Q45 ' + (105 - i * 3) + ' ' + (106 - i * 2) + ' ' + (112 - i * 2.2)"
          stroke-width=".7"
        />
        <path d="M0 87Q43 54 84 64L99 103Q51 90 0 115Z" fill="var(--soft)" />
        <path d="M0 87Q32 52 76 52L90 95Q38 84 0 115Z" fill="var(--card)" stroke-width="1.25" />
        <path
          v-for="i in 8"
          :key="i"
          :d="'M8 ' + (84 + i * 2.9) + 'Q33 ' + (62 + i * 3.4) + ' ' + (70 + i) + ' ' + (61 + i * 3.5)"
          :opacity="i % 3 === 0 ? 0.25 : 0.5"
          stroke-width=".8"
        />
      </g>
      <g transform="translate(222 89) rotate(36)">
        <path d="M0 0Q-13 -33 0 -81Q17 -57 8 -38L3 -32L8 -34Q6 -14 0 0" fill="var(--soft)" />
        <path d="M0 12Q-3 -36 0 -81" stroke-width="1.5" />
        <path
          v-for="i in 14"
          :key="i"
          :d="
            'M-1 ' +
            (-9 - i * 4) +
            'l' +
            6 * Math.sin(i / 5) +
            ' -9 M-2 ' +
            (-9 - i * 4) +
            'l' +
            -5 * Math.sin(i / 5) +
            ' -6'
          "
          stroke-width=".85"
        />
      </g>
      <path d="M114 104L104 132L114 127L119 132L128 102Z" fill="var(--brand)" />
    </g>
  </svg>
</template>
