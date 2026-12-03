import {ShaderMaterial,Color,DoubleSide} from 'three';
export function giantMaterial(seed:number,icy:boolean){
 return new ShaderMaterial({
 uniforms:{phase:{value:0},seed:{value:(seed>>>0)/4294967296*100},lightColor:{value:new Color(icy?0x9edee9:0xe9c9a0)},darkColor:{value:new Color(icy?0x24588f:0x80503b)}},
 vertexShader:`varying vec3 vBody;void main(){vBody=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 vBody;uniform float phase,seed;uniform vec3 lightColor,darkColor;
 void main(){
 vec3 p=normalize(vBody);float lat=asin(clamp(p.y,-1.,1.)),lon=atan(p.z,p.x);
 float drift=phase+sin(lat*9.)*sin(phase)*.7;
 float a=lon+drift;vec3 q=vec3(cos(a)*cos(lat),sin(lat),sin(a)*cos(lat));
 float warp=.055*sin(q.x*13.+q.z*9.+seed)+.025*sin(q.z*31.-q.x*18.);
 float band=.5+.5*sin((lat+warp)*28.+seed+sin(lat*11.)*2.);
 float fine=.5+.5*sin(lat*91.+warp*45.+sin(q.x*23.+q.z*18.));
 float center=seed*.37;float dx=atan(sin(a-center),cos(a-center));float dy=lat-.32*sin(seed);
 float d=length(vec2(dx/.28,dy/.12));float storm=1.-smoothstep(.65,1.2,d);
 float swirl=.5+.5*sin(d*18.+atan(dy/.12,dx/.28)*2.);
 vec3 col=mix(darkColor,lightColor,clamp(.15+.65*band+.15*fine,0.,1.));
 col=mix(col,mix(darkColor,lightColor,swirl),storm*.85);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
}
export function ringMaterial(inner:number,outer:number,opacity:number,seed:number){
 return new ShaderMaterial({side:DoubleSide,transparent:true,depthWrite:false,
 uniforms:{innerRadius:{value:inner},outerRadius:{value:outer},opacity:{value:opacity},seed:{value:(seed>>>0)/4294967296*100}},
 vertexShader:`varying vec2 vRing;void main(){vRing=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vRing;uniform float innerRadius,outerRadius,opacity,seed;
 void main(){float r=clamp((length(vRing)-innerRadius)/max(.000001,outerRadius-innerRadius),0.,1.);
 float bands=.5+.5*sin(r*85.+seed+sin(r*17.)*2.);
 float gap=smoothstep(.018,.035,abs(r-.38))*smoothstep(.009,.02,abs(r-.73));
 float edge=smoothstep(0.,.025,r)*(1.-smoothstep(.97,1.,r));
 vec3 col=mix(vec3(.25,.19,.13),vec3(.78,.69,.54),bands);
 gl_FragColor=vec4(col,opacity*gap*edge*(.25+.75*bands));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
}
