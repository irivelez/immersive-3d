import type { MeshStandardMaterial } from 'three'

// Cast the head, arms and roll onto the linen and shoulders. Measure in
// the plane normal to the sun. Reject a joint behind the receiver.
export const drapeShadow=`
uniform vec3 uJoints[19];
float cover(int i,int j,float ra,float rb,float feather){
 vec3 L=normalize(vec3(-1.,.75,-.6));
 vec3 a=uJoints[i]-vCourt, d=uJoints[j]-uJoints[i];
 vec3 q=a-dot(a,L)*L, e=d-dot(d,L)*L;
 float t=clamp(-dot(q,e)/max(.00001,dot(e,e)),0.,1.);
 float along=dot(a+t*d,L);
 float gap=length(q+e*t)-mix(ra,rb,t);
 return (1.-smoothstep(-feather,feather,gap))*smoothstep(.014,.068,along);
}
float intercepted() {
 float f=.012+.0017*length(vCourt-cameraPosition);
 float shade=cover(17,4,.066,.091,f)*(1.-smoothstep(-.078,-.01,vCourt.y-uJoints[17].y));
 for(int i=7;i<=12;i+=5) {
   shade=max(shade,cover(i,i+1,.051,.035,f));
   shade=max(shade,cover(i+1,i+2,.038,.024,f));
 }
 shade=max(shade,cover(14,18,.031,.014,f));
 return max(shade,cover(15,16,.025,.025,f));
}
`

export const shade=`
      if(sunlit>.0){
        float blocked=.965*intercepted();
        outgoingLight-=blocked*(reflectedLight.directDiffuse+reflectedLight.directSpecular);
        sunlit*=1.-blocked;
      }
`

// The reading party also has a colour map. Use a distinct program for
// the blue dress so the rest of the room can skip its joint calculations.
export function illuminateFabric(material:MeshStandardMaterial, kind:'cloth' | 'scholar' | 'plain') {
  if(kind==='cloth')material.onBeforeCompile=shader=>{
    shader.fragmentShader=drapeShadow+shader.fragmentShader.replace('#include <opaque_fragment>',`
      ${shade}
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      vec3 view=normalize(cameraPosition-vCourt);
      float fine=pow(max(0.,dot(nCourt,normalize(opening+view))),4.);
      outgoingLight+=vec3(.041,.068,.147)*rim*rim*(.27+.42*skyView+.42*sunlit);
      outgoingLight+=vec3(.023,.038,.076)*fine*skyView;
      #include <opaque_fragment>
    `)
  }
  else if(kind==='scholar')material.onBeforeCompile=shader=>{
    // All six desks share the writing atlas and a single draw material.
    // Isolated islands let linen, skin, hair and cedar respond independently.
    shader.vertexShader='attribute float skyOcc; varying float vOcc;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vOcc=skyOcc;')
    shader.fragmentShader='varying float vOcc;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 atlas=vMapUv*512.;
        float fibre=1.-step(45.,atlas.y);
        float skin=fibre*step(204.,atlas.x)*(1.-step(245.,atlas.x));
        float linen=fibre*step(272.,atlas.x)*(1.-step(344.,atlas.x));
        float hair=fibre*(1.-step(201.,atlas.x));
        float timber=step(55.,atlas.y)*(1.-step(205.,atlas.y));
        roughnessFactor-=.21*skin+.14*timber+.095*hair;
      `)
      .replace('#include <opaque_fragment>',`
        vec3 V=normalize(cameraPosition-vCourt);
        vec3 R=reflect(-V,nCourt);
        float edge=1.-clamp(dot(V,nCourt),0.,1.);
        vec3 axis=normalize(vec3(-1.,.75,-.6));
        // Broad area of sky through the arcade. Cold near the hair line,
        // with diffuse bounce from the writing surface under the chin.
        float portal=smoothstep(-.18,.83,dot(R,opening))*smoothstep(-.45,.34,R.y);
        float rim=edge*edge*edge;
        vec3 base=diffuseColor.rgb;
        vec3 fill=vec3(.83,.97,1.16)*skyView;
        float wrap=.5+.5*dot(nCourt,opening);
        float up=max(nCourt.y,0.);
        float down=max(-nCourt.y,0.);
        float page=smoothstep(.6,.79,vCourt.y)*(1.-smoothstep(.78,1.59,vCourt.y));
        vec3 nearLight=vec3(1.,.85,.64)*page*down*down;
        float lum=dot(outgoingLight,vec3(.2126,.7152,.0722));
        outgoingLight=mix(outgoingLight,vec3(lum),.13*skin+.095*linen+.085*timber);
        outgoingLight+=base*fill*(.011+.128*up+.069*wrap)*(1.-sunlit*.58);
        outgoingLight+=base*nearLight*(skin*.45+linen*.22)*uIndirect;
        outgoingLight+=fill*(.016+.071*skin+.014*linen+.047*hair+.096*timber)*
          (.19*rim+portal*(.41+.59*rim));
        // Light through fine fibres is strongest when looking into the sun.
        float grazing=pow(max(0.,dot(-V,axis)),3.);
        outgoingLight+=(.5+.5*sunlit)*vec3(1.,.77,.46)*rim*
          (.048+.55*grazing)*(.63*hair+.48*linen+.3*skin);
        outgoingLight+=vec3(.068,.029,.015)*skin*sunlit*
          max(0.,.58-dot(nCourt,axis))*(1.-max(0.,dot(nCourt,-axis)));
        // A ray occluded by the cheek or the lower edge of a cuff also
        // blocks some of the light from the western opening. The
        // sunlight map itself only knows about the static group.
        float cavity=clamp(vOcc,0.,1.);
        float shadeLocal=(1.-.88*cavity*(1.-.24*sunlit));
        shadeLocal*=1.-cavity*.34*max(0.,1.-dot(nCourt,axis))*(.55+.45*sunlit);
        float reflectedView=pow(clamp(dot(nCourt,normalize(opening+V)),0.,1.),24.);
        outgoingLight+=skin*vec3(.077,.098,.118)*skyView*reflectedView;
        // Low frequency light still reaches the shaded temple and nape.
        outgoingLight*=shadeLocal;
        outgoingLight+=vec3(1.,.83,.74)*skyView*skin*(.011+.019*wrap)*(.8+.2*shadeLocal);
        outgoingLight+=vec3(.73,.83,.94)*skyView*hair*.011*(.42+.58*wrap);
        #include <opaque_fragment>
      `)
  }
}

export function illuminateMetal(material:MeshStandardMaterial, kind:'gold' | 'silver') {
  const finish=kind==='gold'?0:1
  material.onBeforeCompile=shader=>{
    shader.uniforms.uFinish={value:finish}
    shader.fragmentShader='uniform float uFinish;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if (uFinish == 0.) {
      vec3 glint=reflect(normalize(vCourt-cameraPosition),nCourt);
      outgoingLight+=vec3(.71,.46,.19)*skyView*(.21+pow(max(0.,dot(opening,glint)),3.));
      outgoingLight+=vec3(.54,.32,.12)*lux*pow(max(0.,dot(normalize(lampDelta),glint)),4.);
    }
    else {
      vec3 reflected=reflect(normalize(vCourt-cameraPosition),nCourt);
      outgoingLight+=skyView*vec3(.64,.78,.92)*pow(max(0.,dot(opening,reflected)),3.);
    }
    #include <opaque_fragment>
    `)
  }
}
