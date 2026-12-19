<script lang="ts">
  import { onMount } from 'svelte';
  let { reduced }: { reduced: boolean } = $props();
  let canvas: HTMLCanvasElement;
  let minorPath: SVGPathElement;
  let majorPath: SVGPathElement;

  function drawDial() {
    let minor = '';
    let major = '';
    for (let i = 0; i < 180; i++) {
      if (i % 45 === 0) continue;
      const a = (i * Math.PI) / 90;
      const at = (r: number) => (400 + Math.sin(a) * r).toFixed(2) + ' ' + (400 - Math.cos(a) * r).toFixed(2);
      if (i % 5 === 0) major += 'M' + at(331) + 'L' + at(i % 15 === 0 ? 307 : 314);
      else minor += 'M' + at(331) + 'L' + at(324);
    }
    majorPath.setAttribute('d', major);
    minorPath.setAttribute('d', minor);
  }

  onMount(() => {
    drawDial();
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return;
    const frame = context.createImageData(canvas.width, canvas.height);
    const pixels = new Uint32Array(frame.data.buffer);
    const started = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const grain = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      for (let i = 0; i < pixels.length; i++) {
        const n = (Math.random() * 256) | 0;
        pixels[i] = 0xff000000 | (((n * 0x010001) >> 1) & 0x7f007f) | (n << 8);
      }
      context.putImageData(frame, 0, 0);
      if (!reduced) timer = setTimeout(grain, performance.now() - started < 1800 ? 46 : 155);
    };

    grain();
    document.addEventListener('visibilitychange', grain);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', grain);
    };
  });
</script>

<div class="stage" class:run={!reduced} class:reduced aria-busy="true" aria-label="Loading NOCT" data-tauri-drag-region>
  <div class="field"></div>
  <div class="wash"></div>
  <div class="optic" aria-hidden="true">
    <div class="glass"></div>
    <div class="bloom"></div>
    <svg class="meter" viewBox="0 0 800 800">
      <circle class="track" cx="400" cy="400" r="362" stroke-dasharray="1 9.02" />
      <circle class="track" cx="400" cy="400" r="339" />
      <circle class="track" cx="400" cy="400" r="302" />
      <circle class="track" cx="400" cy="400" r="245" stroke-dasharray="2 7.055" />
      <path class="scale" bind:this={minorPath}></path>
      <path class="major" bind:this={majorPath}></path>
      <circle class="arc" cx="400" cy="400" r="339" pathLength="360" stroke-dasharray="28 62" stroke-dashoffset="-31" />
    </svg>
    <svg class="indices" viewBox="0 0 800 800">
      <defs>
        <g id="index">
          <path class="guides" d="M400 48V103M393 66H407" />
          <path class="tick" d="M394 110H406L400 119Z" />
          <path class="track" d="M400 128V173" />
          <path class="arc" d="M371 181A221 221 0 0 1 429 181M400 172V190" />
          <path class="scale" d="M194 194H206M200 188V200" />
        </g>
      </defs>
      <use href="#index" />
      <use href="#index" transform="rotate(90 400 400)" />
      <use href="#index" transform="rotate(180 400 400)" />
      <use href="#index" transform="rotate(270 400 400)" />
    </svg>
    <div class="signature">
      <svg class="symbol sharp" viewBox="0 0 128 128">
        <path
          id="noct"
          d="M20.12 104.92A60 60 0 0 1 36 10.93L96.8 83.19A38 38 0 0 0 91.79 38.08L107.88 23.08A60 60 0 0 1 92 117.07L31.2 44.81A38 38 0 0 0 36.21 89.92Z"
        />
      </svg>
      <svg class="symbol soft" viewBox="0 0 128 128">
        <use href="#noct" />
      </svg>
      <svg class="type" viewBox="154 20 410 88" fill-rule="evenodd">
        <path d="M154 106V22H177L222 76V22H242V106H220L174 51V106Z" />
        <path
          d="M301 20H314Q358 20 358 61V67Q358 108 314 108H301Q257 108 257 67V61Q257 20 301 20ZM302 39Q278 39 278 61V67Q278 89 302 89H313Q337 89 337 67V61Q337 39 313 39Z"
        />
        <path
          d="M416 20H428Q466 20 469 53H447Q445 39 427 39H416Q393 39 393 61V67Q393 89 416 89H427Q445 89 447 75H469Q466 108 428 108H416Q372 108 372 67V61Q372 20 416 20Z"
        />
        <path d="M478 22H564V41H532V106H510V41H478Z" />
      </svg>
    </div>
  </div>
  <div class="rail"></div>
  <div class="rail right"></div>
  <div class="ignition"></div>
  <div class="sweep"></div>
  <canvas bind:this={canvas} class="texture" width="512" height="330" aria-hidden="true"></canvas>
  <div class="raster"></div>
  <div class="vignette"></div>
  <div class="frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="status" role="status">Loading</div>
</div>

<style>
  .stage {
    --bg: #060c09;
    --mist: #d8e5d9;
    --phosphor: #a3d9b4;
    --inset: clamp(14px, 3.6vmin, 42px);
    --diameter: min(91vmin, 100vw - 12px, 100vh - 76px);
  }
  * {
    box-sizing: border-box;
  }
  .stage {
    margin: 0;
    overflow: hidden;
    background: var(--bg);
    color: var(--phosphor);
    font-family: 'Segoe UI', system-ui, sans-serif;
  }
  .stage,
  .field,
  .wash,
  .texture,
  .raster,
  .vignette,
  .glass,
  .bloom,
  .meter,
  .indices {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .stage {
    z-index: 20;
    overflow: hidden;
    isolation: isolate;
  }
  .field {
    background: radial-gradient(ellipse at 50% 49%, #173624 0%, #0e2117 37%, #09140f 64%, #060c09 92%);
  }
  .wash {
    opacity: 0;
    background: radial-gradient(ellipse, #c0ffd2 0%, #78dc92 20%, #449e62 48%, #204f31 75%, transparent);
  }
  .optic {
    position: absolute;
    left: 50%;
    top: 48.5%;
    width: var(--diameter);
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
  }
  .glass {
    border-radius: 50%;
    background:
      radial-gradient(
        circle closest-side,
        transparent 70%,
        #08190e55 81%,
        #06130c80 86%,
        #0d20151a 87%,
        #90f4a920 87.3%,
        #0b130e1a 87.7%,
        transparent 88.8%
      ),
      radial-gradient(circle closest-side, transparent 74%, #31553825 82%, #5b825122 85.7%, transparent 86.4%),
      radial-gradient(circle closest-side, #20533399, #23553444 58%, #2e593319 84%, transparent 88%);
  }
  .glass::before,
  .glass::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    inset: 6.4%;
  }
  .glass::before {
    background:
      radial-gradient(ellipse at 23% -20%, #aaffbf20, transparent 44%),
      radial-gradient(ellipse at 83% 116%, #99ffb51c, transparent 33%);
  }
  .glass::after {
    background: conic-gradient(
      from 25deg,
      transparent 5%,
      #bcffd448 12%,
      transparent 22%,
      transparent 56%,
      #97ffc654 62%,
      transparent 72%
    );
    mask: radial-gradient(circle closest-side, transparent 93%, #0002 97%, #0007 99.3%, #000 99.7%, transparent);
  }
  .bloom {
    background: radial-gradient(circle closest-side, #64ff9640 1%, #77f89a1f 32%, #69ff9410 47%, transparent 73%);
  }
  .meter,
  .indices {
    width: 100%;
    height: 100%;
    fill: none;
    stroke: currentColor;
  }
  .track {
    stroke-width: 1;
    opacity: 0.19;
  }
  .scale {
    stroke-width: 1.15;
    opacity: 0.45;
  }
  .major {
    stroke-width: 2;
    opacity: 0.76;
  }
  .guides {
    stroke-width: 2.4;
    opacity: 0.84;
  }
  .arc {
    stroke-width: 1.3;
    opacity: 0.55;
  }
  .tick {
    fill: currentColor;
    stroke: none;
  }
  .signature {
    position: absolute;
    width: 28%;
    left: 36%;
    top: 50%;
    transform: translateY(-50%);
  }
  .symbol,
  .type {
    display: block;
    width: 100%;
    overflow: visible;
  }
  .symbol {
    color: #b4efc6;
    fill: currentColor;
  }
  .type {
    width: 90%;
    margin: 11% auto 0;
    fill: var(--mist);
  }
  .soft {
    position: absolute;
    top: 0;
    left: 0;
    color: #81ff9a;
    filter: blur(clamp(4px, 1.3vmin, 18px));
    opacity: 0.24;
  }
  .rail {
    position: absolute;
    left: calc(var(--inset) + 10px);
    top: 48.5%;
    width: 16px;
    height: 35vh;
    transform: translateY(-50%);
    color: #a3d9b47a;
    background: linear-gradient(currentColor, currentColor) left 50% / 100% 1px no-repeat;
  }
  .rail::before,
  .rail::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(currentColor 1px, transparent 1px) left top / 4px 5% repeat-y;
    mask-image: linear-gradient(transparent, #000 38%, #000 62%, transparent);
  }
  .rail::after {
    background-size: 9px 25%;
  }
  .rail.right {
    left: auto;
    right: calc(var(--inset) + 10px);
    transform: translateY(-50%) scaleX(-1);
  }
  .frame {
    position: absolute;
    inset: var(--inset);
    color: #a3d9b464;
  }
  .frame i {
    position: absolute;
    width: 16px;
    height: 16px;
  }
  .frame i:nth-child(1) {
    border-left: 1px solid;
    border-top: 1px solid;
  }
  .frame i:nth-child(2) {
    border-right: 1px solid;
    border-top: 1px solid;
    right: 0;
  }
  .frame i:nth-child(3) {
    border-left: 1px solid;
    border-bottom: 1px solid;
    bottom: 0;
  }
  .frame i:nth-child(4) {
    border-right: 1px solid;
    border-bottom: 1px solid;
    bottom: 0;
    right: 0;
  }
  .ignition {
    position: absolute;
    height: 2px;
    left: 10%;
    right: 10%;
    top: 48.5%;
    opacity: 0;
    background: linear-gradient(90deg, transparent, #9df9b7 24%, #eefff0 50%, #9df9b7 76%, transparent);
    box-shadow: 0 0 12px #80ffa555;
  }
  .sweep {
    position: absolute;
    inset: 0 0 auto;
    height: 21%;
    background: linear-gradient(transparent, #97ffb308 58%, #abffc622 99%, #cbffcc66 100%);
    opacity: 0;
  }
  .texture {
    width: 100%;
    height: 100%;
    opacity: 0.034;
  }
  .raster {
    background: repeating-linear-gradient(transparent 0 2px, #02140833 2px 3px);
    opacity: 0.72;
  }
  .vignette {
    background: radial-gradient(ellipse farthest-corner at 50% 48.5%, transparent 47%, #02050452 84%, #01030294);
  }
  .status {
    position: absolute;
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: center;
    left: 50%;
    bottom: calc(var(--inset) + 7px);
    transform: translateX(-50%);
    font:
      500 clamp(10px, 1.43vmin, 14px)/1.1 Consolas,
      'SFMono-Regular',
      monospace;
    letter-spacing: 0.24em;
    color: #aad5b7cd;
    text-transform: uppercase;
  }
  .status::before {
    content: '';
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--phosphor);
    box-shadow: 0 0 9px #80ff9abb;
  }
  @media (max-aspect-ratio: 1/1) {
    .stage {
      --diameter: min(97vw, 100vh - 76px);
    }
    .rail {
      display: none;
    }
  }
  @media (max-width: 370px), (max-height: 340px) {
    .stage {
      --inset: 10px;
    }
    .frame {
      display: none;
    }
    .status {
      font-size: 9px;
      gap: 7px;
    }
  }
  .stage.reduced {
    animation: fade-in 0.18s ease-out both;
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  .run .field {
    animation: open 0.86s cubic-bezier(0.15, 0.74, 0.3, 1) both;
  }
  .run .ignition {
    animation: ignition 0.72s ease-out both;
  }
  .run .wash {
    animation: expose 1.47s ease-out both;
  }
  .run .glass {
    animation: glass 1.36s 0.29s cubic-bezier(0.17, 0.79, 0.25, 1) both;
  }
  .run .meter {
    animation: calibrate 1.48s 0.42s cubic-bezier(0.17, 0.7, 0.21, 1) both;
  }
  .run .indices {
    animation: lock 1.24s 0.7s cubic-bezier(0.19, 0.85, 0.25, 1) both;
  }
  .run .frame,
  .run .rail {
    animation: fade-in 0.74s 0.72s ease-out both;
  }
  .run .sweep {
    animation: scan 1.18s 0.47s cubic-bezier(0.33, 0.04, 0.47, 0.97) both;
  }
  .run .texture {
    animation: gain 2.3s ease-out both;
  }
  .run .raster {
    animation: raster 2.25s ease-out both;
  }
  .run .sharp {
    animation: focus 0.91s 1.03s ease-out both;
  }
  .run .soft {
    animation:
      scatter 1.38s 0.83s ease-out both,
      breathe 5.6s 2.21s ease-in-out infinite;
  }
  .run .bloom {
    animation:
      bloom 1.9s 0.7s ease-out both,
      breathe-light 5.6s 2.6s ease-in-out infinite;
  }
  .run .type {
    animation: resolve 0.78s 1.56s cubic-bezier(0.2, 0.72, 0.25, 1) both;
  }
  .run .status {
    animation: fade-in 0.52s 2.08s ease-out both;
  }
  .run .status::before {
    animation: breathe-light 2.8s 2.6s ease-in-out infinite;
  }
  @keyframes open {
    0%,
    26% {
      transform: scaleY(0.001);
      opacity: 0;
    }
    31% {
      transform: scaleY(0.019);
      opacity: 1;
    }
    73% {
      transform: scaleY(1.05);
    }
    100% {
      transform: scaleY(1);
      opacity: 1;
    }
  }
  @keyframes ignition {
    0% {
      transform: scale(0.01, 0.5);
      opacity: 0;
    }
    15% {
      transform: scale(0.035, 1.8);
      opacity: 1;
    }
    40% {
      transform: scale(1, 1);
      opacity: 0.98;
    }
    100% {
      transform: scale(1.35, 13);
      opacity: 0;
    }
  }
  @keyframes expose {
    0%,
    16% {
      transform: scale(0.36, 0.004);
      opacity: 0;
    }
    22% {
      transform: scale(0.86, 0.06);
      opacity: 0.7;
    }
    35% {
      transform: scale(1.12, 1.1);
      opacity: 0.61;
    }
    60% {
      transform: scale(1.18);
      opacity: 0.12;
    }
    100% {
      transform: scale(1.3);
      opacity: 0;
    }
  }
  @keyframes glass {
    0% {
      opacity: 0;
      transform: scale(0.64);
    }
    39% {
      opacity: 1;
      transform: scale(1.035);
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  }
  @keyframes calibrate {
    0% {
      opacity: 0;
      transform: rotate(-24deg) scale(1.18);
    }
    44% {
      opacity: 1;
    }
    100% {
      opacity: 1;
      transform: rotate(0) scale(1);
    }
  }
  @keyframes lock {
    0% {
      opacity: 0;
      transform: scale(0.6);
    }
    50% {
      opacity: 1;
      transform: scale(1.035);
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  }
  @keyframes scan {
    0% {
      opacity: 0;
      transform: translateY(-100%);
    }
    18%,
    60% {
      opacity: 0.88;
    }
    100% {
      opacity: 0;
      transform: translateY(480%);
    }
  }
  @keyframes gain {
    0%,
    11% {
      opacity: 0;
    }
    19% {
      opacity: 0.35;
    }
    52% {
      opacity: 0.13;
    }
    100% {
      opacity: 0.034;
    }
  }
  @keyframes raster {
    0%,
    13% {
      opacity: 0;
      transform: scaleY(1.8);
    }
    24%,
    47% {
      opacity: 1;
      transform: scaleY(1.01);
    }
    100% {
      opacity: 0.72;
      transform: scaleY(1);
    }
  }
  @keyframes focus {
    0% {
      opacity: 0;
      transform: scale(1.14);
    }
    54% {
      opacity: 0.84;
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  }
  @keyframes scatter {
    0% {
      opacity: 0;
      transform: scale(0.77);
    }
    44% {
      opacity: 0.93;
      transform: scale(1.075);
    }
    100% {
      opacity: 0.24;
      transform: scale(1);
    }
  }
  @keyframes bloom {
    0% {
      opacity: 0;
      transform: scale(0.42);
    }
    50% {
      opacity: 1;
      transform: scale(1.23);
    }
    100% {
      opacity: 0.76;
      transform: scale(1);
    }
  }
  @keyframes resolve {
    0% {
      opacity: 0;
      transform: translateY(16%);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @keyframes breathe {
    0%,
    100% {
      opacity: 0.24;
    }
    50% {
      opacity: 0.39;
    }
  }
  @keyframes breathe-light {
    0%,
    100% {
      opacity: 0.76;
    }
    50% {
      opacity: 1;
    }
  }
</style>
