// A 3:4:5 triangle sets the exaggerated angle in both places. Earth's centre is
// (212, 169), radius 108. The shadow runs along the tangent at Alexandria.
export const geometryDiagram = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 206" width="100%"
     style="display:block;height:auto" role="img"
     aria-label="Parallel sunlight falls straight down the upright at Syene. In Alexandria, a 250 mm upright casts a 31.58 mm shadow. The 7.2 degree angle to the Sun equals the angle between the cities at the centre of Earth, one fiftieth of a turn. Angles are enlarged for clarity.">
  <g fill="none" stroke-linejoin="round" stroke-linecap="round">
    <g stroke="#9d9d78" stroke-width=".8">
      <path d="M104 169 A108 108 0 0 1 320 169"/>
      <path d="M106.8 169 A105.2 105.2 0 0 1 317.2 169" stroke-width="3.2" stroke-dasharray=".25 3.2" stroke-linecap="butt"/>
      <path d="M110 169 A102 102 0 0 1 314 169 M112 169 A100 100 0 0 1 312 169" opacity=".46"/>
      <path d="M100 169 H324 M212 61 V169 L147.2 82.6" stroke-dasharray="2 3"/>
      <path d="M104 169 A108 108 0 0 1 320 169" stroke-width="5" stroke-linecap="butt" stroke-dasharray=".7 16.2646"/>
    </g>
    <g stroke="#efc388">
      <path d="M122.45 3 V101.16 M167.225 3 V70.72 M212 3 V21"
            stroke-width="1.3"/>
      <path d="M119.45 11 l3 5 3-5 M164.225 11 l3 5 3-5 M209 11 l3 5 3-5"/>
      <path d="M147.2 82.6 A108 108 0 0 1 212 61" stroke-width="2.6"/>
      <path d="M122.45 49.6 v18 A18 18 0 0 0 133.25 64 Z
               M212 169 v-36 A36 36 0 0 0 190.4 140.2 Z"
            fill="#efc388" fill-opacity=".18"/>
      <path d="M212 136 A33 33 0 0 0 192.2 142.6 M122.45 65 A15.4 15.4 0 0 0 131.69 61.92"
            stroke-width=".7"/>
    </g>
    <g stroke="#fff6de">
      <path d="M122.45 49.6 L147.2 82.6 M212 19.75 V61" stroke-width="3.2"/>
      <path d="M119.25 52 L125.65 47.2 M208 19.75 H216"/>
      <path d="M122.45 101.16 L147.2 82.6" stroke="#191814" stroke-width="5.5"/>
      <path d="M122.45 101.16 L147.2 82.6" stroke="#fff6de" stroke-width="2.75"/>
      <circle cx="147.2" cy="82.6" r="3" fill="#191814"/>
      <circle cx="212" cy="61" r="3" fill="#191814"/>
      <circle cx="212" cy="169" r="3" fill="#efc388"/>
    </g>
    <g stroke="#c4b48a" stroke-width=".8">
      <path d="M54 79 V91 H107 L119 100 M219 57 H248 L258 45"/>
      <path d="M126.5 62 L139 41 M205 149 L224 126 H234"/>
    </g>
  </g>
  <g text-anchor="middle" fill="#fff6de" font-family="'Noto Serif Display',Georgia,serif" font-size="17">
    <text x="54" y="51">Alexandria</text>
    <text x="286" y="29">Syene</text>
  </g>
  <g text-anchor="middle" font-family="system-ui,sans-serif" fill="#efc388" font-size="14">
    <text x="54" y="70">31.58 mm</text>
    <text x="305" y="48">No shadow</text>
    <text x="145" y="35">7.2°</text>
    <text x="258" y="130">7.2°</text>
    <text x="262" y="148" fill="#fff6de" font-size="13">1/50 turn</text>
    <text x="212" y="186" fill="#fff6de" font-size="13">Earth’s centre</text>
    <text x="212" y="203" font-size="12" fill="#c4beaa">Angles enlarged for clarity</text>
  </g>
</svg>
<p class="note">Assume a spherical Earth, parallel rays and both cities on one meridian. At noon on the summer solstice the Sun stands directly over Syene.</p>`
