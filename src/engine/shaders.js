// GLSL of the film pipeline, one constant per pass.
export const VERT = `varying vec2 uv_; void main(){ uv_ = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`;
const COMMON = `
precision highp float; varying vec2 uv_;
uniform sampler2D tDepth; uniform mat4 iProj; uniform mat4 iView; uniform vec2 px; uniform float time;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 viewPos(vec2 uv){ float d = texture2D(tDepth,uv).x; vec4 p = iProj*vec4(vec3(uv,d)*2.-1.,1.); return p.xyz/p.w; }
`;

export const AO = `${COMMON}
uniform float radius; uniform float projScale;
void main(){
  float raw = texture2D(tDepth,uv_).x; if(raw>=1.){ gl_FragColor=vec4(1.); return; }
  vec3 p = viewPos(uv_);
  vec3 n = normalize(cross(dFdx(p),dFdy(p)));
  float a0 = ign(gl_FragCoord.xy)*6.2831853, sum=0.;
  float rpx = clamp(radius*projScale/-p.z, 4., 160.);
  for(int i=0;i<14;i++){
    float t=(float(i)+.5)/14., a=a0+float(i)*2.39996;
    vec2 o = vec2(cos(a),sin(a))*rpx*t*px;
    vec3 v = viewPos(uv_+o)-p; float vv=dot(v,v), vn=dot(v,n);
    float f = max(radius*radius-vv,0.); sum += f*f*f*max((vn-.012*-p.z*.12)/(vv+.0006),0.);
  }
  float r6 = pow(radius,6.);
  float ao = max(0.,1.-sum*4.2/(r6*14.)*radius);
  gl_FragColor = vec4(ao,-p.z,0.,1.);
}`;

export const VOL = `${COMMON}
precision highp sampler2DShadow;
uniform sampler2DShadow tShadow; uniform mat4 mShadow; uniform vec3 camPos, sunDir; uniform float maxDist, dust, hasShadow, floorY;
float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  vec3 vp = viewPos(uv_); vec3 wp = (iView*vec4(vp,1.)).xyz;
  vec3 rd = wp-camPos; float L=length(rd); rd/=L; L=min(L,maxDist);
  const int N=26; float st=L/float(N); float j=ign(gl_FragCoord.xy+fract(time*7.)*31.);
  float acc=0.;
  for(int i=0;i<N;i++){
    vec3 p = camPos+rd*(float(i)+j)*st;
    vec4 s = mShadow*vec4(p,1.); s.xyz/=s.w;
    float lit = 1.;
    if(hasShadow>.5 && all(greaterThan(s.xy,vec2(0.))) && all(lessThan(s.xy,vec2(1.))) && s.z<1.) lit = texture(tShadow, vec3(s.xy,s.z-.002));
    float den = exp(-max(p.y-floorY,0.)*.13)*(.55+.9*vn(p*.42+vec3(time*.12,0.,time*.07))*vn(p*1.3-vec3(time*.09)));
    acc += lit*den*st;
  }
  float mu = dot(rd,sunDir), g=.62;
  float ph = (1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.25+.10;
  gl_FragColor = vec4(vec3(acc*ph*dust),1.);
}`;

export const COMBINE = `${COMMON}
uniform sampler2D tColor,tAO,tVol; uniform vec3 camPos,sunDir,sunCol,fogCol; uniform float fogDen,aoAmt; uniform vec2 hpx;
void main(){
  vec4 c = texture2D(tColor,uv_); float raw=texture2D(tDepth,uv_).x; vec3 vp=viewPos(uv_); float z=-vp.z;
  float ao=0.,w=0.; vec3 vol=vec3(0.); float vw=0.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 o=vec2(float(x),float(y))*hpx;
    vec2 s=texture2D(tAO,uv_+o).xy; float k=1./(.02+abs(s.y-z)/z*8.); if(raw>=1.)k=1.; ao+=s.x*k; w+=k; 
    vol+=texture2D(tVol,uv_+o).rgb; vw+=1.; }
  ao=raw>=1.?1.:mix(1.,ao/w,aoAmt*clamp(c.a,0.,1.)); vol/=vw;
  vec3 col = c.rgb*mix(vec3(ao*ao*.9+.1*ao,ao,ao),vec3(ao),.5);
  vec3 wp=(iView*vec4(vp,1.)).xyz; vec3 rd=wp-camPos; float L=length(rd); rd/=L;
  float mu=max(dot(rd,sunDir),0.);
  if(raw<1.){
    float q=clamp(rd.y*.05*L,-3.,40.); float hd=fogDen*(abs(q)<1e-3?1.:(1.-exp(-q))/q);
    float f=1.-exp(-max(L-4.,0.)*hd*exp(-max(camPos.y,0.)*.05));
    vec3 fc = fogCol+sunCol*(.030*pow(mu,3.)+.085*pow(mu,18.));
    col = mix(col,fc,clamp(f,0.,1.));
  }
  col += vol*sunCol;
  gl_FragColor=vec4(col,z);
}`;

export const DOF = `${COMMON}
uniform sampler2D tColor; uniform float focus, aperture, maxR;
float coc(float z){ return clamp(aperture*(1./focus-1./z)*focus,-1.,1.); }
void main(){
  vec4 c0=texture2D(tColor,uv_); float z0=c0.a; float s0=abs(coc(z0))*maxR;
  vec3 col=c0.rgb; float tot=1.; float r=.9; float a=ign(gl_FragCoord.xy)*6.28;
  for(int i=0;i<64;i++){ if(r>maxR)break; a+=2.39996;
    vec4 s=texture2D(tColor,uv_+vec2(cos(a),sin(a))*r*px); float sz=abs(coc(s.a))*maxR;
    if(s.a>z0) sz=clamp(sz,0.,s0*2.);
    float m=smoothstep(r-.7,r+.7,sz); col+=mix(col/tot,min(s.rgb,vec3(9.)),m); tot+=1.; r+=1.15/r*(maxR/9.); }
  gl_FragColor=vec4(col/tot,z0);
}`;

export const DOWN = `precision highp float; varying vec2 uv_; uniform sampler2D t; uniform vec2 px; uniform float first;
vec3 s(vec2 o){ vec3 c=texture2D(t,uv_+o*px).rgb; c=any(isnan(c))?vec3(0.):clamp(c,0.,24.); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.2,l);} return c; }
void main(){ vec3 a=s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)); vec3 b=s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)); gl_FragColor=vec4(s(vec2(0.))*.2+a*.14+b*.06,1.); }`;
export const UP = `precision highp float; varying vec2 uv_; uniform sampler2D t,t2; uniform vec2 px; uniform float mixk;
void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,uv_+vec2(float(x),float(y))*px*1.3).rgb*w; } gl_FragColor=vec4(c/16.*mixk+texture2D(t2,uv_).rgb,1.); }`;

export const FINAL = `precision highp float; varying vec2 uv_; uniform sampler2D tColor,tBloom; uniform vec2 px; uniform float time,exposure,bloom,vig,grain,fade,rage,flash,sat,bars; uniform vec3 lift,tint;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 aces(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; v=a/b;
 return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
void main(){
  vec2 q=uv_-.5; float r2=dot(q,q);
  vec2 ca=q*r2*(.006+rage*.03);
  vec3 c; c.r=texture2D(tColor,uv_+ca).r; c.g=texture2D(tColor,uv_).g; c.b=texture2D(tColor,uv_-ca).b;
  vec3 n=(texture2D(tColor,uv_+vec2(px.x,0.)).rgb+texture2D(tColor,uv_-vec2(px.x,0.)).rgb+texture2D(tColor,uv_+vec2(0.,px.y)).rgb+texture2D(tColor,uv_-vec2(0.,px.y)).rgb)*.25;
  c=max(c+(c-n)*.28,0.);
  c+=texture2D(tBloom,uv_).rgb*bloom*vec3(1.08,.95,.86);
  c*=exposure*(1.-vig*smoothstep(.10,.62,r2));
  c=aces(c*1.05); c=pow(c,vec3(1./2.2));
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,sat);
  c=mix(c,c*c*(3.-2.*c),.30);
  c+=lift*(1.-l)*(1.-l); c*=mix(vec3(1.),tint,.6+.4*l);
  c=mix(c,vec3(l*1.25,l*.18,l*.10),rage*.45*smoothstep(.02,.35,r2));
  c+=(h(gl_FragCoord.xy+fract(time)*991.)-.5)*grain*(1.15-l);
  c=mix(c,vec3(1.,.96,.88),flash);
  if(abs(uv_.y-.5)>.5-bars) c=vec3(0.);
  gl_FragColor=vec4(c*fade,1.);
}`;
