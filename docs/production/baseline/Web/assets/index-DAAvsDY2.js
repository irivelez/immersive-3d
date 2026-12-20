(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e={length:21,approachZ:3,width:10,lintel:3.4,ceiling:8,eye:1.6,speed:1.25,tableZ:-19.15,tableY:.92,radius:.83,readerX:.84,readerLead:1.05,shelfX:4.55,shelfZ:-14,sunAngle:7.2,needle:.25},t={arrival:{eye:[0,e.eye,e.approachZ],look:[0,e.eye-16*Math.tan(Math.PI/45),-13]},table:{eye:[0,e.eye,e.approachZ-e.length],look:[0,1.02,e.tableZ]},measure:{eye:[.016,1.25,e.tableZ+.13],look:[.016,e.tableY,e.tableZ+.025]},compare:{eye:[0,2.6,e.tableZ+.45],look:[0,e.tableY,e.tableZ]}},{sin:n,cos:r,PI:i,min:a,max:o}=Math,s=(e,t,n)=>a(n,o(t,e)),c=.54,l=c/2,u=2.5,d=-e.shelfZ-e.readerLead-u,f=u*i/2,p=e.shelfX-.55,m=d+f+p-u-e.readerX,h=l+c*Math.round((m/e.speed+.66-l)/c),g=2*(h-m/e.speed);function _(t){let c=s(t-(h-g),0,g),l=e.speed*(a(t,h)-c*c/(2*g)),p=-s((l-d)/u,0,i/2);return{x:e.readerX+u*(1-r(p))+o(0,l-d-f),z:-e.readerLead-a(l,d)+u*n(p),yaw:p}}var v=h+.79,y=v+1.32,b=y+.67,x={first:l,last:h,step:c,touchA:v,touchB:y,release:b,settled:b+1.04},S=1e3,C=1001,w=1002,T=1003,E=1004,D=1005,O=1006,k=1007,A=1008,j=1008,M=1009,N=1010,P=1011,ee=1012,F=1013,te=1014,ne=1015,re=1016,ie=1017,ae=1018,oe=1020,se=35902,ce=35899,le=1021,ue=1022,de=1023,fe=1026,pe=1027,me=1028,he=1029,ge=1030,_e=1031,ve=1033,ye=33776,be=33777,xe=33778,Se=33779,Ce=35840,we=35841,Te=35842,Ee=35843,et=36196,tt=37492,nt=37496,rt=37488,it=37489,at=37490,ot=37491,I=37808,st=37809,ct=37810,lt=37811,L=37812,ut=37813,R=37814,z=37815,dt=37816,ft=37817,pt=37818,mt=37819,ht=37820,gt=37821,_t=36492,vt=36494,yt=36495,bt=36283,xt=36284,St=36285,Ct=36286,wt=2300,Tt=2301,Et=2302,en=2303,tn=2400,nn=2401,rn=2402,an=3200,on=`srgb`,sn=`srgb-linear`,cn=`linear`,ln=`srgb`,un=7680,dn=35044,fn=2e3;function pn(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function mn(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function hn(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function gn(){let e=hn(`canvas`);return e.style.display=`block`,e}var _n={};function vn(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function yn(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function B(...e){e=yn(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function V(...e){e=yn(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function bn(...e){let t=e.join(` `);t in _n||(_n[t]=!0,B(...e))}function xn(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var Sn={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},Cn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},wn=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),Tn=1234567,En=Math.PI/180,er=180/Math.PI;function tr(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(wn[e&255]+wn[e>>8&255]+wn[e>>16&255]+wn[e>>24&255]+`-`+wn[t&255]+wn[t>>8&255]+`-`+wn[t>>16&15|64]+wn[t>>24&255]+`-`+wn[n&63|128]+wn[n>>8&255]+`-`+wn[n>>16&255]+wn[n>>24&255]+wn[r&255]+wn[r>>8&255]+wn[r>>16&255]+wn[r>>24&255]).toLowerCase()}function H(e,t,n){return Math.max(t,Math.min(n,e))}function nr(e,t){return(e%t+t)%t}function rr(e,t,n){return(1-n)*e+n*t}function ir(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function ar(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function or(e,t){if(t.constructor===Float32Array)return e;let n=ar(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function sr(e,t){if(t.constructor===Float32Array)return e;let n=ar(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var cr={DEG2RAD:En,RAD2DEG:er,generateUUID:tr,clamp:H,euclideanModulo:nr,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:rr,damp:function(e,t,n,r){return rr(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(nr(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(Tn=e);let t=Tn+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*En},radToDeg:function(e){return e*er},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log(e)/Math.LN2)},floorPowerOfTwo:ir,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:B(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:sr,denormalize:or},U=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=H(this.x,e.x,t.x),this.y=H(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=H(this.x,e,t),this.y=H(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(H(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(H(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},lr=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:B(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(H(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},W=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(dr.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(dr.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=H(this.x,e.x,t.x),this.y=H(this.y,e.y,t.y),this.z=H(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=H(this.x,e,t),this.y=H(this.y,e,t),this.z=H(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(H(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ur.copy(this).projectOnVector(e),this.sub(ur)}reflect(e){return this.sub(ur.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(H(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},ur=new W,dr=new lr,G=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return bn(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(fr.makeScale(e,t)),this}rotate(e){return bn(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(fr.makeRotation(-e)),this}translate(e,t){return bn(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(fr.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},fr=new G,pr=new G().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),mr=new G().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),K=function(){let e={enabled:!0,workingColorSpace:sn,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=hr(e.r),e.g=hr(e.g),e.b=hr(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=gr(e.r),e.g=gr(e.g),e.b=gr(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?cn:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[sn]:{primaries:t,whitePoint:r,transfer:cn,toXYZ:pr,fromXYZ:mr,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:on},outputColorSpaceConfig:{drawingBufferColorSpace:on}},[on]:{primaries:t,whitePoint:r,transfer:ln,toXYZ:pr,fromXYZ:mr,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:on}}}),e}();function hr(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function gr(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var _r,vr=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{_r===void 0&&(_r=hn(`canvas`)),_r.width=e.width,_r.height=e.height;let t=_r.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=_r}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=hn(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=hr(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(hr(t[e]/255)*255):t[e]=hr(t[e]);return{data:t,width:e.width,height:e.height}}return B(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},yr=0,br=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:yr++}),this.uuid=tr(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(xr(r[t].image)):e.push(xr(r[t]))}else e=xr(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function xr(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?vr.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(B(`Texture: Unable to serialize Texture.`),{})}var Sr=0,Cr=new W,wr=class e extends Cn{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=C,i=C,a=O,o=A,s=de,c=M,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Sr++}),this.uuid=tr(),this.name=``,this.source=new br(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new U(0,0),this.repeat=new U(1,1),this.center=new U(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new G,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Cr).x}get height(){return this.source.getSize(Cr).y}get depth(){return this.source.getSize(Cr).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){B(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?B(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case S:e.x-=Math.floor(e.x);break;case C:e.x=e.x<0?0:1;break;case w:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case S:e.y-=Math.floor(e.y);break;case C:e.y=e.y<0?0:1;break;case w:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};wr.DEFAULT_IMAGE=null,wr.DEFAULT_MAPPING=300,wr.DEFAULT_ANISOTROPY=1;var Tr=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=H(this.x,e.x,t.x),this.y=H(this.y,e.y,t.y),this.z=H(this.z,e.z,t.z),this.w=H(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=H(this.x,e,t),this.y=H(this.y,e,t),this.z=H(this.z,e,t),this.w=H(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(H(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Er=class extends Cn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:O,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Tr(0,0,e,t),this.scissorTest=!1,this.viewport=new Tr(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new wr({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:O,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new br(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},ei=class extends Er{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},ti=class extends wr{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=T,this.minFilter=T,this.wrapR=C,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},ni=class extends wr{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=T,this.minFilter=T,this.wrapR=C,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},ri=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/ii.setFromMatrixColumn(e,0).length(),i=1/ii.setFromMatrixColumn(e,1).length(),a=1/ii.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(oi,e,si)}lookAt(e,t,n){let r=this.elements;return ui.subVectors(e,t),ui.lengthSq()===0&&(ui.z=1),ui.normalize(),ci.crossVectors(n,ui),ci.lengthSq()===0&&(Math.abs(n.z)===1?ui.x+=1e-4:ui.z+=1e-4,ui.normalize(),ci.crossVectors(n,ui)),ci.normalize(),li.crossVectors(ui,ci),r[0]=ci.x,r[4]=li.x,r[8]=ui.x,r[1]=ci.y,r[5]=li.y,r[9]=ui.y,r[2]=ci.z,r[6]=li.z,r[10]=ui.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],M=r[14],N=r[3],P=r[7],ee=r[11],F=r[15];return i[0]=a*x+o*T+s*k+c*N,i[4]=a*S+o*E+s*A+c*P,i[8]=a*C+o*D+s*j+c*ee,i[12]=a*w+o*O+s*M+c*F,i[1]=l*x+u*T+d*k+f*N,i[5]=l*S+u*E+d*A+f*P,i[9]=l*C+u*D+d*j+f*ee,i[13]=l*w+u*O+d*M+f*F,i[2]=p*x+m*T+h*k+g*N,i[6]=p*S+m*E+h*A+g*P,i[10]=p*C+m*D+h*j+g*ee,i[14]=p*w+m*O+h*M+g*F,i[3]=_*x+v*T+y*k+b*N,i[7]=_*S+v*E+y*A+b*P,i[11]=_*C+v*D+y*j+b*ee,i[15]=_*w+v*O+y*M+b*F,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=ii.set(r[0],r[1],r[2]).length(),o=ii.set(r[4],r[5],r[6]).length(),s=ii.set(r[8],r[9],r[10]).length();i<0&&(a=-a),ai.copy(this);let c=1/a,l=1/o,u=1/s;return ai.elements[0]*=c,ai.elements[1]*=c,ai.elements[2]*=c,ai.elements[4]*=l,ai.elements[5]*=l,ai.elements[6]*=l,ai.elements[8]*=u,ai.elements[9]*=u,ai.elements[10]*=u,t.setFromRotationMatrix(ai),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=fn,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=fn,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},ii=new W,ai=new ri,oi=new W(0,0,0),si=new W(1,1,1),ci=new W,li=new W,ui=new W,di=new ri,fi=new lr,pi=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(H(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-H(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(H(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-H(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(H(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-H(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:B(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return di.makeRotationFromQuaternion(e),this.setFromRotationMatrix(di,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return fi.setFromEuler(this),this.setFromQuaternion(fi,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};pi.DEFAULT_ORDER=`XYZ`;var mi=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},hi=0,gi=new W,_i=new lr,vi=new ri,yi=new W,bi=new W,xi=new W,Si=new lr,Ci=new W(1,0,0),wi=new W(0,1,0),Ti=new W(0,0,1),Ei={type:`added`},ea={type:`removed`},ta={type:`childadded`,child:null},na={type:`childremoved`,child:null},ra=class e extends Cn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:hi++}),this.uuid=tr(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new W,n=new pi,r=new lr,i=new W(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new ri},normalMatrix:{value:new G}}),this.matrix=new ri,this.matrixWorld=new ri,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new mi,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return _i.setFromAxisAngle(e,t),this.quaternion.multiply(_i),this}rotateOnWorldAxis(e,t){return _i.setFromAxisAngle(e,t),this.quaternion.premultiply(_i),this}rotateX(e){return this.rotateOnAxis(Ci,e)}rotateY(e){return this.rotateOnAxis(wi,e)}rotateZ(e){return this.rotateOnAxis(Ti,e)}translateOnAxis(e,t){return gi.copy(e).applyQuaternion(this.quaternion),this.position.add(gi.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ci,e)}translateY(e){return this.translateOnAxis(wi,e)}translateZ(e){return this.translateOnAxis(Ti,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(vi.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?yi.copy(e):yi.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),bi.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?vi.lookAt(bi,yi,this.up):vi.lookAt(yi,bi,this.up),this.quaternion.setFromRotationMatrix(vi),r&&(vi.extractRotation(r.matrixWorld),_i.setFromRotationMatrix(vi),this.quaternion.premultiply(_i.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(V(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Ei),ta.child=e,this.dispatchEvent(ta),ta.child=null):V(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(ea),na.child=e,this.dispatchEvent(na),na.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),vi.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),vi.multiply(e.parent.matrixWorld)),e.applyMatrix4(vi),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Ei),ta.child=e,this.dispatchEvent(ta),ta.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(bi,e,xi),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(bi,Si,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};ra.DEFAULT_UP=new W(0,1,0),ra.DEFAULT_MATRIX_AUTO_UPDATE=!0,ra.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var ia=class extends ra{constructor(){super(),this.isGroup=!0,this.type=`Group`}},aa={type:`move`},oa=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new ia,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new ia,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new W,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new W),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new ia,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new W,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new W,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(aa)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new ia;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},sa={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},ca={h:0,s:0,l:0},la={h:0,s:0,l:0};function ua(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var q=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=on){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,K.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=K.workingColorSpace){return this.r=e,this.g=t,this.b=n,K.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=K.workingColorSpace){if(e=nr(e,1),t=H(t,0,1),n=H(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=ua(i,r,e+1/3),this.g=ua(i,r,e),this.b=ua(i,r,e-1/3)}return K.colorSpaceToWorking(this,r),this}setStyle(e,t=on){function n(t){t!==void 0&&parseFloat(t)<1&&B(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:B(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);B(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=on){let n=sa[e.toLowerCase()];return n===void 0?B(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=hr(e.r),this.g=hr(e.g),this.b=hr(e.b),this}copyLinearToSRGB(e){return this.r=gr(e.r),this.g=gr(e.g),this.b=gr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=on){return K.workingToColorSpace(da.copy(this),e),Math.round(H(da.r*255,0,255))*65536+Math.round(H(da.g*255,0,255))*256+Math.round(H(da.b*255,0,255))}getHexString(e=on){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=K.workingColorSpace){K.workingToColorSpace(da.copy(this),t);let n=da.r,r=da.g,i=da.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=K.workingColorSpace){return K.workingToColorSpace(da.copy(this),t),e.r=da.r,e.g=da.g,e.b=da.b,e}getStyle(e=on){K.workingToColorSpace(da.copy(this),e);let t=da.r,n=da.g,r=da.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(ca),this.setHSL(ca.h+e,ca.s+t,ca.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(ca),e.getHSL(la);let n=rr(ca.h,la.h,t),r=rr(ca.s,la.s,t),i=rr(ca.l,la.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},da=new q;q.NAMES=sa;var fa=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new q(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},pa=class extends ra{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new pi,this.environmentIntensity=1,this.environmentRotation=new pi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},ma=new W,ha=new W,ga=new W,_a=new W,va=new W,ya=new W,ba=new W,xa=new W,Sa=new W,Ca=new W,wa=new Tr,Ta=new Tr,Ea=new Tr,eo=class e{constructor(e=new W,t=new W,n=new W){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),ma.subVectors(e,t),r.cross(ma);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){ma.subVectors(r,t),ha.subVectors(n,t),ga.subVectors(e,t);let a=ma.dot(ma),o=ma.dot(ha),s=ma.dot(ga),c=ha.dot(ha),l=ha.dot(ga),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,_a)!==null&&_a.x>=0&&_a.y>=0&&_a.x+_a.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,_a)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,_a.x),s.addScaledVector(a,_a.y),s.addScaledVector(o,_a.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return wa.setScalar(0),Ta.setScalar(0),Ea.setScalar(0),wa.fromBufferAttribute(e,t),Ta.fromBufferAttribute(e,n),Ea.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(wa,i.x),a.addScaledVector(Ta,i.y),a.addScaledVector(Ea,i.z),a}static isFrontFacing(e,t,n,r){return ma.subVectors(n,t),ha.subVectors(e,t),ma.cross(ha).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return ma.subVectors(this.c,this.b),ha.subVectors(this.a,this.b),ma.cross(ha).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;va.subVectors(r,n),ya.subVectors(i,n),xa.subVectors(e,n);let s=va.dot(xa),c=ya.dot(xa);if(s<=0&&c<=0)return t.copy(n);Sa.subVectors(e,r);let l=va.dot(Sa),u=ya.dot(Sa);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(va,a);Ca.subVectors(e,i);let f=va.dot(Ca),p=ya.dot(Ca);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(ya,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return ba.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(ba,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(va,a).addScaledVector(ya,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},to=class{constructor(e=new W(1/0,1/0,1/0),t=new W(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(ro.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(ro.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=ro.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,ro):ro.fromBufferAttribute(r,t),ro.applyMatrix4(e.matrixWorld),this.expandByPoint(ro);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),io.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),io.copy(e.boundingBox)),io.applyMatrix4(e.matrixWorld),this.union(io)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,ro),ro.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(fo),po.subVectors(this.max,fo),ao.subVectors(e.a,fo),oo.subVectors(e.b,fo),so.subVectors(e.c,fo),co.subVectors(oo,ao),lo.subVectors(so,oo),uo.subVectors(ao,so);let t=[0,-co.z,co.y,0,-lo.z,lo.y,0,-uo.z,uo.y,co.z,0,-co.x,lo.z,0,-lo.x,uo.z,0,-uo.x,-co.y,co.x,0,-lo.y,lo.x,0,-uo.y,uo.x,0];return!go(t,ao,oo,so,po)||(t=[1,0,0,0,1,0,0,0,1],!go(t,ao,oo,so,po))?!1:(mo.crossVectors(co,lo),t=[mo.x,mo.y,mo.z],go(t,ao,oo,so,po))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ro).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ro).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(no[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),no[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),no[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),no[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),no[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),no[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),no[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),no[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(no)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},no=[new W,new W,new W,new W,new W,new W,new W,new W],ro=new W,io=new to,ao=new W,oo=new W,so=new W,co=new W,lo=new W,uo=new W,fo=new W,po=new W,mo=new W,ho=new W;function go(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){ho.fromArray(e,a);let o=i.x*Math.abs(ho.x)+i.y*Math.abs(ho.y)+i.z*Math.abs(ho.z),s=t.dot(ho),c=n.dot(ho),l=r.dot(ho);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var _o=new W,vo=new U,yo=0,bo=class extends Cn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:yo++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=dn,this.updateRanges=[],this.gpuType=ne,this.version=0,this._normalizationScale=e===void 0?void 0:ar(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)vo.fromBufferAttribute(this,t),vo.applyMatrix3(e),this.setXY(t,vo.x,vo.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)_o.fromBufferAttribute(this,t),_o.applyMatrix3(e),this.setXYZ(t,_o.x,_o.y,_o.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)_o.fromBufferAttribute(this,t),_o.applyMatrix4(e),this.setXYZ(t,_o.x,_o.y,_o.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)_o.fromBufferAttribute(this,t),_o.applyNormalMatrix(e),this.setXYZ(t,_o.x,_o.y,_o.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)_o.fromBufferAttribute(this,t),_o.transformDirection(e),this.setXYZ(t,_o.x,_o.y,_o.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?or(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?sr(e,this.array):Math.round(e*t)}},xo=class extends bo{constructor(e,t,n){super(new Uint16Array(e),t,n)}},So=class extends bo{constructor(e,t,n){super(new Uint32Array(e),t,n)}},J=class extends bo{constructor(e,t,n){super(new Float32Array(e),t,n)}},Co=new to,wo=new W,To=new W,Eo=class{constructor(e=new W,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?Co.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;wo.subVectors(e,this.center);let t=wo.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(wo,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(To.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(wo.copy(e.center).add(To)),this.expandByPoint(wo.copy(e.center).sub(To))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},es=0,ts=new ri,ns=new ra,rs=new W,is=new to,as=new to,os=new W,ss=class e extends Cn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:es++}),this.uuid=tr(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(pn(e)?So:xo)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new G().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return ts.makeRotationFromQuaternion(e),this.applyMatrix4(ts),this}rotateX(e){return ts.makeRotationX(e),this.applyMatrix4(ts),this}rotateY(e){return ts.makeRotationY(e),this.applyMatrix4(ts),this}rotateZ(e){return ts.makeRotationZ(e),this.applyMatrix4(ts),this}translate(e,t,n){return ts.makeTranslation(e,t,n),this.applyMatrix4(ts),this}scale(e,t,n){return ts.makeScale(e,t,n),this.applyMatrix4(ts),this}lookAt(e){return ns.lookAt(e),ns.updateMatrix(),this.applyMatrix4(ns.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(rs).negate(),this.translate(rs.x,rs.y,rs.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new J(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&B(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new to);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)V(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new W(-1/0,-1/0,-1/0),new W(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];is.setFromBufferAttribute(n),this.morphTargetsRelative?(os.addVectors(this.boundingBox.min,is.min),this.boundingBox.expandByPoint(os),os.addVectors(this.boundingBox.max,is.max),this.boundingBox.expandByPoint(os)):(this.boundingBox.expandByPoint(is.min),this.boundingBox.expandByPoint(is.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&V(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Eo);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)V(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new W,1/0);else if(e){let n=this.boundingSphere.center;if(is.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];as.setFromBufferAttribute(n),this.morphTargetsRelative?(os.addVectors(is.min,as.min),is.expandByPoint(os),os.addVectors(is.max,as.max),is.expandByPoint(os)):(is.expandByPoint(as.min),is.expandByPoint(as.max))}is.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)os.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(os));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)os.fromBufferAttribute(a,t),o&&(rs.fromBufferAttribute(e,t),os.add(rs)),r=Math.max(r,n.distanceToSquared(os))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&V(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){V(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new bo(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new W,s[e]=new W;let l=new W,u=new W,d=new W,f=new U,p=new U,m=new U,h=new W,g=new W;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new W,b=new W,x=new W,S=new W;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new bo(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new W,i=new W,a=new W,o=new W,s=new W,c=new W,l=new W,u=new W;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)os.fromBufferAttribute(e,t),os.normalize(),e.setXYZ(t,os.x,os.y,os.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new bo(a,r,i)}if(this.index===null)return B(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},cs=new W,ls=new W,us=new G,ds=class{constructor(e=new W(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=cs.subVectors(n,t).cross(ls.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(cs),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||us.getNormalMatrix(e),r=this.coplanarPoint(cs).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},fs=0,ps=class extends Cn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:fs++}),this.uuid=tr(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new q(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=un,this.stencilZFail=un,this.stencilZPass=un,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){B(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?B(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new q().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new ds().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new U().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new U().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},ms=new W,hs=new W,gs=new W,_s=new W,vs=class{constructor(e=new W,t=new W(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ms)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ms.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ms.copy(this.origin).addScaledVector(this.direction,t),ms.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){hs.copy(e).add(t).multiplyScalar(.5),gs.copy(t).sub(e).normalize(),_s.copy(this.origin).sub(hs);let i=e.distanceTo(t)*.5,a=-this.direction.dot(gs),o=_s.dot(this.direction),s=-_s.dot(gs),c=_s.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(hs).addScaledVector(gs,d),f}intersectSphere(e,t){if(e.radius<0)return null;ms.subVectors(e.center,this.origin);let n=ms.dot(this.direction),r=ms.dot(ms)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,ms)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,M,N;if(y>=b&&y>=x?(w=s,D=u,A=p,N=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,M=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,M=_)):b>=x?(w=c,D=d,A=m,N=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,M=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,M=v)):(w=l,D=f,A=h,N=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,M=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,M=g)),w===0)return null;let P=S/w,ee=C/w,F=1/w,te=T-P*D,ne=E-ee*D,re=O-P*A,ie=k-ee*A,ae=j-P*N,oe=M-ee*N,se=ae*ie-oe*re,ce=te*oe-ne*ae,le=re*ne-ie*te;if(r){if(se<0||ce<0||le<0)return null}else if((se<0||ce<0||le<0)&&(se>0||ce>0||le>0))return null;let ue=se+ce+le;if(ue===0)return null;let de=F*(se*D+ce*A+le*N);return(ue>0?de<0:de>0)?null:this.at(de/ue,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ys=class extends ps{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new q(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},bs=new ri,xs=new vs,Ss=new Eo,Cs=new W,ws=new W,Ts=new W,Es=new W,ec=new W,tc=new W,nc=new W,rc=new W,Y=class extends ra{constructor(e=new ss,t=new ys){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){tc.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(ec.fromBufferAttribute(s,e),a?tc.addScaledVector(ec,r):tc.addScaledVector(ec.sub(t),r))}t.add(tc)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Ss.copy(n.boundingSphere),Ss.applyMatrix4(i),xs.copy(e.ray).recast(e.near),Ss.containsPoint(xs.origin)===!1&&(xs.intersectSphere(Ss,Cs)===null||xs.origin.distanceToSquared(Cs)>(e.far-e.near)**2)||(bs.copy(i).invert(),xs.copy(e.ray).applyMatrix4(bs),(n.boundingBox===null||xs.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,xs)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=ac(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=ac(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=ac(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=ac(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function ic(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;rc.copy(s),rc.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(rc);return c<n.near||c>n.far?null:{distance:c,point:rc.clone(),object:e}}function ac(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,ws),e.getVertexPosition(c,Ts),e.getVertexPosition(l,Es);let u=ic(e,t,n,r,ws,Ts,Es,nc);if(u){let e=new W;eo.getBarycoord(nc,ws,Ts,Es,e),i&&(u.uv=eo.getInterpolatedAttribute(i,s,c,l,e,new U)),a&&(u.uv1=eo.getInterpolatedAttribute(a,s,c,l,e,new U)),o&&(u.normal=eo.getInterpolatedAttribute(o,s,c,l,e,new W),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new W,materialIndex:0};eo.getNormal(ws,Ts,Es,t.normal),u.face=t,u.barycoord=e}return u}var oc=class extends wr{constructor(e=null,t=1,n=1,r,i,a,o,s,c=T,l=T,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},sc=class extends bo{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},cc=new ri,lc=new ri,uc=[],dc=new to,fc=new ri,pc=new Y,mc=new Eo,hc=class extends Y{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new sc(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,fc)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new to),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,cc),dc.copy(e.boundingBox).applyMatrix4(cc),this.boundingBox.union(dc)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new Eo),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,cc),mc.copy(e.boundingSphere).applyMatrix4(cc),this.boundingSphere.union(mc)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(pc.geometry=this.geometry,pc.material=this.material,pc.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),mc.copy(this.boundingSphere),mc.applyMatrix4(n),e.ray.intersectsSphere(mc)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,cc),lc.multiplyMatrices(n,cc),pc.matrixWorld=lc,pc.raycast(e,uc);for(let e=0,n=uc.length;e<n;e++){let n=uc[e];n.instanceId=i,n.object=this,t.push(n)}uc.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new sc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new oc(new Float32Array(r*this.count),r,this.count,me,ne));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},gc=new Eo,_c=new U(.5,.5),vc=new W,yc=class{constructor(e=new ds,t=new ds,n=new ds,r=new ds,i=new ds,a=new ds){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=fn,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),gc.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),gc.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(gc)}intersectsSprite(e){return gc.center.set(0,0,0),gc.radius=.7071067811865476+_c.distanceTo(e.center),gc.applyMatrix4(e.matrixWorld),this.intersectsSphere(gc)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(vc.x=r.normal.x>0?e.max.x:e.min.x,vc.y=r.normal.y>0?e.max.y:e.min.y,vc.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(vc)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},bc=new ri,xc=class e{constructor(){this.coordinateSystem=fn,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];bc.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new yc),n[e].setFromProjectionMatrix(bc,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new yc),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},Sc=class extends ps{constructor(e){super(),this.isLineBasicMaterial=!0,this.type=`LineBasicMaterial`,this.color=new q(0xffffff),this.map=null,this.linewidth=1,this.linecap=`round`,this.linejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},Cc=new W,wc=new W,Tc=new ri,Ec=new vs,el=new Eo,tl=new W,nl=new W,rl=class extends ra{constructor(e=new ss,t=new Sc){super(),this.isLine=!0,this.type=`Line`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let e=1,r=t.count;e<r;e++)Cc.fromBufferAttribute(t,e-1),wc.fromBufferAttribute(t,e),n[e]=n[e-1],n[e]+=Cc.distanceTo(wc);e.setAttribute(`lineDistance`,new J(n,1))}else B(`Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),el.copy(n.boundingSphere),el.applyMatrix4(r),el.radius+=i,e.ray.intersectsSphere(el)===!1)return;Tc.copy(r).invert(),Ec.copy(e.ray).applyMatrix4(Tc);let o=i/((this.scale.x+this.scale.y+this.scale.z)/3),s=o*o,c=this.isLineSegments?2:1,l=n.index,u=n.attributes.position;if(l!==null){let n=Math.max(0,a.start),r=Math.min(l.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=l.getX(i),r=l.getX(i+1),a=il(this,e,Ec,s,n,r,i);a&&t.push(a)}if(this.isLineLoop){let i=l.getX(r-1),a=l.getX(n),o=il(this,e,Ec,s,i,a,r-1);o&&t.push(o)}}else{let n=Math.max(0,a.start),r=Math.min(u.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=il(this,e,Ec,s,i,i+1,i);n&&t.push(n)}if(this.isLineLoop){let i=il(this,e,Ec,s,r-1,n,r-1);i&&t.push(i)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function il(e,t,n,r,i,a,o){let s=e.geometry.attributes.position;if(Cc.fromBufferAttribute(s,i),wc.fromBufferAttribute(s,a),n.distanceSqToSegment(Cc,wc,tl,nl)>r)return;tl.applyMatrix4(e.matrixWorld);let c=t.ray.origin.distanceTo(tl);if(!(c<t.near||c>t.far))return{distance:c,point:nl.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}var al=class extends ps{constructor(e){super(),this.isPointsMaterial=!0,this.type=`PointsMaterial`,this.color=new q(0xffffff),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},ol=new ri,sl=new vs,cl=new Eo,ll=new W,ul=class extends ra{constructor(e=new ss,t=new al){super(),this.isPoints=!0,this.type=`Points`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),cl.copy(n.boundingSphere),cl.applyMatrix4(r),cl.radius+=i,e.ray.intersectsSphere(cl)===!1)return;ol.copy(r).invert(),sl.copy(e.ray).applyMatrix4(ol);let o=i/((this.scale.x+this.scale.y+this.scale.z)/3),s=o*o,c=n.index,l=n.attributes.position;if(c!==null){let n=Math.max(0,a.start),i=Math.min(c.count,a.start+a.count);for(let a=n,o=i;a<o;a++){let n=c.getX(a);ll.fromBufferAttribute(l,n),dl(ll,n,s,r,e,t,this)}}else{let n=Math.max(0,a.start),i=Math.min(l.count,a.start+a.count);for(let a=n,o=i;a<o;a++)ll.fromBufferAttribute(l,a),dl(ll,a,s,r,e,t,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function dl(e,t,n,r,i,a,o){let s=sl.distanceSqToPoint(e);if(s<n){let n=new W;sl.closestPointToPoint(e,n),n.applyMatrix4(r);let c=i.ray.origin.distanceTo(n);if(c<i.near||c>i.far)return;a.push({distance:c,distanceToRay:Math.sqrt(s),point:n,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var fl=class extends wr{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},pl=class extends wr{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},ml=class extends wr{constructor(e,t,n=te,r,i,a,o=T,s=T,c,l=fe,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new br(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},hl=class extends ml{constructor(e,t=te,n=301,r,i,a=T,o=T,s,c=fe){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},gl=class extends wr{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},_l=class e extends ss{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new J(c,3)),this.setAttribute(`normal`,new J(l,3)),this.setAttribute(`uv`,new J(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new W;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},vl=class e extends ss{constructor(e=1,t=32,n=0,r=Math.PI*2){super(),this.type=`CircleGeometry`,this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:r},t=Math.max(3,t);let i=[],a=[],o=[],s=[],c=new W,l=new U;a.push(0,0,0),o.push(0,0,1),s.push(.5,.5);for(let i=0,u=3;i<=t;i++,u+=3){let d=n+i/t*r;c.x=e*Math.cos(d),c.y=e*Math.sin(d),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,s.push(l.x,l.y)}for(let e=1;e<=t;e++)i.push(e,e+1,0);this.setIndex(i),this.setAttribute(`position`,new J(a,3)),this.setAttribute(`normal`,new J(o,3)),this.setAttribute(`uv`,new J(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.segments,t.thetaStart,t.thetaLength)}},yl=class e extends ss{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new W,_=new W,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new J(u,3)),this.setAttribute(`normal`,new J(d,3)),this.setAttribute(`uv`,new J(f,2));function _(n){let i=p,a=new U,m=new W,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},bl=class e extends yl{constructor(e=1,t=1,n=32,r=1,i=!1,a=0,o=Math.PI*2){super(0,e,t,n,r,i,a,o),this.type=`ConeGeometry`,this.parameters={radius:e,height:t,radialSegments:n,heightSegments:r,openEnded:i,thetaStart:a,thetaLength:o}}static fromJSON(t){return new e(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},xl=class e extends ss{constructor(e=[],t=[],n=1,r=0){super(),this.type=`PolyhedronGeometry`,this.parameters={vertices:e,indices:t,radius:n,detail:r};let i=[],a=[];(function(e){let n=new W,r=new W,i=new W;for(let a=0;a<t.length;a+=3)l(t[a+0],n),l(t[a+1],r),l(t[a+2],i),o(n,r,i,e)})(r),function(e){let t=new W;for(let n=0;n<i.length;n+=3)t.x=i[n+0],t.y=i[n+1],t.z=i[n+2],t.normalize().multiplyScalar(e),i[n+0]=t.x,i[n+1]=t.y,i[n+2]=t.z}(n),function(){let e=new W;for(let t=0;t<i.length;t+=3){e.x=i[t+0],e.y=i[t+1],e.z=i[t+2];let n=f(e)/2/Math.PI+.5,r=p(e)/Math.PI+.5;a.push(n,1-r)}u(),s()}(),this.setAttribute(`position`,new J(i,3)),this.setAttribute(`normal`,new J(i.slice(),3)),this.setAttribute(`uv`,new J(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(e,t,n,r){let i=r+1,a=[];for(let r=0;r<=i;r++){a[r]=[];let o=e.clone().lerp(n,r/i),s=t.clone().lerp(n,r/i),c=i-r;for(let e=0;e<=c;e++)e===0&&r===i?a[r][e]=o:a[r][e]=o.clone().lerp(s,e/c)}for(let e=0;e<i;e++)for(let t=0;t<2*(i-e)-1;t++){let n=Math.floor(t/2);t%2==0?(c(a[e][n+1]),c(a[e+1][n]),c(a[e][n])):(c(a[e][n+1]),c(a[e+1][n+1]),c(a[e+1][n]))}}function s(){for(let e=0;e<a.length;e+=6){let t=a[e+0],n=a[e+2],r=a[e+4];Math.max(t,n,r)>.9&&Math.min(t,n,r)<.1&&(t<.2&&(a[e+0]+=1),n<.2&&(a[e+2]+=1),r<.2&&(a[e+4]+=1))}}function c(e){i.push(e.x,e.y,e.z)}function l(t,n){let r=t*3;n.x=e[r+0],n.y=e[r+1],n.z=e[r+2]}function u(){let e=new W,t=new W,n=new W,r=new W,o=new U,s=new U,c=new U;for(let l=0,u=0;l<i.length;l+=9,u+=6){e.set(i[l+0],i[l+1],i[l+2]),t.set(i[l+3],i[l+4],i[l+5]),n.set(i[l+6],i[l+7],i[l+8]),o.set(a[u+0],a[u+1]),s.set(a[u+2],a[u+3]),c.set(a[u+4],a[u+5]),r.copy(e).add(t).add(n).divideScalar(3);let p=f(r);d(o,u+0,e,p),d(s,u+2,t,p),d(c,u+4,n,p)}}function d(e,t,n,r){r<0&&e.x===1&&(a[t]=e.x-1),n.x===0&&n.z===0&&(a[t]=r/2/Math.PI+.5)}function f(e){return Math.atan2(e.z,-e.x)}function p(e){return Math.atan2(-e.y,Math.sqrt(e.x*e.x+e.z*e.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.vertices,t.indices,t.radius,t.detail)}},Sl=class{constructor(){this.type=`Curve`,this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){B(`Curve: .getPoint() not implemented.`)}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,r=this.getPoint(0),i=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),i+=n.distanceTo(r),t.push(i),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),r=0,i=n.length,a;a=t||e*n[i-1];let o=0,s=i-1,c;for(;o<=s;)if(r=Math.floor(o+(s-o)/2),(c=n[r]-a)<0)o=r+1;else if(c>0)s=r-1;else{s=r;break}if(r=s,n[r]===a)return r/(i-1);let l=n[r],u=n[r+1]-l,d=(a-l)/u;return(r+d)/(i-1)}getTangent(e,t){let n=1e-4,r=e-n,i=e+n;r<0&&(r=0),i>1&&(i=1);let a=this.getPoint(r),o=this.getPoint(i),s=t||(a.isVector2?new U:new W);return s.copy(o).sub(a).normalize(),s}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new W,r=[],i=[],a=[],o=new W,s=new ri;for(let t=0;t<=e;t++){let n=t/e;r[t]=this.getTangentAt(n,new W)}i[0]=new W,a[0]=new W;let c=Number.MAX_VALUE,l=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);l<=c&&(c=l,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),i[0].crossVectors(r[0],o),a[0].crossVectors(r[0],i[0]);for(let t=1;t<=e;t++){if(i[t]=i[t-1].clone(),a[t]=a[t-1].clone(),o.crossVectors(r[t-1],r[t]),o.length()>2**-52){o.normalize();let e=Math.acos(H(r[t-1].dot(r[t]),-1,1));i[t].applyMatrix4(s.makeRotationAxis(o,e))}a[t].crossVectors(r[t],i[t])}if(t===!0){let t=Math.acos(H(i[0].dot(i[e]),-1,1));t/=e,r[0].dot(o.crossVectors(i[0],i[e]))>0&&(t=-t);for(let n=1;n<=e;n++)i[n].applyMatrix4(s.makeRotationAxis(r[n],t*n)),a[n].crossVectors(r[n],i[n])}return{tangents:r,normals:i,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:`Curve`,generator:`Curve.toJSON`}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},Cl=class extends Sl{constructor(e=0,t=0,n=1,r=1,i=0,a=Math.PI*2,o=!1,s=0){super(),this.isEllipseCurve=!0,this.type=`EllipseCurve`,this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=i,this.aEndAngle=a,this.aClockwise=o,this.aRotation=s}getPoint(e,t=new U){let n=t,r=Math.PI*2,i=this.aEndAngle-this.aStartAngle,a=Math.abs(i)<2**-52;for(;i<0;)i+=r;for(;i>r;)i-=r;i<2**-52&&(i=a?0:r),this.aClockwise===!0&&!a&&(i===r?i=-r:i-=r);let o=this.aStartAngle+e*i,s=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let e=Math.cos(this.aRotation),t=Math.sin(this.aRotation),n=s-this.aX,r=c-this.aY;s=n*e-r*t+this.aX,c=n*t+r*e+this.aY}return n.set(s,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},wl=class extends Cl{constructor(e,t,n,r,i,a){super(e,t,n,n,r,i,a),this.isArcCurve=!0,this.type=`ArcCurve`}};function Tl(){let e=0,t=0,n=0,r=0;function i(i,a,o,s){e=i,t=o,n=-3*i+3*a-2*o-s,r=2*i-2*a+o+s}return{initCatmullRom:function(e,t,n,r,a){i(t,n,a*(n-e),a*(r-t))},initNonuniformCatmullRom:function(e,t,n,r,a,o,s){let c=(t-e)/a-(n-e)/(a+o)+(n-t)/o,l=(n-t)/o-(r-t)/(o+s)+(r-n)/s;c*=o,l*=o,i(t,n,c,l)},calc:function(i){let a=i*i,o=a*i;return e+t*i+n*a+r*o}}}var El=new W,eu=new W,tu=new Tl,nu=new Tl,ru=new Tl,iu=class extends Sl{constructor(e=[],t=!1,n=`centripetal`,r=.5){super(),this.isCatmullRomCurve3=!0,this.type=`CatmullRomCurve3`,this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new W){let n=t,r=this.points,i=r.length,a=(i-+!this.closed)*e,o=Math.floor(a),s=a-o,c,l;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/i)+1)*i:s===0&&o===i-1&&(o=i-2,s=1),this.closed||o>0?c=r[(o-1)%i]:(eu.subVectors(r[0],r[1]).add(r[0]),c=eu);let u=r[o%i],d=r[(o+1)%i];if(this.closed||o+2<i?l=r[(o+2)%i]:(El.subVectors(r[i-1],r[i-2]).add(r[i-1]),l=El),this.curveType===`centripetal`||this.curveType===`chordal`){let e=this.curveType===`chordal`?.5:.25,t=c.distanceToSquared(u)**+e,n=u.distanceToSquared(d)**+e,r=d.distanceToSquared(l)**+e;n<1e-4&&(n=1),t<1e-4&&(t=n),r<1e-4&&(r=n),tu.initNonuniformCatmullRom(c.x,u.x,d.x,l.x,t,n,r),nu.initNonuniformCatmullRom(c.y,u.y,d.y,l.y,t,n,r),ru.initNonuniformCatmullRom(c.z,u.z,d.z,l.z,t,n,r)}else this.curveType===`catmullrom`&&(tu.initCatmullRom(c.x,u.x,d.x,l.x,this.tension),nu.initCatmullRom(c.y,u.y,d.y,l.y,this.tension),ru.initCatmullRom(c.z,u.z,d.z,l.z,this.tension));return n.set(tu.calc(s),nu.calc(s),ru.calc(s)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new W().fromArray(n))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function au(e,t,n,r,i){let a=(r-t)*.5,o=(i-n)*.5,s=e*e,c=e*s;return(2*n-2*r+a+o)*c+(-3*n+3*r-2*a-o)*s+a*e+n}function ou(e,t,n,r){return function(e,t){let n=1-e;return n*n*t}(e,t)+function(e,t){return 2*(1-e)*e*t}(e,n)+function(e,t){return e*e*t}(e,r)}function su(e,t,n,r,i){return function(e,t){let n=1-e;return n*n*n*t}(e,t)+function(e,t){let n=1-e;return 3*n*n*e*t}(e,n)+function(e,t){return 3*(1-e)*e*e*t}(e,r)+function(e,t){return e*e*e*t}(e,i)}var cu=class extends Sl{constructor(e=new U,t=new U,n=new U,r=new U){super(),this.isCubicBezierCurve=!0,this.type=`CubicBezierCurve`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new U){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(su(e,r.x,i.x,a.x,o.x),su(e,r.y,i.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},lu=class extends Sl{constructor(e=new W,t=new W,n=new W,r=new W){super(),this.isCubicBezierCurve3=!0,this.type=`CubicBezierCurve3`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new W){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(su(e,r.x,i.x,a.x,o.x),su(e,r.y,i.y,a.y,o.y),su(e,r.z,i.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},uu=class extends Sl{constructor(e=new U,t=new U){super(),this.isLineCurve=!0,this.type=`LineCurve`,this.v1=e,this.v2=t}getPoint(e,t=new U){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new U){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},du=class extends Sl{constructor(e=new W,t=new W){super(),this.isLineCurve3=!0,this.type=`LineCurve3`,this.v1=e,this.v2=t}getPoint(e,t=new W){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new W){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},fu=class extends Sl{constructor(e=new U,t=new U,n=new U){super(),this.isQuadraticBezierCurve=!0,this.type=`QuadraticBezierCurve`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new U){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(ou(e,r.x,i.x,a.x),ou(e,r.y,i.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},pu=class extends Sl{constructor(e=new W,t=new W,n=new W){super(),this.isQuadraticBezierCurve3=!0,this.type=`QuadraticBezierCurve3`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new W){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(ou(e,r.x,i.x,a.x),ou(e,r.y,i.y,a.y),ou(e,r.z,i.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},mu=class extends Sl{constructor(e=[]){super(),this.isSplineCurve=!0,this.type=`SplineCurve`,this.points=e}getPoint(e,t=new U){let n=t,r=this.points,i=(r.length-1)*e,a=Math.floor(i),o=i-a,s=r[a===0?a:a-1],c=r[a],l=r[a>r.length-2?r.length-1:a+1],u=r[a>r.length-3?r.length-1:a+2];return n.set(au(o,s.x,c.x,l.x,u.x),au(o,s.y,c.y,l.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new U().fromArray(n))}return this}},hu=Object.freeze({__proto__:null,ArcCurve:wl,CatmullRomCurve3:iu,CubicBezierCurve:cu,CubicBezierCurve3:lu,EllipseCurve:Cl,LineCurve:uu,LineCurve3:du,QuadraticBezierCurve:fu,QuadraticBezierCurve3:pu,SplineCurve:mu}),gu=class extends Sl{constructor(){super(),this.type=`CurvePath`,this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?`LineCurve`:`LineCurve3`;this.curves.push(new hu[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),r=this.getCurveLengths(),i=0;for(;i<r.length;){if(r[i]>=n){let e=r[i]-n,a=this.curves[i],o=a.getLength(),s=o===0?0:1-e/o;return a.getPointAt(s,t)}i++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,r=this.curves.length;n<r;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let r=0,i=this.curves;r<i.length;r++){let a=i[r],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,s=a.getPoints(o);for(let e=0;e<s.length;e++){let r=s[e];n&&n.equals(r)||(t.push(r),n=r)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(n.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let n=this.curves[t];e.curves.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(new hu[n.type]().fromJSON(n))}return this.cacheLengths=null,this}},_u=class extends gu{constructor(e){super(),this.type=`Path`,this.currentPoint=new U,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new uu(this.currentPoint.clone(),new U(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,r){let i=new fu(this.currentPoint.clone(),new U(e,t),new U(n,r));return this.curves.push(i),this.currentPoint.set(n,r),this}bezierCurveTo(e,t,n,r,i,a){let o=new cu(this.currentPoint.clone(),new U(e,t),new U(n,r),new U(i,a));return this.curves.push(o),this.currentPoint.set(i,a),this}splineThru(e){let t=new mu([this.currentPoint.clone()].concat(e));return this.curves.push(t),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,r,i,a){let o=this.currentPoint.x,s=this.currentPoint.y;return this.absarc(e+o,t+s,n,r,i,a),this}absarc(e,t,n,r,i,a){return this.absellipse(e,t,n,n,r,i,a),this}ellipse(e,t,n,r,i,a,o,s){let c=this.currentPoint.x,l=this.currentPoint.y;return this.absellipse(e+c,t+l,n,r,i,a,o,s),this}absellipse(e,t,n,r,i,a,o,s){let c=new Cl(e,t,n,r,i,a,o,s);if(this.curves.length>0){let e=c.getPoint(0);e.equals(this.currentPoint)||this.lineTo(e.x,e.y)}this.curves.push(c);let l=c.getPoint(1);return this.currentPoint.copy(l),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},vu=class extends _u{constructor(e){super(e),this.uuid=tr(),this.type=`Shape`,this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,r=this.holes.length;n<r;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let n=this.holes[t];e.holes.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(new _u().fromJSON(n))}return this}};function yu(e,t,n=2){let r=t&&t.length,i=r?t[0]*n:e.length,a=bu(e,0,i,n,!0),o=[],s,c,l;if(!a||a.next===a.prev)return o;if(r&&(a=ed(e,t,a,n)),e.length>80*n){s=e[0],c=e[1];let t=s,r=c;for(let a=n;a<i;a+=n){let n=e[a],i=e[a+1];n<s&&(s=n),i<c&&(c=i),n>t&&(t=n),i>r&&(r=i)}l=Math.max(t-s,r-c),l=l===0?0:32767/l}return Su(a,o,n,s,c,l,0),o}function bu(e,t,n,r,i){let a;if(i===wd(e,t,n,r)>0)for(let i=t;i<n;i+=r)a=xd(i/r|0,e[i],e[i+1],a);else for(let i=n-r;i>=t;i-=r)a=xd(i/r|0,e[i],e[i+1],a);return a&&pd(a,a.next)&&(Sd(a),a=a.next),a}function xu(e,t){if(!e)return e;t||=e;let n=e,r;do if(r=!1,!n.steiner&&(pd(n,n.next)||fd(n.prev,n,n.next)===0)){if(Sd(n),(n=t=n.prev)===n.next)break;r=!0}else n=n.next;while(r||n!==t);return t}function Su(e,t,n,r,i,a,o){if(!e)return;!o&&a&&ad(e,r,i,a);let s=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(a?wu(e,r,i,a):Cu(e))t.push(c.i,e.i,l.i),Sd(e),e=l.next,s=l.next;else if((e=l)===s){o?o===1?(e=Tu(xu(e),t),Su(e,t,n,r,i,a,2)):o===2&&Eu(e,t,n,r,i,a):Su(xu(e),t,n,r,i,a,1);break}}}function Cu(e){let t=e.prev,n=e,r=e.next;if(fd(t,n,r)>=0)return!1;let i=t.x,a=n.x,o=r.x,s=t.y,c=n.y,l=r.y,u=Math.min(i,a,o),d=Math.min(s,c,l),f=Math.max(i,a,o),p=Math.max(s,c,l),m=r.next;for(;m!==t;){if(m.x>=u&&m.x<=f&&m.y>=d&&m.y<=p&&ud(i,s,a,c,o,l,m.x,m.y)&&fd(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function wu(e,t,n,r){let i=e.prev,a=e,o=e.next;if(fd(i,a,o)>=0)return!1;let s=i.x,c=a.x,l=o.x,u=i.y,d=a.y,f=o.y,p=Math.min(s,c,l),m=Math.min(u,d,f),h=Math.max(s,c,l),g=Math.max(u,d,f),_=sd(p,m,t,n,r),v=sd(h,g,t,n,r),y=e.prevZ,b=e.nextZ;for(;y&&y.z>=_&&b&&b.z<=v;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&ud(s,u,c,d,l,f,y.x,y.y)&&fd(y.prev,y,y.next)>=0||(y=y.prevZ,b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&ud(s,u,c,d,l,f,b.x,b.y)&&fd(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;y&&y.z>=_;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&ud(s,u,c,d,l,f,y.x,y.y)&&fd(y.prev,y,y.next)>=0)return!1;y=y.prevZ}for(;b&&b.z<=v;){if(b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&ud(s,u,c,d,l,f,b.x,b.y)&&fd(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function Tu(e,t){let n=e;do{let r=n.prev,i=n.next.next;!pd(r,i)&&md(r,n,n.next,i)&&vd(r,i)&&vd(i,r)&&(t.push(r.i,n.i,i.i),Sd(n),Sd(n.next),n=e=i),n=n.next}while(n!==e);return xu(n)}function Eu(e,t,n,r,i,a){let o=e;do{let e=o.next.next;for(;e!==o.prev;){if(o.i!==e.i&&dd(o,e)){let s=bd(o,e);o=xu(o,o.next),s=xu(s,s.next),Su(o,t,n,r,i,a,0),Su(s,t,n,r,i,a,0);return}e=e.next}o=o.next}while(o!==e)}function ed(e,t,n,r){let i=[];for(let n=0,a=t.length;n<a;n++){let o=bu(e,t[n]*r,n<a-1?t[n+1]*r:e.length,r,!1);o===o.next&&(o.steiner=!0),i.push(cd(o))}i.sort(td);for(let e=0;e<i.length;e++)n=nd(i[e],n);return n}function td(e,t){let n=e.x-t.x;return n===0&&(n=e.y-t.y)===0&&(n=(e.next.y-e.y)/(e.next.x-e.x)-(t.next.y-t.y)/(t.next.x-t.x)),n}function nd(e,t){let n=rd(e,t);if(!n)return t;let r=bd(n,e);return xu(r,r.next),xu(n,n.next)}function rd(e,t){let n=t,r=e.x,i=e.y,a=-1/0,o;if(pd(e,n))return n;do{if(pd(e,n.next))return n.next;if(i<=n.y&&i>=n.next.y&&n.next.y!==n.y){let e=n.x+(i-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(e<=r&&e>a&&(a=e,o=n.x<n.next.x?n:n.next,e===r))return o}n=n.next}while(n!==t);if(!o)return null;let s=o,c=o.x,l=o.y,u=1/0;n=o;do{if(r>=n.x&&n.x>=c&&r!==n.x&&ld(i<l?r:a,i,c,l,i<l?a:r,i,n.x,n.y)){let t=Math.abs(i-n.y)/(r-n.x);vd(n,e)&&(t<u||t===u&&(n.x>o.x||n.x===o.x&&id(o,n)))&&(o=n,u=t)}n=n.next}while(n!==s);return o}function id(e,t){return fd(e.prev,e,t.prev)<0&&fd(t.next,e,e.next)<0}function ad(e,t,n,r){let i=e;do i.z===0&&(i.z=sd(i.x,i.y,t,n,r)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==e);i.prevZ.nextZ=null,i.prevZ=null,od(i)}function od(e){let t,n=1;do{let r=e,i;e=null;let a=null;for(t=0;r;){t++;let o=r,s=0;for(let e=0;e<n&&(s++,o=o.nextZ);e++);let c=n;for(;s>0||c>0&&o;)s!==0&&(c===0||!o||r.z<=o.z)?(i=r,r=r.nextZ,s--):(i=o,o=o.nextZ,c--),a?a.nextZ=i:e=i,i.prevZ=a,a=i;r=o}a.nextZ=null,n*=2}while(t>1);return e}function sd(e,t,n,r,i){return e=(e-n)*i|0,t=(t-r)*i|0,e=(e|e<<8)&0xff00ff,e=(e|e<<4)&0xf0f0f0f,e=(e|e<<2)&858993459,e=(e|e<<1)&0x55555555,t=(t|t<<8)&0xff00ff,t=(t|t<<4)&0xf0f0f0f,t=(t|t<<2)&858993459,t=(t|t<<1)&0x55555555,e|t<<1}function cd(e){let t=e,n=e;do(t.x<n.x||t.x===n.x&&t.y<n.y)&&(n=t),t=t.next;while(t!==e);return n}function ld(e,t,n,r,i,a,o,s){return(i-o)*(t-s)>=(e-o)*(a-s)&&(e-o)*(r-s)>=(n-o)*(t-s)&&(n-o)*(a-s)>=(i-o)*(r-s)}function ud(e,t,n,r,i,a,o,s){return(e!==o||t!==s)&&ld(e,t,n,r,i,a,o,s)}function dd(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!_d(e,t)&&(vd(e,t)&&vd(t,e)&&yd(e,t)&&(fd(e.prev,e,t.prev)||fd(e,t.prev,t))||pd(e,t)&&fd(e.prev,e,e.next)>0&&fd(t.prev,t,t.next)>0)}function fd(e,t,n){return(t.y-e.y)*(n.x-t.x)-(t.x-e.x)*(n.y-t.y)}function pd(e,t){return e.x===t.x&&e.y===t.y}function md(e,t,n,r){let i=gd(fd(e,t,n)),a=gd(fd(e,t,r)),o=gd(fd(n,r,e)),s=gd(fd(n,r,t));return!!(i!==a&&o!==s||i===0&&hd(e,n,t)||a===0&&hd(e,r,t)||o===0&&hd(n,e,r)||s===0&&hd(n,t,r))}function hd(e,t,n){return t.x<=Math.max(e.x,n.x)&&t.x>=Math.min(e.x,n.x)&&t.y<=Math.max(e.y,n.y)&&t.y>=Math.min(e.y,n.y)}function gd(e){return e>0?1:e<0?-1:0}function _d(e,t){let n=e;do{if(n.i!==e.i&&n.next.i!==e.i&&n.i!==t.i&&n.next.i!==t.i&&md(n,n.next,e,t))return!0;n=n.next}while(n!==e);return!1}function vd(e,t){return fd(e.prev,e,e.next)<0?fd(e,t,e.next)>=0&&fd(e,e.prev,t)>=0:fd(e,t,e.prev)<0||fd(e,e.next,t)<0}function yd(e,t){let n=e,r=!1,i=(e.x+t.x)/2,a=(e.y+t.y)/2;do n.y>a!=n.next.y>a&&n.next.y!==n.y&&i<(n.next.x-n.x)*(a-n.y)/(n.next.y-n.y)+n.x&&(r=!r),n=n.next;while(n!==e);return r}function bd(e,t){let n=Cd(e.i,e.x,e.y),r=Cd(t.i,t.x,t.y),i=e.next,a=t.prev;return e.next=t,t.prev=e,n.next=i,i.prev=n,r.next=n,n.prev=r,a.next=r,r.prev=a,r}function xd(e,t,n,r){let i=Cd(e,t,n);return r?(i.next=r.next,i.prev=r,r.next.prev=i,r.next=i):(i.prev=i,i.next=i),i}function Sd(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function Cd(e,t,n){return{i:e,x:t,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function wd(e,t,n,r){let i=0;for(let a=t,o=n-r;a<n;a+=r)i+=(e[o]-e[a])*(e[a+1]+e[o+1]),o=a;return i}var Td=class{static triangulate(e,t,n=2){return yu(e,t,n)}},Ed=class e{static area(e){let t=e.length,n=0;for(let r=t-1,i=0;i<t;r=i++)n+=e[r].x*e[i].y-e[i].x*e[r].y;return n*.5}static isClockWise(t){return e.area(t)<0}static triangulateShape(e,t){let n=[],r=[],i=[];ef(e),tf(n,e);let a=e.length;t.forEach(ef);for(let e=0;e<t.length;e++)r.push(a),a+=t[e].length,tf(n,t[e]);let o=Td.triangulate(n,r);for(let e=0;e<o.length;e+=3)i.push(o.slice(e,e+3));return i}};function ef(e){let t=e.length;t>2&&e[t-1].equals(e[0])&&e.pop()}function tf(e,t){for(let n=0;n<t.length;n++)e.push(t[n].x),e.push(t[n].y)}var nf=class e extends ss{constructor(e=new vu([new U(.5,.5),new U(-.5,.5),new U(-.5,-.5),new U(.5,-.5)]),t={}){super(),this.type=`ExtrudeGeometry`,this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,r=[],i=[];for(let t=0,n=e.length;t<n;t++)a(e[t]);this.setAttribute(`position`,new J(r,3)),this.setAttribute(`uv`,new J(i,2)),this.computeVertexNormals();function a(e){let a=[],o=t.curveSegments===void 0?12:t.curveSegments,s=t.steps===void 0?1:t.steps,c=t.depth===void 0?1:t.depth,l=t.bevelEnabled===void 0||t.bevelEnabled,u=t.bevelThickness===void 0?.2:t.bevelThickness,d=t.bevelSize===void 0?u-.1:t.bevelSize,f=t.bevelOffset===void 0?0:t.bevelOffset,p=t.bevelSegments===void 0?3:t.bevelSegments,m=t.extrudePath,h=t.UVGenerator===void 0?rf:t.UVGenerator,g,_=!1,v,y,b,x;if(m){g=m.getSpacedPoints(s),_=!0,l=!1;let e=m.isCatmullRomCurve3?m.closed:!1;v=m.computeFrenetFrames(s,e),y=new W,b=new W,x=new W}l||(f=d=u=p=0);let S=e.extractPoints(o),C=S.shape,w=S.holes;if(!Ed.isClockWise(C)){C=C.reverse();for(let e=0,t=w.length;e<t;e++){let t=w[e];Ed.isClockWise(t)&&(w[e]=t.reverse())}}function T(e){let t=e[0];for(let n=1;n<=e.length;n++){let r=n%e.length,i=e[r],a=i.x-t.x,o=i.y-t.y,s=a*a+o*o,c=Math.max(Math.abs(i.x),Math.abs(i.y),Math.abs(t.x),Math.abs(t.y));s<=10000000000000001e-36*c*c?(e.splice(r,1),n--):t=i}}T(C),w.forEach(T);let E=w.length,D=C;for(let e=0;e<E;e++){let t=w[e];C=C.concat(t)}function O(e,t,n){return t||V(`ExtrudeGeometry: vec does not exist`),e.clone().addScaledVector(t,n)}let k=C.length;function A(e,t,n){let r,i,a,o=e.x-t.x,s=e.y-t.y,c=n.x-e.x,l=n.y-e.y,u=o*o+s*s,d=o*l-s*c;if(Math.abs(d)>2**-52){let d=Math.sqrt(u),f=Math.sqrt(c*c+l*l),p=t.x-s/d,m=t.y+o/d,h=n.x-l/f,g=n.y+c/f,_=((h-p)*l-(g-m)*c)/(o*l-s*c);r=p+o*_-e.x,i=m+s*_-e.y;let v=r*r+i*i;if(v<=2)return new U(r,i);a=Math.sqrt(v/2)}else{let e=!1;o>2**-52?c>2**-52&&(e=!0):o<-(2**-52)?c<-(2**-52)&&(e=!0):Math.sign(s)===Math.sign(l)&&(e=!0),e?(r=-s,i=o,a=Math.sqrt(u)):(r=o,i=s,a=Math.sqrt(u/2))}return new U(r/a,i/a)}let j=[];for(let e=0,t=D.length,n=t-1,r=e+1;e<t;e++,n++,r++)n===t&&(n=0),r===t&&(r=0),j[e]=A(D[e],D[n],D[r]);let M=[],N,P=j.concat();for(let e=0,t=E;e<t;e++){let t=w[e];N=[];for(let e=0,n=t.length,r=n-1,i=e+1;e<n;e++,r++,i++)r===n&&(r=0),i===n&&(i=0),N[e]=A(t[e],t[r],t[i]);M.push(N),P=P.concat(N)}let ee;if(p===0)ee=Ed.triangulateShape(D,w);else{let e=[],t=[];for(let n=0;n<p;n++){let r=n/p,i=u*Math.cos(r*Math.PI/2),a=d*Math.sin(r*Math.PI/2)+f;for(let t=0,n=D.length;t<n;t++){let n=O(D[t],j[t],a);re(n.x,n.y,-i),r===0&&e.push(n)}for(let e=0,n=E;e<n;e++){let n=w[e];N=M[e];let o=[];for(let e=0,t=n.length;e<t;e++){let t=O(n[e],N[e],a);re(t.x,t.y,-i),r===0&&o.push(t)}r===0&&t.push(o)}}ee=Ed.triangulateShape(e,t)}let F=ee.length,te=d+f;for(let e=0;e<k;e++){let t=l?O(C[e],P[e],te):C[e];_?(b.copy(v.normals[0]).multiplyScalar(t.x),y.copy(v.binormals[0]).multiplyScalar(t.y),x.copy(g[0]).add(b).add(y),re(x.x,x.y,x.z)):re(t.x,t.y,0)}for(let e=1;e<=s;e++)for(let t=0;t<k;t++){let n=l?O(C[t],P[t],te):C[t];_?(b.copy(v.normals[e]).multiplyScalar(n.x),y.copy(v.binormals[e]).multiplyScalar(n.y),x.copy(g[e]).add(b).add(y),re(x.x,x.y,x.z)):re(n.x,n.y,c/s*e)}for(let e=p-1;e>=0;e--){let t=e/p,n=u*Math.cos(t*Math.PI/2),r=d*Math.sin(t*Math.PI/2)+f;for(let e=0,t=D.length;e<t;e++){let t=O(D[e],j[e],r);re(t.x,t.y,c+n)}for(let e=0,t=w.length;e<t;e++){let t=w[e];N=M[e];for(let e=0,i=t.length;e<i;e++){let i=O(t[e],N[e],r);_?re(i.x,i.y+g[s-1].y,g[s-1].x+n):re(i.x,i.y,c+n)}}}(function(){let e=r.length/3;if(l){let e=0,t=k*e;for(let e=0;e<F;e++){let n=ee[e];ie(n[2]+t,n[1]+t,n[0]+t)}e=s+p*2,t=k*e;for(let e=0;e<F;e++){let n=ee[e];ie(n[0]+t,n[1]+t,n[2]+t)}}else{for(let e=0;e<F;e++){let t=ee[e];ie(t[2],t[1],t[0])}for(let e=0;e<F;e++){let t=ee[e];ie(t[0]+k*s,t[1]+k*s,t[2]+k*s)}}n.addGroup(e,r.length/3-e,0)})(),function(){let e=r.length/3,t=0;ne(D,t),t+=D.length;for(let e=0,n=w.length;e<n;e++){let n=w[e];ne(n,t),t+=n.length}n.addGroup(e,r.length/3-e,1)}();function ne(e,t){let n=e.length;for(;--n>=0;){let r=n,i=n-1;i<0&&(i=e.length-1);for(let e=0,n=s+p*2;e<n;e++){let n=k*e,a=k*(e+1);ae(t+r+n,t+i+n,t+i+a,t+r+a)}}}function re(e,t,n){a.push(e),a.push(t),a.push(n)}function ie(e,t,i){oe(e),oe(t),oe(i);let a=r.length/3,o=h.generateTopUV(n,r,a-3,a-2,a-1);se(o[0]),se(o[1]),se(o[2])}function ae(e,t,i,a){oe(e),oe(t),oe(a),oe(t),oe(i),oe(a);let o=r.length/3,s=h.generateSideWallUV(n,r,o-6,o-3,o-2,o-1);se(s[0]),se(s[1]),se(s[3]),se(s[1]),se(s[2]),se(s[3])}function oe(e){r.push(a[e*3+0]),r.push(a[e*3+1]),r.push(a[e*3+2])}function se(e){i.push(e.x),i.push(e.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return af(this.parameters.shapes,this.parameters.options,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}let i=t.options.extrudePath;return i!==void 0&&(t.options.extrudePath=new hu[i.type]().fromJSON(i)),new e(r,t.options)}},rf={generateTopUV:function(e,t,n,r,i){let a=t[n*3],o=t[n*3+1],s=t[r*3],c=t[r*3+1],l=t[i*3],u=t[i*3+1];return[new U(a,o),new U(s,c),new U(l,u)]},generateSideWallUV:function(e,t,n,r,i,a){let o=t[n*3],s=t[n*3+1],c=t[n*3+2],l=t[r*3],u=t[r*3+1],d=t[r*3+2],f=t[i*3],p=t[i*3+1],m=t[i*3+2],h=t[a*3],g=t[a*3+1],_=t[a*3+2];return Math.abs(s-u)<Math.abs(o-l)?[new U(o,1-c),new U(l,1-d),new U(f,1-m),new U(h,1-_)]:[new U(s,1-c),new U(u,1-d),new U(p,1-m),new U(g,1-_)]}};function af(e,t,n){if(n.shapes=[],Array.isArray(e))for(let t=0,r=e.length;t<r;t++){let r=e[t];n.shapes.push(r.uuid)}else n.shapes.push(e.uuid);return n.options=Object.assign({},t),t.extrudePath!==void 0&&(n.options.extrudePath=t.extrudePath.toJSON()),n}var of=class e extends xl{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,r=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1];super(r,[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type=`IcosahedronGeometry`,this.parameters={radius:e,detail:t}}static fromJSON(t){return new e(t.radius,t.detail)}},sf=class e extends ss{constructor(e=[new U(0,-.5),new U(.5,0),new U(0,.5)],t=12,n=0,r=Math.PI*2){super(),this.type=`LatheGeometry`,this.parameters={points:e,segments:t,phiStart:n,phiLength:r},t=Math.floor(t),r=H(r,0,Math.PI*2);let i=[],a=[],o=[],s=[],c=[],l=1/t,u=new W,d=new U,f=new W,p=new W,m=new W,h=0,g=0;for(let t=0;t<=e.length-1;t++)switch(t){case 0:h=e[t+1].x-e[t].x,g=e[t+1].y-e[t].y,f.x=+g,f.y=-h,f.z=g*0,m.copy(f),f.normalize(),s.push(f.x,f.y,f.z);break;case e.length-1:m.normalize(),s.push(m.x,m.y,m.z);break;default:h=e[t+1].x-e[t].x,g=e[t+1].y-e[t].y,f.x=+g,f.y=-h,f.z=g*0,p.copy(f),f.x+=m.x,f.y+=m.y,f.z+=m.z,f.normalize(),s.push(f.x,f.y,f.z),m.copy(p)}for(let i=0;i<=t;i++){let f=n+i*l*r,p=Math.sin(f),m=Math.cos(f);for(let n=0;n<=e.length-1;n++){u.x=e[n].x*p,u.y=e[n].y,u.z=e[n].x*m,a.push(u.x,u.y,u.z),d.x=i/t,d.y=n/(e.length-1),o.push(d.x,d.y);let r=s[3*n+0]*p,l=s[3*n+1],f=s[3*n+0]*m;c.push(r,l,f)}}for(let n=0;n<t;n++)for(let t=0;t<e.length-1;t++){let r=t+n*e.length,a=r,o=r+e.length,s=r+e.length+1,c=r+1;i.push(a,o,c),i.push(s,c,o)}this.setIndex(i),this.setAttribute(`position`,new J(a,3)),this.setAttribute(`uv`,new J(o,2)),this.setAttribute(`normal`,new J(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.points,t.segments,t.phiStart,t.phiLength)}},cf=class e extends ss{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new J(p,3)),this.setAttribute(`normal`,new J(m,3)),this.setAttribute(`uv`,new J(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},lf=class e extends ss{constructor(e=.5,t=1,n=32,r=1,i=0,a=Math.PI*2){super(),this.type=`RingGeometry`,this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:r,thetaStart:i,thetaLength:a},n=Math.max(3,n),r=Math.max(1,r);let o=[],s=[],c=[],l=[],u=e,d=(t-e)/r,f=new W,p=new U;for(let e=0;e<=r;e++){for(let e=0;e<=n;e++){let r=i+e/n*a;f.x=u*Math.cos(r),f.y=u*Math.sin(r),s.push(f.x,f.y,f.z),c.push(0,0,1),p.x=(f.x/t+1)/2,p.y=(f.y/t+1)/2,l.push(p.x,p.y)}u+=d}for(let e=0;e<r;e++){let t=e*(n+1);for(let e=0;e<n;e++){let r=e+t,i=r,a=r+n+1,s=r+n+2,c=r+1;o.push(i,a,c),o.push(a,s,c)}}this.setIndex(o),this.setAttribute(`position`,new J(s,3)),this.setAttribute(`normal`,new J(c,3)),this.setAttribute(`uv`,new J(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}},uf=class e extends ss{constructor(e=new vu([new U(0,.5),new U(-.5,-.5),new U(.5,-.5)]),t=12){super(),this.type=`ShapeGeometry`,this.parameters={shapes:e,curveSegments:t};let n=[],r=[],i=[],a=[],o=0,s=0;if(Array.isArray(e)===!1)c(e);else for(let t=0;t<e.length;t++)c(e[t]),this.addGroup(o,s,t),o+=s,s=0;this.setIndex(n),this.setAttribute(`position`,new J(r,3)),this.setAttribute(`normal`,new J(i,3)),this.setAttribute(`uv`,new J(a,2));function c(e){let o=r.length/3,c=e.extractPoints(t),l=c.shape,u=c.holes;Ed.isClockWise(l)===!1&&(l=l.reverse());for(let e=0,t=u.length;e<t;e++){let t=u[e];Ed.isClockWise(t)===!0&&(u[e]=t.reverse())}let d=Ed.triangulateShape(l,u);for(let e=0,t=u.length;e<t;e++){let t=u[e];l=l.concat(t)}for(let e=0,t=l.length;e<t;e++){let t=l[e];r.push(t.x,t.y,0),i.push(0,0,1),a.push(t.x,t.y)}for(let e=0,t=d.length;e<t;e++){let t=d[e],r=t[0]+o,i=t[1]+o,a=t[2]+o;n.push(r,i,a),s+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return df(this.parameters.shapes,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}return new e(r,t.curveSegments)}};function df(e,t){if(t.shapes=[],Array.isArray(e))for(let n=0,r=e.length;n<r;n++){let r=e[n];t.shapes.push(r.uuid)}else t.shapes.push(e.uuid);return t}var ff=class e extends ss{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new W,d=new W,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new J(p,3)),this.setAttribute(`normal`,new J(m,3)),this.setAttribute(`uv`,new J(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},pf=class e extends ss{constructor(e=1,t=.4,n=12,r=48,i=Math.PI*2,a=0,o=Math.PI*2){super(),this.type=`TorusGeometry`,this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:r,arc:i,thetaStart:a,thetaLength:o},n=Math.floor(n),r=Math.floor(r);let s=[],c=[],l=[],u=[],d=new W,f=new W,p=new W;for(let s=0;s<=n;s++){let m=a+s/n*o;for(let a=0;a<=r;a++){let o=a/r*i;f.x=(e+t*Math.cos(m))*Math.cos(o),f.y=(e+t*Math.cos(m))*Math.sin(o),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),d.x=e*Math.cos(o),d.y=e*Math.sin(o),p.subVectors(f,d).normalize(),l.push(p.x,p.y,p.z),u.push(a/r),u.push(s/n)}}for(let e=1;e<=n;e++)for(let t=1;t<=r;t++){let n=(r+1)*e+t-1,i=(r+1)*(e-1)+t-1,a=(r+1)*(e-1)+t,o=(r+1)*e+t;s.push(n,i,o),s.push(i,a,o)}this.setIndex(s),this.setAttribute(`position`,new J(c,3)),this.setAttribute(`normal`,new J(l,3)),this.setAttribute(`uv`,new J(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}},mf=class e extends ss{constructor(e=new pu(new W(-1,-1,0),new W(-1,1,0),new W(1,1,0)),t=64,n=1,r=8,i=!1){super(),this.type=`TubeGeometry`,this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:r,closed:i};let a=e.computeFrenetFrames(t,i);this.tangents=a.tangents,this.normals=a.normals,this.binormals=a.binormals;let o=new W,s=new W,c=new U,l=new W,u=[],d=[],f=[],p=[];(function(){for(let e=0;e<t;e++)m(e);m(i===!1?t:0),function(){for(let e=0;e<=t;e++)for(let n=0;n<=r;n++)c.x=e/t,c.y=n/r,f.push(c.x,c.y)}(),h()})(),this.setIndex(p),this.setAttribute(`position`,new J(u,3)),this.setAttribute(`normal`,new J(d,3)),this.setAttribute(`uv`,new J(f,2));function m(i){l=e.getPointAt(i/t,l);let c=a.normals[i],f=a.binormals[i];for(let e=0;e<=r;e++){let t=e/r*Math.PI*2,i=Math.sin(t),a=-Math.cos(t);s.x=a*c.x+i*f.x,s.y=a*c.y+i*f.y,s.z=a*c.z+i*f.z,s.normalize(),d.push(s.x,s.y,s.z),o.x=l.x+n*s.x,o.y=l.y+n*s.y,o.z=l.z+n*s.z,u.push(o.x,o.y,o.z)}}function h(){for(let e=1;e<=t;e++)for(let t=1;t<=r;t++){let n=(r+1)*(e-1)+(t-1),i=(r+1)*e+(t-1),a=(r+1)*e+t,o=(r+1)*(e-1)+t;p.push(n,i,o),p.push(i,a,o)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(t){return new e(new hu[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};function hf(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(_f(i))i.isRenderTargetTexture?(B(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(_f(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function gf(e){let t={};for(let n=0;n<e.length;n++){let r=hf(e[n]);for(let e in r)t[e]=r[e]}return t}function _f(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function vf(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function yf(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:K.workingColorSpace}var bf={clone:hf,merge:gf},xf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Sf=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Cf=class extends ps{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=xf,this.fragmentShader=Sf,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=hf(e.uniforms),this.uniformsGroups=vf(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new q().setHex(r.value);break;case`v2`:this.uniforms[n].value=new U().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new W().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new Tr().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new G().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new ri().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},wf=class extends Cf{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},Tf=class extends ps{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new q(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new U(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},Ef=class extends ps{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type=`MeshLambertMaterial`,this.color=new q(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new U(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.combine=0,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},ep=class extends ps{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=an,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},tp=class extends ps{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function np(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function rp(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var ip=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},ap=class extends ip{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:tn,endingEnd:tn}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case nn:i=e,o=2*t-n;break;case rn:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case nn:a=e,s=2*n-t;break;case rn:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},op=class extends ip{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},sp=class extends ip{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},cp=class extends ip{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=dp(n,t,g,y,r);i[p]=lp(x,o,_,b,m)}return i}};function lp(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function up(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function dp(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=lp(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=up(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var fp=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=np(t,this.TimeBufferType),this.values=np(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:np(e.times,Array),values:np(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),rp(e.settings)&&(n.settings={inTangents:np(e.settings.inTangents,Array),outTangents:np(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new sp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new op(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new ap(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new cp(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case wt:t=this.InterpolantFactoryMethodDiscrete;break;case Tt:t=this.InterpolantFactoryMethodLinear;break;case Et:t=this.InterpolantFactoryMethodSmooth;break;case en:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return B(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return wt;case this.InterpolantFactoryMethodLinear:return Tt;case this.InterpolantFactoryMethodSmooth:return Et;case this.InterpolantFactoryMethodBezier:return en}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;rp(this.settings)&&(pp(this.settings.inTangents,e),pp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;rp(this.settings)&&(mp(this.settings.inTangents,e),mp(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(V(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(V(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){V(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){V(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&mn(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){V(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===Et,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,rp(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function pp(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function mp(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}fp.prototype.ValueTypeName=``,fp.prototype.TimeBufferType=Float32Array,fp.prototype.ValueBufferType=Float32Array,fp.prototype.DefaultInterpolation=Tt;var hp=class extends fp{constructor(e,t,n){super(e,t,n)}};hp.prototype.ValueTypeName=`bool`,hp.prototype.ValueBufferType=Array,hp.prototype.DefaultInterpolation=wt,hp.prototype.InterpolantFactoryMethodLinear=void 0,hp.prototype.InterpolantFactoryMethodSmooth=void 0;var gp=class extends fp{constructor(e,t,n,r){super(e,t,n,r)}};gp.prototype.ValueTypeName=`color`;var _p=class extends fp{constructor(e,t,n,r){super(e,t,n,r)}};_p.prototype.ValueTypeName=`number`;var vp=class extends ip{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)lr.slerpFlat(i,0,a,c-o,a,c,s);return i}},yp=class extends fp{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new vp(this.times,this.values,this.getValueSize(),e)}};yp.prototype.ValueTypeName=`quaternion`,yp.prototype.InterpolantFactoryMethodSmooth=void 0;var bp=class extends fp{constructor(e,t,n){super(e,t,n)}};bp.prototype.ValueTypeName=`string`,bp.prototype.ValueBufferType=Array,bp.prototype.DefaultInterpolation=wt,bp.prototype.InterpolantFactoryMethodLinear=void 0,bp.prototype.InterpolantFactoryMethodSmooth=void 0;var xp=class extends fp{constructor(e,t,n,r){super(e,t,n,r)}};xp.prototype.ValueTypeName=`vector`;var Sp=class extends ra{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new q(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Cp=class extends Sp{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(ra.DEFAULT_UP),this.updateMatrix(),this.groundColor=new q(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},wp=new ri,Tp=new W,Ep=new W,em=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new U(512,512),this.mapType=M,this.map=null,this.mapPass=null,this.matrix=new ri,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new yc,this._frameExtents=new U(1,1),this._viewportCount=1,this._viewports=[new Tr(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Tp.setFromMatrixPosition(e.matrixWorld),t.position.copy(Tp),Ep.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Ep),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){wp.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(wp,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(wp)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},tm=new W,nm=new lr,rm=new W,im=class extends ra{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new ri,this.projectionMatrix=new ri,this.projectionMatrixInverse=new ri,this.coordinateSystem=fn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(tm,nm,rm),rm.x===1&&rm.y===1&&rm.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(tm,nm,rm.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(tm,nm,rm),rm.x===1&&rm.y===1&&rm.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(tm,nm,rm.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},am=new W,om=new U,sm=new U,cm=class extends im{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=er*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(En*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return er*2*Math.atan(Math.tan(En*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){am.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(am.x,am.y).multiplyScalar(-e/am.z),am.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(am.x,am.y).multiplyScalar(-e/am.z)}getViewSize(e,t){return this.getViewBounds(e,om,sm),t.subVectors(sm,om)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(En*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},lm=class extends im{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},um=class extends em{constructor(){super(new lm(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},dm=class extends Sp{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(ra.DEFAULT_UP),this.updateMatrix(),this.target=new ra,this.shadow=new um}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},fm=-90,pm=1,mm=class extends ra{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new cm(fm,pm,e,t);r.layers=this.layers,this.add(r);let i=new cm(fm,pm,e,t);i.layers=this.layers,this.add(i);let a=new cm(fm,pm,e,t);a.layers=this.layers,this.add(a);let o=new cm(fm,pm,e,t);o.layers=this.layers,this.add(o);let s=new cm(fm,pm,e,t);s.layers=this.layers,this.add(s);let c=new cm(fm,pm,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},hm=class extends cm{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},gm=RegExp(`[\\[\\]\\.:\\/]`,`g`),_m=`[^\\[\\]\\.:\\/]`,vm=`((?:WC+[\\/:])*)`.replace(`WC`,_m),ym=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,_m),bm=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,_m),xm=RegExp(`^`+vm+`([^\\[\\]:\\/]+)?`+ym+bm+`$`),Sm=[`material`,`materials`,`bones`,`map`],Cm=class{constructor(e,t,n){let r=n||wm.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},wm=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(gm,``)}static parseTrackName(e){let t=xm.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);Sm.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){B(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){V(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){V(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){V(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){V(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){V(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){V(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){V(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){V(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){V(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){V(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};wm.Composite=Cm,wm.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},wm.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},wm.prototype.GetterByBindingType=[wm.prototype._getValue_direct,wm.prototype._getValue_array,wm.prototype._getValue_arrayElement,wm.prototype._getValue_toArray],wm.prototype.SetterByBindingTypeAndVersioning=[[wm.prototype._setValue_direct,wm.prototype._setValue_direct_setNeedsUpdate,wm.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[wm.prototype._setValue_array,wm.prototype._setValue_array_setNeedsUpdate,wm.prototype._setValue_array_setMatrixWorldNeedsUpdate],[wm.prototype._setValue_arrayElement,wm.prototype._setValue_arrayElement_setNeedsUpdate,wm.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[wm.prototype._setValue_fromArray,wm.prototype._setValue_fromArray_setNeedsUpdate,wm.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Tm=new ri,Em=class{constructor(e,t,n=0,r=1/0){this.ray=new vs(e,t),this.near=n,this.far=r,this.camera=null,this.layers=new mi,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):V(`Raycaster: Unsupported camera type: `+t.type)}setFromXRController(e){return Tm.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Tm),this}intersectObject(e,t=!0,n=[]){return th(e,this,n,t),n.sort(eh),n}intersectObjects(e,t=!0,n=[]){for(let r=0,i=e.length;r<i;r++)th(e[r],this,n,t);return n.sort(eh),n}};function eh(e,t){return e.distance-t.distance}function th(e,t,n,r){let i=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(i=!1),i===!0&&r===!0){let r=e.children;for(let e=0,i=r.length;e<i;e++)th(r[e],t,n,!0)}}(class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}});function nh(e,t,n,r){let i=rh(r);switch(n){case le:return e*t;case me:case he:return e*t/i.components*i.byteLength;case ge:case _e:return e*t*2/i.components*i.byteLength;case ue:return e*t*3/i.components*i.byteLength;case de:case ve:return e*t*4/i.components*i.byteLength;case ye:case be:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case xe:case Se:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case we:case Ee:return Math.max(e,16)*Math.max(t,8)/4;case Ce:case Te:return Math.max(e,8)*Math.max(t,8)/2;case et:case tt:case rt:case it:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case nt:case at:case ot:case I:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case st:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case ct:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case lt:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case L:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ut:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case R:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case z:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case dt:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case ft:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case pt:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case mt:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case ht:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case gt:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case _t:case vt:case yt:return Math.ceil(e/4)*Math.ceil(t/4)*16;case bt:case xt:return Math.ceil(e/4)*Math.ceil(t/4)*8;case St:case Ct:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function rh(e){switch(e){case M:case N:return{byteLength:1,components:1};case ee:case P:case re:return{byteLength:2,components:1};case ie:case ae:return{byteLength:2,components:4};case te:case F:case ne:return{byteLength:4,components:1};case se:case ce:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?B(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);function ih(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function ah(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var X={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},Z={common:{diffuse:{value:new q(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new G},alphaMap:{value:null},alphaMapTransform:{value:new G},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new G}},envmap:{envMap:{value:null},envMapRotation:{value:new G},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new G}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new G}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new G},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new G},normalScale:{value:new U(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new G},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new G}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new G}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new G}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new q(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new q(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new G},alphaTest:{value:0},uvTransform:{value:new G}},sprite:{diffuse:{value:new q(0xffffff)},opacity:{value:1},center:{value:new U(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new G},alphaMap:{value:null},alphaMapTransform:{value:new G},alphaTest:{value:0}}},oh={basic:{uniforms:gf([Z.common,Z.specularmap,Z.envmap,Z.aomap,Z.lightmap,Z.fog]),vertexShader:X.meshbasic_vert,fragmentShader:X.meshbasic_frag},lambert:{uniforms:gf([Z.common,Z.specularmap,Z.envmap,Z.aomap,Z.lightmap,Z.emissivemap,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.fog,Z.lights,{emissive:{value:new q(0)},envMapIntensity:{value:1}}]),vertexShader:X.meshlambert_vert,fragmentShader:X.meshlambert_frag},phong:{uniforms:gf([Z.common,Z.specularmap,Z.envmap,Z.aomap,Z.lightmap,Z.emissivemap,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.fog,Z.lights,{emissive:{value:new q(0)},specular:{value:new q(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:X.meshphong_vert,fragmentShader:X.meshphong_frag},standard:{uniforms:gf([Z.common,Z.envmap,Z.aomap,Z.lightmap,Z.emissivemap,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.roughnessmap,Z.metalnessmap,Z.fog,Z.lights,{emissive:{value:new q(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:X.meshphysical_vert,fragmentShader:X.meshphysical_frag},toon:{uniforms:gf([Z.common,Z.aomap,Z.lightmap,Z.emissivemap,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.gradientmap,Z.fog,Z.lights,{emissive:{value:new q(0)}}]),vertexShader:X.meshtoon_vert,fragmentShader:X.meshtoon_frag},matcap:{uniforms:gf([Z.common,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.fog,{matcap:{value:null}}]),vertexShader:X.meshmatcap_vert,fragmentShader:X.meshmatcap_frag},points:{uniforms:gf([Z.points,Z.fog]),vertexShader:X.points_vert,fragmentShader:X.points_frag},dashed:{uniforms:gf([Z.common,Z.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:X.linedashed_vert,fragmentShader:X.linedashed_frag},depth:{uniforms:gf([Z.common,Z.displacementmap]),vertexShader:X.depth_vert,fragmentShader:X.depth_frag},normal:{uniforms:gf([Z.common,Z.bumpmap,Z.normalmap,Z.displacementmap,{opacity:{value:1}}]),vertexShader:X.meshnormal_vert,fragmentShader:X.meshnormal_frag},sprite:{uniforms:gf([Z.sprite,Z.fog]),vertexShader:X.sprite_vert,fragmentShader:X.sprite_frag},background:{uniforms:{uvTransform:{value:new G},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:X.background_vert,fragmentShader:X.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new G}},vertexShader:X.backgroundCube_vert,fragmentShader:X.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:X.cube_vert,fragmentShader:X.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:X.equirect_vert,fragmentShader:X.equirect_frag},distance:{uniforms:gf([Z.common,Z.displacementmap,{referencePosition:{value:new W},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:X.distance_vert,fragmentShader:X.distance_frag},shadow:{uniforms:gf([Z.lights,Z.fog,{color:{value:new q(0)},opacity:{value:1}}]),vertexShader:X.shadow_vert,fragmentShader:X.shadow_frag}};oh.physical={uniforms:gf([oh.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new G},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new G},clearcoatNormalScale:{value:new U(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new G},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new G},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new G},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new G},sheen:{value:0},sheenColor:{value:new q(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new G},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new G},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new G},transmissionSamplerSize:{value:new U},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new G},attenuationDistance:{value:0},attenuationColor:{value:new q(0)},specularColor:{value:new q(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new G},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new G},anisotropyVector:{value:new U},anisotropyMap:{value:null},anisotropyMapTransform:{value:new G}}]),vertexShader:X.meshphysical_vert,fragmentShader:X.meshphysical_frag};var sh={r:0,b:0,g:0},ch=new ri,lh=new G;lh.set(-1,0,0,0,1,0,0,0,1);function uh(e,t,n,r,i,a){let o=new q(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t,r){t.getRGB(sh,yf(e)),n.buffers.color.setClear(sh.r,sh.g,sh.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,m(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,m(o,s)},render:function(t){let r=!1,i=p(t);i===null?m(o,s):i&&i.isColor&&(m(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new Y(new _l(1,1,1),new Cf({name:`BackgroundCubeMaterial`,uniforms:hf(oh.backgroundCube.uniforms),vertexShader:oh.backgroundCube.vertexShader,fragmentShader:oh.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(ch.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(lh),l.material.toneMapped=K.getTransfer(i.colorSpace)!==ln,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Y(new cf(2,2),new Cf({name:`BackgroundMaterial`,uniforms:hf(oh.background.uniforms),vertexShader:oh.background.vertexShader,fragmentShader:oh.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=K.getTransfer(i.colorSpace)!==ln,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}}}function dh(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function fh(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function ph(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(B(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&B(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&B(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function mh(e){let t=this,n=null,r=0,i=!1,a=!1,o=new ds,s=new G,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var hh=class extends ei{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new fl(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new _l(5,5,5),i=new Cf({name:`CubemapFromEquirect`,uniforms:hf(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Y(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=O),new mm(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},gh=256,_h=3,vh=20,yh=256,bh=16,xh=3,Sh=new W,Ch=new q,wh=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new mm(1,10,null),this._boxMesh=new Y(new _l(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Sh}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(Ch));let h=new mm(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=ig(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=rg(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(gh,ir(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?gh:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Th(e,!1,!1),n=Math.log2(e)-_h;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Th(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=ig()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=rg()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=eg(),this._integrationMaterial=tg());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/bh);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-xh)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(yh*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=ng());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function Th(e,t,n){return new hh(e,{minFilter:A,generateMipmaps:t,type:re,colorSpace:sn,depthBuffer:n})}function Eh(e,t,n){return new Cf({name:e,uniforms:t,vertexShader:X.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function eg(){return Eh(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${yh}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function tg(){return Eh(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:bh}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function ng(){return Eh(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${vh}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function rg(){return Eh(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function ig(){return Eh(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function ag(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new hh(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new wh(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new wh(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function og(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&bn(`WebGLRenderer: `+e+` extension not supported.`),t}}}function sg(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?So:xo)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function cg(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function lg(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:V(`WebGLInfo: Unknown draw mode:`,r)}}}}function ug(e,t,n){let r=new WeakMap,i=new Tr;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new ti(h,p,m,u);g.type=ne,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new U(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function dg(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var fg={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function pg(e,t,n,r,i,a){let o=new ei(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new ss;u.setAttribute(`position`,new J([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new J([0,2,0,0,2,0],2));let d=new wf({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new Y(u,d),p=new lm(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new ei(t,n,{type:re,depthBuffer:!1,stencilBuffer:!1}),c=new ei(t,n,{type:re,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new ml(t,n),a===!0&&(l.format=pe,l.type=oe)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},K.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=fg[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var mg=new wr,hg=new ml(1,1),gg=new hl(1),_g=new ti,vg=new ni,yg=new fl,bg=[],xg=[],Sg=new Float32Array(16),Cg=new Float32Array(9),wg=new Float32Array(4);function Tg(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=bg[i];if(a===void 0&&(a=new Float32Array(i),bg[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function Eg(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function e_(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function t_(e,t){let n=xg[t];n===void 0&&(n=new Int32Array(t),xg[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function n_(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function r_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Eg(n,t))return;e.uniform2fv(this.addr,t),e_(n,t)}}function i_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Eg(n,t))return;e.uniform3fv(this.addr,t),e_(n,t)}}function a_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Eg(n,t))return;e.uniform4fv(this.addr,t),e_(n,t)}}function o_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Eg(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),e_(n,t)}else{if(Eg(n,r))return;wg.set(r),e.uniformMatrix2fv(this.addr,!1,wg),e_(n,r)}}function s_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Eg(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),e_(n,t)}else{if(Eg(n,r))return;Cg.set(r),e.uniformMatrix3fv(this.addr,!1,Cg),e_(n,r)}}function c_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Eg(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),e_(n,t)}else{if(Eg(n,r))return;Sg.set(r),e.uniformMatrix4fv(this.addr,!1,Sg),e_(n,r)}}function l_(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function u_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Eg(n,t))return;e.uniform2iv(this.addr,t),e_(n,t)}}function d_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Eg(n,t))return;e.uniform3iv(this.addr,t),e_(n,t)}}function f_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Eg(n,t))return;e.uniform4iv(this.addr,t),e_(n,t)}}function p_(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function m_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Eg(n,t))return;e.uniform2uiv(this.addr,t),e_(n,t)}}function h_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Eg(n,t))return;e.uniform3uiv(this.addr,t),e_(n,t)}}function g_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Eg(n,t))return;e.uniform4uiv(this.addr,t),e_(n,t)}}function __(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function v_(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?__(hg):mg,n.setTexture2D(t||a,i)}function y_(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||vg,i)}function b_(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?__(gg):yg,n.setTextureCube(t||a,i)}function x_(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||_g,i)}function S_(e){switch(e){case 5126:return n_;case 35664:return r_;case 35665:return i_;case 35666:return a_;case 35674:return o_;case 35675:return s_;case 35676:return c_;case 5124:case 35670:return l_;case 35667:case 35671:return u_;case 35668:case 35672:return d_;case 35669:case 35673:return f_;case 5125:return p_;case 36294:return m_;case 36295:return h_;case 36296:return g_;case 35678:case 36198:case 36298:case 36306:case 35682:return v_;case 35679:case 36299:case 36307:return y_;case 35680:case 36300:case 36308:case 36293:return b_;case 36289:case 36303:case 36311:case 36292:return x_}}function C_(e,t){e.uniform1fv(this.addr,t)}function w_(e,t){let n=Tg(t,this.size,2);e.uniform2fv(this.addr,n)}function T_(e,t){let n=Tg(t,this.size,3);e.uniform3fv(this.addr,n)}function E_(e,t){let n=Tg(t,this.size,4);e.uniform4fv(this.addr,n)}function e1(e,t){let n=Tg(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function t1(e,t){let n=Tg(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function n1(e,t){let n=Tg(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function r1(e,t){e.uniform1iv(this.addr,t)}function i1(e,t){e.uniform2iv(this.addr,t)}function a1(e,t){e.uniform3iv(this.addr,t)}function o1(e,t){e.uniform4iv(this.addr,t)}function s1(e,t){e.uniform1uiv(this.addr,t)}function c1(e,t){e.uniform2uiv(this.addr,t)}function l1(e,t){e.uniform3uiv(this.addr,t)}function u1(e,t){e.uniform4uiv(this.addr,t)}function d1(e,t,n){let r=this.cache,i=t.length,a=t_(n,i),o;Eg(r,a)||(e.uniform1iv(this.addr,a),e_(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?__(hg):mg;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function f1(e,t,n){let r=this.cache,i=t.length,a=t_(n,i);Eg(r,a)||(e.uniform1iv(this.addr,a),e_(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||vg,a[e])}function p1(e,t,n){let r=this.cache,i=t.length,a=t_(n,i),o;Eg(r,a)||(e.uniform1iv(this.addr,a),e_(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?__(gg):yg;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function m1(e,t,n){let r=this.cache,i=t.length,a=t_(n,i);Eg(r,a)||(e.uniform1iv(this.addr,a),e_(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||_g,a[e])}function h1(e){switch(e){case 5126:return C_;case 35664:return w_;case 35665:return T_;case 35666:return E_;case 35674:return e1;case 35675:return t1;case 35676:return n1;case 5124:case 35670:return r1;case 35667:case 35671:return i1;case 35668:case 35672:return a1;case 35669:case 35673:return o1;case 5125:return s1;case 36294:return c1;case 36295:return l1;case 36296:return u1;case 35678:case 36198:case 36298:case 36306:case 35682:return d1;case 35679:case 36299:case 36307:return f1;case 35680:case 36300:case 36308:case 36293:return p1;case 36289:case 36303:case 36311:case 36292:return m1}}var g1=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=S_(t.type)}},_1=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=h1(t.type)}},v1=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},y1=/(\w+)(\])?(\[|\.)?/g;function b1(e,t){e.seq.push(t),e.map[t.id]=t}function x1(e,t,n){let r=e.name,i=r.length;for(y1.lastIndex=0;;){let a=y1.exec(r),o=y1.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){b1(n,l===void 0?new g1(s,e,t):new _1(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new v1(s),b1(n,e)),n=e}}}var S1=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);x1(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function C1(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var w1=37297,T1=0;function E1(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var e0=new G;function t0(e){K._getMatrix(e0,K.workingColorSpace,e);let t=`mat3( ${e0.elements.map(e=>e.toFixed(4))} )`;switch(K.getTransfer(e)){case cn:return[t,`LinearTransferOETF`];case ln:return[t,`sRGBTransferOETF`];default:return B(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function n0(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+E1(e.getShaderSource(t),r)}return i}var r0={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},i0=new W;function a0(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function o0(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function s0(e){return e!==``}function c0(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function l0(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var u0=/^[ \t]*#include +<([\w\d./]+)>/gm;function d0(e){return e.replace(u0,f0)}function f0(e,t){let n=X[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return d0(n)}var p0=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function m0(e){return e.replace(p0,h0)}function h0(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function g0(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var _0={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},v0={302:`ENVMAP_MODE_REFRACTION`},y0={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function b0(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return _0[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:v0[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:y0[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(s0).join(`
`),p=a0(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(s0).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(s0).join(`
`)).length>0&&(g+=`
`)):(h=[g0(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(s0).join(`
`),g=[g0(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:X.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=r0[t];return n===void 0?(B(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,X.colorspace_pars_fragment,function(e,t){let n=t0(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(K.getLuminanceCoefficients(i0),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${i0.x.toFixed(4)}, ${i0.y.toFixed(4)}, ${i0.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(s0).join(`
`)),o=d0(o),o=c0(o,n),o=l0(o,n),s=d0(s),s=c0(s,n),s=l0(s,n),o=m0(o),s=m0(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=C1(i,i.VERTEX_SHADER,v),x=C1(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=n0(i,b,`vertex`),n=n0(i,x,`fragment`);V(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):B(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new S1(i,m),w=o0(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,w1)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=T1++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var x0=0,S0=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new C0(e),t.set(e,n)),n}},C0=class{constructor(e){this.id=x0++,this.code=e,this.usedTimes=0}};function w0(e,t,n,r,i,a){let o=new mi,s=new S0,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&B(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=oh[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),M=e.state.buffers.depth.getReversed(),N=m.isInstancedMesh===!0,P=m.isBatchedMesh===!0,ee=!!i.map,F=!!i.matcap,te=!!x,ne=te&&x.isPMREMTexture===!0,re=!!i.aoMap,ie=!!i.lightMap,ae=!!i.bumpMap&&i.wireframe===!1,oe=!!i.normalMap,se=!!i.displacementMap,ce=!!i.emissiveMap,le=!!i.metalnessMap,ue=!!i.roughnessMap,de=i.anisotropy>0,fe=i.clearcoat>0,pe=i.diffuseRoughness>0,me=i.dispersion>0,he=i.retroreflectivity>0,ge=i.iridescence>0,_e=i.sheen>0,ve=i.transmission>0,ye=de&&!!i.anisotropyMap,be=fe&&!!i.clearcoatMap,xe=fe&&!!i.clearcoatNormalMap,Se=fe&&!!i.clearcoatRoughnessMap,Ce=pe&&!!i.diffuseRoughnessMap,we=ge&&!!i.iridescenceMap,Te=ge&&!!i.iridescenceThicknessMap,Ee=_e&&!!i.sheenColorMap,et=_e&&!!i.sheenRoughnessMap,tt=!!i.specularMap,nt=!!i.specularColorMap,rt=!!i.specularIntensityMap,it=ve&&!!i.transmissionMap,at=ve&&!!i.thicknessMap,ot=!!i.gradientMap,I=!!i.alphaMap,st=i.alphaTest>0,ct=!!i.alphaHash,lt=!!i.extensions,L=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(L=e.toneMapping);let ut=ne?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,R={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:P,batchingColor:P&&m._colorsTexture!==null,instancing:N,instancingColor:N&&m.instanceColor!==null,instancingMorph:N&&m.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:K.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ee,matcap:F,envMap:te,envMapMode:te&&x.mapping,envMapPMREM:ne,envMapMaxLod:ne?ut.length-1:null,envMapSize:ne?ut[0].width:null,aoMap:re,lightMap:ie,bumpMap:ae,normalMap:oe,displacementMap:se,emissiveMap:ce,normalMapObjectSpace:oe&&i.normalMapType===1,normalMapTangentSpace:oe&&i.normalMapType===0,packedNormalMap:oe&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:le,roughnessMap:ue,anisotropy:de,anisotropyMap:ye,clearcoat:fe,clearcoatMap:be,clearcoatNormalMap:xe,clearcoatRoughnessMap:Se,diffuseRoughness:pe,diffuseRoughnessMap:Ce,dispersion:me,retroreflection:he,iridescence:ge,iridescenceMap:we,iridescenceThicknessMap:Te,sheen:_e,sheenColorMap:Ee,sheenRoughnessMap:et,specularMap:tt,specularColorMap:nt,specularIntensityMap:rt,transmission:ve,transmissionMap:it,thicknessMap:at,gradientMap:ot,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:I,alphaTest:st,alphaHash:ct,combine:i.combine,mapUv:ee&&p(i.map.channel),aoMapUv:re&&p(i.aoMap.channel),lightMapUv:ie&&p(i.lightMap.channel),bumpMapUv:ae&&p(i.bumpMap.channel),normalMapUv:oe&&p(i.normalMap.channel),displacementMapUv:se&&p(i.displacementMap.channel),emissiveMapUv:ce&&p(i.emissiveMap.channel),metalnessMapUv:le&&p(i.metalnessMap.channel),roughnessMapUv:ue&&p(i.roughnessMap.channel),anisotropyMapUv:ye&&p(i.anisotropyMap.channel),clearcoatMapUv:be&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:xe&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Se&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Ce&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:we&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Te&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Ee&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:et&&p(i.sheenRoughnessMap.channel),specularMapUv:tt&&p(i.specularMap.channel),specularColorMapUv:nt&&p(i.specularColorMap.channel),specularIntensityMapUv:rt&&p(i.specularIntensityMap.channel),transmissionMapUv:it&&p(i.transmissionMap.channel),thicknessMapUv:at&&p(i.thicknessMap.channel),alphaMapUv:I&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(oe||de),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(ee||I),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&oe===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:M,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:L,decodeVideoTexture:ee&&i.map.isVideoTexture===!0&&K.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:ce&&i.emissiveMap.isVideoTexture===!0&&K.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:lt&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(lt&&i.extensions.multiDraw===!0||P)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return R.vertexUv1s=c.has(1),R.vertexUv2s=c.has(2),R.vertexUv3s=c.has(3),c.clear(),R},getProgramCacheKey:function(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(m(n,t),h(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=oh[t];n=bf.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new b0(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function T0(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function E0(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function ev(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function tv(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||E0),r.length>1&&r.sort(t||ev),i.length>1&&i.sort(t||ev)}}}function nv(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new tv,e.set(t,[i])):n>=r.length?(i=new tv,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function rv(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new W,color:new q};break;case`SpotLight`:n={position:new W,direction:new W,color:new q,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new W,color:new q,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new W,skyColor:new q,groundColor:new q};break;case`RectAreaLight`:n={color:new q,position:new W,halfWidth:new W,halfHeight:new W}}return e[t.id]=n,n}}}function iv(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new U};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new U,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var av=0;function ov(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function sv(e){let t=new rv,n=iv(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new W);let i=new W,a=new ri,o=new ri;return{setup:function(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(ov);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Z.LTC_FLOAT_1,r.rectAreaLTC2=Z.LTC_FLOAT_2):(r.rectAreaLTC1=Z.LTC_HALF_1,r.rectAreaLTC2=Z.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=av++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function cv(e){let t=new sv(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function lv(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new cv(e),t.set(n,[a])):r>=i.length?(a=new cv(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var uv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,dv=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,fv=[new W(1,0,0),new W(-1,0,0),new W(0,1,0),new W(0,-1,0),new W(0,0,1),new W(0,0,-1)],pv=[new W(0,-1,0),new W(0,-1,0),new W(0,0,1),new W(0,0,-1),new W(0,-1,0),new W(0,-1,0)],mv=new ri,hv=new W,gv=new W;function _v(e,t,n){let r=new yc,i=new U,a=new U,o=new Tr,s=new ep,c=new tp,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new Cf({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new U},radius:{value:4}},vertexShader:uv,fragmentShader:dv}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new ss;m.setAttribute(`position`,new bo(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new Y(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(B(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){B(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){B(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new ei(i.x,i.y,{format:ge,type:re,minFilter:O,magFilter:O,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new ml(i.x,i.y,ne),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=fe,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=T,d.map.depthTexture.magFilter=T}else l.isPointLight?(d.map=new hh(i.x),d.map.depthTexture=new hl(i.x,te)):(d.map=new ei(i.x,i.y),d.map.depthTexture=new ml(i.x,i.y,te)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=fe,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=O,d.map.depthTexture.magFilter=O):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=T,d.map.depthTexture.magFilter=T);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),hv.setFromMatrixPosition(l.matrixWorld),e.position.copy(hv),gv.copy(e.position),gv.add(fv[t]),e.up.copy(pv[t]),e.lookAt(gv),e.updateMatrixWorld(),n.makeTranslation(-hv.x,-hv.y,-hv.z),mv.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(mv,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new ei(i.x,i.y,{format:ge,type:re}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function vv(e,t){let n=new function(){let t=!1,n=new Tr,r=null,i=new Tr(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ae(e.DEPTH_TEST):oe(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=Sn[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ae(e.STENCIL_TEST):oe(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new q(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,j=0,M=e.getParameter(e.VERSION);M.indexOf(`WebGL`)===-1?M.indexOf(`OpenGL ES`)!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(M)[1]),A=j>=2):(j=parseFloat(/^WebGL (\d)/.exec(M)[1]),A=j>=1);let N=null,P={},ee=e.getParameter(e.SCISSOR_BOX),F=e.getParameter(e.VIEWPORT),te=new Tr().fromArray(ee),ne=new Tr().fromArray(F);function re(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ie={};ie[e.TEXTURE_2D]=re(e.TEXTURE_2D,e.TEXTURE_2D,1),ie[e.TEXTURE_CUBE_MAP]=re(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ie[e.TEXTURE_2D_ARRAY]=re(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ie[e.TEXTURE_3D]=re(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),ae(e.DEPTH_TEST),r.setFunc(3),ue(!1),de(1),ae(e.CULL_FACE),le(0);function ae(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function oe(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let se={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};se[103]=e.MIN,se[104]=e.MAX;let ce={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function le(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(oe(e.BLEND),p=!1);else if(p===!1&&(ae(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:V(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:V(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:V(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:V(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(se[n],se[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(ce[r],ce[i],ce[o],ce[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function ue(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function de(t){t===0?oe(e.CULL_FACE):(ae(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function fe(t,n,i){t?(ae(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):oe(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:ae,disable:oe,bindFramebuffer:function(t,n){return l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,t===e.DRAW_FRAMEBUFFER&&(l[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(l[e.DRAW_FRAMEBUFFER]=n),!0)},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:le,setMaterial:function(t,a){t.side===2?oe(e.CULL_FACE):ae(e.CULL_FACE);let o=t.side===1;a&&(o=!o),ue(o),t.blending===1&&t.transparent===!1?le(0):le(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),fe(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ae(e.SAMPLE_ALPHA_TO_COVERAGE):oe(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:ue,setCullFace:de,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:fe,setScissorTest:function(t){t?ae(e.SCISSOR_TEST):oe(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),N!==t&&(e.activeTexture(t),N=t)},bindTexture:function(t,n,r){r===void 0&&(r=N===null?e.TEXTURE0+k-1:N);let i=P[r];i===void 0&&(i={type:void 0,texture:void 0},P[r]=i),(i.type!==t||i.texture!==n)&&(N!==r&&(e.activeTexture(r),N=r),e.bindTexture(t,n||ie[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=P[N];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){V(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){V(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){V(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){V(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){V(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){V(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){V(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){V(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){V(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){V(`WebGLState:`,e)}},scissor:function(t){te.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),te.copy(t))},viewport:function(t){ne.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ne.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},N=null,P={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new q(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,te.set(0,0,e.canvas.width,e.canvas.height),ne.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function yv(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new U,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):hn(`canvas`)}function v(e,t,n){let r=1,i=nt(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),B(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&B(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function j(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];B(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||B(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?cn:K.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function M(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,B(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function N(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function P(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function ee(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function F(e){ne(e.target)}function te(e){re(e.target)}function ne(e){e.removeEventListener(`dispose`,F),ee(e),ie(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function re(e){e.removeEventListener(`dispose`,te),ee(e),oe(e)}function ie(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&ae(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function ae(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function oe(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&ne(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let se=0;function ce(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function le(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)B(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)B(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ye(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function ue(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?be(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let de={[S]:e.REPEAT,[C]:e.CLAMP_TO_EDGE,[w]:e.MIRRORED_REPEAT},fe={[T]:e.NEAREST,[E]:e.NEAREST_MIPMAP_NEAREST,[D]:e.NEAREST_MIPMAP_LINEAR,[O]:e.LINEAR,[k]:e.LINEAR_MIPMAP_NEAREST,[A]:e.LINEAR_MIPMAP_LINEAR},me={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function he(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&B(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,de[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,de[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,de[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,fe[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,fe[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,me[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function ge(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,F),P(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=ce(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&ae(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function _e(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ve(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=_e(n.start,r.width,4),c=_e(t.start,r.width,4);n.start<=i+1&&a===c&&_e(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function ye(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=ge(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=K.getPrimaries(K.workingColorSpace),r=o.colorSpace===``?null:K.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=v(o.image,!1,i.maxTextureSize);t=tt(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=j(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);he(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,x=f.__version===void 0||l===!0,S=u.dataReady,C=N(o,t);if(o.isDepthTexture)m=M(o.format===pe,o.type),x&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&x&&n.texStorage2D(e.TEXTURE_2D,C,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?S&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(x&&n.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height),S&&ve(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,C,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(S){if(o.layerUpdates.size>0){let t=nh(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else B(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?S&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&x&&n.texStorage2D(e.TEXTURE_2D,C,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?S&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?B(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?S&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,C,m,t.width,t.height,t.depth),S){if(o.layerUpdates.size>0){let i=nh(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(x&&n.texStorage3D(e.TEXTURE_3D,C,m,t.width,t.height,t.depth),S&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(x){if(_)n.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<C;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&x){let t=nt(g[0]);n.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?S&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(x){let r=nt(t);n.texStorage2D(e.TEXTURE_2D,C,m,r.width,r.height)}S&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function be(t,o,s){if(o.image.length!==6)return;let c=ge(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=K.getPrimaries(K.workingColorSpace),r=o.colorSpace===``?null:K.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=tt(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=j(o.internalFormat,g,_,o.normalized,o.colorSpace),S=o.isVideoTexture!==!0,C=u.__version===void 0||c===!0,w=l.dataReady,T=N(o,h),E;if(he(e.TEXTURE_CUBE_MAP,o),o.isDepthTexture){if(x=M(o.format===pe,o.type),C){if(S)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){S&&C&&n.texStorage2D(e.TEXTURE_CUBE_MAP,T,x,h.width,h.height);for(let t=0;t<6;t++){E=m[t].mipmaps;for(let r=0;r<E.length;r++){let i=E[r];o.format===1023?S?w&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?B(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):S?w&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(E=o.mipmaps,S&&C){E.length>0&&T++;let t=nt(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,T,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){S?w&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<E.length;r++){let i=E[r].image[t].image;S?w&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{S?w&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<E.length;r++){let i=E[r];S?w&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function xe(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=j(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),et(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,Ee(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function Se(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=M(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;et(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Ee(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Ee(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=j(o.internalFormat,c,l,o.normalized,o.colorSpace);et(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Ee(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Ee(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Ce(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?ue(i.depthTexture,0):le(i.depthTexture,0);let u=c.__webglTexture,d=Ee(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)et(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)et(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function we(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)Ce(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Ce(i.__webglFramebuffer[0],t,0):Ce(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),Se(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),Se(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let Te=[];function Ee(e){return Math.min(i.maxSamples,e.samples)}function et(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function tt(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(K.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&B(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):V(`WebGLTextures: Unsupported texture color space:`,n)),t}function nt(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=se;return e>=i.maxTextures&&B(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),se+=1,e},this.resetTextureUnits=function(){se=0},this.getTextureUnits=function(){return se},this.setTextureUnits=function(e){se=e},this.setTexture2D=le,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ye(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ye(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=ue,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&xe(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&we(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,te),P(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&et(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=j(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=Ee(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),Se(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),he(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)xe(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else xe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),he(c,a),xe(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),he(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)xe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else xe(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&we(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(et(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(Te.length=0,Te.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&Te.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Te))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=we,this.setupFrameBufferTexture=xe,this.useMultisampledRTT=et,this.dispose=function(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?re(t):ne(t))}m.clear(),d.clear()}}function bv(e,t){return{convert:function(n,r=``){let i,a=K.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var xv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Sv=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Cv=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new gl(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Cf({vertexShader:xv,fragmentShader:Sv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Y(new cf(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},wv=class extends Cn{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new Cv,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new U,C=null,w=null,T=new cm;T.viewport=new Tr;let E=new cm;E.viewport=new Tr;let D=[T,E],O=new hm,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new oa,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new oa,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new oa,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function N(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,N),r.removeEventListener(`inputsourceschange`,P);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,re.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&B(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&B(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,N),r.addEventListener(`inputsourceschange`,P),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?pe:fe,a=_.stencil?oe:te);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new ei(d.textureWidth,d.textureHeight,{format:de,type:M,depthTexture:new ml(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new ei(f.framebufferWidth,f.framebufferHeight,{format:de,type:M,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),re.setContext(r),re.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function P(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function ee(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;ee(O,i);for(let e=0;e<a.length;e++)ee(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),F(e,O,i)};function F(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=er*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let ne=null,re=new ih;re.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new cm,o.layers.enable(n),o.viewport=new Tr,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new gl,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}ne&&ne(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}),this.setAnimationLoop=function(e){ne=e},this.dispose=function(){}}},Tv=new ri,Ev=new G;Ev.set(-1,0,0,0,1,0,0,0,1);function ey(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Tv.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Ev),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,yf(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function ty(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?B(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):B(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var ny=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),ry=null;function iy(){return ry===null&&(ry=new oc(ny,16,16,ge,re),ry.name=`DFG_LUT`,ry.minFilter=O,ry.magFilter=O,ry.wrapS=C,ry.wrapT=C,ry.generateMipmaps=!1,ry.needsUpdate=!0),ry}var ay=class{constructor(e={}){let{canvas:t=gn(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=M}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([ve,_e,he]),g=new Set([M,te,ee,oe,ie,ae]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,j=null;this._outputColorSpace=on;let N=0,P=0,F=null,ne=-1,se=null,ce=new Tr,le=new Tr,ue=null,de=new q(0),fe=0,pe=t.width,me=t.height,ge=1,ye=null,be=null,xe=new Tr(0,0,pe,me),Se=new Tr(0,0,pe,me),Ce=!1,we=new yc,Te=new xc,Ee=!1,et=!1,tt=new ri,nt=new W,rt=new Tr,it={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},at=!1;function ot(){return F===null?ge:1}let I=n;function st(e,n){return t.getContext(e,n)}let ct,lt,L,ut,R,z,dt,ft,pt,mt,ht,gt,_t,vt,yt,bt,xt,St,Ct,wt,Tt,Et,en;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,rn,!1),t.addEventListener(`webglcontextrestored`,an,!1),t.addEventListener(`webglcontextcreationerror`,sn,!1),I===null){let t=`webgl2`;if((I=st(t,e))===null)throw st(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}tn()}catch(e){throw t.removeEventListener(`webglcontextlost`,rn,!1),t.removeEventListener(`webglcontextrestored`,an,!1),t.removeEventListener(`webglcontextcreationerror`,sn,!1),V(`WebGLRenderer: `+e.message),e}function tn(){ct=new og(I),ct.init(),Tt=new bv(I,ct),lt=new ph(I,ct,e,Tt),L=new vv(I,ct),lt.reversedDepthBuffer&&d&&L.buffers.depth.setReversed(!0),O=I.createFramebuffer(),k=I.createFramebuffer(),j=I.createFramebuffer(),ut=new lg(I),R=new T0,z=new yv(I,ct,L,R,lt,Tt,ut),dt=new ag(T),ft=new ah(I),Et=new dh(I,ft),pt=new sg(I,ft,ut,Et),mt=new dg(I,pt,ft,Et,ut),St=new ug(I,lt,z),yt=new mh(R),ht=new w0(T,dt,ct,lt,Et,yt),gt=new ey(T,R),_t=new nv,vt=new lv(ct),xt=new uh(T,dt,L,mt,p,s),bt=new _v(T,mt,lt),en=new ty(I,ut,lt,L),Ct=new fh(I,ct,ut),wt=new cg(I,ct,ut),ut.programs=ht.programs,T.capabilities=lt,T.extensions=ct,T.properties=R,T.renderLists=_t,T.shadowMap=bt,T.state=L,T.info=ut}m!==1009&&(w=new pg(m,t.width,t.height,o,r,i));let nn=new wv(T,I);this.xr=nn,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){let e=ct.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=ct.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ge},this.setPixelRatio=function(e){e!==void 0&&(ge=e,this.setSize(pe,me,!1))},this.getSize=function(e){return e.set(pe,me)},this.setSize=function(e,n,r=!0){nn.isPresenting?B(`WebGLRenderer: Can't change size while VR device is presenting.`):(pe=e,me=n,t.width=Math.floor(e*ge),t.height=Math.floor(n*ge),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(pe*ge,me*ge).floor()},this.setDrawingBufferSize=function(e,n,r){pe=e,me=n,ge=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)V(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){B(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ce)},this.getViewport=function(e){return e.copy(xe)},this.setViewport=function(e,t,n,r){e.isVector4?xe.set(e.x,e.y,e.z,e.w):xe.set(e,t,n,r),L.viewport(ce.copy(xe).multiplyScalar(ot()).round())},this.getScissor=function(e){return e.copy(Se)},this.setScissor=function(e,t,n,r){e.isVector4?Se.set(e.x,e.y,e.z,e.w):Se.set(e,t,n,r),L.scissor(le.copy(Se).multiplyScalar(ot()).round())},this.getScissorTest=function(){return Ce},this.setScissorTest=function(e){L.setScissorTest(Ce=e)},this.setOpaqueSort=function(e){ye=e},this.setTransparentSort=function(e){be=e},this.getClearColor=function(e){return e.copy(xt.getClearColor())},this.setClearColor=function(){xt.setClearColor(...arguments)},this.getClearAlpha=function(){return xt.getClearAlpha()},this.setClearAlpha=function(){xt.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(F!==null){let t=F.texture.format;e=h.has(t)}if(e){let e=F.texture.type,t=g.has(e),n=xt.getClearColor(),r=xt.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,I.clearBufferuiv(I.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,I.clearBufferiv(I.COLOR,0,v))}else r|=I.COLOR_BUFFER_BIT}t&&(r|=I.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&I.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,rn,!1),t.removeEventListener(`webglcontextrestored`,an,!1),t.removeEventListener(`webglcontextcreationerror`,sn,!1),xt.dispose(),_t.dispose(),vt.dispose(),z.dispose(),R.dispose(),dt.dispose(),mt.dispose(),pt.dispose(),Et.dispose(),en.dispose(),ht.dispose(),nn.dispose(),nn.removeEventListener(`sessionstart`,dn),nn.removeEventListener(`sessionend`,pn),mn.stop()};function rn(e){e.preventDefault(),vn(`WebGLRenderer: Context Lost.`),E=!0}function an(){vn(`WebGLRenderer: Context Restored.`),E=!1;let e=ut.autoReset,t=bt.enabled,n=bt.autoUpdate,r=bt.needsUpdate,i=bt.type;tn(),ut.autoReset=e,bt.enabled=t,bt.autoUpdate=n,bt.needsUpdate=r,bt.type=i}function sn(e){V(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function cn(e){let t=e.target;t.removeEventListener(`dispose`,cn),function(e){(function(e){let t=R.get(e).programs;t!==void 0&&(t.forEach(function(e){ht.releaseProgram(e)}),e.isShaderMaterial&&ht.releaseShaderCache(e))})(e),R.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=it);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=tr(e,t,n,r,i);L.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=pt.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Et.setup(i,r,s,n,c);let h,g=Ct;if(c!==null&&(h=ft.get(c),(g=wt).setIndex(h)),i.isMesh)r.wireframe===!0?(L.setLineWidth(r.wireframeLinewidth*ot()),g.setMode(I.LINES)):g.setMode(I.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),L.setLineWidth(e*ot()),i.isLineSegments?g.setMode(I.LINES):i.isLineLoop?g.setMode(I.LINE_LOOP):g.setMode(I.LINE_STRIP)}else i.isPoints?g.setMode(I.POINTS):i.isSprite&&g.setMode(I.TRIANGLES);if(i.isBatchedMesh){if(ct.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?ft.get(c).bytesPerElement:1,o=R.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(I,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function ln(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),Ee===!0&&yt.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,wn(e,t,r),e.side=0,e.needsUpdate=!0,wn(e,t,r),e.side=2):wn(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=vt.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),et=this.localClippingEnabled,(Ee=yt.init(this.clippingPlanes,et))===!0&&yt.setGlobalState(this.clippingPlanes,t),D!==null&&bt.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];ln(o,n,t,e),r.add(o)}else ln(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=R.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}ct.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let un=null;function dn(){mn.stop()}function pn(){mn.start()}let mn=new ih;mn.setAnimationLoop(function(e){un&&un(e)}),typeof self<`u`&&mn.setContext(self),this.setAnimationLoop=function(e){un=e,nn.setAnimationLoop(e),e===null?mn.stop():mn.start()},nn.addEventListener(`sessionstart`,dn),nn.addEventListener(`sessionend`,pn),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){V(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=nn.enabled===!0&&nn.isPresenting===!0,r=w!==null&&(F===null||n)&&w.begin(T,F);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),nn.enabled===!0&&nn.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(nn.cameraAutoUpdate===!0&&nn.updateCamera(t),t=nn.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,F),x=vt.get(e,C.length),x.init(t),x.state.textureUnits=z.getTextureUnits(),C.push(x),tt.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?Te.setFromArrayCamera(t):we.setFromProjectionMatrix(tt,fn,t.reversedDepth),et=this.localClippingEnabled,Ee=yt.init(this.clippingPlanes,et),b=_t.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,nn.enabled===!0&&nn.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&hn(e,t,-1/0,T.sortObjects)}hn(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(ye,be),(at=nn.enabled===!1||nn.isPresenting===!1||nn.hasDepthSensing()===!1)&&xt.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),Ee===!0&&yt.beginShadows();let i=x.state.shadowsArray;if(bt.render(i,e,t),Ee===!0&&yt.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)yn(n,r,e,i[t]);at&&xt.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];_n(b,e,n,n.viewport)}}else r.length>0&&yn(n,r,e,t),at&&xt.render(e),_n(b,e,t)}F!==null&&P===0&&(z.updateMultisampleRenderTarget(F),z.updateRenderTargetMipmap(F)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),Et.resetDefaultState(),ne=-1,se=null,C.pop(),C.length>0?(x=C[C.length-1],z.setTextureUnits(x.state.textureUnits),Ee===!0&&yt.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function hn(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?Te:we;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&rt.setFromMatrixPosition(e.matrixWorld).applyMatrix4(tt);let i=mt.update(e),a=e.material;a.visible&&b.push(e,i,a,n,rt.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?Te:we;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=mt.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),rt.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),rt.copy(e.boundingSphere.center)),rt.applyMatrix4(e.matrixWorld).applyMatrix4(tt)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,rt.z,s,t)}}else a.visible&&b.push(e,i,a,n,rt.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)hn(i[e],t,n,r)}function _n(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),Ee===!0&&yt.setGlobalState(T.clippingPlanes,n),r&&L.viewport(ce.copy(r)),i.length>0&&bn(i,t,n),a.length>0&&bn(a,t,n),o.length>0&&bn(o,t,n),L.buffers.depth.setTest(!0),L.buffers.depth.setMask(!0),L.buffers.color.setMask(!0),L.setPolygonOffset(!1)}function yn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=ct.has(`EXT_color_buffer_half_float`)||ct.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new ei(1,1,{generateMipmaps:!0,type:e?re:M,minFilter:A,samples:Math.max(4,lt.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:K.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||ce;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(de),(fe=T.getClearAlpha())<1&&T.setClearColor(0xffffff,.5),T.clear(),at&&xt.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),Ee===!0&&yt.setGlobalState(T.clippingPlanes,r),bn(e,n,r),z.updateMultisampleRenderTarget(a),z.updateRenderTargetMipmap(a),ct.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Sn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(z.updateMultisampleRenderTarget(a),z.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(de,fe),d!==void 0&&(r.viewport=d),T.toneMapping=u}function bn(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Sn(o,t,n,s,l,c)}}function Sn(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function Cn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function wn(e,t,n){t.isScene!==!0&&(t=it);let r=R.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=ht.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=ht.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=dt.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,cn),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return er(e,s),d}else s.uniforms=ht.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=ht.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=yt.uniform),er(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=Cn(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function Tn(e,t,n,r,i){let a=R.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=wn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function En(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=S1.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function er(e,t){let n=R.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function tr(e,t,n,r,i){t.isScene!==!0&&(t=it),z.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=F===null?T.outputColorSpace:F.isXRRenderTarget===!0?F.texture.colorSpace:K.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=dt.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(F===null||F.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=R.get(r),b=x.state.lights;if(Ee===!0&&(et===!0||e!==se)){let t=e===se&&r.id===ne;yt.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==yt.numPlanes||v.numIntersection!==yt.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===Cn(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?Tn(r,t,i,s,h):wn(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(L.useProgram(w.program)&&(k=O=E=!0),r.id!==ne&&(ne=r.id,O=!0),E||se!==e){L.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(I,`projectionMatrix`,e.projectionMatrix),A.setValue(I,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(I,nt.setFromMatrixPosition(e.matrixWorld)),lt.logarithmicDepthBuffer&&A.setValue(I,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(I,`isOrthographic`,e.isOrthographicCamera===!0),se!==e&&(se=e,k=O=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(I,`sunShadowMap`,b.state.sunShadowMap,z),b.state.directionalShadowMap.length>0&&A.setValue(I,`directionalShadowMap`,b.state.directionalShadowMap,z),b.state.spotShadowMap.length>0&&A.setValue(I,`spotShadowMap`,b.state.spotShadowMap,z),b.state.pointShadowMap.length>0&&A.setValue(I,`pointShadowMap`,b.state.pointShadowMap,z)),i.isSkinnedMesh){A.setOptional(I,i,`bindMatrix`),A.setOptional(I,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(I,`boneTexture`,e.boneTexture,z))}i.isBatchedMesh&&(A.setOptional(I,i,`batchingTexture`),A.setValue(I,`batchingTexture`,i._matricesTexture,z),A.setOptional(I,i,`batchingIdTexture`),A.setValue(I,`batchingIdTexture`,i._indirectTexture,z),A.setOptional(I,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(I,`batchingColorTexture`,i._colorsTexture,z));let M=n.morphAttributes;if((M.position!==void 0||M.normal!==void 0||M.color!==void 0)&&St.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(I,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=iy()),O){if(A.setValue(I,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&H(j,k),a&&r.fog===!0&&gt.refreshFogUniforms(j,a),gt.refreshMaterialUniforms(j,r,ge,me,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution}S1.upload(I,En(v),j,z)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(S1.upload(I,En(v),j,z),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(I,`center`,i.center),A.setValue(I,`modelViewMatrix`,i.modelViewMatrix),A.setValue(I,`normalMatrix`,i.normalMatrix),A.setValue(I,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];en.update(n,w),en.bind(n,w)}}return w}function H(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return N},this.getActiveMipmapLevel=function(){return P},this.getRenderTarget=function(){return F},this.setRenderTargetTextures=function(e,t,n){let r=R.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),R.get(e.texture).__webglTexture=t,R.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=R.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){F=e,N=t,P=n;let r=null,i=!1,a=!1;if(e){let o=R.get(e);if(o.__useDefaultFramebuffer!==void 0){L.bindFramebuffer(I.FRAMEBUFFER,o.__webglFramebuffer),ce.copy(e.viewport),le.copy(e.scissor),ue=e.scissorTest,L.viewport(ce),L.scissor(le),L.setScissorTest(ue),ne=-1;return}if(o.__webglFramebuffer===void 0)z.setupRenderTarget(e);else if(o.__hasExternalTextures)z.rebindTextures(e,R.get(e.texture).__webglTexture,R.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&R.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);z.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=R.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&z.useMultisampledRTT(e)===!1?R.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ce.copy(e.viewport),le.copy(e.scissor),ue=e.scissorTest}else ce.copy(xe).multiplyScalar(ge).floor(),le.copy(Se).multiplyScalar(ge).floor(),ue=Ce;if(n!==0&&(r=O),L.bindFramebuffer(I.FRAMEBUFFER,r)&&L.drawBuffers(e,r),L.viewport(ce),L.scissor(le),L.setScissorTest(ue),i){let r=R.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=R.get(e.textures[t]);I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=R.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,t.__webglTexture,n)}ne=-1};function nr(e){let t=R.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=lt.textureFormatReadable(e.format),t.__typeReadable=lt.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){V(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=R.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){L.bindFramebuffer(I.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let u=nr(o);if(u.__formatReadable===!1){V(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){V(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&I.readPixels(t,n,r,i,Tt.convert(c),Tt.convert(l),a)}finally{let e=F===null?null:R.get(F).__webglFramebuffer;L.bindFramebuffer(I.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=R.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){L.bindFramebuffer(I.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let d=nr(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,f),I.bufferData(I.PIXEL_PACK_BUFFER,a.byteLength,I.STREAM_READ),I.readPixels(t,n,r,i,Tt.convert(l),Tt.convert(u),0),I.bindBuffer(I.PIXEL_PACK_BUFFER,null);let p=F===null?null:R.get(F).__webglFramebuffer;L.bindFramebuffer(I.FRAMEBUFFER,p);let m=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await xn(I,m,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,f),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,a),I.bindBuffer(I.PIXEL_PACK_BUFFER,null),I.deleteBuffer(f),I.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;z.setTexture2D(e,0),I.copyTexSubImage2D(I.TEXTURE_2D,n,0,0,o,s,i,a),L.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=Tt.convert(t.format),_=Tt.convert(t.type),v;t.isData3DTexture?(z.setTexture3D(t,0),v=I.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(z.setTexture2DArray(t,0),v=I.TEXTURE_2D_ARRAY):(z.setTexture2D(t,0),v=I.TEXTURE_2D),L.activeTexture(I.TEXTURE0),L.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,t.flipY),L.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),L.pixelStorei(I.UNPACK_ALIGNMENT,t.unpackAlignment);let y=L.getParameter(I.UNPACK_ROW_LENGTH),b=L.getParameter(I.UNPACK_IMAGE_HEIGHT),x=L.getParameter(I.UNPACK_SKIP_PIXELS),S=L.getParameter(I.UNPACK_SKIP_ROWS),C=L.getParameter(I.UNPACK_SKIP_IMAGES);L.pixelStorei(I.UNPACK_ROW_LENGTH,h.width),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,h.height),L.pixelStorei(I.UNPACK_SKIP_PIXELS,l),L.pixelStorei(I.UNPACK_SKIP_ROWS,u),L.pixelStorei(I.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=R.get(e),r=R.get(t),h=R.get(n.__renderTarget),g=R.get(r.__renderTarget);L.bindFramebuffer(I.READ_FRAMEBUFFER,h.__webglFramebuffer),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,R.get(e).__webglTexture,i,d+n),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,R.get(t).__webglTexture,a,m+n)),I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.DEPTH_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||R.has(e)){let n=R.get(e),r=R.get(t);L.bindFramebuffer(I.READ_FRAMEBUFFER,k),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,j);for(let e=0;e<c;e++)w?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,n.__webglTexture,i),T?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,r.__webglTexture,a),i===0?T?I.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):I.copyTexSubImage2D(v,a,f,p,l,u,o,s):I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.COLOR_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?I.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h);L.pixelStorei(I.UNPACK_ROW_LENGTH,y),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,b),L.pixelStorei(I.UNPACK_SKIP_PIXELS,x),L.pixelStorei(I.UNPACK_SKIP_ROWS,S),L.pixelStorei(I.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&I.generateMipmap(v),L.unbindTexture()},this.initRenderTarget=function(e){R.get(e).__webglFramebuffer===void 0&&z.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?z.setTextureCube(e,0):e.isData3DTexture?z.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?z.setTexture2DArray(e,0):z.setTexture2D(e,0),L.unbindTexture()},this.resetState=function(){N=0,P=0,F=null,L.reset(),Et.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return fn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=K._getDrawingBufferColorSpace(e),t.unpackColorSpace=K._getUnpackColorSpace()}},oy={paving:`data:image/webp;base64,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`,lime:`data:image/webp;base64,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`},sy=new Map,cy;function ly(){return cy??=Promise.all([`lime`,`paving`].map(async e=>{let t=new Image,n=e===`lime`?512:576,r;try{t.src=oy[e],await Promise.race([t.decode().then(()=>!0),new Promise(e=>{r=window.setTimeout(()=>e(!1),500)})])&&t.naturalWidth===n&&t.naturalHeight===n&&sy.set(e,t)}catch{}finally{clearTimeout(r)}})).then(()=>{})}function uy(e){let t=sy.get(e);if(!t)return null;let n=new wr(t);return n.flipY=e===`lime`,n.wrapS=n.wrapT=S,n.colorSpace=on,n.needsUpdate=!0,n}var dy=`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`,fy=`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+QECAP39//7/AwEA/wAAAQAAAAAAAQAAAAAAAgEBAQAAAQEAAwEB/wEAAQAAAQIB+fr9AAEBAwQCAAAA+Pz//vz8AAAAAwICAAAAAgEAAAAAAQABAAEAAQAAAgEAAAAA//8AAAAA/f7/+/3+AgEA/AABAQIBAAAABQIB/f3+AQAAAAEBBAIB//8AAQD/AQEBAQAAAAAAAAAA////AQEB/v///f7//P4A////+////wAAAAAAKRkN7O/4/f3+AgAABAEACQIBDAIBBgEABQIBAQD/AwEBAgEAAAAABAEBAwIBAgMB8Pn98Pr88fv+AAAAJiUX4uny+fj8AgAAAwD/BAAAAgAABAEAAwEBAgAABAEBAQEAAgEAAwIBAwIBAQEB+Pz+9fr88vv+AAAADRUN+vn8+vr8Af8AAP7/AwEAAP//Af8ABAEAAgEBAQEAAwEAAwIBAgEBAQEA/wAA+/z++fz+9v3+AAAABQ4K/Pv9AP7/AP//AP7/////AgAAAwEAAP8AAgIAAwEBAQAAAgEBAwIAAAEBAAAA+/z+/P399vz/AAAABg0J+vr9///+AP8AAQAAAP//AP8AAwEAAQAAAQAAAgEAAgIBAwEBAAAAAwIBAAAA+/z+/P399/z+AAAABg0K+fn8AQD/AAAAAQAAAP//AgEAAf8A/wAAAgAAAwIB////AwIBAQAAAwIC/wD//P3+/fz++f3+AAAABAsI/Pz+/f3+AQAAAQAAAAAAAQAAAgEAAwEA//8AAAEAAQAAAgEBAQEAAgEBAQAA+vz+//7++/7/AAAAAwoH+/r9////AgEAAP8AAAAAAP//AgIBAQAAAQAAAQAAAAAAAgIBAAAAAQEAAQAB+vz9Af8A+Pz9AAAABgoH/Pv9/v//AAAAAwEBAP8A/wD/BAEB/gD/AQABAQAAAQEAAAAAAQAAAgIB//8A/f7/////+v7/AAAAAgQD/v7+AP8AAAAAAgEAAAAAAP8AAgEAAQEBAP///wAAAgEA/wAAAAAAAP8A/wAA/f7/AAEAAgECAAAA/P/+/v4AAgEAAwIB/wAAAgEBAP///wAAAgAAAAAAAAAA/wAAAAAA/////wAA/v4A/P7+/wABBAMBAAAAAwMC/f7/AP//AwEBAQEAAAAAAAAAAP8AAQEA/v//AQAB/wD///8A/wAAAP8A/v///f7//gAABAIBAAAAIRUL8fH5Af//CwIB9f3+/P7/BQIBCwIBCQIABwIBBAEBAAD/AgABAgEAAgEA/v///v8A/f7/AAH/AAAAARkS5+v0+/r8AwAAAgAA////Af8AAgAABAEABAIBAwAAAQAAAwIBAgD/AQEBAP8A/v//+/7+AQEAAAAA9QwK//z++/r8AP7///7/AQAAAgD///8AAwEAAwAAAgEAAQAAAwIBAAAAAQEAAP8A/////v//AgAAAAAA8QcHAf7+/f3/Af//Af//////AQAAAf8AAAAAAgAAAQEAAgAAAAEAAwEBAAAA////AQAAAP//BAEAAAAA7wUG/v3+/v3+AgAAAgAA/v//AwAAAQAAAgEAAAAAAQAA/wAAAwAAAAEAAAAAAgAA////AQAABQEAAAAA7wMF//7+/fz+AwIBAQAAAQAAAQD///4AAAD/AgEBAgAAAAEAAP8AAAEAAgEAAf8A/v//Av//BQIAAAAA8QMF/v3+//8AAgAAAP//AAAAAAD/AwEBAAAAAQAA/////wAABAIBAAAAAAAAAQAA/f7/Av//BQEAAAAA9QQE/f7/AP7/AQAAAAAAAQAAAAD/AAABAgAAAAD/AQEBAgAAAAAA/wAA/wAAAP///v8AAP///v//AAAAAAYF/v7+//7/AgEB////AQAAAgEB/wD/Af8AAgIB//8A////AQEA/wAA//8AAQAAAAAA/f8A/P7/AAAAAQQC////Af8AAQEAAQAAAQAA//8AAgEAAQAA//8AAQIA//8AAAAAAP8A/wAA/wAAAP///wEBAQABAAAA/wL//v7/AQAAAAABAgEA//8AAQAAAgEAAAAA/wAA//8AAAD/AAAA//8AAAAA/v8A/wD/AQAB/wAAAAAAAgMBAP8A/wAAAQEAAf8AAQEA//8AAgEAAAAAAP8A/v//AAEB//////8A/wAAAAAA/f7/AQEA/wAAAAAAJBYM8vL4BP//DwIB/v8A9v3+9/8A/P7/BwIBDQMBCQIBBAEAAgAAAgAAAQAAAgEA////AgEAAgEAAAAA/BgR5uz0/fr9Af//AP7/AQAA/v8AAf//AgEBAgAAAwEABAEAAgAAAwIBAf//AAAAAQAAAAEAAwEAAAAA7goJAPz++/v8//7/Af///v7/Af8AAAD/AwABAQAAAgEAAQAAAgEAAQAAAwEA//8AAgEAAgAAAwH/AAAA7gYH/v3///7+Af8A//7+/v//Af8AAgAAAQEA//8AAgD/AQABAwIAAAAAAP8AAQAAAQD/AwEABAEAAAAA7gUG//7+/v3/AgAA////Af//AP8AAAAAAP//AgEBAgAA/v//AwEB/wD/AgEBAP//AQAAAwD/BgMBAAAA7wQF/Pz+////Af8A//7/AgEAAP8AAAAAAwEAAAAAAf///wAAAgEBAAD/AQABAP//AAAABAEABQEAAAAA8QQE/v7//v3/AgEA//7/AQEAAgAAAAAA////AP8AAgEB/wD/AQAAAQEB////AAAAAf8A/wD/AP//AAAA/gcG/f3+/wAAAf//AP8A////AwEA//8AAAAAAAAAAAAAAQEBAP//AAAAAAAAAAAA/v///v7//P8AAAAABQgF/v7+AP8AAQAAAgAA////AAAAAAAAAQAA/wAAAP8AAAEAAQAA/v8AAQAAAAEA//8AAAAA+/7/AAAABAUD/v7+AQAAAQEBAf//AAAA/wAA//8AAQD/AQEBAP8A/wAA/wAAAQAA////AAAAAAEAAAAB/v8AAAAAAQMBAP//AP8AAAEAAQAAAP8A/wAAAgEAAAAAAAAA//7/AAEB/////wAAAAAA////AQABAAEB/v//AAAAAgMBAQAA//8AAQEAAP8AAQEAAAAA/v7/AwEBAAEA////AP8A/wAA//8A/f////8AAgIB////AAABAAAAJhgM8PH4Bf//DwIB//7+/f8A+v8A9v7/+P7/AgEACAEBDQMBBwEABAEAAgEAAQAAAgAAAwEAAQEAAAAAABsT5uv0+/n8AP7+/v8AAv//AP8A/wAAAP//AQAAAwEAAgEBBAAAAgEAAgAAAwEAAQAAAgEAAwEAAAAA8Q0KAPz++fn8/f3+/f3/Af//AQAAAQAAAQD/AQAAAQAAAP8AAwEAAQEAAgEBAv//AgEAAgEABAEAAAAA7wgI//3//f3+AP7+/v7/AP8AAP//AP//AgAAAAAAAgEBAAD/Af8AAwIB////AgEAAQAAAwEABgEAAAAA8AgH/vz+/v7/AP7/////AP8A////Af//AAAAAQAAAgEAAAAAAP8AAwEA/wAA//8AAgD/AgEABgIBAAAA9QcG/f7//fz+//7/AQD/AAAB//7/AQD/AQABAgD//v8AAAAAAQAAAQEAAP8AAAEAAQD///8AAAD/AAAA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ISQX7+719/b5AP8AAP//AP//AAABAP/+AgEBAf///wAA//8AAAAAAQAA/////gAA/wAA/P8A+v3/AAAAIyQW7e71+fb5AAAAAQAAAP8AAQD///8AAAAAAf///wAAAP8AAAEA////AQAA/P8A/v///gAA+v7/AAAAJSMX7e709/b5AgEBAAAAAf///f7/Af8AAQAAAAD//wABAQD/AQAB/v///wAAAAAA/gAA+/7//f8AAAAAJSIV7O719/b5AQEAAf8A/v//AgAA//8AAgAA/v//AQAA/wAA/wAAAQAA/gAA/wAA//8A/f//+/7/AAAAJyQW7u719/b6/wAAAf////////8AAQD//v7/AAAAAQEBAAAAAQEA/v8AAQEB/f7/AAEA/f4A/P//AAAAJCAU7/D1+ff7/wD//v8A/wD/AQAA+P3/+P3/AQAAAgAAAQEABgEBAgAAAAAAAQEAAQEB/v8A/v8AAAAAAQcEAv7+Af7+AAEB/////v8A/wD//wAB/v7//wAAAP8A/wAAAgEAAgAAAAAAAgEBAAAAAQAAAAEBAAAA/gMB//z9AQAAAgIBAQEB//8A/////wAA/v//AQAA/v8A////AQABAgEA/v8AAgEAAQEB/v//AwEBAAAA/gIBAP//AP//BAMB/f4AAgIB/v7/AAAAAAAA/////v8A/wAAAwEA//8AAAAAAP8AAAAAAAAAAAEAAAAAHBMK7/H4+/3+BAEBAgAACgIACgEBBwIBBAAAAgEA/////wAA//8A/wAA+///9v7/9P3/+v8A/f//AAAALyYW4ejz/Pr8A/8AAP//AwEAAgAAAv8AAgD/AwIBAP8AAQAA/f//AAAA/f///AAA/v8A/P8A+f//AAAAEhUN/fn8+vr8AgAAAgAA//7/AP//AP//AgEBAf///wAAAQAA//8AAAAA/wAA/f///gAA/P7/+P7/AAAAEBIM/fv8//3+AwAA/v//AP7/AQAA////AgAA//8AAQEA//8AAAD/AgEB/P7//v8A/gAA+/7/+///AAAADxAL+vr8A///AgEA/v7///7/AQAAAgEA/v7/AQAA/f7/BAIB/v///wAA//8A/wAA/f///f8A/P8AAAAADQ8J/Pr8//7/AgD/AgAB/v7+AQEBAP//AP8A/wAAAP//AQEAAAAA/wAB/v///v8A/gAA/v//+/7/AAAADw8J+vr9Av//AQAA/v7/AQAAAAD/Af///wAA//8AAgAA/v8AAAEA/wAAAAAA/v8A/v///gAA+/7/AAAAEA4J+/v9Af//AP///f7+Af8AAAAA//7/AgEAAAAAAAAA/gAAAAAAAQABAAEA/gAA/v8A/v///f8AAAAADAsH/fz9AgD//f8A+f7//f7+BQIB+/7/+v4A/wAA/v////8ABAEABwIBBgEBAQEA/wAAAQAB/wAAAAAABQYC/f3//f//AAAA/////wAA//8A/gAA/v///wAB////AgAAAAAAAQAAAwABAgEAAAAAAAAAAgIBAAAA/QD///8AAwIBAQEA//8A////AAAB/gD/AP8A//8A/wAA//8A/wD/AAAAAwABAQEAAAAAAAAAAgEBAAAA/wIBAAD/Af8AAQEA/v8AAQEAAP8A/wD//v8AAAAA/v7//wABAQD/AAAAAQAB/wD/AQAB/wAAAgAAAAAAIBQK8fL5Av//CAEA+P7/+v7/BAIBDAIBCgEABAEBAAD/AP8AAQAAAAAA/v///gAA9v7/7vz/8/3/AAAANScV5ur0+/r9Av//AP//AQAAAgAAAgAAAQAAAgAAAf///wAAAQEA//8A/f///wAB+///+v7/9v7/AAAAFxUNAP39+/r9AP7///7/AAD/AP8AAQAAAQAAAf//AAAA/v8AAAAA/////gAA/v8A/f//+/8A+///AAAAEBAK//7///39Av8A/v//Af8A//7/AAD/AgAA/v8AAQAAAQD//f8AAQAA/v8A/gAA/f///P8A+/7/AAAADg8J/fz9AgAA//7/AgAA////AP8AAQAA/v7/AQEAAgAA/v//AAAA/wAA/f7//gAA/v8A/P///v8AAAAADQ4I/Pz+Af7/AgEAAf8AAP//AP///v8AAAAAAgEA/v7//wAAAQEA/v8AAAAA/f///v8A/f///f8AAAAADg0I+/z9AP7/AwEB/v7+AQAAAQAA////AP8A////AQEB/v//AAAAAAAB/wAAAAEA+/7//v8A/v//AAAACgoGAP//AP8AAP7+////Af8AAAAAAP//AAAA/wAAAQAA/f7/AAEBAQAA/wEBAAEA/f8A/v///v8AAAAACwkF////AQD//P//+Pz+/v8A//8A/v8A/wAA/f//AAAA//8A/wAAAQAACQIBBgEB/wAAAQEA/wABAAAABQYC//7/AAAA/v///wAA/wAA/P7//v//AAAB/v///v8A/wAAAP8ABAIAAgAAAQAAAgABAgEAAQEBAAAAAQMB////AAEAAQAA/f7/AAAAAAAA/wAB/f7/AAAA/v////8AAAEAAP8AAgAAAQAAAQEAAgEB/wAAAAAABAQC////AQAAAAAA/wAAAQAAAAAA/v///wAAAP8A/P7/AAAAAQAB/f//AQAAAgAAAAEAAQABAAAAAAAAIhQK8/P5A///EAMB//8A9/7/9f7//f8ABwIACgIBBf8AAwD/AQAAAgEB/wD///8A/gAA9v7/7vv+AAAAKSQU6e32+/n8AwAAAf////////8A/wAAAP8AAQD/AgAAAAAAAgAAAP8AAAEA/f7//P8A+v//+P7/AAAAFBUN//3+//v9/v7+AP8AAP///v7/AQAAAAAAAP///f7/AQAAAgEA/wAA//8A/f///gAB+v7/+v7/AAAAEhIK//3+AP7/Af8AAP///f3+AgAA/f7/AAAAAQAA/v//AgEB/v//AAAA//8A/f///gAA/f8A+/7/AAAAEBAJ/v3/AP7+AQAA/v3+AwEB/f7+//8AAQAA////AAAAAAAA/v8AAAAA/v///wAA/f8A/f8A/f//AAAADg4IAP7//v3+AAAA//7/Af//AQAA//8AAAD///8AAgEA/v8A/v//AAAB/wD//f8A//8A/QD//f8AAAAAEA4I/v3+/f3/AP7+AQAAAAAAAf////8AAAAA/v//AAAAAQAA/v8A/wAAAQEA/v8A/wAA/P8A/v//AAAADQwH/f3+//7//v3+AgAA//8AAAD/AgAAAQAA/f8AAQAA/wAA/v//AAAAAQEB/gAB/wAA/gD//v8AAAAADgsGAP//AAD/AgD+/v4A9/3/+P3//v8A//8A/P////8AAAAA/wAAAP8AAgIACwIBAgABAQEA/gABAAAACAcC/v7/AAEAAP///f////8A/v8A/f8A//8A/v///wAA/P8AAQAA////AwEBBQEBAP//BAIBAAEBAAAAAgQB//7/AAEAAAAAAQAA/P7/AQEB/////f4AAAEA/f7///8AAAEA//8AAQAAAwAAAgEAAQABAQEBAAAABAUB//8AAQAAAAEA//7//wAA/wAAAQAAAAAA/P4A/v///v//AQAAAP8AAAAAAAAAAgAAAAAAAQEBAAAAJhcM8PD3BQAAEQMBAgAA/v//+wAA9f3/+QAA/f7/Av7/CgIACAIBAwAAAQAAAAAA/wAA/wAA/wEAAAAAFCAU5ur0/Pr8//3/AwD/AQAA//8AAAEA/P7//P///f3/AwEAAwAAAgEAAQAA/wAA/gAA/P4A9/7+AAAAFhcO//z++vr9//3+/v3+AgAA////AQAA/f///v8A/gAAAf//AQEBAP///v8AAAAA/P///P8A+v//AAAAFhML//7//fv9AP7//v7/AP//AAAA//7//wAAAAD//v8AAP8A/wAA/wAAAAAA/v///f8A/f//+/8AAAAAFxML+vv9//3+AgAA/f3+AQAAAP////8A////AQEA//8A//8A/wAA/v//AAAB/gD//v8A/P7//QAAAAAAFBEJ/fz//v3+//7/////AP//AQAA/wAAAP//AQAA/f8AAQAA//8A/wD//wAB/f///wAA/P7//gAAAAAAFBAJ/f3++/v+Af//////AQAA////AAAAAP8A/wAAAQD//v8A/wAA/v8AAAAA/v8A/wEA/v7//P8AAAAAFBAI+/z+/fz+/v7/Av//////AAAAAQEBAgAA/v///v8AAAAA/////wAA/wAAAAABAAIB/v///P4AAAAAEg4GAP7/AgH/BQD/AAAA+/7/8/v/+v3//wAAAAAA+v4A+/7/AAAA//8AAQAABwIBCAMB//8AAgIBAAAACQgD/////f7/AQD///8A/v8A/v///f8A/v8AAAAA+v3//wAA/v8A/wD/AgABAwEABAEBAgEAAgEBAAAABgUB/v8A/v//AAAAAAAAAQAA/f8AAAAA//8A/QAA/f3//gD//v8AAgAA/wAAAgAAAwEAAAABAgEAAAAABgUC/v//AAAAAQEB//7/AAEAAAABAAEAAAAA//8A+v3+/v4AAgEA/v8A////AwEAAP8AAQAAAAEBAAAALBsN7e/3BP7/DwIBBAAAAQAAAgEAAAIBBAYD9gIC2er1BAAADgMBCgIBBgEAAQEAAAAAAQAABgMAAAAAFyYY4Ofy+Pb7Af3+Af//AgAA/wAAAwEA/v//3fj8/f4AEAMBBwEBBAAAAgEAAAAA/QEA//7//QAAAAAAGx0R+/n89/f7+/v9AP7/Af8AAP///gD//v8A/v///gAA//8A//8AAQAAAQAA/wD//P8A/f8A+/7/AAAAIh0Q+Pj8+fn8AP7+/v7///7/AP8A////AAEA/v////8A/wAAAAAA/v7//wAA/v8A/QAA/v8A/f//AAAAIBoP9/j7+vr9//7///7+////AQAA//8AAQEA//8A/v////8AAAAA/gAA/////f8A/wAA/P7//gAAAAAAHhgN+Pn8+fn9AP///f3+AwEAAP8A/f//AP8AAAAAAAAA/gAAAf///f8A/wAA/gAA/v///v8A/P8AAAAAIBgN9vj7+vr9/v7/AP//AQAA//8A/wD/AP8AAgEB/v///////v8AAAAA/gAAAAAA/v8A/f///gAAAAAAGxYM+vr99/j7/v3+//7/AgEBAQAAAQIB/v////8AAQAA/f3+/wAAAP8A/gAAAQIB/gAAAAAA+/7/AAAAHRUL+vv9AP79BwH/AAAA/f7/9vz/+/0AAAAB/P7/+f8A9/3+/v8AAAAAAAAABAAACgMBAQABAAEAAAAAEQ0G+fv9/wAAAP/+Af8A/gAA/v7//v8A/wAB+/7//f8A+/7//v///wAAAgAAAQAABAEBAwEBBAIBAAAACgcB+/7//f4A//8AAgEAAAEA/wAB//////8A/P7//f8A/v///v8AAAAA//8AAQD/BAEBAgEBAQAAAAAACgkD+fz+AP8AAQEAAAAAAAABAQEAAQEBAQEB/v//+fz+//7//v///v8AAQAAAQAAAgAAAQEB//8AAAAATTIYzdvvBf7+DP/+BgEBAQAAAwIABQMCGxIJ4PP51e339/z/BQEACQIBDgMBBgAAAgEA/wAAAwMBAAAAQz8kydbq6+/2Av7/Av//AwAAAAD/AwEB/QP/AAL/8vr/7ff+CwIBBQEAAf8A/wEA+gAAAwAA//8AAAAARTgf3OTx7vD4+/z9Af7/AgD/AAAAAP///gAA/v///P8A/wAA//8A/v7//wAAAAAA/f8A/gAA+/7/AAAARTQc3ubz8fP4/f3+AgAA//7///8AAP//AAEAAAAA/v///f4A/wD///8A/gAA/v8A/wAA/f///P8AAAAAQzEb3efy8vP5//7/////AP8A////AgAA/wAAAAAA////AAAA/f8A/////P8AAAAA/v8A/P///gAAAAAAQjAa3ebz8fP4/v7/AQEAAP////8AAQAAAAAA/f7/AgAA/gAA/v////8AAAAA/gAA/f///f8A/gAAAAAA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HhUL7vH4/P3+Af8AAf//CwMCDQMBBQEAAwAA////+f8A8/3/+f7/BwEABwIB9v7/8/3/+P7/+/8AAAAAPCkX4ejy/Pr9/v///f7/CQEABQEAAwAAAAAA/v8A/P///v8A/f///wAAAAAA/f8A+v///P8A+v7/AAAAHhgO/Pr8/fv9AP///v7/BAEA//7/Af8A////AAAA/gAA//8A/gD///8A/f8A/wAA/P//+/8A/P7/AAAAGBQM+vr8Av//A/8A/v7+AAAA//7/AwEA//8A/gD//v4AAAAA/wAA/f//AAAA/f8A/f///P8A/f//AAAAEhAL/fv8A////wAAAf//////AP4A/wD/AQEB////AQAA/v///wAB/////P8A/////gAA/gAA/P4AAAAAERAJ/Pr8AP7/AwEA//7/AQEA//8A////AAAAAP8A////AAEBAP8A/gD//f7/AAEB/v///gAA/P8AAAAADg0I+/r9Av//AQD/AQAAAP8AAAD///8AAgEA//8A/////f8AAQAAAAEA/wAA/v8A/wAA//8A/P//AAAADQ0I/fv9/f3+Av//AAAAAAAA/v7/AgEAAQAA//8A/wAAAAD//v8AAP8AAAEBAQIB/wAA/////wAAAAAABgkG/fz9/f//+v7/AQD/AwEABAEB/P7/+v4A/P8A/f7//v8AAQD/AAEBAgAACQIBBwIB/gAAAAAAAAAAAQUD/v3+AAEAAQAA////AQAA/wAA//8A/v///v8A/v8A+///AQAB/wD/AgAABAEBAwEBAwEAAAABAAAA/QH//wAAAgAABAIB/v//AQAAAgEB/QAA/////f4A/f///v8AAAAA//8AAQEAAwAAAwEBAAAAAQEAAAAAAAIB////AQAAAgEAAAEBAP8AAgIB/v//AAAA/wAA/P3//f7//wAAAgAAAAAAAP8AAgIA//8AAQAAAAAAIhUK7/H5Af//BgAA9fz+/gAAAwEBDAMBCgEABAEA/wAA/v8A/v//AQEBAP///P8A9v7/7Pz/9f7/AAAAOyYV5uv0/Pv9+/7/+f3+CQEABwEBAQAAAP//AgAAAAEA//8A/wAA/v8A/wAA/f//+f7/+f8A+f7/AAAAHhcN/vz9/fv9//7//v8AAP7/Af//AQAAAQAAAP//AAAA/v8A/gD///8A/QAA/v8A/P///P8A+v7/AAAAFxIK//7/AP3+AP////7/Af8A////AQAAAAAA/////v8AAAAA/////wAA/f8A/gAA/P///f8A/v8AAAAAEQ8I/v3+//7/AwAAAf///f//AwAA/v7/AQAA/wAA/f8AAgAA/gAA/////wAA/f7//wEB/P///f8AAAAADg0I/v3+Av7/////AQD/AQAB////AP////8AAQEAAP8A/v///wAAAAAA/f8AAAAA/f8AAAEA/P7/AAAACwsH//7+/v7/AwAAAf///wAAAP7//wAAAgAA/v///wAA//8AAAAAAAAA/wAA/wAAAQEA/wAAAAAAAAAABAgF/v3//v7+AgAAAf////8AAf//AAAB/v//AQAA/v//AQAA/gAAAAAAAgIBAAABAQEAAAAABgEAAAAA+wUE/v3+/wAA+/7+/f8A/////gAA/v4A/P//AAAA/v8AAP//AAABAQEABwIBCAEAAwEB/wEAAAAAAAAAAAQC/v3/AAEAAAAA/////wAA//8A/wAA/f///P4AAQAA/v8AAgEA////AwEBAwAAAwEAAgEBAQEBAAAA/gIAAP8A/v//AwIBAP///wAA/wAAAQAA//8A/P8A/v////8AAAAAAP8AAgEAAQAAAwEBAAAAAAAAAAAAAAMBAAAAAgAAAAAAAgEAAAAA/f8AAQAAAAAA/////P4A/f//AQAAAAAAAQAAAAAAAwEA//8AAAAAAAAAIRQK8fL5A///DwMB+/7/8f3/9/3/AgEACAIBCwEACAIBAwEAAAAAAP8A/wAA/P//+P8A6fr98/3/AAAAPykX5ev0/fv9AP///f7///7/AQAAAP//AgAAAgABAAD/AQAAAAAA//8A/gAA/f//+P7/+P4A+v//AAAAHxcN//3+/fv9/v3/////Af//////AgAA/f7/AQAA//8AAAAA/////gAA/wAA/QAA+/7//P8A+///AAAAGBIL//7+//3/Af///f3+AP8AAQD///8AAQAA//////8A/wAA/wD//v8A/wAB/f///f///P8A/P//AAAAFA8J//7/AP7/AQD/Af8A/P7+Av8AAAAAAP8A/gD/AAAAAP8A/v8A/v///wEA/v8A/wAA/f//+v7/AAAAEQ4J/v3+Av//AAAAAf////8A/v7+AP8AAAAAAQAAAAEA/v4AAAEA/v////8A/wAAAAAA/wAA/f//AAAACwwH/f3///3+AP//AwEB/f7/AgAA/////wAAAP//AAAB/wD/AAAAAQAA/gAA/wAAAgAAAQEACgMCAAAA+AUE//3+//8A//////7+Af8AAAAAAP///v8AAQAAAAAA/v//AQEBAAEAAQEBAP8AAgIAAQAACgMBAAAA9QID/v7/AP//AAAA/gD/+/7/+v7//P7//v4A/wAAAAAAAQAAAQAABAEABwIBBAEBAQAAAAEA/wABAAAAAAMBAgEA/f7/AAAA/v8AAAAA/v///wAA/P7/AAAA//8AAAAAAAAAAP8ABAEAAwEAAwIB//8AAQEBAAAAAAIAAAAA/v8AAgEAAAAA//8A/v///wAA//8A/wAA/////wAA//8AAQAAAwEA//8AAgEBAQAA/wAAAAAAAgQBAP8AAAAAAQEAAAAAAP//AAAB/v//AAAA/wAA/f7/AAAA//8AAQEAAP8AAAAAAAAAAQAAAQEBAAAAIRQK8/P5Av7/DwMBAf//7/z++f8AAAAA+/7/AwEABwEBCwIBBQEAAAAAAQAA/f//8P3/6/v++P7/AAAAQysX5uv1+/n8Af//Av///P7//v8AAQAA/f7/AQEAAQAAAP//AwEB//8A/f///QAA+f7/+P8A+v7/AAAAJRoO/fz+/Pv9/fz+//7/AP//AP8A////////AQAA/gAAAP8A/wAA/v///wAA/QAA/P7/+/8A+/8AAAAAHRYM/fv9/v3+AP7//f3+AQAA////AP8A/wAAAP//AAAA/v8AAAAA/f///v8A/QAA/////P8A/P//AAAAGRQL+/v+AP7+/v3/Af////8A/v//AgAA//////8AAAAA/wAA/////wAA/wAA/v8A/gAA/f///P4AAAAAFRIK+/v9//7+Af8AAf////8A/v//AP8AAQAA/wD//v7/AQAB/gAA/wD//v8AAQEA//8A/wAAAAAAAAAADA4I/Pz+/fz+AP//AQD/Af8A//////8AAAAA/wAA/v7/AQEAAQAB/wAA/v//AAEAAwEABAEBCgQBAAAA+AUF/f3+/v7/AP////7/////AP8A////AAAA//8AAAAAAQAAAAEAAAAAAAABAAEAAwEAAgEACQIBAAAA+AUE/f3+/f3/AwEA/v//AAAA9v3/+v3/AAAA//8A/wD/AQAABgIBBAAABAEBAgEA/wAAAAAA/wABAAAABAYC/v7//v7//wAAAAAA/f7/AAEA/v4A/v//AAEB/v7/AAAAAAAAAgAABAIAAf8AAgIBAQAB/wEAAAAAAwQB/P3/AgAA/wEA//8AAP///gAA//8A/v8AAAAA/v//AAAAAAAAAQAAAP8ABAIAAAABAAAAAQEBAAAA/wIAAgAA/wAAAQAAAAAA/////v8AAAAA//8AAAAA/////wAA/v8AAgEAAP8AAQAAAAAAAAAAAAEAAAAAKRoN7O/4A/3+DgIBAgD//f8A/f//AAAA+f7/9P3/+/8AAQAACgIBCQEAAgEA/gAA6/v+8P3//P8AAAAATDEa4ujz+Pf7/vz+Av////8AAAD///8A/gD//v8A/wAAAQAA//8AAQAA/gAA/P7/+f//+f8A/P//AAAALyET+fn89fb6/vz+/P3+Af8AAgD///8A/wAAAP8A/wD///8A/f//AAAA/gAA/f8A+////P8A/P//AAAAJhwQ+vn8+vr9/f3+//7/AgAA/v7+AP8A/v//AAAA//8A/wAA//8AAAEA/v///f8A/f8A/P///f8AAAAAIxsO9vf7+vv9AP4A///+AP8A/v7/AP8AAQEA/////v8AAAAA/////wABAAD//f8A/gAA/v8A/P//AAAAHxkO9/f7+fr9////AgAA/f3+AQAA/v//AQAAAAAAAQAA/P4AAQAA/wAA/wD//wAAAAAA//8AAAEAAAAAFRQM+Pn8+fr9AP7+//8AAAAAAP////7//wAA////AgEB/wAAAQAAAAAA/v//AAAAAQEABAEBDAQBAAAAAAwJ+vr9+Pr8//////7/AAAAAQAAAAAA/v3/AAAA/wD/AgEB/wAAAAAAAAAA//8AAgIAAgAACQMBAAAAAQsH+fr9/fz+/f7/AAAA/////v//+/8AAP8A/v//BAEB////AgEAAgAB/wAAAQAAAQEAAQAA/gAAAAAACwoF+vz+/Pz+AQEB/////v8A/v///v8A/wAA/v7/AgIBAf///wAAAgAAAQAAAQEBAAAAAQEAAAEBAAAABgQB/f7//P7/AQABAAEA/v7/AQEB/f7//wAAAAD/AQABAP//AAEB////AgEBAAAAAQAAAAAAAAAAAAAABQcD+/z+AP8A/wAAAAAAAQAA/////v8A////AgEB/f//AQAAAQAA/wAAAAAAAgAA/wABAQEA//8AAAAARy8Xy9vuBv//DP/+A/8AAQAAAQAA/v8AAQEA+f7/9v7/9P3/+/8ABQEACgIAAgAA7Pz/9P7//P8AAAAAckonydfq6+73//3+Af7/AwEAAP////8A/wD//v8A/gAA/gAA/v8A/////QAA/f8A+///+f4A/QAAAAAAVDsf2+Px7fD3//7///7+//7/AQAAAP8A/wAAAP///wAA/wAA/v8A/f///wAA/P8A/f//+/8A/P//AAAASTUd3eXy8fP5AP7//f7+Af8A////AgEA//8A////AQAA/P4AAQEA/v///gAA/f8A/f///f8A/P8AAAAARDEa4Oj08PP4/v3/////AgEA//7//wAAAf////8AAAAA/wAA/wAA/////wAB/v///gAA/f//+/8AAAAAPy8Z4ej08PP4/v3/AQAAAAAAAP////8AAgEA/v//AAAA//8AAAAA/f//AQAA/wAA/v8AAAEA//8AAAAAOC0Y3+fz7/L5/f7+BAIB////AQAA/v4AAQAA////AAAAAAAA/v8AAQEAAAAAAAAA/wAABAEACwMAAAAAJCYX3+fz8PP5////////AQAAAQAAAAAA//8AAQD//v8AAAAAAAAA/gAAAP8AAQEAAQAAAgAABwIAAAAAJiUV4un08PP5/f//AgAAAAAA/v8AAAAAAP///wAAAQAAAQAA/f//AgABAAEAAAAAAAAAAAAA/gAAAAAAHRUK5/D5/f3+//8AAQAAAAAA/wD///8A/v8AAQAAAAAAAQAAAAAAAAAAAAAAAgAAAAEA/wAAAAABAAAAHg0B6Pb+9vv/AwMCAQAA/wAAAQAA/////wAAAAAA//8A////AQEB////AgEBAP//AAEBAgAA/QAAAAAAAAIA+fz/BgIBAgEAAAAAAQEB/wAA/v7/AQEA//8A////AQEAAP8A/gAAAwAA/wAAAAABAAAAAAEAAAAARi4XyNfs/P3+EQIACAEBBAEAAAAAAgAAAAAA/f///P8A+v8A9P3+9v7//gAAAgAA9/7/+P4A+///AAAAbEgow8/k8vX7A//+BAEBAgAAAv//AAAAAQAA/gAA/f8A/f///v8A+v7//gAA/gAA+f7/+///+/8AAAAASTUe3eDt9Pb7AAAAAf//AgAAAf////8AAQAA/////wAA/gAA/v8A/wAA/P///v8A+///+/4A/QAAAAAAPS8a4OPv9/j8AwEA/v7/AQAA//8AAf////8AAQEA/////v8A/wAA/v///gAA/f8A/P///f8A/f8AAAAAOCwZ4uXw9vj7AAAAAwAAAP8AAAAA/////////wAAAgAA/f8AAQAA/gAA/v///v8A/gAA/v//+v4AAAAANSoY4+bw9/j8/wAAAgEAAP7//wAAAP8AAgAA/f//AwEB/v///v8A/gD/AQAA/gAA//8A/wEA//8AAAAALicX4eXw9/n8////AwIB//7/AAAAAP8A/wD/AP8AAQAA/wAA/wAA//8A/wAAAAAAAAD/AgEBBwIAAAAAICIV4ubx9/n8/v//AQAAAwAB/wD/AP8AAAEA/v7/AQAAAAEAAP8A/wAA/wAAAP8A/wAAAQEA/v//AAAAKCMV4+fx9vj8AQEAAQAAAQAA//8AAwIB/f7/////AQEBAAD/AP8A/gAAAQAA/wAA//8A/wEA/v8AAAAADw8I9vX6/v7/AQAA/wAAAQAA/wAAAQAA/////wAAAP8AAQEAAQAA//8AAAAAAAAA/wEAAP8AAgICAAAAHAwA4/P9+/4AAwIBAgEBAAAAAAAA/////wAA//8AAAAAAgAA/gAAAQAA/wAAAAAAAQAAAAAAAAEBAAAA/gH//Pz/AgAABAMBAgEBAAAA/v//AQEB//7/AAEAAP8A/wAA/wAAAQD/AAABAP8AAQEA/v//AgEBAAAANCkXz9nq/P7/CQEADQIBCwMBAwAAAAAAAwEAAP8A/f///wAA+v4A+P//8v3/+P7/+P7//P8A/f//AAAAYUUn1Nzs5+rzAgD/BAAABQEBAf//AQAAAgAAAAAA/wAA/v//+/4A/QAA/P///P8A+v//+f4A/P//AAAAOS4c7Ovz9PP3////Af8AAf8AAAD/Av8AAQAAAAAA/////wAA/v8A/gD//P8A/f8A/P8A+////P//AAAAMSka7Ozz9/X5AQAAAP8AAgD//v//Af8AAAAAAAAAAP///wAA/v8A/f///wAA/f8A/P///f8A/P//AAAALCYY7e70+Pb6AQAAAf//AAAAAP//AP8A/wAAAQAA/wAA//////8A/f8A/wD//v8A/gAA/P7//f8AAAAAKCUW7u71+Pb5AgEB//7/AQAA/wD///8AAgAAAAAA/v7/AAEA//8A/wAA/v///wAA/v8A/gAA////AAAAJSMW7e319vb5AQAAAAAAAQAA////AP8AAQAA/wD/AAAB/v//AP8A/gEAAP//AAABAAAA/f//AAD/AAAAISAW7O70+Pb5AAAAAAAAAQEB////AwAA/gAA//8A////AQAAAAAA/wAA/gAAAQAA/v8A////+/7/AAAAJCEV7O709/b6AQEAAQAAAgEB/v7/AQAA/v//AgEB////AQEB/v//AAAA/wAA/wAAAP8A/wAA/wAAAAAA/wcGAv38Af3+AAEBAwEA/f7/AgEBAAAAAAD///8AAAAA/wAAAAAAAQAA/v8AAQAA/wAAAQEAAAEBAAAA+wICAPz8AQABAwIBAP//AgEB/wAA////AwEB/f//AP8AAAEA//8AAQAAAgEA/v8AAAAA/wAAAAEBAAAA/gIAAP7/Af//AQEBAgEAAQABAAEAAP8A////AQEB////AAAA/v8AAQAA/v//AgEB/gAAAQAAAAAAAAAAGRMK7fH4/Pz+AP//AQAADQMBCwMBBgABAwEAAQAAAAAA/wAA/////f8A+f//8/3/8f3/9/3//QAAAAAAPCkX4+jy+vr8/v7/AQAABgAABQAAAwEAAgAA/wAAAP8AAAD//f8A/gAA/f8A+v7/+f//+v8A+f7/AAAAIhoP+vj7/vv9/v////7/Av8ABAEA////AQAAAf8A/gD///8A//8A/gAA/f///f8A+/8A+////f8AAAAAFBML/Pn8Av//AQD/Af8AAP//AP//AP8AAAAAAQAAAQAA/P//AAAA//8A/P///f8A/v8A/QD//P4AAAAAEBAJ/fz9Af7/AgAAAgAA/f7/Af//AQEA/v4AAAD/AAAA//8A/wAA/////wAB/v///gAA+////f4AAAAADw8J/fz9Af7+AwEB//7/AAAAAAAAAP7//wAAAAD/AgEB/v7//wAAAAAA/wAA/v8A/f///v8A/P//AAAADQ4J/vz9AP3+AQEAAf8A////AQAAAQAA/v8AAAD///8AAAEA//8AAAAA/f////8AAAAA/f8A/gD/AAAACQsI/fz9Av//AgAAAAAAAAAAAQAAAP///wAA/v7/AQEAAQAA//8A/gAAAP8A/wAA/gD///8A+v7/AAAACgoH/fz9AwAAAAD/AQAA//8AAgAAAQEA//8AAAAA/wD/AP8A/v8AAAEAAP8A/wAA/wAA/wAAAAAAAAAAAAQDAf/+AP8AAgAAAQEAAP8AAQEA//8AAAD/AQAB/v//AAAAAAAA//8AAQAA/wEA//8A/wAAAQEBAAAA+gD/Af//BAEBAgEBAgEA/v8AAgAA/wAAAAD///8A/wAAAgAA/wAAAAAAAAAAAQAA/P8AAP8AAQIBAAAA/gIA//4AAgD/AQAAAgEBAQAA/gAAAf//AAAA/wAAAAAAAP8AAAAAAAAA/f//AQAAAAEB//8AAAEAAAAAGxIJ8fH4Av8ABAD/9f3//gAABAEBCwIADAMBBAABAgD/AAAAAAAA/wAA/f8A/P//9f7/7fz/9P3/AAAAOSYV5+z0+vr9/P///v7/B/8AAgAAAwD/AwEBAgAAAgAA/wAAAAD//v8A/QAA/f8A+P7/+v//+f7/AAAAGxYNAPz9+/v+/f7+////Av8AAP//BAAB/wD/AP8AAAD/AP8AAAAA/f8A/f///gAA/P8A+////P8AAAAAExEK/v3+Af7///7+////Af8A//7/AQEA//7/AwEB/v//AQEB/v////8A/v///P8A/gAA/f8A/P//AAAAEA8J/fz+Af/+Af8AAQAAAP////8AAQD/AP4AAAEAAAAA/P7/AAAA/////wAA/gAA/f8A/v8A/P//AAAADg0I//7+/v3/BAEA/v7/BAIB/f3+AAEB//7/AAAAAP//AAAA/wAAAAAA/P7//gAA/gAA/v7//gAAAAAADQwH//7//v3+AgAAAAAAAAAAAQD///8AAP8AAAAA////AAAA/wAAAAAA/////f8A/wAA/f8A/P//AAAADAoG/v7/AP//AgAAAgAAAAAA////AP8AAQAA/gAAAQAA/////gAAAP8A/wAA/wAA/////QAA/f8AAAAACgkF//7///7+AQABAgEAAf8AAAAA/wD/AP8A/////gAAAgAA//8A/wAAAAAA/gAAAQAA/gAAAAEAAAAAAQMCAf8AAP//AgAAAAEAAgEB//////8AAAAAAP//AQAA/wAA/wAA/wAA//8AAgEA/v8AAAEBAAAAAAAA/gEAAP8AAQAAAgEAAQAA/wAAAQAAAQAA/v//AgEA//8A/wAAAAAAAP8A/gAAAAAAAQEA/f4AAgIBAAAA/gIBAf//Af//AwIB/v8AAQAAAQAA/////wAAAQAAAAAAAP8AAAEA/v8AAAAAAAAAAAAAAAAA/v8AAAAAHRMJ8vP5A/8ACgH//f4A8f3++f8AAgAACAIBCwIACQIBAgAAAgAAAAAA/wAA/v8A/P//9P7/6/v/AAAAMyYU6ez1+fn9/P//AgD///3/Af//AgAAAwEBAAD/AwABAQAAAAAAAP///gAA/gAA/f8A9/7/+P7/AAAAGRYMAf3++fr9/v7/AP7/AP////7/AgEAAP8AAQAA////AgEB/v///wAA/v8A/v///P8A/P//+v8AAAAAEhEKAf7+/v3+AP8A//7/////Af8AAP//AQAAAAAA////AgEB/f////8A/wAA/f///P8A/v///f8AAAAADw8JAP7//f3+AQD/Av8A/v//AP7/AAAAAgEA/v4AAAAAAAD//wAA//8A/f8A/v///gAA/v8A+///AAAAEA4I/f3+Av//AP8A////AQAAAP8AAQAA/v//AP8AAAAAAAD//P8AAQAA/v//AAAA+/4A/wD//f8AAAAADg0H/v3/Af//AQAA/v7/AgAA/wAAAQAA//7/AAEAAP8AAAD//P4AAAAA/wD//v8A/gAA/v8A/P7/AAAADg0H//3/////AQD/Af8A/wAAAP//AP8AAAAAAAAAAAAAAAD//f4AAQEA/f////8A/wAA/wAA/f7/AAAADAwG/Pz+AP7/AQEBAf//AAEAAf8A/v8AAAAAAP//AgIB/f7/AQEA/v4AAAAA/wAA/wAA/wAAAAAAAAAAAwUC//8AAP//AgAAAQAB/wD/AwAA/v8AAAAAAAAA/v//AQAAAAAAAAAA/f8AAAAAAQEA/wABAgEAAAAA/gIBAP7/AQEAAQAAAP8AAAAAAgAAAAEAAP8A/v//AAAAAQAA/wAAAAAA/v8AAAAA/wAAAgEB/wEAAAAA/gEAAgAA//8AAwEAAP8AAAD/AAABAP///wAAAAAAAAAA//8AAwEA/f8A/wAAAAAA/wAAAAAAAAAAAAAAHhMK8vP5Af7/EQMB/f7/7vz++v8ABAAA/AD/AQAACQIBCgEBBQEAAwEAAAAAAQAA/v8A/QAA9P7/AAAAISMU5ur0+vr8Af7//////v7/AP8A/wAAAP//AgAA/wAAAwEAAgAAAAAAAP8A/wAA/gAA+v7/+v8AAAAAFhcN//z9+vr9/f3+//7//v7/AP8AAwD//f8AAQAAAP///wAAAQAA/wAA/v8A/wD//f8A/P8A+///AAAAFhQM+/z9AP3/Af7//P3+AP//////AQABAQD///8A////AAAB/v///wAA/v///wAA/v8A/P///P8AAAAAFRML/vz9/Pz+AP//AP4AAQD//v7/AAAAAP8AAAEAAP//AAAA/wAA//8A/f///wAA/v8A/f8A/f//AAAAExEK/f3+/fz+AgD/AQAA/f7/AQAA/v7/AAAAAQAA//8A/wD//wAA/v4AAAAA/wAA/P///v///P4AAAAAExEJAP3+/f3///////////8AAQAAAf//AQAA/wAA/v//AAAAAAAB/P7//wAAAAAA/v///f8A/f//AAAAEA4I/v3+//7/Af8A/v//AQAAAP//AAAA/wAAAP///wABAP///v8AAAAAAAEA/f////8A/wAA/P7/AAAADw0H/v3//f3+AAAAAQAAAQAA/v7/AAAAAQAA/wAAAf///v8AAQEA/gAA//8AAAAAAAAA/gAA/wAAAAAABwcD//7//v4AAQD/AAAAAgAB/wD/Af8A/v//AQEBAP///gAA//8A/wAAAgEA/wAA/wAAAAAAAAABAAAAAgMBAQAA/v7/AgEA//8AAgEA//8A////AAAA/wAAAgEB//7/AAEA/v8AAAAAAQEA//8AAAAA/wEBAAAAAQMBAP//AP8AAQAAAQAAAAAAAAAAAP///wAAAQAA/wAAAP8A/wAAAQAA/wD/AAAB/////wABAAEAAAAAJhkN7fD3APz+EQMB////9f3//v8ABgEA+/8A9v7/+f7/AwAACgMBCwIBBQEAAQAAAAAAAQEABQIAAAAAFSQX4Ofy+Pf7AP3+Af///v7//wAAAQAA/v7//wAA/wAAAQAAAAAAAgAAAQAAAAAA/wAA/gAA/P//AAAAGh0R9/f7+fj8/Pz9/v3/AgD//f3//wAAAgAAAAAA/wAAAP///wAAAP8A/gAA/wD//v8A/P8A/P//AAAAHRoP+Pn8+/r9//7+/P3/Av////8AAQD///8A//8AAQAA/wD/AAAA/wAA/f7//wAA/P8A/v8A+///AAAAHhkO+fn8+/v9/v3/Af//AAAA/v7/AQAA/////v8AAgEA/f7/AQAA/gAA/f//AgEB+/3//AD//v8AAAAAHRgN+vn9+Pr8//7/AP//AQAA//8AAP//AgEA/v8A/v8A//////8AAAAA/wAA/f///wAA/f8A/f//AAAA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OCoXzdjq/f//CQEBDgIACgIBAwEAAQAAAAAAAAAA//8A/v//+/8A+P//9f3/+f8AAwAADAMBDAQBAAAANToj0tvr6Ov0Av//BAAAAf//AwEBAwAA////AAAAAAAA/v8A/gAA/gD/+/4A/gD//wAAAAAA/f8AAAAAKSob6+vy8/L3AP8AAwD/AP8AAwEA//8A////AwEB/f7/AAAA/v///gAA/f///gAB/f///f8A+/7/AAAAKSgZ7u309/X4AwABAAD///7/AQAA//7/AAEAAP8AAAAA/f7/AAEA/v8A/wAA/f7//gAA/gAA+v7/AAAAKCUX7+71+Pb5AgEAAgAA//8A/v7/AgAA/v//AQAAAAAA//8A/v///wAA/f8A/gD//v8A/f8A/P//AAAAKyYX6+z09/b5AQAAAQAAAAAAAf//AAABAAAAAf///gAA//8A/v////8A/gD//wAA/v8A/f8A/f//AAAAJiMW7+719/f5AgAAAAAAAP8AAQEA//7//wAAAQAA//8A/v//AQEA/f8AAAAA/f////8A/f8A/f//AAAAJyMW7e70+Pb6/wAAAgAAAP8A/wD/AQAAAQEA//8A//8AAAAA/wAA/////v7//wEB/v///wAA/f7/AAAAIyIV7u719/b5BAIB/v8AAP//AQAAAAABAAD/AAAA/v8A////AQAA/gAAAP8AAAEA/v8A/wAAAAAAAAAA/gcFAvz9Av//AgAAAQEA//8AAgEA/v8AAQAAAQAAAAAA/v////8AAQEA//8A/wAA/gAAAQEBAgEAAAAA+gICAfz9AQD/AgEBAgEBAQAAAQAAAAAA////AgIB//8A/////wAA/v8AAQAAAAEAAAAAAAAAAQEBAAAA+gEBAv3+AQD/AgICAQAAAAAAAgAAAAAAAAD///8AAQEB////AAAA/v8A/wAAAQAA/wAA/v//AgIBAAAAGRMK7PD4/f3+AgAAAgAACgIBDQIBBAEAAwEAAf8AAQAA/QAAAAAA////+f8A9f3/9P3++/8A/wAAAAAALiYV5Onz/fv9A///Af8AAf//BAEBAQAAAgAAAgD///8A/gAA//8A/wD/+/8A/f//+/8A/f8A+///AAAAFxcO/fr8+/r9Av//AP////7/Af8AAgEA////AgAA/wAA//8A/wD//f8AAAAA+///+/4A/QAA/P//AAAAExIL/Pv9Av3+AwEA/P3/AgAAAP//AP8AAQAA/v//AAAAAAAA/wAA/v///v8A/f///v8A+v///f4AAAAAEhIK/Pv9AP7+AP4ABAIA//7/AP8AAgEA/v//AAAA//8A/v//AQAB/wD//f8A/f8A/f7//v///QAAAAAADg8J/Pr8BQEBAP//AQAA////AQAAAAAA//7/AAAA/wAA/v//AP8A/wAA/f8A/v///wAA/f8A/v//AAAADA4J/vv9AP/+AQAAAwEB//7//wAAAf//AAAAAAAA/f7/AAEBAQD//f4AAAEA/v8A/v///P8A////AAAADA0I+/r9BAH/AgAAAQAA/f7/AQABAAAA////AAAA/wAA////AAAAAAAAAAAA/v8A/f///wAA/f8AAAAACQoG/vz+Af/+AQEBAgAA/////wAAAgAAAgEA//8A/f7/AQEBAAD//wAB/v7/AAEA/v8A/wAA/wAAAAAAAQUD//3+BQEBAQAAAQEA////AAAAAQAA//8AAP//AAEB/////wAAAP8A/wEAAP8AAAEA/v8AAQEBAAAA/AH/AP4ABAEAAwIBAP8AAAEAAf8A/wAAAwEA/f4AAgEA/v//AAAA/v8AAAAA/wAAAAAAAAEBAgEAAAAA+gEBAP7/AwEAAgAAAQAAAQAA/wAAAP//AAEBAP//AQEB//////8A/wEAAP8AAAAA/f8AAAEAAQAAAAAAGhIJ8/P5Av8ACQEA+P//+P3/BAAACgMBCQEABQEBAgAAAQAAAAAA/wD//v8A+/8A9/7+7fv/9f7/AAAANycV5ur1/Pv9Av//AP//AP8AAgAAAQD/Af8AAwEAAAAA//8AAgEA//8A/QD/+v8A+///+v4A+v//AAAAGBQM/vz+/fz9Af7//v7/AgD/Af8A/wAAAf//AP8AAAEA//8A/////wAA/f8A/QAA/P///P7//AAAAAAAEhAK//3+Af//Af//Af8A/v7//v7/AQAAAQAAAQD//v8A/wAA////AAAA/f8A/f///P8A/gAA/P7/AAAADw4IAP////3/BAEA/v7/////AgAAAP8AAAAA/v//AAAAAAAA/f7/AAEA/v8A/f///v8A/gAA/P7/AAAADg4IAP3+/f3/BQIAAP8AAAAAAf///v8AAAD///8AAAAA////AAAA/v8A/f///gAA//8A/gAA/f//AAAADgwI/P3+Af7/AgAAAAAAAAD///7/AQAAAAAAAAAAAAAAAAAA/f7//wAA/f8A/wD//v8A/v///v8AAAAACwsH/v7+AP7/AwEB////AgEAAP8AAQAA/v//AAAA/////wAB/////wAAAP8A/gAA/v///v8A/f//AAAACgoG/v3+Af8AAgEAAAAA////AQAAAgAA/wAA/v8AAAD/AP8A/wAAAQAA/gAA//8A/wAAAAAA/gAAAAAAAwUC/v4AAwD/AAABAwEAAP8AAQH///8A//8AAAAAAAAA////AQEA//8A/P4AAgEA/wEAAQABAAEAAAAA/gEA//8AAv8AAAEABQEA/gAAAQAAAP8AAAAA/v//AAAAAQAAAQEA//8A/gAAAAAAAAAA//8AAQEBAAAA/AEAAQAAAgAAAgEAAQAA//8AAAAAAQAAAAAAAQAA/f7/AgEA/f8A/v//AgEB/wAAAAAAAAAA/gAAAAAAHhIJ8fP5BAAAEAMB//8A9f3+9v3//P8ABgIADAIBBwEABAEBAAAAAP//AQEA/f8A+v3/8/7/8P3/AAAAMSUV5uv0/fv9A/////////8A////AAAAAQAAAwAAAgAAAQAA/wAAAP8AAAEA+P//9/8A/P3/+///AAAAHBcO/fv8/fz+//3+AP7///////8AAgAA/v//AgAAAAAA//8AAQAA/gD//v8A+/8A+////P8A/f//AAAAExAKAP//AP3+Af8AAf///v7/////////AQAAAAAA//8AAQAA/v///gAA/f8A/gAA/v//+v4A/f//AAAAEA8JAP7+Af8AAf//AP8AAP//AP//AQEA//7//v8AAP8A/wEAAP8A/v///gAA/v///f8A/f8A/gD/AAAADw4I//3///7/AgAA////Af///wAAAP8AAAAA////AAAA/////wAA/v8AAAAA/f///f8A//8A/f//AAAADQ0I//7+Af8AAP//////AgAA//8AAQAAAAAA/v//AQAA/f////8A/wAA//8A/f///wAA/wAA/P7/AAAADgwH/f7/Af//Av8A/v//AAAAAgAAAQAAAAD/AAAA/v4AAAEA/f7//wAA//8A/wAA/wAA/v///f8AAAAACgkFAP//AP//AQAAAP8AAP///wAAAP8AAgEB/v///wAA////AAAAAAAA/wAAAP8A/gAA/wAAAAAAAAAAAwUDAQD///7/AgAAAQEB////AAAA//8AAgEAAAAA////AAAB/v//AP8A/gAAAAAAAAAA/wAAAQEBAAAAAAMBAP//AQAAAQAAAQAAAAAAAQAA//8AAP//AAEB////AAEBAP//AAAA/wAA//8AAQEB/f//AAAAAAAAAQQCAP7/AQAAAAAAAgAAAQEAAP8AAAAAAAAAAAAAAP//AQEB/P7/AwEA/v8A/gAAAQAA/wAA/gAAAAAAIRUK8fL5BP8AEAIAAgAA/v8A+P7/9f7/+P7//v//CQIBDAIBBQEAAgAAAQEA//8A+/7/8f7/+P8AAAAALCQV5+v0/Pv9A/7/AP///v7/AgEA/P7//v8A/wAAAgAAAgAAAgEAAAAAAQAA+P//9v///v4A/f7/AAAAHRkP//z9+fn8AP///v3///3+AAAAAAAAAP///wAAAQAA/v8AAAAAAAD//f8A/wAA+v7/+v8A/P7/AAAAGBQL/v3+AP3/AP///v3+AP8AAgAA/////v//AP8A/wEAAP8A/////gAA/gAA//8A+v7//gAA+/7/AAAAFxML/Pz9Af//AP4A/v7+//8AAgAA////AQAA/v7/AAAA/wAA/////f8AAAAA/P///gAA/P4A/v//AAAAFRIK/f3+/fz+AP8AAQD/AP8AAQAA//7//gAAAgD//v8A//8AAAAA/v//AAAA/P8A/gD//P4A/v//AAAAFREJ+/z+/v3/AgAA/v//AQAAAP////7/AQEB////AAAA/v////8AAAEA/P4A/////wAA/f8A/f//AAAAEg8I/v3//f3+Af////8AAAAAAAAAAQD///8AAAAAAP8A/gAA////AAAA//8A/f///wAA/gAA/P7/AAAADgwGAP4A//////7/AAAAAP//AQEBAP//AQAA/v8AAAAA////AAAA/wAA/gAAAAAA//8A/v8AAQEAAAAACAgE//7//P3/AwEAAAAA/v//AgAAAP8AAAAA/v//AQEBAAD/AAAB/f//AP8AAQEA//8A/wEAAAEBAAAAAQIBAQAAAP//AQEBAP//AAAAAgAA/v8AAgAA/wEA//8A////AQAAAQEB/v///v8AAAEA/v8AAQEBAAAAAgMB////AQAAAP8AAwEA/v8AAAAAAP//AQEBAAD///8AAQAA/f8AAQAAAAEA//8A/v//AAEB/wAAAAAAJhgM7vH4Av3/DwIAA/8A/v//AgIB/P7/+P8A9P3/+f7+AQABDAMACwIBAgAAAgAA/P8A8f3+/gIBAAAAMyoY3uby+Pf7Af7+Av8AAf//AAAA/P8A/wAA/f7/AAAAAAD/AQABAQAAAQD//QAA+/8A/P///f8AAAAAIR4R+/n8+Pf7+vv+Af////7/AAD/AP8AAP8A/wD//wAAAP8A/v//AQEB/v///AAA/P7//f8A+v//AAAAIhsP+vr9+/r8/Pz+//7/AQAA/v7/AgAA/v//AP8AAAAAAQEA/v8A/f////8A/f8A/v///P8A/P//AAAAIRoO+Pr9/Pr9/v7+/v3/AQEA/v7/AgAA/v8AAQAA/////wAA/v//AAAA/v8A/P///v8A/gAA+/7/AAAAHxkO+fj7/Pz+/f7///7/AQAAAP//AQEA//4A/v//AAAA/f7/AQAA/wAA/wAA/f8A/gD//P4A/v//AAAAHBcN+fn8+/z9/v3//v//AwAAAQEAAP8A//8A/v////8AAQAA/wAA/////wAA/P7//gAA/gAA/f//AAAAHBUM+fr9+/r9/P7+AQAAAQAA//8AAP//AgEB/v//AAAAAAAA/f7//wAA//8A/wAA/wAA/P7//f//AAAAGhML+fv9+/v9/v7/AQAA/v//AgAAAAEBAQAAAP///v8A////AAAA/wAA/wAA/v8AAAAA/wAA/wAAAAAADwsF+vz+/v7//v8AAP//AgEB////AQAA/wAAAP8AAgEA/f8AAP///wAAAAAA/v8A/gAAAgEBAAAAAAAACAUB+/3//v8AAgEAAAAAAAAAAP8AAQEAAQAA//8AAAD///8A/wAA/wAAAQAA/v8A/wAAAAEAAQABAAAABAUC/f3+/v4AAwIBAP//AwEA/P8AAgAAAAAAAQEA/v4A/wD/AAAA//8A/wAAAQAA/wAA/wAA/wAAAAAARC4XzdruCQH/CP3+AwAAAgEAAQAA/gAAAAAA+/8A9f3/9f3+/gAABQEBCwIBBwEAAgEA+f//AwIBAAAARD0iydfr7fD3//7+A/8AAv//AAAAAAAAAP8A/gAA/f////8A/gAAAP//AQAAAAAA/gAA/QAA/P//AAAAQTUd3uXy7vH4/fz+AAD///7/AQAAAwAA/v8AAAAAAP///f8A/////wEAAP8A/P8A/gD//P8A+/7/AAAAQjIc3+jy8PP5//3/////AQAAAP7/AQAAAAAA//8AAAD///8A/wAA/v///v8A/QAA/v///P4A/AD/AAAAQC8a4ejz8fT6/v7+AwEB/////v7/AQAAAAAA//////8AAAAA//8A/gD//f8AAP8A/QD//P4A/QD/AAAAPy4a4ejz8PT5AP8A////AP//AAAAAQAAAAAAAP8AAAD//P4AAAAA/////wAA/gAA/f7//f8A/f//AAAAPi4Z4Ojz7/P5AAAA//7/BQIB/wD/AP8AAAAA/f7/AgEA/f4AAAD//gAA//8A/f7//gAA/f8A/v//AAAAPS0Z4Ojz8fX5AP8A/v7/AQAAAQAA/wAAAQAA////AAAAAQAA/P7//wAA/wAAAP8A/f///gAA/f8AAAAAOSkW4en08/b6//8AAP//AQAA/v//AQAAAQEBAP///wAA//8A/v//AQAA/gAA//8A/gAA/wAA//8AAAAAHhYK6fH5//3+AgEB/f7/AwEBAAAAAAD///8AAgEA/wAA//8A////AAAA/gAAAAAA//8AAQEAAAEBAAAAHAsB6fb9+P0BAwIBAQAAAwEA/wAAAAAAAP8A/wAAAQAAAQAA/v///wAA/gAAAQAAAQAB/f//AQEBAAAA/gH/+Pv+BwMCAwEBAQEAAgAA/wAAAgEAAAAA//8A/////wAAAQEB//7//gAAAAAAAAAA//8AAAEAAAAAQy4Xy9js//7/DQD/BAAAAgIBAQAAAwEAAwEB/////wAA+P7/9P3/9v3/AAAACQIBCgIACQMBBwMBAAAAMjkiw8/l9ff7/P//AAD/Bv8ABAAAAgAA//8AAAEA//8A/f///f///v8A/wAA//8AAQEA//8A/AD/AAAANjAd3ODt9Pf7AgAAAAD/AP4AAwEAAP//AP8AAAD/AAAB/v///f7//gAA/wAA//8A/P///QAA+/4AAAAANy4a4OPv9vj7AgEBAf//AAAAAf8AAQD/AP8AAAAAAAAA/v///v///v8B/f//AAAA/P///f8A/P7/AAAANCwZ5Obx+Pn8/v//AQAAAf8A////AgEA//8A////AAAA//8AAAAA/f///v8A/v8A/f///f8A/v//AAAANCsZ4ubw+Pn8//8AAwEA/v8AAf//AAAAAP8AAAAAAAAA/f///////wAA//8A/v8A/gAA+/7//v//AAAAMyoY4+Xw+Pr8AQAB//8AAQAAAAD/AQAA//8AAAAA/v//AQAA/gAA/////v8A/f8A/v///f8A/v//AAAAMykY4uXw+Pr8AAEBAP//AgEB/v7/AQEAAf8A/wAAAP///wAA//8A/gAA/v//AAAA/P7/AAAA/P7/AAAALyYW5Ofx+fr9/gAAAQAAAgAA/wAAAwEA/f7/AQEBAP///v8A/wAA/wAA/////wAA/v8AAAAA/wAAAAAADw8I9vX6/v7/AgEB/wD/AwEB/v7/AQEAAAAAAP8AAQAA/v//AQEB/wAA/////v8AAAEAAAABAAAAAAAAHQwB5fT9/P8BAwIBAQAAAgEAAQAA/v8AAgEA/v8AAgEA/f7/AQEA/v8AAAAA//8AAAEA/v8AAQEAAAAA/wEA/Pz/BAIABAICAQEAAAAAAP8AAgEAAAAA//8AAQEA//8A/v//AQAA/wAA/v8AAQEA/v8AAQEAAAAAOCsYzdjq/f7/BgAACwEA/gAA+wAAEQMBCQIBAgEA/v7//wAA+v7/+P8A8/z++v8AAwEACwIBDQUBAAAANzsk0dvr5unz/P//AwEABQAAAv8ABQEAAf8AAgEAAAAA/v///P8A/////QAA/P4A/gAAAAD//f8AAAAALS0c6ery8vH3/v//AwEAAP4ABAEA////AQAAAQAA//8A/v7/AAEA/f7//f8A/gAA/v//+/8A/QAAAAAALCkZ7e309vT4AP8A/wAAAv//AQAA////AQAAAP8A/wAA/f7//wAA/////wAA/P4A/gD//f8A/P//AAAAKiYY7u71+Pb5AAAAAP//AQEBAP7/AQAA////AAAAAAAA////AP8A/P///v8A/gAA/P7//gAA/P7/AAAAKicY7u70+fb6AAAA//////8ABAEAAP8A/v///wAAAP8A/gD//v4AAQAA/P///wAA/f7//P8A/wD/AAAAKCQX7u719/b5AAAA/wAAAwAAAQAAAAAA//8A/v//AgAA/P//AQAA/f7//wAA/v8A/gD//f4A/f//AAAAKSUX7e70+ff6//////8AAQAAAQAAAQAA//8AAAAA/v///v8AAgEA/f7//wAA/f8A/wAA/v///f7/AAAAJSIW7u/1+ff6AgD//gAAAAAAAP8AAQEAAf8A/v///wAA//8AAAAA/v///wAA//8A/wAAAAAA/wAAAAAAAQkGAvz9Av//AP//AQEB////AgEBAAAAAf8AAAEA/////wAAAP8A/f//AQAA/f8AAAAAAQEAAAEBAAAA/QMCAPz9AgAAAgIBAgABAQEAAQAA////AQAA/wAAAQAA/f//AP8AAAAA/wAA/v8AAQEAAAAAAAABAAAA/AMBAv7/Av//AwIB/wAAAQAAAgEBAAAAAP///v8AAAAA////AAEBAP///gAA/wAA//8AAQAA/gAAAAAAHhUL7fH4/f3+AP8AAP//AgEBAQAAEwQBCwIBAQAAAQAA/v///gAA/v8A+///9f3/9P3/+wAA/v//AAAAMigX4efy+/v9/v7//v7/BQEABQAAAgAABQEAAwEA//8AAAAA/v///v8A/P8A/f//+v8A/P//+v7/AAAAGBkP/Pn8/fv9/v7+//7/AwEAAf8AAQAAAv//AAAAAP8A/wAA/v///v8A/v///QAA/f8A/P//+v7/AAAAExQM/vv9Af7+AQAA//3/AgEA////AP8AAP//AQAA/wAA//7//gAA/v4A/gD//f8A/f///f8A+v7/AAAAExIL/fv9Af//AwD/AP8AAQAA/v//AgAA//8AAAD/AP8A/P7/AAEA/v4A/gD//f8A/f7//P8A/v//AAAAEREK/Pv9AwD/Af8AAgEA//8AAP//AP8AAAAAAQAA/f7//v///wAA//8A/QD//v4A/f///wAA/f//AAAAEA8K/Pz9AP7+BAEB/wAAAgAA////AP8AAQEA//////8A/v8A/////f7/AAAA/gAA+/7///8A/v//AAAADQ8J/fv9Av//AQAAAAAAAQAAAAAA////AQAA//8A/wAAAP///v8A/wAA/////gAA/v7//gAA/f8AAAAACgsGAP3+AgAA//8AAgD/AQEB////AgAA/v8AAQAA/wAA//8A/////P//AAAA//8A/wAA/wAA/v8AAAAAAwYDAf//AgAAAQAAAwEA//8AAAAAAQAAAAAA/v//AgAA/f8AAAAAAAAA/v///wAAAAAB/wD/AAABAAAA/AEAAQD/BAEBAwAAAAAAAQEBAQAAAQAA/v//AQAA/wAA//8A/v///wAAAP8A/gAAAAAAAAAAAAEAAAAA/gMCAf8AAv//AQEAAwAAAAAAAAAAAAAAAP8AAAAA/wAA////AQEB/P7/AQAA/wAA/v//AAAB/wAAAAAAIhYK8fL5AP7/CgIB9f3/+v7//wAADQMBDgIBBQEAAAD/AP8AAQEA/v8A//8A/P//9/7/7vz+8/0AAAAAOikW4unz/fv+AP7+AQAAAP//AP8ABAEAAwEAAgAAAgAB/v///////wAA/f8A/v//+/8A+P7/+P3/AAAAGRgN//z+/Pr9Af//////Av8A////AQEAAwAA//8A//7/AAAA/wAA/f7//f///wAA/f8A+v//+v7/AAAAEhILAf7///3+AgD///8AAP//AP//AwAA/v8AAQAA/v7/AAAA/v///v8A/f///v8A/f8A+////f//AAAAEBAKAP7+AP7/AwEA//4AAQD/AP8AAAD/AgAB/v////////8A/f///v8A/f7/AAAA+/7//wAA+/7/AAAAERAJ//3////+Af8ABAIBAQAA//7/AAAAAAD//v8A/////v4A/v//AAAA/f///f7//f8A/f8A/gD/AAAADw4I/vz/AP//AwEAAgAAAAAAAAAAAP//AQAA/v8A/v//AAAA/f7///8A/f///v8A/////P8A/v//AAAADQ0HAP7/Af8AAP//AQAAAgEAAQAAAAAA//8AAAD//v8A/v7//gAA//8A/////f8A/v///wAA/P7/AAAADQwH/v3+AQAAAgAAAP//AQEBAP//AQAA/wAAAAAAAAAA//8A/v///f7//v8A/wAA/v8A/wD/AAABAAAABgcD//7/AwEAAQAB////AgEAAAAAAQAAAP///v8AAAEB//7//wAA/gAAAP///wAA/v8AAQEAAAABAAAA/wMBAP//AgAAAgEBAP8AAQD/AAAAAQABAgEA/f//AP8A/v///wAAAAAA//8AAAAA/wAAAAAAAAAAAAAAAAQCAP//Af8AAQEBAP//AwIBAAAAAP//AQAAAAEB/v7/AAD//wAB/v7//////gAAAQEB/v//AAAAAAAAIhUL9PT6Av//EQQB//4A9v7/9P3//f//BwIBDAIABgEBAwD/AAAAAP8A/wAA//8A+///+P7/8P3/AAAALCUV5ev0/vv9Av8AAQD///7/AAAA//8AAP//AQAAAwEAAQAA//8AAP///v8A/f8A/P//+v8A+P7/AAAAGBcN/v3+/Pv9//7/Af7/AQAA//7+/wAAAgAA//8AAQAA/v7//////wAA/v8A/gAA/P7/+/7/+v//AAAAFBML/v3/Af//AwD///8A//7+Af8AAQEA/v7/Af8A/wAA//////8A/P7//v8A/f///gAA/P7/+v7/AAAAFhML/f3+Af//AgAAAP////8AAQD/AP8A//8AAAD/AP8A/f7//gAA/f7//////f8A/f///P8A/P7/AAAAExEJ/v3/AgD/Af8AAAAAAgAAAgAA/v////8A////AAAA/v///f4A/v///v8A/f///f7//P8A/v//AAAAExAJ/f3+AP7/BAIB////AQAAAgEBAP//AP8A/f//AAAA/f7//v7//wAA/f8A/f7//wD//v8A/P8AAAAAEQ4H/f3/Af//AP8AAgEAAQAAAAD///8BAwH//f4A/wD/AAAA/P3///8A/gAA/f7//f////8A/f//AAAADg0H/v3///7/AwIA//8ABQIB//8AAAD///8A////AAAA/P7/Af8A/gAA/f//AP8A/gAA/wAA/v8AAAAACQgE//7/AQEAAP//AgAA/wAAAQAAAQAAAAAA/f7/AQEBAQAA/////f7//P8A/wAAAQAAAAAAAAAAAAAAAQQCAQAAAQAAAwAA/wAAAgAAAAEAAf8AAAEA/f7/AQAA//8A/v///wAA/wAA/v8AAAAAAAAA/v8AAAAABAUC////AQAAAgAAAgABAAEA////AgEB////AP8A/wD/AAAB/f7/AAAA/wAA/////wABAAD//wEBAAAAJxcL8fL5Av7/EwUCAf//AAAA+P7/8/z/+P//AQABBwEACgIABAAAAgAAAQAA//8AAAD//wAA/wAAAAAAFCEU5+v0/fv9Av7/AgAA/////f7//wAAAAAAAP8A////AgEB////Af8A/v///wAA/v8A/P//+f7/AAAAFhkO//z+/fv9/P3+Av8A////Af////8A/wAAAP//AAAA/v//AP8A+/3//wAA/v///gAA+/7/+/4AAAAAGhgN+/v9//7/Av//AQAA//7/////AP//AP8A/v////8A//8A/P7//wD//f7//gAA/f4A+/7//QD/AAAAGhYN+vv9Av//////Av8AAP//AAAAAQAA/f7/AQAA/v7/AQAA+f3+/v8A/v///f8A/f7//f8A+///AAAAGxUM+/z9AP7/Af8AAQEAAQAAAQAAAP//AP8A/wAA/v7//P7+/f4A/v///f///f4A/f///v8A/f//AAAAGRQL+fv9Av//AQAAAAAAAgAAAQAAAP8AAAAA/v////8A+/3+//8A/P7//v///v///f8A/f////8AAAAAFRIK/fz+/v7/Af//AgIBAgEA//7/AgEB/v////8A/f7//f////7//wAA/f7//f8A/f7//wEA/f4AAAAAFhAI+vz9//8AAf//AQEBAQAAAQAAAP//AQEA/f4AAQAA/P7//v///v8A/////gAA//8A/gAA/v//AAAADgoG/P3+AAAAAP8AAgEAAQAAAgEA/v8AAP///v8AAAAA/////v8A/v///wAA//8A/gAAAAAAAP8AAAAABwcDAP///v8AAQAAAgEAAP8AAAAAAQAA/v//AAAAAAAA/v8AAP////8A/wAA/gAAAAAA/f8AAQEAAAAABQQC////AQAAAQAAAQABAQEA////AAAAAgAA/f8A////AQAA/wAA/f8AAAAAAQAA/////gAA/wABAAAALx0O7O/3Av7/EwQBBAAAAAAA/v8A/f//9/7/8vz/+///AAAACwIBBwAABAAAAgEAAP8AAgEABQIAAAAAFicX4Oby+/n8Av7/AwD///4AAAAA/P7//wD//f8A//8A////AgEA/v7///8AAQAA/wAA/v//+/8AAAAAHR8R9vb7+/r9AP//Af7/AP///v////8A/v7//////wAA//8A/v///////v8A/f7//gAA/P8A+v3/AAAAJR8R9Pf7/vz9AwAA/v7/AP//////AP8AAAAA/////v8A//7//f//+/3/AAAA+/7//v8A/f//+v7/AAAAJR4Q9ff8/fz9AQAABQEA/v8AAP//AP8A/wD///4A/f///v7//v///P7//P3//f8A/gD//P8A/v8AAAAAJBwP9ff7/f3+AwAAAQAAAQAAAQAAAAAAAP///v///f4A/P3+/v7//P7/+/7//wAA/P4A/gD//f7/AAAAIxsP9Pf7//7+Af8AAQEAAwEBAf//AAAA/v8AAP//+/7//v7//f8A/P3+/f7//v8A/f///f8A/f//AAAAJBoO8vf7/v3/Af//AgEAAQABAQD/AQAAAAAA/v///f4A/f7//f7//P7//v///v8A/v///f8A/f7/AAAAHxcM9vj8/f7+//8AAwEAAQABAQEAAf///f4A/wD///8A/P3+/wAA/v8A/P7/AAAA/v8AAAD//wAAAAAAFQ4H9/v+/P3+AgEBAgAAAAAAAAAAAAAAAgAA/v///f7//wAA/v8A/v////8A//8AAAEA/v8AAAEAAAAADggD+vz+/v8A/wAAAwEBAQEAAP8AAAAAAgEA//8A/f//AP8A/gAA//7//v///wEBAP8A/wAAAAAAAAAACwgD+/z//f//AAAAAgEAAQAAAQAAAAAAAQAA/v//AAAB/////wAA//8AAAAA/f////8AAAEA//8AAAAASDAY0d3vCgEAEAIABAEAAf8A/v////8A/f//+v8A9v3/9f7//f//Af8ADAIABwIBBQEAAv8ABgMAAAAANz0jx9bq8fP5BP//BAAAAP7//v///v////8A/gAA/f///v8A/v///v8AAP//AQAA//8A/f///P8AAAAAQDce3OTx9fX6Af////7/AP///v7///8A////AQAA/wAA/v8A/f7//P7//v///P4A/wD/+/7/+v4AAAAARjUc3eby+Pj7BAEB//7//v//AP///v7///8A/////wAA/v7//P7//f7//f8A/f7//QAA/f7/+///AAAARDMc3eby+fn8AwEABAEB/v////7/////AP8A/////P7//f4A/P7+/P3//P7//gAA/f8A/f7//P//AAAARjMc3ufy9ff7BQIBAgEAAgAAAAAAAAAAAP8A/v7//v//+vz++fz+/P7//f///v4A/f///P8A/f7/AAAARTIa3ufz9vj7AwIBAgAABAIBAwEBAAD///8A+/3//f7/+/3+/P3/+/3+/f8A+/3//v///gAA/P7/AAAARzIb3Oby9Pf7AgEABAIBAQAAAgEA//8A/////v7//f7/+/3//f7//v///f8A/P7//f////8A/f//AAAAQC0Y3ujz8/b7AwIBAQAAAQAAAQAAAQAA/f//AP8A/P7//v7//v8A/v///f//AP8A/f///gAA/v8AAAAAKBoM5/D5+/z+BQMB//8AAgEAAAAAAP8A/f7/AQEA/f7/AAAA/v8A/f7/AQEA/v4A/gD//P8AAwEBAAAAJA8C6fb+9f0AAwEBAwIBAQEAAP8AAQAAAP8A/QD/AP8A/wAA/f7/AAAA//8A/wD//v8AAQEBAAAAAAAABAMA+v3/AwEBAgEAAgEBAQEAAgABAQEA//7//v8A/wD//wAAAP8AAQEA/P7/AAAB/wD///8A/wAAAAAASTAY093vAwH/EgMBCAEBAP///////f7///8AAQEA/gAA+/8A9P7/9Pz//f7/BwEACwIBBgEABwIAAAAASUkptMbh+/v9BP8AAP7+AP////4A/f7+/v8AAgAA/gAAAAEB/wEA+vz+/P7//v8A/////v///P8AAAAAUEIkytTo/Pz+AgAA/v7+/v3//v7//f3+//8AAQEAAAAAAQAAAAEB+Pz+/P7//f7//P7//P//+f4AAAAAVkEiz9jr//7+AQAA/f3///7//v///Pz+AQAA/////wAA/f8AAAAA+Pz+/v7/+/7//v8A/P//+/7/AAAAVkAiz9nrAf//AgEB+vz+AwAA/gD//f3/AgAA/f7//v8A/f7++fz//f7/+v3+/f8A/v///P8A/P7/AAAAWEEiztjr////AgAA////AgEBAgEABgMC/v///f7//P3+9vr++vz+9vr9/f7//gAA/f///f8A/f7/AAAAVz8hzdnrAP//AgEB/v7/AAEACQUCBgIB/v8A/f7/9vn99/v9+vz++Pz+/f3//QAA/f7//v8A/f//AAAAVz8hytfq/v3+AQEB/v7/AQEABAIBAwIB/v7/+/3/+/z++/3+/P7/+/3//f7/AAAA/P7//wAA+/7/AAAAUzsfytjq/P3/AAAA//7/AAAAAgIB//7//f7/AAAA/f7//f7//f7//v///wAA/f7//wAB/f7//wAAAAAALSAP4ur1////AgEC/wD/AgAB/////wAA//////8A/v//AP8A/P7/AAAAAAAA/f7//wAA/wAAAAEBAAAAJQ8C4fP9+f0ACAUCAAAAAQEBAP//AQAA/wAA//8AAAAA/////v8AAAAA/f7/AAEAAAAA/v8AAAEAAAAABgMB+fz+//8ABgQCBAIBAQAAAAAA/wAA//4AAQH///8AAAAA/v8A/v///v8AAQAA/wAA/wAA/wAAAAAAc04oq8TgAgAA//v+EQMBDQUC+/v+/P3+AAAAAwEAAwICBAMBAQIB9/7/7fv+9fv++vv+CQH/DAMBAAAAZFgw3uTw0Nzt8PP6A/8ABwMB+vv9+vv9AQAAAwIBAwEBBAQCBAMB/AAA8/n98/n9+/3/AP///P//AAAAZE8r8vD22uLw7PP6Av//AwIB+Pn8+fv+/v//AwEABAMCBQMBAwIC/gD/9fn+8vn8+v3//gAA+/7/AAAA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`;function py(){let e=atob(fy),t=new Uint8Array(61440),n=0,r=0,i=0;for(let a=0,o=0;a<e.length;a+=3,o+=4)t[o]=n=n+e.charCodeAt(a)&255,t[o+1]=r=r+e.charCodeAt(a+1)&255,t[o+2]=i=i+e.charCodeAt(a+2)&255,t[o+3]=255;let a=new ni(t,20,12,64);return a.name=`Meridian Hall indirect irradiance`,a.minFilter=a.magFilter=O,a.wrapS=a.wrapT=a.wrapR=C,a.generateMipmaps=!1,a.needsUpdate=!0,a}var my;async function hy(){try{let e=Uint8Array.from(atob(dy),e=>e.charCodeAt(0)),t=new Blob([e]).stream().pipeThrough(new DecompressionStream(`deflate`)),n=new Uint8Array(await new Response(t).arrayBuffer());if(n.length!==696320)throw Error(`Incomplete solar map`);my=n}catch{console.warn(`Static sunlight unavailable`)}}var gy=`
varying vec3 vCourt;
uniform highp sampler3D uExchange;
uniform sampler2D uSolar;
uniform vec2 uPerson;
uniform float uIndirect;
// Both the receiver height and the lateral offset matter under a low arcade.
// Compare before averaging to avoid detached shadows across depth breaks.
float illuminated(vec3 p){
 vec2 uv=vec2((p.z-.6*p.x+32.)/40.,(p.y+.75*p.x+4.)/17.);
 float x=(p.x+6.-.056)/12.;
 vec2 q=uv*vec2(1280.,544.)-.5;
 vec2 f=fract(q);
 vec2 t=(floor(q)+.5)/vec2(1280.,544.);
 vec2 d=1./vec2(1280.,544.);
 vec4 b=vec4(texture2D(uSolar,t).r,texture2D(uSolar,t+vec2(d.x,0)).r,
   texture2D(uSolar,t+vec2(0,d.y)).r,texture2D(uSolar,t+d).r);
 vec4 a=smoothstep(vec4(x-.002),vec4(x+.002),b);
 return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
`,_y=`
 // A moving grazing reflection of the open colonnade in burnished limestone
 // aggregate. Use local stone variation to break up the edge, not painted shine.
 vec3 eye=normalize(cameraPosition-vCourt);
 float finish=diffuseColor.r;
 vec2 tile=fract((vCourt.xz+vec2(5.95833,28.))*1.090909);
 float edge=min(min(tile.x,1.-tile.x),min(tile.y,1.-tile.y));
 float polish=smoothstep(.001,.034,edge)*(.42+smoothstep(.19,.47,finish)*.58);
 vec3 R=reflect(-eye,vec3(0.,1.,0.));
 vec2 hit=vCourt.zy+R.zy*max(0.,(4.42+vCourt.x)/max(.05,-R.x));
 float col=abs(mod(hit.x+4.6,4.)-2.);
 float outside=smoothstep(.16,.96,col)*smoothstep(.2,1.3,hit.y)*(1.-smoothstep(5.,7.7,hit.y));
 float fres=.035+.965*pow(1.-clamp(eye.y,0.,1.),5.);
 float endLight=smoothstep(-29.,-25.,vCourt.z)*smoothstep(.84,.996,-R.z);
 float amount=max(outside*smoothstep(.12,.43,-R.x),endLight*.41)*polish*fres;
 outgoingLight+=vec3(.67,.77,.84)*amount*.32;
`;function vy(e,t){let n=new oc(my??new Uint8Array([255]),my?1280:1,my?544:1,me);n.needsUpdate=!0;let r={uSolar:{value:n},uExchange:{value:py()},uIndirect:{value:1},uPerson:{value:new U}},i=new Set;return e.traverse(e=>{if(!(e instanceof Y))return;let t=e.material;if(!t||t.transparent||i.has(t))return;let n=e.name===`Red signinum`,a=e.name===`Bronze fillets`;if(t instanceof ys&&t.envMap&&e.name!==`Bronze oculus`){i.add(t),t.onBeforeCompile=e=>{e.vertexShader=`varying float portico;
`+e.vertexShader.replace(`#include <project_vertex>`,`
        #include <project_vertex>
        portico=smoothstep(-2.5,-.8,(vec4(mvPosition.xyz-viewMatrix[3].xyz,0.)*viewMatrix).z);`),e.fragmentShader=`varying float portico;
`+e.fragmentShader.replace(`#include <opaque_fragment>`,`
          outgoingLight*=1.-.70*portico;
          #include <opaque_fragment>`)};return}if(!(t instanceof Tf||t instanceof Ef))return;i.add(t);let o=t.onBeforeCompile.bind(t),s=t.customProgramCacheKey();t.customProgramCacheKey=()=>s+`daylight-v2-`+(n?`pavement`:a?`inlay`:`other`),t.onBeforeCompile=(e,t)=>{o(e,t),Object.assign(e.uniforms,r),e.vertexShader=`varying vec3 vCourt;
`+e.vertexShader.replace(`#include <project_vertex>`,`
        vec4 localCourt = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          localCourt=instanceMatrix*localCourt;
        #endif
        vCourt=(modelMatrix*localCourt).xyz;
        #include <project_vertex>
      `),e.fragmentShader=gy+e.fragmentShader.replace(`#include <lights_fragment_end>`,`
        vec3 nCourt=normalize(normal*mat3(viewMatrix));
        float sunlit=illuminated(vCourt+.025*nCourt);
        // The 3.4 m lintel occludes fill. Cool sky faces warm reflected light.
        float mouth=1.-smoothstep(-3.2,.72,vCourt.z);
        float harbour=1.-smoothstep(-5.4,4.4,vCourt.x);
        float skyView=mix(.065,.18+.56*harbour,mouth);
        float garden=1.-smoothstep(-28.,-19.,vCourt.z);
        skyView=max(skyView,garden*.88);
        vec3 q=(vCourt+.16*nCourt+vec3(5.,0.,28.))/vec3(10.,8.,32.);
        vec3 bounce=texture(uExchange,q).rgb*2.;
        irradiance=vec3(.82,1.02,1.31)*skyView*(.92+.20*nCourt.y)
                    +bounce*uIndirect;
        // A reading lamp by the two tags has a short warm falloff.
        vec3 lampDelta=vec3(4.40,1.99,-14.05)-vCourt;
        float lux=1./(1.+6.*dot(lampDelta,lampDelta));
        irradiance+=vec3(2.6,1.48,.72)*lux*(.5+.5*max(0.,dot(nCourt,normalize(lampDelta))));
        // Attenuate light entering high inside the deep doorway.
        sunlit*=1.-.45*smoothstep(-1.35,.55,vCourt.z);
        ${n||a?`
        // A continuous penumbra approximation from the reader's projected axis.
        vec2 fp=vCourt.xz-uPerson;
        vec2 line=vec2(1.,.6)/.75;
        float h=clamp(dot(fp,line)/dot(line,line),.05,1.56);
        float sil=length(fp-h*line);
        float size=mix(.27,.126,smoothstep(1.12,1.64,h));
        sunlit*=mix(.08,1.,smoothstep(size-.065,size+.105,sil));
        float rail=length(vec2(vCourt.x+1.59,mod(vCourt.z+.125,1.15)-.575));
        float base=length(vec2(vCourt.x+4.42,mod(vCourt.z+4.6,4.)-2.));
        float ao=(.41+.59*smoothstep(.03,.24,rail))*(.26+.74*smoothstep(.5,1.08,base));
        ao*=1.-.81*smoothstep(3.88,4.58,vCourt.x);
        float plinth=length(vCourt.xz-vec2(0,-19.15)-line*.92);
        sunlit*=smoothstep(.79,.88,plinth);
        ao*=.21+.79*smoothstep(.36,1.25,length(vCourt.xz-vec2(0,-19.15)));
        irradiance*=ao;
        `:``}
        reflectedLight.directDiffuse*=sunlit;
        reflectedLight.directSpecular*=sunlit;
        #include <lights_fragment_end>
      `),n&&(e.fragmentShader=e.fragmentShader.replace(`#include <opaque_fragment>`,_y+`
#include <opaque_fragment>`))}}),e=>{r.uIndirect.value=+!!e,r.uPerson.value.set(t.position.x,t.position.z)}}var yy=552,by=375,xy=e=>Math.max(0,Math.min(1,e));function Sy(){let e=37,t=()=>(e=Math.imul(1664525,e)+0x3c6ef35f>>>0)/4294967296,n=document.createElement(`canvas`);n.width=960,n.height=366;let r=n.getContext(`2d`);r.fillStyle=`#e4bc77`,r.fillRect(0,0,n.width,n.height);for(let e of[!0,!1]){r.save(),e&&r.transform(0,1,1,0,0,0);let n=e?366:960,i=e?960:366;for(let e=0;e<2700;e++){let e=(t()-.5)*n*2,a=t()*i;r.fillStyle=t()<.5?`#fff8c7`:`#5f2d0a`,r.globalAlpha=.025+.085*t(),r.fillRect(e,a,t()*n,t()**4*3+.4)}r.restore()}for(let e=0;e<2400;e++)r.fillStyle=t()<.5?`#55260741`:`#fff6ba8c`,r.fillRect(t()*960,t()*366,t()**4*4+1,t()+.3);return n}function Cy(e){let t=e.getContext(`2d`);if(!t)return()=>{};let n=Sy(),r=(e,n,...r)=>{let i=t.createLinearGradient(e,0,e+n,0);return r.forEach((e,t)=>i.addColorStop(t/(r.length-1),e)),i};function i(e,i,a){if(!t)return;t.save(),t.translate(e,0);let o=(e,n,i,a=!1)=>{t.fillStyle=a?r(-e,2*e,`#422012`,`#ad6828`,`#ffe6ab`,`#c18437`,`#8c4d18`,`#572a13`,`#2c190e`,`#bc7d30`):r(-e,2*e,`#8c511f`,`#f4cf8c`,`#ffe6a8`,`#e7b775`,`#c48141`,`#73401e`,`#4b270a`),t.beginPath(),t.roundRect(-e,n,e*2,i,Math.min(e,i/3)),t.fill()};o(13,12,396,!0);for(let e of[7,385])o(16,e,25,!0),o(19,e+8,6,!0);o(i,30,360),t.save(),t.clip(),t.globalCompositeOperation=`multiply`,t.globalAlpha=.5,t.drawImage(n,0,0,2*i,360,-i,30,2*i,360),t.restore();for(let e of[45,361])t.fillStyle=r(-i,2*i,`#372a1d`,`#54777c`,`#1c4047`,`#0f2326`,`#221610`),t.fillRect(-i,e,2*i,14),o(i+1,e-3,4,!0),o(i+1,e+13,4,!0);let s=a%(Math.PI*2);Math.cos(s)>0&&(t.fillStyle=`#4b291733`,t.fillRect(Math.sin(s)*i,63,1.5,297));for(let e=1;e<i;e+=3)t.strokeStyle=`#5b310d90`,t.lineWidth=.9,t.beginPath(),t.ellipse(0,385,e,e*.16,0,0,Math.PI),t.stroke();t.restore()}function a(e){if(t){t.save(),t.translate(136,210),t.fillStyle=`#5d331a`,t.strokeStyle=`#995225`;for(let e of[-1,1]){t.save(),t.scale(e,1),t.beginPath(),t.moveTo(0,89),t.bezierCurveTo(49,75,82,57,86,0),t.stroke();for(let e=0;e<7;e++){let n=e*.19+.15;for(let e of[-1,1])t.beginPath(),t.ellipse(86*Math.sin(n)+e*6*Math.sin(n),86*Math.cos(n)+e*6*Math.cos(n),10,3,-n+e*.65,0,Math.PI*2),t.fill()}t.restore()}if(e){t.font=`italic 22px Georgia, serif`,t.textAlign=`center`;for(let[e,n]of[`ἐπειδή μοι`,`πολλάκις`,`ἐπέστειλας`].entries())t.fillText(n,0,e*29-45)}else{t.fillStyle=`#763112`,t.fill(new Path2D(`M-18 -63H18V-57H14V-33C14 -25 35 -30 35 -9Q35 14 13 37V43H18V48H-18V43H-13Q-35 14 -35 -9C-35 -30 -14 -25 -14 -33V-57H-18Z`)),t.strokeStyle=`#763112`,t.lineWidth=4,t.stroke(new Path2D(`M-14 -49C-49 -63 -53 -39 -29 -18M14 -49C49 -63 53 -39 29 -18`)),t.strokeStyle=`#dfb774`,t.lineWidth=1.8,t.stroke(new Path2D(`M-32 -18H32M-35 -8H35M-34 -4H34M-23 20H23M-21 24H21`)),t.fillStyle=`#dfb774`;for(let e=-2;e<=2;e++)t.beginPath(),t.ellipse(11*e,8,4,8,Math.PI/4,0,Math.PI*2),t.fill()}t.restore()}}return(o,s)=>{let c=o*yy/by,l=Math.sqrt(1024+(yy-c)*8/Math.PI),u=272+c,d=500-u*.5;t.setTransform(e.width/1e3,0,0,e.height/420,0,0),t.clearRect(0,0,1e3,420),t.save(),t.translate(d,0),t.drawImage(n,0,0,u,340,0,40,u,340),t.fillStyle=r(0,u,`#9053245b`,`#fffbc346`,`#fffadc16`,`#6e361541`),t.fillRect(0,40,u,340),t.fillStyle=`#793619aa`;for(let e of[51,55,365,369])t.fillRect(0,e,u,1.3);a(s);for(let e=0;e<o;e++){let n=Math.floor(e/25),r=e%25,i=266+yy/15*n,a=Math.min(u-i,23+Math.sin(e*378)*3);if(a<=0)continue;let o=81+r*10+Math.floor(r/5)*5;t.fillStyle=r%5==0?`#9f3f1e`:`#41291ac9`,t.fillRect(i,o,a,2.8),t.fillStyle=`#603a1a66`,t.fillRect(i+1,o+3,a*.7,1)}t.fillStyle=r(0,70,`#291205e0`,`#572a127a`,`#71390700`),t.fillRect(0,40,70,340),t.fillStyle=r(u-38,38,`#71390700`,`#572a1266`,`#291205b9`),t.fillRect(u-38,40,38,340),i(-29,36,.44),i(u+l-3,l,(Math.sqrt(1024+yy*8/Math.PI)-l)*2*Math.PI/8),t.restore()}}var wy=[`w`,`s`,`a`,`d`,`arrowup`,`arrowdown`,`arrowleft`,`arrowright`],Ty=e=>e instanceof HTMLElement&&(e.isContentEditable||!!e.closest(`input, select, textarea, button, a[href], summary, [role="slider"], [role="button"]`));function Ey(t){let n=t.createGain();n.gain.value=0,n.connect(t.destination);let r=t.createBuffer(1,6*t.sampleRate,t.sampleRate),i=r.getChannelData(0),a=()=>Math.random()*2-1;for(let e=0;e<i.length;e++)i[e]=a();let o=t.createDelay(.2);o.delayTime.value=.066;let s=t.createGain();s.gain.value=.24;let c=t.createBiquadFilter();c.frequency.value=1850,o.connect(c).connect(s),s.connect(o),s.connect(n);function l(e){let i=t.createBufferSource();i.buffer=r,i.loop=!0;let a=t.createBiquadFilter();a.type=`lowpass`,a.frequency.value=e;let o=t.createGain();o.gain.value=0;let s=t.createStereoPanner();return i.connect(a).connect(o).connect(s).connect(n),i.start(0,Math.random()*5),{pan:s.pan,gain:o.gain}}let u=l(360),d=l(1650);function f(e,i,a,s,c,l,u=!1){let d=t.createGain(),f=t.createStereoPanner();f.pan.value=a;let p=d.gain;if(p.setValueAtTime(0,e),p.linearRampToValueAtTime(i,e+Math.min(.018,s*.08)),p.exponentialRampToValueAtTime(1e-5,e+s),d.connect(f),f.connect(n),f.connect(o),u){let n=t.createBufferSource();n.buffer=r;let i=t.createBiquadFilter();i.type=`bandpass`,i.Q.value=1.6,i.frequency.setValueAtTime(c,e),i.frequency.exponentialRampToValueAtTime(l??c,e+s),n.connect(i).connect(d),n.start(e,Math.random()*4),n.stop(e+s)}else{let n=t.createOscillator();n.frequency.setValueAtTime(c,e),l&&n.frequency.exponentialRampToValueAtTime(l,e+s),n.connect(d),n.start(e),n.stop(e+s)}}function p(e,n,r){let i=t.currentTime,o=(r?1.28:1)*(1+.09*a());f(i,.055*e,n,.112,139*o,58*o),f(i,.36*e,n,.118,415*o,186*o,!0),f(i+.043,.095*e,n,.146,1830*o,880*o,!0)}let m=-1,h=NaN,g=.42,v=-1,y=t.currentTime+4,b=0,S=0;return{context:t,rub(){f(t.currentTime,.045,.18,.098,3080+270*a(),960,!0)},volume(e){n.gain.setTargetAtTime(e?3.2:0,t.currentTime,.025),h=NaN,v=-1},update(n,r,i,o,s){let c=t.currentTime,l=s===`compare`||s===`measure`,m=(1-.69*r/e.length)*(l?.48:1),C=.5+.27*Math.sin(.72*c)+.23*Math.sin(1.16*c+2),w=-.69*Math.cos(o);u.pan.setTargetAtTime(w,c,.085),d.pan.setTargetAtTime(w*.86,c,.085),u.gain.setTargetAtTime(m*(.11+.11*C),c,.18),d.gain.setTargetAtTime(m*(.014+.075*C**2),c,.18);let T=Math.abs(r-h);if(h=r,!l&&T>0&&T<Math.min(.55,e.speed*n*2+.01)){let e=Math.floor(g/.71);g+=T,Math.floor(g/.71)!==e&&p(1,e%2?-.13:.13,!1)}let{first:E,last:D,step:O}=x,k=Math.floor((Math.min(i,D)-E)/O+1e-8)+1;if(k===v+1&&v>=0&&!l){let{x:t,z:n}=_(i),a=e.approachZ-r-n;p(.85/(1+.16*Math.hypot(t,a)),.88*Math.sin(Math.atan2(t,a)-o),!0)}if(v=k,c>y){y=c+19+a()*6;let e=977+a()*75;f(c,m*.011,w,.42,e,e*.66),f(c+.32,m*.006,w,.47,e*.87,e*.53)}if(r>16&&c>b&&!l){let e=-.5*Math.cos(o),t=3620+a()*980;f(c,.038,e,.17,t,t*.6,!0),S=(S+1)%4,b=c+(S?.15+a()*.065:1.9+a())}},dial(){let e=t.currentTime;e<m+.067||(m=e,f(e,.08,0,.1,2240,960,!0),f(e,.022,0,.08,1120+a()*55))},chime(){let e=t.currentTime;f(e,.057,0,2.5,438),f(e,.027,-.11,1.95,661),f(e,.019,.15,1.26,1199),f(e,.009,0,.58,1974)}}}function e2(e){return()=>(e=Math.imul(e,1664525)+0x3c6ef35f>>>0)/4294967296}function t2(e,t,n){let r=document.createElement(`canvas`);r.width=e,r.height=t,n(r.getContext(`2d`));let i=new pl(r);return i.colorSpace=on,i.wrapS=i.wrapT=S,i.anisotropy=1,i}function n2(){let e=e2(912);return t2(512,512,t=>{t.fillStyle=`#dbc6ac`,t.fillRect(0,0,512,512);for(let n=0;n<22e3;n++){let r=e()*512,i=e()*512,a=.25+e()**4*(n<950?60:4);t.fillStyle=e()>.37?`rgba(255,245,212,.104)`:`rgba(110,67,41,.08)`,t.beginPath(),t.ellipse(r,i,a,a*(e()+.23),.23,0,Math.PI*2),t.fill()}for(let n=0;n<570;n++)t.fillStyle=`rgba(78,44,22,.3)`,t.fillRect(e()*512,e()*512,1.2*e()+.3,1.6*e())})}function r2(e){let t=t2(256,256,e=>{e.fillStyle=`#1e485a`,e.fillRect(0,0,256,256),e.translate(128,238);for(let t=-2;t<=2;t++)e.save(),e.rotate(t*.39),e.scale(1,1-.132*Math.abs(t)),e.beginPath(),e.moveTo(0,0),e.bezierCurveTo(-5,-120,-70,-150,0,-219),e.bezierCurveTo(70,-150,5,-120,0,0),e.fillStyle=t%2?`#b66130`:`#dfa548`,e.strokeStyle=`#ffd695`,e.lineWidth=3,e.fill(),e.stroke(),e.fillStyle=`#fbe2a1`,e.fillRect(-2,-196,4,190),e.restore();e.beginPath(),e.arc(0,0,22,0,Math.PI*2),e.fillStyle=`#e5b45f`,e.fill();for(let t of[-238,1])e.fillStyle=`#d58848`,e.fillRect(-128,t,256,16),e.fillStyle=`#ffd98e`,e.fillRect(-128,t+7,256,3)});return t.repeat.x=e,new Ef({map:t})}function i2(){let e=new fl(Array.from({length:6},(e,t)=>{let n=document.createElement(`canvas`);n.width=n.height=96;let r=n.getContext(`2d`),i=r.createImageData(96,96);for(let e=0;e<96;e++)for(let n=0;n<96;n++){let r=2*(n+.5)/96-1,a=2*(e+.5)/96-1,[o,s,c]=[[1,-a,-r],[-1,-a,r],[r,1,a],[r,-1,-a],[r,-a,1],[-r,-a,-1]][t],l=s/Math.hypot(o,s,c),u=Math.atan2(o,c),d=Math.sin(16*u)*.018+Math.cos(29*u)*.009,f=Math.sin(14*u)>.22?1:.16,p=(e,t)=>Math.exp(-(((l-e+d)*t)**2)),m=.008+.1*(1-l)+.72*f*p(.19,6)+.18*p(.34,14)+.06*Math.sin(u*7)+.87*p(-.07,23)+.72*p(.64,37)+.67*p(-.4,46)*f+.11*Math.cos(u*16)*p(-.18,3),h=(e*96+n)*4;i.data[h]=255*m,i.data[h+1]=255*(m**2*.63+Math.max(0,m)*.37),i.data[h+2]=255*Math.max(m,0)**2.2,i.data[h+3]=255}return r.putImageData(i,0,0),n}));return e.needsUpdate=!0,e}function a2(){let e=e2(39783);function t(t){let n=Float32Array.from({length:t*t},()=>e()-.5);return(e,r)=>{let i=e*t/576,a=r*t/576,o=Math.floor(i),s=Math.floor(a),c=(o+1)%t,l=(s+1)%t,u=i-o,d=a-s;return(n[s*t+o]*(1-u)+n[s*t+c]*u)*(1-d)+(n[l*t+o]*(1-u)+n[l*t+c]*u)*d}}let n=t(10),r=t(28),i=t(98),a=t(280),o=Float32Array.from({length:36},()=>e()-.5),s=new Uint8ClampedArray(1327104);for(let t=0;t<576;t++)for(let c=0;c<576;c++){let l=(t*576+c)*4,u=o[Math.floor(t/96)*6+Math.floor(c/96)],d=n(c,t),f=r(c,t),p=i(c,t),m=a(c,t),h=e()-.5,g=Math.abs((c+.5)%96-48),_=Math.abs((t+.5)%96-48),v=48-Math.max(g,_)+m*.9+p*1.2,y=Math.max(0,1-v*.72),b=Math.max(0,1-Math.abs(v-1.6)*.8),x=Math.max(0,1-Math.abs(d+f*.23+p*.13+m*.068)*110),S=22*u+21*d+17*f+15*p+12*m+6*h+(h>.492?43:0)+32*x+10*b-41*y;s[l]=147+S,s[l+1]=81+S*.84+14*f,s[l+2]=64+S*.78+18*f,s[l+3]=255}return new oc(new Uint8Array(s.buffer),576,576)}function o2(){let e=uy(`paving`)??a2();return e.wrapS=e.wrapT=S,e.repeat.set(2,32/5.5),e.offset.set(1/12,0),e.generateMipmaps=!0,e.minFilter=A,e.magFilter=O,e.needsUpdate=!0,e.colorSpace=on,e}function s2(e){let t=new cf(11,32);t.rotateX(-Math.PI/2),t.translate(0,0,-12),t.setAttribute(`uv1`,t.getAttribute(`uv`));let n=new Y(t,new Ef({map:o2()}));n.name=`Red signinum`,e.add(n);let r=[],i=[],a=[];for(let e of[-1,1])for(let[t,n]of[[1.85,.017],[1.89,.006]]){let o=r.length/3;for(let a of[-28,4])for(let o of[-n/2,n/2]){let n=t*e+o;r.push(n,.001,a),i.push(n/11+.5,(4-a)/32)}a.push(o,o+2,o+1,o+1,o+2,o+3)}let o=new ss;o.setAttribute(`position`,new J(r,3)),o.setAttribute(`uv1`,new J(i,2)),o.setIndex(a);let s=new Y(o,new Ef({color:0xc39554}));s.name=`Bronze fillets`,e.add(s)}function c2(t){let n=Math.PI,r=e2(1773),i=e.shelfX,a=new ra,o=[];function s(e,n,r){let i=[],s=[];return o.push(()=>{let a=s.length;if(!a)return;let o=new hc(n,r,a);o.name=e,o.instanceMatrix.array.set(i);let c=new q;for(let e=0;e<a;e++)o.setColorAt(e,c.setHex(s[e]));t.add(o)}),(e,t,n,r,o,c,l,u=0,d=0,f=0)=>{a.position.set(e,t,n),a.scale.set(r,o,c),a.rotation.set(u,d,f),a.updateMatrix(),i.push(...a.matrix.elements),s.push(l)}}function c(e,t){let n=e.getAttribute(`position`),r=[];for(let e=0;e<n.count;e++){let i=t(n.getX(e),n.getY(e),n.getZ(e));r.push(i,i,i)}return e.setAttribute(`color`,new J(r,3)),e}let l=t2(256,128,e=>{e.fillStyle=`#e8ddd2`,e.fillRect(0,0,256,128);for(let t=0;t<1100;++t){e.strokeStyle=r()<.5?`#411f1026`:`#fff5db52`;let t=r()*300-85,n=128*r();e.beginPath(),e.moveTo(t,n),e.quadraticCurveTo(t+50,n+4*r()-2,t+105,n+r()),e.lineWidth=.18+r()*.9,e.stroke()}}),u=t2(32,128,e=>{let t=e.createLinearGradient(0,0,0,128);for(let[e,n]of[[0,`#ffebbc`],[.09,`#b98648`],[.18,`#ffffde`],[.33,`#e9b168`],[.47,`#82421c`],[.68,`#673013`],[.93,`#ffeb99`],[1,`#fff9dd`]])t.addColorStop(e,n);e.fillStyle=t,e.fillRect(0,0,32,128)}),d=t2(64,64,e=>{let t=e.createRadialGradient(32,32,0,32,32,32);t.addColorStop(0,`#ffe3aeff`),t.addColorStop(.22,`#ffb54388`),t.addColorStop(1,`#fb681100`),e.fillStyle=t,e.fillRect(0,0,64,64)}),f=t2(128,128,e=>{let t=e.createRadialGradient(64,64,0,64,64,64);for(let[e,n]of[[0,`#311709`],[.23,`#301608`],[.32,`#af652b`],[.42,`#f5ca8b`],[.92,`#fff5da`],[1,`#b0753d`]])t.addColorStop(e,n);e.fillStyle=t,e.fillRect(0,0,128,128),e.lineWidth=1.9,e.strokeStyle=`#724118de`,e.beginPath();for(let t=0;t<480;t++){let n=t*.073,r=16+t*.1;e.lineTo(64+r*Math.sin(n),64+r*Math.cos(n))}e.stroke()}),p=t2(256,128,e=>{let t=e.createRadialGradient(128,18,0,128,18,140);t.addColorStop(0,`#ffac59`),t.addColorStop(.42,`#62250e`),t.addColorStop(1,`#170c07`),e.fillStyle=t,e.fillRect(0,0,256,128);let n=e.createLinearGradient(0,0,0,128);n.addColorStop(0,`#0c0401de`),n.addColorStop(.22,`#0c040100`),n.addColorStop(1,`#0c0401f8`),e.fillStyle=n,e.fillRect(0,0,256,128)}),m=t2(64,128,e=>{let t=e.createLinearGradient(0,0,0,128);t.addColorStop(0,`#bc7a37`),t.addColorStop(.22,`#fff1c2`),t.addColorStop(1,`#ffdda2`),e.fillStyle=t,e.fillRect(0,0,64,128),e.fillStyle=`#923a24`,e.beginPath(),e.arc(32,13,6,0,n*2),e.fill(),e.fillRect(8,24,48,1.5),e.strokeStyle=`#50230f`,e.lineWidth=2;for(let t=0;t<6;++t){e.beginPath();for(let n=9;n<54-r()*12;n+=2.5)e.lineTo(n,38+t*12+r()*8);e.stroke()}}),h=s(`Cedar cases`,c(new _l,(e,t,n)=>.65-.74*e+.3*t+.13*n),new ys({map:l,vertexColors:!0})),g=s(`Burnished fittings`,new _l,new ys({map:u})),_=s(`Recesses`,new cf,new ys({map:p})),v=s(`Shelf lights`,new _l,new ys({color:new q(5,1.8,.22)})),y=s(`Lamp bloom`,new cf,new ys({map:d,blending:2,transparent:!0,depthWrite:!1})),b=c(new yl(1,1,1,8,1,!0),(e,t,n)=>(.23+.85*Math.max(0,e*.79+n*.61)**4+.15*e)*(.56+.84*t)),x=c(new vl(1,8),(e,t)=>.84+.57*t+.15*e),S=s(`Papyrus`,b,new ys({map:l,vertexColors:!0})),C=s(`Papyrus ends`,x,new ys({map:f,vertexColors:!0})),w=s(`Cataloguing slips`,new cf,new ys({map:m,side:2})),T=25/16,E=5911070,D=0xe2a755,O=3546903,k=new q,A=[0xdfb472,0xd49651,0xfad897,0xf5c884,0xdcb27c,0xffe4b6];for(let t=0;t<=16;++t){let a=-2.5-t*T,o=a-T*.5;h(i+.24,2.8,a,.57,5.56,.106,E),h(i-.058,2.8,a,.046,5.43,.078,8408623);for(let e of[.17,.965,3.615,5.34])h(i-.042,e,a,.145,.11,.16,O),g(i-.046,e+.024,a,.148,.017,.166,D);if(g(i-.109,3.64,a,.121,.035,.056,D),t===16)break;h(i+.28,.51,o,.55,1.02,T,E);for(let e of[-.355,.355])h(i+.009,.52,o+e,.03,.741,.643,O),h(i-.005,.52,o+e,.018,.696,.592,6567967),g(i-.042,.774,o+e,.059,.045,.074,D);h(i-.012,5.47,o,.23,.255,T,O),g(i-.034,5.508,o,.202,.025,T,D);for(let t=0;t<8;t++){let a=1.035+t*.53;h(i+.261,a,o,.514,.058,1.4625,E),g(i-.001,a+.015,o,.021,.01,1.4625,9458983),_(i+.506,a+.265,o,1.4625,.504,1,t%2==0?0xffffff:5060911,0,-n/2),t%2==0&&(g(i+.14,a+.478,o,.15,.05,.2,D),v(i+.12,a+.45,o,.127,.015,.158,0xffffff),y(i+.035,a+.45,o,.5,.25,1,0xffffff,0,-n/2));let s=t===1&&Math.abs(o-e.shelfZ)<T/2;for(let c=0;c<8;c++){let l=o+(c-3.5)*.168,u=s&&Math.abs(l-e.shelfZ)<.15,d=u?2:r()<.18?0:r()<.41?1:r()<.78?2:3,f=a+.031;for(let e=0;e<d;e++){let s=.044+r()*.035,c=u?i+.013:i-.045+r()*.205,p=t%2==0?Math.exp(-12*(l-o)**2):.06,m=.54+.45*Math.sin(o*1.64+a*.84),h=.15+p*.71+m*.22,_=Math.max(.16,1-3.8*(c-i))*(e===d-1?1:.6),v=k.setHex(A[Math.floor(r()*A.length)]).multiplyScalar(h*_).getHex(),y=.316+r()*.035;if(S(c+y/2,f+s,l,s,y,s,v,0,0,n/2),C(c-.001,f+s,l,s,s,1,v,0,-n/2),e===0&&(u||r()<.09)){let e=u?.251:.14+r()*.067,t=u?.03:(r()-.5)*.43,o=i-(u?.01:.052);g((c+o)*.5,a+.037,l,c-o+.005,.004,.007,0xac784e),w(o,a+.037-e*.5,l,e*.456,e,1,0xfff5dd,t,-n/2)}f+=s*2}}}}g(i-.135,3.64,-15,.039,.035,25,D);for(let e of[-5,-16.6,-24.5]){let t=3.706,n=.78,r=-Math.atan2(n,t);for(let a of[-.23,.23]){h(i-n*.5-.113,t*.5,e+a,.061,Math.hypot(t,n),.052,9986108,0,0,r);for(let o of[.061,3.56])g(i-n*(1-o/t)-.113,o,e+a,.066,.109,.058,D,0,0,r)}for(let r=1;r<13;r++){let a=r*.28;h(i-n*(1-a/t)-.113,a,e,.091,.037,.45,0xa36a45)}}for(let e of o)e()}var l2=Math.PI;function u2(){let e=new yl(.39,.465,6.03,144,5,!0),t=e.getAttribute(`position`);for(let n=0;n<t.count;n++){let r=t.getY(n)/6.03+.5,i=1+.037*Math.sin(l2*r)-.075*Math.abs(Math.sin(n%145*l2/6));t.setXYZ(n,t.getX(n)*i,t.getY(n),t.getZ(n)*i),e.attributes.uv.setY(n,r*2.3)}e.computeVertexNormals();let n=[];for(let e=0;e<t.count;e++){let r=t.getY(e)/6.03+.5,i=t.getX(e),a=t.getZ(e),o=(.62+.64*Math.sin(l2*r))*(.66-.3*i-.42*a+.09*Math.cos(e%145*l2/3));n.push(o*1.13,o*1.23,o*1.48)}return e.setAttribute(`color`,new J(n,3)),e}function d2(t){(function(e){e.fog=new fa(0xffe0b7,.0155);let t=new Cp(0xffefd3,0xbb8178,1.3),n=new dm(0xffe1b5,6);n.target.position.set(0,2,-13),n.position.copy(n.target.position).add(new W(-10,7.5,-6)),e.add(t,n,n.target)})(t),c2(t),s2(t);let n=new Ef({map:uy(`lime`)??n2()}),r=i2(),i=new ys({color:new q(1.09,.64,.28),envMap:r}),a=new ys({color:new q(1.69,.91,.32),envMap:r}),o=new Ef({color:2114648}),s=new Ef({color:7685417}),c=new _l,l=new yl(1,1,1,20),u=new ra,d=[];function f(e,n,r){let i=[];return d.push(()=>{let a=new hc(n,r,i.length);a.name=e,i.forEach((e,t)=>a.setMatrixAt(t,e)),t.add(a)}),(e,t,n,r=1,a=1,o=1,s=0,c=0,l=0)=>{u.position.set(e,t,n),u.scale.set(r,a,o),u.rotation.set(s,c,l),u.updateMatrix(),i.push(u.matrix.clone())}}let p=f(`Arcade • blocks`,c,n),m=f(`Arcade • dressed limestone`,l,n),h=f(`Arcade • bronze profiles`,l,i),g=f(`Arcade • flutes`,u2(),new Ef({map:n.map,vertexColors:!0})),_=f(`Arcade • capitals`,new yl(.677,.417,.96,48,1,!0),r2(12)),v=f(`Entrance • paired leaves`,c,o),y=f(`Arcade • lapis bands`,l,o),b=f(`Arcade • leaf`,c,a),x=f(`Roof • cedar`,c,s),S=f(`Roof • palmettes`,c,r2(30));function C(e,t){p(e,.105,t,1.17,.21,1.17),m(e,.275,t,.575,.132,.575),h(e,.352,t,.56,.027,.56),m(e,.39,t,.504,.069,.504),g(e,3.436,t),m(e,6.46,t,.433,.082,.433),y(e,6.553,t,.421,.12,.421),h(e,6.52,t,.425,.035,.425),_(e,7.09,t),h(e,7.601,t,.691,.077,.691),m(e,7.681,t,.715,.084,.715),p(e,7.859,t,1.42,.282,1.42)}let w=e.tableZ,T=5.27,E=-(T-e.tableY)*Math.tan(e.sunAngle*l2/180),D=(t,n)=>p(0,e.ceiling+.57,(t+n)/2,11,.38,n-t);D(w+1.4,4),D(-28,w-1.4),p(-3.725,8.57,w,3.55,.38,2.8),p(2.925,8.57,w,5.15,.38,2.8);for(let e=0;e<7;e++){let t=-2.6-4*e;if(C(-4.42,t),e===6&&C(3.65,t),Math.abs(t-w)<1.9)for(let e of[-1,1]){let n=5.1-1.4-e*E,r=e*(5.1-n/2);p(r,8.18,t,n,.38,1),b(r,8.04,t,n,.046,1.04)}else p(0,8.18,t,10.2,.38,1),b(0,8.04,t,9.95,.046,1.04);for(let e=1;e<=3;e++){let n=t-e;n>-28&&Math.abs(n-w)>1.3&&x(0,8.31,n,10,.205,.18)}}for(let e of[-4.42,4.7])p(e,8.26,-14.8,1.23,.49,26.4),S(e,8.12,-14.8,26,.22,1.28,0,l2/2);for(let e=-3;e<=3;e++){let t=e*1.13;Math.abs(t-E)<1.5?(x(t,8.28,-10.1,.16,.19,15.2),x(t,8.28,-24.26,.16,.19,7.3)):x(t,8.28,-15.2,.16,.19,25.5)}p(5.34,4,-14.8,.44,8,26.4),p(4.92,6.94,-14.8,.74,2.63,26.4),S(4.505,6.34,-14.8,26.4,.77,.13,0,l2/2);for(let e of[5.72,5.91,6.77,7.91])p(4.52,e,-14.8,.38,.09,26.4),b(4.34,e+.06,-14.8,.072,.04,26.4);p(0,5.7,1.4,10.3,4.6,6.2),p(0,1.7,3.92,10.3,3.4,.16);for(let e of[-1,1]){let t=e*.82;v(t,1.55,3.75,1.635,3.1,.18);for(let e of[-.72,.72])b(t+e,1.55,3.635,.024,2.9,.05);for(let e of[.11,1.31,1.55,2.98])b(t,e,3.635,1.46,.03,.05);for(let e of[.82,2.25])v(t,e,3.62,.84,.84,.1,0,0,l2/4),h(t,e,3.54,.23,.063,.23,l2/2),y(t,e,3.5,.17,.025,.17,l2/2),h(t,e,3.48,.066,.026,.066,l2/2);h(e*.16,1.43,3.52,.063,.31,.063,l2/2),p(e*3.62,1.7,1.4,3,3.4,6.2),p(e*2.12,1.7,-1.61,.22,3.4,.51),b(e*1.995,1.7,-1.56,.035,3.4,.06)}p(0,3.49,-1.6,4.26,.18,.63),b(0,3.37,-1.6,4.06,.056,.45),p(-5,.14,-14.8,.33,.28,26.4),p(-5,.78,-14.8,.37,.136,26.4),b(-4.815,.765,-14.8,.023,.023,26.4);let O=f(`Balustrade`,new sf([[.107,0],[.092,.06],[.063,.09],[.106,.23],[.05,.36],[.087,.4],[.087,.44]].map(([e,t])=>new U(e,t)),10),n);for(let e=0;e<84;e++)O(-5,.28,-1.95-e*.31);let k=f(`Rail • finials`,new ff(1,20,12),a);for(let e=0;e<4;e++){let t=.45-1.15*e;h(-1.59,.45,t,.037,.9,.037),h(-1.59,.062,t,.072,.124,.072),h(-1.59,.845,t,.056,.08,.056),k(-1.59,.948,t,.078,.078,.078)}for(let e of[.19,.84,.95]){let t=e===.95?.048:.018;h(-1.59,e,-1.275,t,3.47,t,l2*.5)}let A=new ys({color:new q(1.28,.74,.33),envMap:r,side:2}),j=new Y(new lf(1.03,3.4,128),A);j.position.set(E,T,w),j.rotation.x=l2/2,j.name=`Bronze oculus`,t.add(j);for(let e of[1.03,1.13,2.66,3.31,3.4]){let n=new Y(new pf(e,e===3.4||e===1.03?.044:.012,6,96),a);n.position.copy(j.position),n.rotation.x=l2/2,t.add(n)}for(let e=0;e<96;e++){let t=e*l2/48,n=2.98;b(E+Math.sin(t)*n,5.255,w+Math.cos(t)*n,.014,.024,e%4==0?.6:.24,0,t),e%16==8&&h(E+Math.sin(t)*n,6.87,w+Math.cos(t)*n,.015,3.24,.015)}d.forEach(e=>e());let M=e2(705),N=[];for(let e=0;e<280;e++)N.push(M()*5.5-4,M()*4+.78,-M()*18-2);let P=new ul(new ss().setAttribute(`position`,new J(N,3)),new al({color:0xffeaba,size:.014,transparent:!0,opacity:.45,depthWrite:!1}));return P.name=`Sunlit dust`,t.add(P),(e,t,n)=>{P.visible=t<16,n||P.position.set(Math.sin(e*.25)*.08,Math.cos(e*.32)*.046,0)}}var f2=-2.35,p2=W,m2=e=>new q(e),h2=[[-3.3,-33.5],[.3,-35],[3.7,-33.9]];function g2(e,t){let n=new Uint8Array(262144);for(let e=0;e<n.length;e++)n[e]=t()*256;let r=new oc(n,256,256);r.wrapS=r.wrapT=S,r.magFilter=O,r.minFilter=A,r.generateMipmaps=!0,r.needsUpdate=!0;let i={value:0},a={t:i,grain:{value:r}},o=`
    varying vec3 positionWS;
    void main() {
      positionWS = (modelMatrix * vec4(position,1.)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(positionWS,1.);
    }`,s=new Y(new ff(214,32,16),new Cf({uniforms:a,vertexShader:o,side:1,depthWrite:!1,fragmentShader:`
        varying vec3 positionWS;
        uniform sampler2D grain;
        void main() {
          vec3 ray = normalize(positionWS - cameraPosition);
          float sun = max(0., dot(ray, normalize(vec3(-1.,.75,-.6))));
          float up = max(ray.y,0.);
          vec3 air = mix(vec3(.81,.91,1.), vec3(.22,.59,.95),smoothstep(0.,.29,up));
          air = mix(air,vec3(.07,.27,.61),smoothstep(.22,1.,up));
          vec2 p = ray.xz / (up+.03)*.032;
          p.y *= 1.7;
          float vapor = .52*texture2D(grain,p).r + .25*texture2D(grain,p*2.4).g
                      + .15*texture2D(grain,p*5.).b + .08*texture2D(grain,p*9.).a;
          air = mix(air, vec3(1.,.96,.86),smoothstep(.52,.85,vapor)*.67);
          air += vec3(1.,.83,.56) * (.28*pow(sun,8.) + 1.2*pow(sun,210.));
          gl_FragColor = vec4(air,1.);
          #include <colorspace_fragment>
        }`}));s.renderOrder=99,e.add(s);let c=new Y(new cf(344,344),new Cf({vertexShader:o,uniforms:a,fragmentShader:`
        varying vec3 positionWS;
        uniform sampler2D grain;
        uniform float t;
        void main() {
          vec3 ray = positionWS-cameraPosition;
          float range = length(ray);
          vec2 p = positionWS.xz;
          float glint = max(0., dot(normalize(ray.xz),normalize(vec2(-1.,-.60))));
          vec2 flow = vec2(.003,-.0015)*t;
          vec2 swells = texture2D(grain, p * vec2(.0035,.0018)+flow*.33).rg;
          vec2 ripples = texture2D(grain, p * vec2(.038,.011) + flow + .017*swells).rg;
          vec2 chop = texture2D(grain, p * vec2(.073,.025) - flow*1.2).ba;
          vec3 sea = mix(vec3(.012,.40,.42),vec3(.018,.19,.48),smoothstep(6.,50.,range));
          sea *= .67 + swells.x*.49 + .35*ripples.y;
          float crest = .5*ripples.x+.36*chop.x+.14*swells.y;
          sea += smoothstep(.52,.8,crest)*vec3(.12,.25,.36);
          sea = mix(sea,vec3(.27,.47,.72),smoothstep(26.,140.,range));
          // Texture filtering averages the smallest waves at a distance.
          // The last band gives their glints a projected, almost fixed width.
          vec2 streak = vec2(atan(ray.x,ray.z)*1.8, 4.*ray.y/range);
          vec2 flashes = texture2D(grain,streak+flow).ra;
          float shine = smoothstep(.66,.84,crest)*(.3+1.1*pow(glint,12.));
          shine += smoothstep(.64,.86,dot(flashes,vec2(.46,.54))) *
                   (.28+.83*glint)*smoothstep(6.,20.,range);
          sea += vec3(1.,.92,.77)*(shine + .8*smoothstep(.78,.91,chop.y)*pow(glint,80.));
          gl_FragColor = vec4(sea,1.);
          #include <colorspace_fragment>
        }`}));return c.rotation.x=-Math.PI/2,c.position.y=f2,c.renderOrder=8,e.add(c),e=>{i.value=e}}function _2(e){let t=[],n=[],r=[],i=new p2(-1,.75,-.6).normalize(),a=m2(9023712);function o(e,o,s,c,l,u=0){e.rotateY(u).translate(s,c,l);let d=e.getAttribute(`position`),f=e.getAttribute(`normal`),p=t.length/3,m=cr.smoothstep(Math.hypot(s,l+9),13,135)*.53,h=m2(o),g=new p2,_=new q,v=e.getAttribute(`shade`);for(let e=0;e<d.count;e++){t.push(d.getX(e),d.getY(e),d.getZ(e)),g.fromBufferAttribute(f,e);let r=Math.max(g.dot(i),0),o=m*(.15+.56*g.z+.24*g.y),s=cr.clamp((d.getY(e)-f2)/6,0,1),c=v?.getX(e)??1;_.copy(h).multiplyScalar((.43+.18*g.y+r*1.2+o)*(.74+.26*s)*c).lerp(a,m),n.push(_.r,_.g,_.b)}if(e.index)for(let t=0;t<e.index.count;t++)r.push(p+e.index.getX(t));else for(let e=0;e<d.count;e++)r.push(p+e);e.dispose()}return{box:function(e,t,n,r,i,a,s,c=0){o(new _l(i,a,s),e,t,n,r,c)},add:o,finish:function(){let i=new ss;i.setAttribute(`position`,new J(t,3)),i.setAttribute(`color`,new J(n,3)),i.setIndex(r),e.add(new Y(i,new ys({vertexColors:!0,fog:!1,side:2,toneMapped:!1})))}}}function v2({box:e,add:t},n){for(let r=0;r<112;r++){let i=(r-56)*.031;if(i>.13&&i<.38)continue;let a=117+8*Math.sin(8*i),o=e=>[-Math.cos(i)*(a+e),-Math.sin(i)*(a+e)-9],[s,c]=o(0);e(9598560,s,-2.95,c,20,2.8,5.6,-i);for(let r=0;r<3;r++){let[a,s]=o(r*8),c=.75+n()*3.85+r*(1.5+Math.cos(i*5.5));if(e(n()>.24?0xffe3bc:0xecad7a,a,f2+c/2,s,6.3,c,5.5,-i),n()>.55&&e(0xffe9cb,a,f2+c,s,7,.34,5.8,-i),n()>.62&&t(new bl(.8,c*1.3,5),4282182,a+3,f2+c*.78,s),r===0&&c>2.5){let[t,n]=o(-3.2);e(4796707,t,-1.05,n,.3,2.2,.94,-i),e(0xffd2a3,t,.16999999999999993,n,.9,.25,2.4,-i)}}}let r=-104;e(0xd2b997,-51,-1.9500000000000002,r,15,2,14),e(0xe6ceac,-51,2.85,r,4.2,8,4.2,-.17),e(0xfff3d8,-51,6.86,r,4.8,.67,4.8,-.17),t(new yl(1.24,1.65,4.5,8),0xffe7bb,-51,9.4,r),t(new yl(1.64,1.4,.48,8),0xffebc9,-51,11.65,r),t(new yl(.69,.82,2.1,12),0xf9e7c7,-51,12.76,r),t(new yl(.92,.95,.6,12),7164743,-51,14,r),t(new bl(1.15,1.36,10),0xc77746,-51,14.9,r);for(let t=0;t<4;t++)e(6373690,-50.62,t*1.5,-101.9,.43,.85,.28)}function y2({box:e,add:t},n,r,i,a){let o=(e,t,o=0)=>new p2(n+i*(e*Math.cos(a)+o*Math.sin(a)),f2+t*i,r+i*(o*Math.cos(a)-e*Math.sin(a))),s=o(0,1.96);e(6897705,s.x,s.y,s.z,.045*i,4*i,.045*i,a),t(new yl(1,.68,.48,12).scale(1.82*i,i,.49*i),7878427,n,f2+.1*i,r,a),t(new yl(1,1,.065,12).scale(1.86*i,i,.5*i),0xffcc8a,n,f2+.325*i,r,a);function c(e,n,r,i){let a=new ss,s=[o(0,r)],c=[];for(let t=0;t<=7;t++)s.push(o(e*(.048+n*t/7),.57+.085*t/7,.25*Math.sin(t*Math.PI/7))),t&&c.push(0,t+1,t);a.setFromPoints(s).setIndex(c),a.computeVertexNormals(),t(a,i,0,0,0)}c(1,1.48,3.85,0xfffcef),c(-1,1.24,3.05,0xffdeb1)}function b2({box:e,add:t},n){e(0xd6ad85,-1,-.23,-38,22,.45,20);for(let e=-3;e<=3;e++)for(let r=0;r<4;r++){let i=n()>.5?0xe2b686:0xdeaf79,a=new cf(1.52,1.48,7,7).rotateX(-Math.PI/2),o=a.getAttribute(`position`),s=new Float32Array(o.count),c=e*1.55,l=-28.75-1.5*r;for(let e=0;e<o.count;e++){let t=c+o.getX(e),r=l+o.getZ(e),i=.97;for(let[e,a]of h2){let o=cr.smoothstep(Math.hypot(t-e,r-a),1.4,2.2),s=cr.smoothstep(Math.hypot(t-e-3.8,r-a-1.5),1.6,2.8);i*=(.32+.68*o)*cr.lerp(.23+.49*n(),1,s)}s[e]=i}a.setAttribute(`shade`,new bo(s,1)),t(a,i,c,.004,l)}for(let[e,r]of h2){t(new yl(1.54,1.5,.44,16),0xc88856,e,.21,r),t(new yl(1.61,1.59,.11,16),0xffe3bf,e,.46,r),t(new yl(1.47,1.48,.06,16),8613430,e,.51,r);for(let i=0;i<28;i++){let a=i*2.4,o=n()>.5?8626739:0xa0a33b,s=n()*1.1;t(new of(.37+n()*.22),o,e+s*Math.cos(a),.48+n()*.33,r+s*Math.sin(a))}}for(let n of[-1,1]){e(0xe1b784,7.9*n,5,-38,2.42,.37,20.2),e(9325859,7.9*n,4.65,-38,2.24,.26,20.1);for(let r=0;r<5;r++){let i=-29.22-r*3.3;e(0xa16c4b,7*n,2.34,i,.11,3.96,2.52),e(0xffd5a6,7*n,2.34,i,.17,3.6,2.24),t(new yl(.31,.39,4.57,12),0xffddae,6.71*n,2.31,i+1.6),e(0xffdcaa,6.71*n,4.45,i+1.6,.84,.26,.84)}}for(let t of[-8,8])e(0xd7b898,t,2.5,-38,2,5,20);e(8673597,0,2.6,-47,18,5.2,.5);for(let n=-3;n<=3;n++)t(new yl(.35,.48,5,16),0xffddae,n*2.6,2.5,-43),e(0xffe7c2,n*2.6,4.8,-43,1,.45,1);e(0xffe4bb,0,5.44,-43,18,.87,2),e(0xbf6945,0,5.89,-43,18,.14,2.06),e(9262380,0,5.15,-43,18,.13,2.05),e(0xffdcaa,0,6.02,-43,18.2,.15,2.17)}function x2(e){let t=594,n=()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0)/4294967296,r=g2(e,n),i=_2(e);return v2(i,n),y2(i,-22.1,-43.5,.93,.37),y2(i,-25,-13.7,1.07,.66),y2(i,-42,-4,1.3,1.29),y2(i,-49,27,1.25,1.8),y2(i,-58,-67,1.62,1.15),b2(i,n),i.box(0xdcb184,-5.56,-1.47,-12.8,2.1,2.65,32.5),i.box(0xffefce,-5.52,-.29,-12.8,2.5,.2,32.6),S2(e),i.finish(),(e,t)=>{t||r(e)}}function S2(e){let t=19657,n=()=>(t=Math.imul(1664525,t)+0x3c6ef35f>>>0)/4294967296,r=2*Math.PI,i=document.createElement(`canvas`);i.width=i.height=512;let a=i.getContext(`2d`);function o(e,t,r,i,s){let c=i*Math.sin(r),l=-i*Math.cos(r);a.beginPath(),a.moveTo(e,t),a.lineTo(e+c,t+l),a.lineWidth=1.25+s*1.25,a.strokeStyle=`#685132`,a.stroke();for(let u=0;u<7;u++){let d=r+(u%2?1:-1)*(.35+n()*.86)*(1-u*.06),f=.18+.129*u,p=e+c*f,m=t+l*f;if(s&&u>1)o(p,m,d,i*(.38+n()*.28),s-1);else{let e=18+n()*29,t=e*(.17+n()*.19),r=Math.round(32+n()*31+(280-m)/18);a.save(),a.translate(p,m),a.rotate(d),a.beginPath(),a.moveTo(0,0),a.quadraticCurveTo(-t,-e*.6,0,-e),a.quadraticCurveTo(t,-e*.55,0,0),a.fillStyle=`hsl(`+(48+n()*34)+` 51% `+r+`%)`,a.fill(),a.beginPath(),a.moveTo(0,0),a.quadraticCurveTo(t,-e*.55,0,-e),a.fillStyle=`rgba(57,59,14,0.36)`,a.fill(),a.restore()}}}for(let e=0;e<3;e++)o(256,458,(e-1)*.68,e===1?205:146,2);let s=new pl(i);s.colorSpace=on,s.anisotropy=2;let c=new yl(.54,1,1,7,1,!0),l=[],u=W,d=new u(0,1,0);function f(e,t,n){let r=t.clone().sub(e),i=new u(n,r.length()+n*.5,n);l.push(new ri().compose(e.clone().lerp(t,.5),new lr().setFromUnitVectors(d,r.normalize()),i))}let p=[],m=[],h=[],g=[];function _(e,t,r,i,a){let o=new pi(i,r,(n()-.5)*1.3,`YXZ`),s=p.length/3;for(let n=0;n<4;n++){let r=n%2,i=n<2?0:1,s=new u(r-.5,i-.1,0).multiplyScalar(t).applyEuler(o).add(e);p.push(s.x,s.y,s.z),m.push(r,i);let c=a*(i?1.52:.32);h.push(c,c*.86,c*.55)}g.push(s,s+1,s+2,s+1,s+3,s+2)}function v(e,t,i,a,o){let s=new u(e,t-.1,i),c=new u(e+.17,a-.65*o,i-.11),l=new u(e-.07,a,i+.05);f(s,c,.16*o),f(c,l,.11*o);let d=n()*r;for(let t=0;t<11;t++){let r=d+2.4*t+n()*.3,i=(1.2-t*.085)*o,a=(.24+t*.13+n()*.32)*o,s=t<4?c.clone().lerp(l,.18+t*.2):l,p=l.clone().add(new u(Math.sin(r)*i,a,Math.cos(r)*i)),m=s.clone().lerp(p,.61).add(new u(.08,-o*.21,0));f(s,m,.073*o),f(m,p,.048*o);for(let i=0;i<5;i++){let a=r+(i-2)*.78,s=p.clone().add(new u(.49*Math.sin(a),.45*n()-.14,.49*Math.cos(a)).multiplyScalar(o));f(p,s,.021*o);let c=(.28+t*.105+n()*.55)*(e<-5?.57:.83);for(let e=0;e<4;e++)_(s,o*(.75+n()*.46),a+e*1.49,n()*1.96-.76,c)}}}for(let e of[-1.7,-8.8,-21.5])v(-5.9,-2.5,e,3.42+n()*.4,1.39);v(h2[1][0],0,h2[1][1],1.38,1.88),v(h2[0][0],0,h2[0][1],1.15,1.23),v(h2[2][0],0,h2[2][1],1.12,1.04);let y=new hc(c,new Ef({color:6505254}),l.length);l.forEach((e,t)=>y.setMatrixAt(t,e)),y.name=`Olive grove`,e.add(y);let b=new ss;b.setAttribute(`position`,new J(p,3)),b.setAttribute(`uv`,new J(m,2)),b.setAttribute(`color`,new J(h,3)),b.setIndex(g);let x=new Y(b,new ys({map:s,side:2,alphaTest:.33,vertexColors:!0}));x.name=`Sunlit foliage`,e.add(x)}var{sin:C2,cos:w2,PI:T2,exp:E2}=Math,{lerp:e4,smoothstep:t4}=cr;function n4(e,t,n){let r=1;for(;r<t.length-1&&e>t[r][0];)r++;let i=t[r-1],a=t[r];return e4(i[n]??0,a[n]??0,cr.clamp((e-i[0])/(a[0]-i[0]),0,1))}function r4(e,t,n,r,i=!1){let a=new ss,o=[],s=n+ +!!i,c=new bo(new Float32Array((r+1)*s*3),3),l=new bo(new Float32Array((r+1)*s*3).fill(1),3);for(let e=0;e<r;e++)for(let t=0;t<n;t++){let n=e*s+t,r=e*s+(t+1)%s;o.push(n,r,n+s,r,r+s,n+s)}a.setAttribute(`position`,c),a.setAttribute(`color`,l),a.setIndex(o);let u=new Y(a,t);return u.receiveShadow=!0,e.add(u),e=>{for(let t=0;t<=r;t++)for(let i=0;i<s;i++)e(t*s+i,2*T2*i/n,t/r,c,l);c.needsUpdate=!0,a.computeVertexNormals()}}function i4(e,t,n,r=20){r4(e,t,r,n.length-1)((e,t,r,i)=>{let[a,o,s,c=0]=n[Math.round(r*(n.length-1))];i.setXYZ(e,o*C2(t),a,s*w2(t)+c)})}var a4=[[1.033,.112,.085],[1.088,.112,.085],[1.135,.121,.092,-.004],[1.184,.134,.105,-.012],[1.245,.145,.122,-.019],[1.295,.151,.115,-.009],[1.346,.163,.094,-.001],[1.378,.174,.079],[1.396,.172,.066],[1.411,.162,.054],[1.424,.137,.045],[1.449,.062,.05],[1.468,.049,.049],[1.531,.052,.055,-.009]],o4=[[.094,.242,.245,.015],[.22,.216,.211,.018],[.42,.188,.166,.011],[.63,.175,.138,.01],[.75,.182,.135,.012],[.85,.184,.14,.013],[.898,.178,.137,.014],[.94,.165,.129,.012],[1,.145,.111,.006],[1.068,.122,.094],[1.09,.12,.09]];function s4(e,t){let n=C2(e),r=w2(e);return r>0?.009*E2(-((t-1.323)**2)/.005)*r*(C2(T2*n)**2-E2(-42*n*n)):0}function c4(e,t,n){let r=new Tf({color:2835112,roughness:.53,vertexColors:!0,side:2});r.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <opaque_fragment>`,`
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.058,.079,.15)*rim*rim*(.42+.58*sunlit);
      #include <opaque_fragment>
    `)};let i=new Tf({color:0xe6ac4d,metalness:.5,roughness:.32});r4(e,n,34,26)((e,t,n,r)=>{let i=1.046+n*.485;r.setXYZ(e,C2(t)*n4(i,a4,1),i,w2(t)*n4(i,a4,2)+n4(i,a4,3)+s4(t,i))}),r4(e,r,56,32)((e,t,n,r,i)=>{let a=C2(t),o=w2(t),s=e4(1.08,1.267+.11*a+.051*a*a-.048*o-.023*Math.max(0,o),n),c=C2(2*T2*(n*5.6+.28*a*n))*.72+.28*C2(2*T2*(n*8+.14*o)),l=C2(19*t+n*1.6),u=.012+.006*c+.004*l*(1-n);r.setXYZ(e,a*(n4(s,a4,1)+u),s,o*(n4(s,a4,2)+u+.011*n)+n4(s,a4,3)+s4(t,s));let d=.78+.16*c+.035*l,f=t4(n,.953,1);i.setXYZ(e,d+.105*f,d+.078*f,d+.045*f)}),r4(e,r,22,14)((e,t,n,r,i)=>{let a=T2*(n-.5),o=C2(t),s=.011+.002*C2(12*t),c=.032+.01*Math.abs(C2(a));r.setXYZ(e,.137+o*c-.047*C2(a)**2,1.249+(.178+s*w2(t))*w2(a),(.109+s*w2(t))*C2(a)-.005);let l=.78-.16*C2(12*t);i.setXYZ(e,l,l,l)});let a=new ia;a.position.set(.137,1.421,.043),a.rotation.x=-.58,e.add(a);for(let[e,t]of[[.026,.006],[.018,.009],[.008,.011]]){let n=new Y(new ff(1,24,8),i);n.scale.set(e,e,t),a.add(n)}r4(e,r,40,8)((e,t,n,r,i)=>{let a=.002*w2(13*n+t+.3*C2(5*t))+.003*w2(2*T2*n);r.setXYZ(e,(.132+a)*C2(t),1.054+.045*n+.003*C2(3*t),(.107+a)*w2(t)),i.setXYZ(e,.6,.62,.7)});let o=r4(t,r,86,26,!0),s=!0,c=NaN;return(e,t,n,r,i,a)=>{if(e===c&&a>1.2)return;c=e;let l=E2(-3.1*a)*(1-t4(a,.74,1.2)),u=t*C2(e-1.12)+.28*l*C2(a*9.2),d=t*w2(e-.53)+.35*l*C2(a*8.2),f=Math.max(-.27,Math.min(.34,n)),p=Math.max(-.27,Math.min(.34,r)),m=Math.abs(f-p),h=-1,g=0,_=0,v=0,y=0,b=0;o((n,r,a,o,c)=>{a!==h&&(g=e4(.094,1.078,a),_=n4(g,o4,1),v=n4(g,o4,2),y=n4(g,o4,3),b=(1-a)**1.65,h=a);let l=1-t4(g,.105,.74),x=b*b,S=(1-r/T2)*.32*x*(.12+.88*t)*(1-t4(a,.1,.26)),C=r+.04+S+b*(.65*u-.05)+.1*C2(4*a),w=C2(C),T=w2(C),E=.62*C2(17*r+.82*C2(5*r+a*3)+.23*w2(20*r-5*a))+.25*C2(30*r-.3)+.24*w2(8*r+4*a),D=.004*t*b*C2(e-3*b+r*3),O=(.007+.018*b+.005*a**7)*E+D,k=_+O,A=e4(f,p,t4(w,-.94,.94)),j=v+O+l*m*.12-.059*x;if(o.setXYZ(n,w*k+.041*d*b,g+i*a+x*(.024+.086*Math.max(0,T)*(.72+.28*t))+.017*x*(C2(5*r+u)+.6*w2(3*r)-T*u),T*j+y+l*A*.8+.014*t*b-.037*t*w2(2*e-.6)*b),s){let e=(.8+E*.23)*(.98-.24*a**14),t=1-t4(a,0,.043);c.setXYZ(n,e+.12*t,e+.09*t,e+.054*t)}}),s=!1}}function l4(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new ss;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=u4(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=u4(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function u4(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new bo(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}var{sin:d4,cos:f4,abs:p4,PI:m4,exp:h4,pow:g4}=Math,{smoothstep:_4}=cr,v4=e=>h4(-e*e);function y4(e,t,n){let r=[],i=[],a=[],o=[];for(let s=0;s<=t;s++)for(let c=0;c<=e;c++){let l=c/e,u=s/t,[d=0,f=0,p=0,m=1,h=m,g=m]=n(l,u);if(r.push(.001*d,.001*f,.001*p),a.push(l,u),i.push(m,h,g),s>0&&c>0){let t=s*(e+1)+c;o.push(t-e-2,t-1,t,t-e-2,t,t-e-1)}}let s=new ss;return s.setAttribute(`position`,new J(r,3)),s.setAttribute(`uv`,new J(a,2)),s.setAttribute(`color`,new J(i,3)),s.setIndex(o),s.computeVertexNormals(),s}function b4(e){let t=new iu([new W(1,187,4),new W(60,158,66),new W(72,104,89),new W(71,69,88),new W(66,39,86),new W(58,8,79),new W(43,-17,57),new W(22,-32,33),new W(1,-35,1)]),n=y4(44,32,(e,n)=>{let r=m4*(2*e-1),i=t.getPoint(n),a=d4(r)*i.x,o=i.y,s=p4(a),c=i.z*f4(r)-16-_4(-o,-17,38)*38;if(f4(r)>0)return[a,o,c];let l=16*v4(a/10)*v4((o-46)/32)+9*v4(a/14)*v4((o-30)/8),u=v4((s-31)/20)*v4((o-71)/12),d=v4((s-37)/23)*v4((o-44)/17),f=6*v4(a/23)*v4((o-9)/9);return[a,o,c-l+4*u-6*d-f]}),r=n.getAttribute(`normal`);for(let e=0;e<=32;e++){let t=e*45,n=t+44,i=new W().fromBufferAttribute(r,t).add(new W().fromBufferAttribute(r,n)).normalize();for(let e of[t,n])r.setXYZ(e,i.x,i.y,i.z)}let i=n.getAttribute(`position`),a=n.getAttribute(`uv`);for(let e=0;e<i.count;e++){let t=i.getX(e)*1e3,n=i.getZ(e)<-.05?t:t<0?-79:79;a.setXY(e,.5+n/160,(i.getY(e)*1e3+40)/192)}let o=e instanceof Tf?e.clone():new Tf({color:0xd58d62});return o.map=x4(o.color.getStyle()),o.color.set(0xffffff),o.roughness=.71,new Y(n,o)}function x4(e){let t=document.createElement(`canvas`);t.width=320,t.height=384;let n=t.getContext(`2d`);n.fillStyle=e,n.fillRect(0,0,320,384),n.setTransform(2,0,0,-2,160,304);let r=(e,t)=>{n.fillStyle=t,n.fill(new Path2D(e))},i=(e,t,r,i,a)=>{n.beginPath(),n.ellipse(e,t,r,i,0,0,m4*2),n.fillStyle=a,n.fill()};for(let e of[-1,1]){n.save(),n.scale(e,1);let t=n.createRadialGradient(40,44,0,40,44,22);t.addColorStop(0,`#b3433c49`),t.addColorStop(1,`#b3433c00`),n.fillStyle=t,n.fillRect(17,21,46,46),r(`M 12 83 Q 33 96 51 84 Q 40 88 16 80 Z`,`#452521`);let a=`M 17 68 Q 29 77 45 71 Q 33 62 17 68 Z`;r(a,`#e1c6ae`),n.save(),n.clip(new Path2D(a)),i(30,69,5.4,5.8,`#39211c`),i(30,69,3,3,`#130f10`),i(30-e*2,71,1,1,`#ffeaca`),n.restore(),r(`M 16 67 Q 29 78 48 71 L 44 69 Q 29 75 16 67 Z`,`#35201b`),i(7,28,3.2,1.3,`#8a442f`),n.restore()}r(`M -21 9 Q -8 11 -5 13 L 0 11 L 5 13 Q 8 11 21 9 Q 0 3 -21 9 Z`,`#8e3e32`),r(`M -21 9 Q 0 5 21 9 Q 0 -5 -21 9 Z`,`#b75a4d`);let a=new pl(t);return a.colorSpace=on,a}function S4(){let e=[[198,-9,1,-22,1,m4],[194,-6,31,-20,35,m4],[181,-5,57,-19,68,m4],[160,-3,74,-13,94,m4],[135,0,84,-7,108,m4],[100,0,92,-3,109,2.26],[63,1,97,3,107,2.25],[20,4,101,10,106,2.05],[-18,8,104,24,95,1.92],[-53,14,97,54,73,1.74],[-84,16,92,73,59,1.54],[-111,19,87,84,51,1.45],[-142,32,81,94,43,1.4],[-166,47,73,101,36,1.25],[-192,67,68,101,28,1.14],[-211,86,54,104,20,1.1],[-229,101,44,98,16,1.04]],t=Array.from({length:33},(t,n)=>{let r=n/32*(e.length-1),i=e[Math.floor(r)],a=e[Math.ceil(r)];return i.map((e,t)=>e+(a[t]-e)*(r%1))}),n=(e,n,r=0)=>{let[i=0,a=0,o=0,s=0,c=0,l=0]=t[Math.round(n*32)],u=_4(n,.24,1),d=(e*2-1)*l,f=d4(e*39+n*6)+.45*d4(e*100-n*10)+.15*d4(e*240+n*8),p=f*(_4(n,0,.19)*(1+u))*1.75+r,m=d4(16*n+e*4)*5+d4(21*n+e*6)*5,h=_4(n,.73,1),g=.76+.18*f+.09*d4(267*e)-.25*h;return[a+d4(d)*(o+p)+u*(m+6*d4(n*27+e*10))+h*d4(39*e)*8,i-17*v4((i-135)/17)*g4(p4(2*e-1),12)+h*(20*d4(28*e)+12*d4(73*e)+20*(1-e)),s+f4(d)*(c+p)+u*6*d4(10*e+n*18),g,g*.96,g*.95]},r=[y4(74,32,n)];for(let e=0;e<26;e++){let t=(e+.5)/26,i=.0015+.003*(.5+.5*d4(e*3.19)),a=y4(1,32,(r,a)=>{let o=(r-.5)*i,s=d4(a*m4*.94)*(3+6*d4(e+a*7)),[c=0,l=0,u=0]=n(t+o+.018*d4(a*14+e),a,s);return[c,l,u,.79+.56*d4(e*19.1)]});r.push(a)}let i=l4(r);for(let e of r)e.dispose();let a=new Uint8Array(2048);for(let e=0;e<512;e++){let t=.72+.2*d4(127*e)+.12*f4(e*19)+.08*d4(e*.31);a.set([Math.round(164*t),Math.round(140*t),Math.round(132*t),255],4*e)}let o=new oc(a,512,1);o.generateMipmaps=!0,o.minFilter=j,o.magFilter=O,o.needsUpdate=!0;let s=new Y(i,new Tf({color:4861992,roughness:.52,vertexColors:!0,side:2,map:o})),c=i.getAttribute(`position`),l=[],u=[],d=[];for(let e=0;e<c.count;e++){let t=g4(_4(-c.getY(e),-.008,.27),2),n=c.getX(e),r=c.getZ(e);l.push(.021*t,.003*t,(.009-.075*n)*t),u.push(.002*t,.006*t,.009*t);let i=_4(-c.getY(e),.035,.18);d.push(-r*i,0,n*i)}return i.morphTargetsRelative=!0,i.morphAttributes.position=[l,u,d].map(e=>new J(e,3)),s.updateMorphTargets(),s}function C4(e,t){let n=S4(),r=b4(t);return r.receiveShadow=n.receiveShadow=!0,e.add(r,n),(t,r,i)=>{let a=n.morphTargetInfluences;a[0]=r*.84*d4(t-1.2)+.08*d4(i*1.7),a[1]=r*.8*d4(2*t-.85)+.12*d4(i*1.57),a[2]=.82*e.rotation.y}}var w4=e=>new W(...e),T4=2*Math.PI;function E4(e,t=10){let n=[],r=[],i=[],a=e.map(([e,t,n])=>new W(e,t,n)),o=new W(0,0,1),s=new W;for(let c=0;c<e.length;++c){let[l,u,d,f,p]=e[c],m=a[Math.min(c+1,e.length-1)].clone().sub(a[Math.max(c-1,0)]).normalize();o.addScaledVector(m,-m.dot(o)).normalize(),s.crossVectors(m,o);for(let a=0;a<t;++a){let m=p*Math.cos(a*T4/t),h=f*Math.sin(a*T4/t);n.push(l+m*o.x+h*s.x,u+m*o.y+h*s.y,d+m*o.z+h*s.z),i.push(a/t,c/(e.length-1));let g=c*t+a,_=c*t+(a+1)%t;c&&r.push(g-t,_-t,g,_-t,_,g)}}let c=new ss;return c.setAttribute(`position`,new J(n,3)),c.setAttribute(`uv`,new J(i,2)),c.setIndex(r),c.computeVertexNormals(),c}function e3(e,t,n,r,i=r,a=r){return new ff(1,8,6).scale(r,i,a).translate(e,t,n)}function t3(e,...t){return new mf(new iu(t.map(w4)),t.length*3,e,5)}function n3(e,t,n){let r=t<0,i=[E4([[0,13,0,18,25],[0,1,0,21,28],[0,-13,0,20,30],[0,-31,0,19,34],[0,-53,1,16,37],[0,-70,2,14,36],[0,-81,1,12,34],[0,-88,-1,7,27],[0,-89,-1,0,0]],16),e3(-5*t,-41,-22,16,28,16)],a=[81,82,75,61],o=[];for(let e=0;e<4;++e){let t=-25+e*17,n=1-e*.065,s=a[e],c=9+e*8;if(r){let r=-91-.47*t;i.push(E4([[0,-59,t,9*n,9*n],[1,r+10,t,9*n,8*n],[1,r-6,t,8*n,8*n],[6,r-17,t-1,8*n,8*n],[17,r-26,t-2,7*n,7*n],[30-e,r-29,t-3,6.5*n,7*n],[41-e*2,r-25,t-4,5*n,6*n],[48-e*3,r-19,t-4,0,0]]))}else{let r=86+s-e*3,a=i.reduce((e,t)=>e+t.getAttribute(`position`).count,0),l=E4([[0,-69,t,10*n,10*n],[1,-85,t,10*n,9*n],[2,-100,t,8*n,8*n],[0,-115,t*1.08,8*n,8*n],[-.3*c,-130,t*1.14,7*n,7*n],[-.7*c,-r+7,t*1.19,6.5*n,7*n],[-c,-r+2,t*1.2,5*n,6*n],[-c-3,-r,t*1.2,0,0]]),u=new Float32Array(l.getAttribute(`position`).array),d=u.slice(),f=e===0?.63:.98+e*.095;for(let e=0;e<d.length;e+=3){let t=d[e+1]+99;if(t>=0)continue;let n=d[e]-2,r=Math.min(-t/43,1)*f;d[e]=2+n*Math.cos(r)+t*Math.sin(r),d[e+1]=-99+t*Math.cos(r)-n*Math.sin(r)}o.push({offset:a,open:u,closed:d}),i.push(l)}}i.push(E4(r?[[8,-33,-25,14,13],[18,-42,-34,13,12],[33,-48,-36,11,10],[48,-58,-31,10,10],[54,-74,-24,9,9],[54,-81,-22,7,7],[52,-86,-21,0,0]]:[[-7,-29,-22,13,13],[-15,-47,-33,13,12],[-18,-65,-43,11,10],[-23,-85,-49,10,9],[-28,-98,-48,8,9],[-30,-103,-47,6,6],[-31,-106,-46,0,0]]));function s(t,r,i){let a=new Y(l4(t),r);if(r===n&&r.vertexColors){let e=a.geometry.getAttribute(`position`).count;a.geometry.setAttribute(`color`,new J(new Float32Array(e*3).fill(1),3))}return a.name=i,a.scale.setScalar(.001),a.receiveShadow=!0,e.add(a),a}let c=s(i,n,r?`Papyrus grip`:`Reading hand`);if(!r){let e=c.geometry.getAttribute(`position`),t=NaN;return n=>{if(n!==t){t=n;for(let[t,{offset:r,open:i,closed:a}]of o.entries()){let o=t===0?1-n:.38+.62*n;for(let t=0;t<i.length;t++)e.array[3*r+t]=i[t]+o*(a[t]-i[t])}e.needsUpdate=!0,c.geometry.computeVertexNormals()}}}let l=[];for(let e=0;e<22;++e){let t=e*T4/22;l.push(new pf(3.8,.87,4,9).scale(1.18,.83,1).rotateX(e%2==0?.8:-.8).rotateY(-t-Math.PI/2).translate(23*Math.cos(t),-6+4*Math.sin(t),31*Math.sin(t)))}l.push(new pf(3,.8,4,9).translate(-12,-7,29),e3(-12,-14,30,4.5,5.5,1.8)),s(l,new Tf({color:0xefe5d5,metalness:.62,roughness:.25}),`Silver charm bracelet`);let u=[];function d(e,t){let n=new q(t),r=new Float32Array(e.getAttribute(`position`).count*3);for(let e=0;e<r.length;e+=3)n.toArray(r,e);e.setAttribute(`color`,new J(r,3)),u.push(e.rotateX(.44).translate(30,-91,0))}d(new yl(22,22,304,28,1,!0).rotateX(Math.PI/2),0xe6bd83);for(let e of[-1,1])d(new yl(20,20,38,28,1,!0).rotateX(Math.PI/2).translate(0,0,e*133),8803110),d(new yl(21,21,1,28).rotateX(Math.PI/2).translate(0,0,e*114),5320221),d(new pf(21,1.2,6,28).translate(0,0,e*152),0xf1ca8c),d(new pf(22.1,1.3,5,22).translate(0,0,59+e*2),9658675);d(e3(-21,0,59,4,4,4),0xab713a),d(t3(1.4,[-21,0,59],[-30,18,65],[-40,11,67],[-33,4,65],[-21,0,59],[-38,-17,65],[-43,-9,62],[-22,0,59]),0xaa713b),d(t3(1.2,[-21,0,59],[-26,-16,72],[-28,-42,89]),0x9a592b),d(t3(1.3,[-21,0,59],[-36,-17,59],[-44,-35,65]),0xb47c42),s(u,new Tf({vertexColors:!0,roughness:.82,side:2}),`Papyrus and flax cord`)}var{sin:r3,cos:i3,PI:a3,min:o3,max:s3}=Math,{lerp:c3,clamp:l3,smoothstep:u3}=cr,{first:d3,last:f3,step:p3,touchA:m3,touchB:h3,release:g3,settled:_3}=x;function v3(e,t=0,n=0,r=0){let i=new ia;return i.position.set(t,n,r),e.add(i),i}function y3(e,t,n,r){let i=new Uint8Array(9216);for(let e=0;e<48;e++)for(let t=0;t<48;t++){let n=(t+.5)/48*2-1,r=(e+.5)/48*2-1;i[4*(e*48+t)+3]=255*s3(0,1-n*n-r*r)**2}let a=new oc(i,48,48);a.magFilter=O,a.needsUpdate=!0;let o=new ys({map:a,transparent:!0,opacity:r,depthWrite:!1}),s=new Y(new cf(t,n),o);return s.rotation.x=-a3/2,s.position.y=.006,e.add(s),s}function b3(t,n,r){let i=v3(t,n*.158,1.364);i4(i,r,[[-.322,.008,.009],[-.311,.026,.025],[-.296,.032,.033],[-.263,.031,.031],[-.214,.038,.037],[-.162,.043,.044],[-.101,.042,.048],[-.058,.043,.052],[-.018,.049,.054],[.01,.052,.054],[.03,.046,.046],[.046,.034,.036],[.056,.012,.016],[.057,0,0]]);let a=v3(i,0,-.292);i4(a,r,[[-.27,.017,.021],[-.256,.021,.028],[-.237,.02,.026],[-.21,.022,.026],[-.152,.028,.031],[-.117,.032,.034],[-.078,.036,.037],[-.052,.036,.038],[-.017,.032,.033],[.008,.031,.031],[.023,.026,.025],[.03,.006,.009]]);let o=v3(a,0,-.255),s=n3(o,n,r);return(r,c,l,u)=>{let d=n*i3(r-.14)*c,f=(1-c)*r3(l*1.67+n),p=n===1?u3(l,f3-.48,m3)*(1-u3(l,g3,_3)):0;s?.(u3(p,.09,.82));let m=-.103+.283*d+.011*f,h=.23+.11*d-.012*f,g=0,_=-.07-.12*d;if(p>0){i.updateWorldMatrix(!0,!1);let n=i.matrixWorld.elements,r=r3(a3*u),a=e.shelfX-.01265-.0017*u-.035*r-.058*r3(a3*p)-n[12],o=e.shelfZ+.03325-.168*u-n[14],s=1.4765+.009*r-n[13],c=Math.hypot(a,o),l=Math.atan2(-o,a)-Math.asin(.012/c),d=Math.sqrt(c*c-144e-6)-.167,f=s-.03,v=Math.acos(l3((d*d+f*f-.292*.292-.065025)/.14892,-1,1)),y=Math.atan2(d,-f)-Math.atan2(.255*r3(v),.292+.255*i3(v));g=p*(l-t.rotation.y),m=c3(m,y,p),h=c3(h,v,p)+.76*r3(a3*p),_=c3(_,a3/2-y-v,p)}i.rotation.set(m,g,n*.166*(1-p),`YXZ`),a.rotation.set(h,0,n*.036*(1-p)),o.rotation.set(_,0,-n*.052*(1-p))}}function x3(e,t,n){let r=v3(e),i=v3(r),a=v3(r),o=new Tf({color:6173976,roughness:.6});i4(i,n,[[-.036,.017,.021],[-.013,.026,.036],[.012,.029,.036],[.047,.026,.032],[.1,.03,.034],[.16,.037,.041,.004],[.225,.048,.051,.013],[.28,.051,.058,.012],[.322,.048,.056,.008],[.37,.041,.048]]),i4(a,n,[[-.059,.041,.102,-.058],[-.052,.043,.113,-.059],[-.04,.043,.113,-.06],[-.033,.042,.11,-.056],[-.026,.036,.078,-.028],[-.007,.031,.052,-.011],[.026,.025,.035],[.041,0,0]]),i4(a,o,[[-.068,.001,.001,-.06],[-.068,.046,.122,-.06],[-.059,.048,.124,-.06],[-.056,.046,.122,-.06],[-.054,.001,.001,-.06]]);let s=new Y(new pf(.034,.004,5,20),o);s.scale.y=1.13,s.rotation.x=a3/2,s.position.y=.02,a.add(s);for(let e of[-1,1]){let t=new Y(new pf(.042,.005,5,18,a3),o);t.position.set(0,-.063,-.12),t.rotation.y=e*.46,a.add(t)}let c=y3(r,.27,.55,.74);return(e,n)=>{let o=(e-d3)/(p3*2)+(t===-1?.5:0),s=o-Math.floor(o),l=e-s*p3*2,u=s-(t===1?.081*(1-u3(e,0,d3)):0),d=l3((u-.56)/.44,0,1),f=u3(d,0,1),p=_(l+d3),m=_(l+p3*2+d3),h=c3(p.yaw,m.yaw,f),g=c3(p.x,m.x,f)+i3(h)*t*.065-n.x,v=c3(p.z,m.z,f)-r3(h)*t*.065-n.z,y=1-u3(e,f3-.31,f3),b=y*(.12*(1-u3(u,0,.07))-.77*u3(u,.46,.65)*(1-u3(u,.65,.94))+.12*u3(u,.95,1)),x=b<0?-.182:.062,S=x*r3(b)-.068*(1-i3(b))+y*.033*r3(a3*d)**2,C=x*(1-i3(b))+.068*r3(b);return a.rotation.x=b,r.rotation.y=h-n.yaw,r.position.set(i3(n.yaw)*g-r3(n.yaw)*v+r3(h-n.yaw)*C,.068+S,r3(n.yaw)*g+i3(n.yaw)*v+i3(h-n.yaw)*C),i.rotation.x=l3(-r.position.z*1.95-.23*r3(a3*d),-.92,.71),i.scale.y=1-.25*r3(a3*d)**2,c.position.set(0,.007-r.position.y,-.053),c.material.opacity=.83*s3(.12,1-S*6),r.position.z}}function S3(e){let t=v3(e),n=v3(t),r=v3(t);t.name=`Reader in blue`;let i=new Tf({color:0xd58d62,roughness:.62}),a=c4(n,r,i),o=v3(n,0,1.505,0),s=C4(o,i),c=b3(n,-1,i),l=b3(n,1,i),u=x3(t,-1,i),d=x3(t,1,i),f=y3(t,.94,.87,.37);f.position.x=.01,f.position.z=.07;function p(e,i,f){let p=o3(f3,e),{x:m,z:h,yaw:g}=_(p),v=(p-d3)*a3/p3+a3-.53*(1-u3(p,0,d3)),y=1-u3(p,f3-.84,f3),b=.021*r3(v+.14)*y,x=-.014*i3(v*2)*y;t.position.set(m,0,h),t.rotation.y=g;let S=u(p,{x:m,z:h,yaw:g}),C=d(p,{x:m,z:h,yaw:g}),w=f?o3(e,_3):e,T=u3(w,m3+.45,h3),E=u3(w,f3-.95,f3+.22),D=u3(w,f3-.31,m3)*(1-u3(w,g3,_3)),O=b+.011*D;n.position.set(O,x+.002*r3(w*2),-.01*D),n.rotation.y=.084*i3(v)*y+.068*E+.044*T*D,r.position.x=O,r.rotation.y=-.067*i3(v)*y+.03*E;let k=u3(w,m3+.16,h3-.28),A=u3(w,g3,_3);o.rotation.y=-.105*r3(v*.4)*y-.37*(u3(p,f3-5,f3-3.9)-u3(p,f3-3.9,f3-1.5))-.117*E+.243*k+.05*A*r3(w*.94),o.rotation.x=-.032-.098*D+.042*A*r3(w*.83),s(v,y,w),a(v,y,S,C,x,Math.max(0,w-f3)),c(v,y,w,T),l(v,y,w,T)}return p(0,0,!1),{root:t,update:p}}var C3=new W(0,1,0),w3=2*Math.PI;function T3(e,t=0,n=0,r=0){let i=new ia;return i.position.set(t,n,r),e.add(i),i}function E3(e,t,n,r=0,i=0,a=0){let o=new Y(t,e6);return o.userData.pigment=new q(n),o.position.set(r,i,a),e.add(o),o}var e6=new Tf({vertexColors:!0,roughness:.84,side:2}),t6=new ff(1,8,6),n6=new _l;function r6(e,t,n,r,i,a,o,s){let c=E3(e,t6,t,n,r,i);return c.scale.set(a,o,s),c}function i6(e,t,n,r,i,a,o,s){let c=E3(e,n6,t,n,r,i);return c.scale.set(a,o,s),c}function a6(e,t,n,r,i,a=i){let o=new W(...n),s=new W(...r).sub(o),c=E3(e,new yl(a,i,s.length(),i<.01?6:10),t);return c.position.copy(o).addScaledVector(s,.5),c.quaternion.setFromUnitVectors(C3,s.normalize()),c}var o6=function(){let e=new Uint8Array(16384);for(let t=0;t<4096;t++){let n=Math.hypot((t%64+.5)/64-.5,(Math.floor(t/64)+.5)/64-.5);e.set([255,255,255,Math.round(174*Math.max(0,1-n*2)**1.4)],t*4)}let t=new oc(e,64,64);return t.magFilter=O,t.needsUpdate=!0,new ys({map:t,transparent:!0,depthWrite:!1,color:1707526})}();function s6(e,t,n,r,i,a){let o=new Y(new cf(i,a),o6);o.rotation.x=-Math.PI/2,o.position.set(t,n+.001,r),e.add(o)}function c6(e,t=!1){e.updateWorldMatrix(!0,!0);let n=e.matrixWorld.clone().invert(),r=[];e.traverse(e=>{e instanceof Y&&!e.userData.isBatch&&r.push(e)});for(let i of[e6,o6]){let a=[],o=[],s=[],c=[],l=[],u=new W;for(let e of r){if(e.material!==i)continue;let t=e.geometry,r=new ri().multiplyMatrices(n,e.matrixWorld),d=new G().getNormalMatrix(r),f=t.getAttribute(`position`),p=t.getAttribute(`normal`),m=a.length/3,h=e.userData.pigment;for(let e=0;e<f.count;e++)if(u.fromBufferAttribute(f,e).applyMatrix4(r),a.push(u.x,u.y,u.z),h){u.fromBufferAttribute(p,e).applyNormalMatrix(d),o.push(u.x,u.y,u.z);let t=.87+.13*u.y;s.push(h.r*t,h.g*t,h.b*t)}else{let n=t.getAttribute(`uv`);c.push(n.getX(e),n.getY(e))}if(t.index)for(let e of t.index.array)l.push(m+e);else for(let e=0;e<f.count;e++)l.push(m+e)}if(!a.length)continue;let d=new ss;d.setAttribute(`position`,new J(a,3)),c.length&&d.setAttribute(`uv`,new J(c,2)),o.length&&d.setAttribute(`normal`,new J(o,3)),s.length&&d.setAttribute(`color`,new J(s,3)),d.setIndex(l);let f=new Y(d,i);f.userData.isBatch=!0,f.castShadow=t&&i===e6,f.receiveShadow=i===e6,e.add(f)}for(let e of r)e.removeFromParent()}function l6(e,t,n,r,i){let a=(e,t)=>new q(e).multiplyScalar(t).getHex();function o(t,n,r,i){let a=[],o=[],s=[];for(let e=0;e<r;e++)for(let t=0;t<n;t++){let[c,l,u]=i(e,t*Math.PI*2/n);if(a.push(c/1e3,l/1e3,u/1e3),s.push(t/n,e/(r-1)),e>0){let r=n*(e-1)+t,i=n*(e-1)+(t+1)%n;o.push(r,i,r+n,i,i+n,r+n)}}let c=new ss;c.setAttribute(`position`,new J(a,3)),c.setAttribute(`uv`,new J(s,2)),c.setIndex(o),c.computeVertexNormals(),E3(e,c,t)}function s(e,t){o(e,24,t.length,(e,n)=>{let[r,i,a,o,s=0]=t[e],c=i*Math.sin(n),l=Math.cos(n);return[c,r,(o+a+(a-o)*l)/2+(l>0?(1-l)*l*34+s*Math.exp(-c*c/180):0)]})}s(t,[[-113,2,57,53],[-110,24,79,12],[-98,40,88,-9],[-80,56,88,-28],[-63,61,92,-39],[-43,65,91,-60,6],[-33,67,91,-75,25],[-16,72,93,-90,15],[-1,73,87,-97,11],[14,75,94,-102,6],[37,77,91,-100],[61,71,84,-92],[89,55,62,-75],[111,33,36,-46],[119,1,0,-2]]);let c=a(n,.62),l=new q(t).lerp(new q(8534059),.55).getHex();for(let n of[-1,1]){let r=.031*n;r6(e,a(t,.9),.074*n,-.013,.001,.013,.029,.019).rotation.x=.22,r6(e,a(t,.55),.084*n,-.011,.004,.004,.017,.011),r6(e,a(t,.77),r,-.001,.086,.017,.006,.004).rotation.y=n*.36,r6(e,3679775,r,-.002,.089,.014,.0025,.002).rotation.y=n*.36,r6(e,c,r,.013,.089,.021,.004,.004).rotation.set(0,n*.36,n*.075),r6(e,t,n*.009,-.038,.096,.008,.006,.008)}if(r6(e,l,0,-.064,.092,.022,.005,.003),r6(e,a(l,.42),0,-.062,.094,.022,.0013,.002),r){s(a(n,.86),[[-135,4,71,61],[-128,30,90,26],[-109,51,101,-4],[-82,63,100,-19],[-68,66,89,-25],[-49,70,79,-24],[-21,75,55,-18],[-10,75,22,-10]]);for(let t of[-1,1])r6(e,n,.015*t,-.055,.093,.021,.007,.009).rotation.set(0,t*.22,-t*.25)}if(o(n,20,7,(e,t)=>{let n=Math.cos(t),r=-.37+.8*n+.046*Math.sin(6*t),i=r+(Math.PI/2-r)*e/6;return[90*Math.cos(i)*Math.sin(t),15+118*Math.sin(i),-4+113*Math.cos(i)*n]}),i)r6(e,n,0,.045,-.107,.058,.053,.046),E3(e,new pf(.044,.004,5,16),0xbc8542,0,.043,-.085);else{let t=new ff(1,6,4);for(let r=0;r<24;r++){let i=Math.PI*r/12,o=Math.cos(i),s=-.29+.8*o+.065*Math.cos(4*i);E3(e,t,a(n,1+.15*Math.cos(r*3)),.079*Math.cos(s)*Math.sin(i),.014+.105*Math.sin(s),-.002+.1*Math.cos(s)*o).scale.setScalar(.021+.005*Math.sin(r*12))}}}function u6(e,t){let n=t%2?6763558:7357229,r=4269595,i=9658425,a=0xc5914f,o=(t,n,r,i,a,o,s)=>i6(e,t,n,r,i,a,o,s),s=(t,n,r,i,a,o,s=o)=>a6(e,t,[n,i,r],[n,a,r],o,s);o(n,0,.73,0,1.25,.06,.79),o(i,0,.717,0,1.256,.009,.796),o(r,0,.678,0,1.065,.052,.607),o(n,0,.17,.304,1.066,.047,.04);for(let t of[-1,1]){o(n,.533*t,.17,0,.04,.047,.61),o(a,0,.741,.396*t,1.21,.003,.002);for(let s of[-1,1]){let c=.533*t,l=.304*s;o(n,c,.361,l,.072,.68,.072),o(r,c,.063,l,.09,.115,.09),o(a,c,.016,l,.095,.032,.095),o(i,c,.624,l,.096,.081,.096),o(a,c,.602,l,.098,.011,.098),s6(e,c,.003,l,.24,.23)}let s=.202*t;o(n,s,.219,-.419,.037,.438,.04),o(n,s,.219,-.754,.037,.438,.04),o(r,s,.155,-.586,.029,.035,.34),a6(e,n,[s,.425,-.754],[s,.94,-.82],.023,.018),r6(e,a,s,.945,-.82,.022,.015,.022)}o(n,0,.426,-.59,.466,.044,.411),o(9922615,0,.454,-.59,.435,.012,.39),o(r,0,.728,-.793,.406,.042,.023),o(n,0,.87,-.812,.434,.101,.028),o(a,0,.897,-.797,.365,.006,.003);for(let e=-2;e<=2;e++)o(n,e*.068,.78,-.801,.025,.09,.02);o(0xe5c387,0,.762,-.1,.546,.004,.32);for(let n of[-1,1]){let r=n>0?.016:.011;a6(e,0xe4bf82,[n*.27,.764+r,-.26],[n*.27,.764+r,.06],r),a6(e,7029028,[n*.27,.764+r,-.261],[n*.27,.764+r,.061],r*.58);for(let e=0;e<13;e++){let r=(e*11+t*3+n)%7,i=.12*n-.092;o(e===0?0xa14725:8610633,i+.034,.765,.029-e*.019,.07,.001,.003),o(7689016,i+.128,.765,.029-e*.019,.082+.004*r,.001,.004)}}let c=t%2?1:-1,l=.399*c;o(4532505,l,.768,-.103,.073,.016,.332),o(i,l,.777,-.166,.011,.004,.19);for(let e of[-1,1])s(e<0?2103063:0xab361e,l,-.007+.029*e,.776,.779,.02);a6(e,0xd2a560,[l-.023,.78,-.268],[l+.018,.78,-.057],.003,.005);for(let t=0;t<2;t++){let n=-c*(.416+.068*t),r=-.21+.044*t;a6(e,t?0xe3bd84:0xd8ab6f,[n,.788,r],[n,.788,r+.312],.028),a6(e,5780250,[n,.788,r-.001],[n,.788,r+.313],.016),a6(e,9127207,[n,.788,r+.14],[n,.788,r+.157],.029)}let u=.46*c,d=.23;t===1||t===3?(s(a,u,d,.76,.786,.086,.038),s(r,u,d,.786,1.018,.018,.01),s(a,u,d,1.018,1.053,.034,.087),s(7421467,u,d,1.053,1.056,.079),s(0xe5a54b,u,d,1.055,1.076,.053,.034),r6(e,0xffde8f,u,1.103,d,.013,.035,.012)):(s(7747102,u,d,.76,.803,.052,.079),s(0xad5b35,u,d,.803,.884,.079,.04),s(5777428,u,d,.884,.906,.04,.048),s(3021587,u,d,.906,.907,.04),s(0xc69355,u,d,.828,.837,.068,.064)),s(a,-u,d,.76,.783,.089,.132),s(8275752,-u,d,.783,.784,.118);for(let t=0;t<5;t++){let n=t*Math.PI*.4;r6(e,t%2?0x9e3d25:9016130,-u+.064*Math.sin(n),.819,d+.064*Math.cos(n),.035,.037,.035)}}function d6(e,t,n,r=.008){let i=[],a=[];for(let[e,[t,o,s,c]]of n.entries())for(let n=0;n<36;n++){let l=w3*n/36,u=r*(Math.sin(10*l+t*5)+.45*Math.cos(5*l+t*7));if(i.push((o+u)*Math.sin(l),t,c+(s+u)*Math.cos(l)),e===0)continue;let d=(e-1)*36+n,f=(e-1)*36+(n+1)%36;a.push(d,f,d+36,f,f+36,d+36)}let o=new ss;return o.setAttribute(`position`,new J(i,3)),o.setIndex(a),o.computeVertexNormals(),E3(e,o,t),e}var f6=3416083,p6=6502174,m6=0xc89453;function h6(e,t,n,r,i){let a=r===`listener`,o=r===`speaker`,{skin:s,tunic:c,mantle:l,hair:u}=n,d=T3(e),f=a?.075:.395;for(let e of[-1,1]){let t=e*.098,n=a?.05*e:.31-e*.026;a6(d,s,[t,.06,n],[t,.285,(n+f)/2],.033,.056),a6(d,s,[t,.285,(n+f)/2],[t,.5,f],.056,.047),r6(d,p6,t,.017,n+.064,.051,.015,.136),r6(d,s,t,.037,n+.06,.047,.032,.115),r6(d,p6,t,.047,n+.116,.05,.022,.015),i6(d,p6,t,.069,n+.025,.088,.012,.018),s6(d,t,.001,n+.054,.38,.57)}if(s6(d,0,.001,.04,1.2,1.3),a)d6(d,c,[[.28,.22,.15,.04],[.48,.2,.15,.04],[.72,.201,.157,.005],[.865,.19,.14,0],[.983,.151,.12,.047],[1.07,.165,.124,.103],[1.22,.205,.132,.186],[1.316,.215,.124,.232],[1.365,.165,.106,.262],[1.398,.061,.055,.29]]),d6(d,p6,[[.95,.172,.137,.036],[1,.166,.133,.055]],.002),d6(d,l,[[.275,.222,.152,.04],[.302,.22,.153,.04]]);else if(d6(d,c,[[.2,.202,.123,.356],[.432,.205,.126,.374],[.46,.21,.313,.161],[.543,.206,.33,.172],[.615,.184,.248,.139],[.662,.16,.117,.027],[.78,.164,.122,.046],[.945,.199,.128,.077],[1.014,.221,.125,.094],[1.057,.169,.09,.108],[1.088,.063,.06,.127]]),d6(d,l,[[.68,.171,.129,.028],[.715,.171,.13,.032]],.004),o){let e=T3(d,-.125,0,0);d6(e,l,[[.54,.12,.05,-.156],[.671,.125,.054,-.107],[.857,.135,.064,-.057],[1,.14,.108,.019],[1.052,.147,.14,.095],[1.082,.113,.128,.104],[1.1,.038,.065,.11]]),r6(e,m6,-.015,1.046,.223,.022,.022,.011)}let p=a?.277:.11,m=a?1.34:1.041;a6(d,s,[0,m,p],[0,m+.143,p+.067],.065,.057);let h=T3(e,0,m+.174,p+.078);l6(h,s,u,!!n.beard,!!n.bun),c6(h);let g=a?.43:o?-.27:.51;t.push(e=>{let t=e+i,n=(1+Math.sin(t*1.05))*.5;h.rotation.x=g+.049*Math.sin(t*3.4)*n+(a?.18:o?.145:.039)*Math.sin(t*1.05),h.rotation.y=.123*Math.sin(.97*t)+.049*Math.sin(t*2.3),h.rotation.z=.045*Math.cos(1.3*t)});for(let u of[-1,1]){let f=[u*.184,m-.026,p-.028],h=a?[u*.238,.981,.379]:[u*.226,.812,.299],g=[u*.23,a?1.121:.886,a?.3:.235];a6(d,s,f,h,.065,.042),a6(d,c,f,g,.078,.089);let _=new W(...g).sub(new W(...f)).normalize(),v=new W(...g).addScaledVector(_,.013);a6(d,l,g,v.toArray(),.089),a6(d,m6,v.toArray(),v.addScaledVector(_,.005).toArray(),.089),r6(d,c,...f,.081,.065,.084),r6(d,s,...h,.042,.042,.043);let y=T3(e,...h),b=o&&u===-1,x=r===`scribe`&&u===-1;a6(y,s,[0,0,0],[0,0,.093],.04,.045),a6(y,s,[0,0,.093],[0,0,.229],.045,.024),n.bun&&a6(y,m6,[0,0,.183],[0,0,.197],.034);let S=T3(y,0,0,.226);a&&(S.rotation.x=-.98),r6(S,s,0,.001,.034,.038,.023,.05),r6(S,s,-u*.034,.005,.045,.017,.014,.038).rotation.y=-u*.48;for(let e=0;e<4;e++){let t=(e-1.5)*.015,n=.342-.013*Math.abs(e-1.1);a6(S,s,[t,0,.056],[t*(b?1.8:1.17),-.007,n-.226],.009,.0065)}y.rotation.order=`YXZ`,b?(y.rotation.z=-.98,t.push(e=>{let t=e+i,n=.5+.5*Math.cos(1.05*t);y.rotation.x=-.63-.43*n-.07*Math.sin(t*4),y.rotation.y=.28+.19*Math.cos(2*t)})):x?(a6(y,f6,[.008,.131,.203],[.028,-.045,.315],.004,.002),y.rotation.x=.012,t.push(e=>{let t=(e+i)%4.6,n=cr.smoothstep(t,4.1,4.6);y.rotation.y=.5+t*.065-.3*n+.016*Math.sin(t*12),y.rotation.x=.012+.003*Math.sin(t*17)-.064*Math.sin(n*Math.PI)})):(y.rotation.y=-u*(a?.15:.32),y.rotation.x=a?1.04:.087),b||x?c6(y):d.add(y),s6(d,u*.18,.762,a?.53:.46,.295,.39)}}function g6(e,t){let n=T3(e,2.32,0,-17.35);n.rotation.y=1.92;let r=0xb7794e,i=0xe3c998,a=T3(n,0,1.535,.056);l6(a,r,3152662,!1,!0),c6(a),t.push(e=>{let t=cr.smoothstep(Math.sin(e*.67),.37,.88);a.rotation.y=.41*t+.112*Math.sin(2*e),a.rotation.x=.6-.44*t+.039*Math.cos(1.3*e)}),a6(n,r,[0,1.36,0],[0,1.485,.051],.06,.045),d6(n,i,[[.088,.259,.22,0],[.25,.236,.204,0],[.625,.193,.148,0],[.72,.169,.123,0],[.915,.164,.112,0],[1.028,.132,.108,0],[1.123,.155,.125,.01],[1.255,.175,.128,.024],[1.356,.18,.104,.004],[1.395,.153,.084,.008],[1.415,.058,.058,.021]],.014),d6(n,0xae4e33,[[.629,.208,.166,.004],[.87,.197,.145,.005],[1.019,.161,.138,0],[1.063,.154,.134,.005]],.014),d6(n,m6,[[1.033,.163,.141,.002],[1.047,.162,.14,.003]],.014);for(let e of[-1,1]){let t=e*.055;r6(n,p6,e*.091,.021,t+.046,.052,.018,.119),r6(n,r,e*.091,.047,t+.043,.043,.023,.116),a6(n,r,[e*.091,.041,t],[e*.099,.182,t],.032,.049);let a=[e*.206,1.056,.093];a6(n,r,[e*.17,1.341,0],a,.062,.039),a6(n,i,[e*.18,1.338,.01],[e*.205,1.196,.06],.068,.087),r6(n,i,e*.174,1.343,.01,.074,.064,.075),a6(n,r,a,[e*.175,1.153,.314],.039,.026),r6(n,r,...a,.039,.042,.04),r6(n,r,e*.174,1.169,.342,.039,.039,.046),a6(n,0xd4ac77,[e*.156,1.126,.305],[e*.156,1.295,.435],.024),a6(n,5254943,[e*.156,1.125,.304],[e*.156,1.296,.436],.015)}i6(n,0xf7d8a5,0,1.21,.37,.31,.006,.213).rotation.x=-.916;for(let e=0;e<9;e++)i6(n,8741171,0,1.16+e*.012,.321+e*.009,.19,.003,.003).rotation.x=-.916;s6(n,0,0,0,1.03,.94),c6(n,!0)}function _6(e){let t=T3(e);t.name=`The Mouseion • working tables`;let n=[],r={skin:0xaf7050,hair:0x998577,tunic:0xefe1bf,mantle:0x993d21,beard:!0},i={skin:9654574,hair:2889742,tunic:8616526,mantle:4929832,beard:!0},a=[{skin:9786161,hair:3414802,tunic:0xd9cec1,mantle:4544615,bun:!0},{skin:0xc1865a,hair:4731692,tunic:8623002,mantle:8669746,beard:!0},{skin:7356460,hair:2169110,tunic:0xb47d4e,mantle:5387566},{skin:0xb87543,hair:2954764,tunic:0xceb08a,mantle:9783075,bun:!0}];function o(e,o,s,c){let l=T3(t,e,0,o);l.rotation.y=s;let u=T3(l);u6(u,c%4),s6(u,0,.001,0,2.25,1.67);let d=c===0||c===5;if(h6(T3(l,0,0,-.59),n,c?a[(c-1)%4]:r,d?`speaker`:`scribe`,c*1.94),d){let e=T3(l,.04,0,.658);e.rotation.y=Math.PI,h6(e,n,c?{...i,tunic:0xb15c3e,hair:5977632}:i,`listener`,c*1.94+.43)}c6(l,!0)}o(-2.8,-6.52,1.69,0),o(3.15,-8.45,-1.25,1),o(-2.92,-12.97,1.16,2),o(3.22,-19.08,-1.88,3),o(-2.85,-17.2,1.51,4),o(-2.67,-23.5,1.31,5),g6(t,n);for(let e of n)e(0);return(e,t)=>{for(let r of n)r(t?0:e)}}var v6=e.sunAngle*Math.PI/180,y6={x:-Math.sin(v6),y:Math.cos(v6),z:0},b6=-1e3*e.needle*y6.x/y6.y,x6=5e3,S6=252e3;function C6(t,n=x6){if(!(t>0&&Number.isFinite(t)))return{angle:0,circumference:null};let r=Math.atan2(t,1e3*e.needle)*180/Math.PI,i=n*360/r;return{angle:r,circumference:i>0&&Number.isFinite(i)?i:null}}var w6=[{name:`Cleomedes · The later account`,url:`https://www.britannica.com/biography/Eratosthenes`,detail:`An idealized arc of 5,000 stadia spans one fiftieth of a circle. That gives 250,000 stadia. Britannica summarizes the method.`},{name:`Strabo · Geography 2.5.7`,url:`https://www.perseus.tufts.edu/hopper/text?doc=Strab.+2.5.7`,detail:`Strabo gives 252,000 stadia for Earth’s circumference, attributing this figure to Eratosthenes.`},{name:`University of St Andrews · Eratosthenes`,url:`https://mathshistory.st-andrews.ac.uk/Biographies/Eratosthenes/`,detail:`The original treatise is lost. Scholars disagree about the length of the stadion he used.`}];function T6(e){let t=e.toLowerCase().replace(/(\d)[, ](?=\d{3}\b)/g,`$1`);return/\b(who (was|is)|about|biography of) eratosthenes\b/.test(t)?{text:`Eratosthenes was a third-century BCE Greek scholar who led the Library of Alexandria. His work spanned geography, mathematics and poetry.`,action:`sources`}:/\b31[.,]58|millimet|\bmm\b/.test(t)?{text:`With the Sun 7.2° from vertical, a 250 mm needle casts a shadow of 250 × tan(7.2°), about 31.58 mm. The needle is part of our modern model.`,action:`diagram`}:/\b(large|big|size|round|circumference|measure)\b.*\b(earth|globe|world)\b|earth.{0,4}(size|circumference)/.test(t)?{text:`The model gives 250,000 stadia around Earth. Strabo reports 252,000. We cannot choose between them from the shadow alone.`,action:`diagram`}:/\b5040\b/.test(t)?{text:`5,040 stadia is a thought experiment. At 7.2° it gives 252,000. We have no evidence here that Eratosthenes used this distance.`,action:`distance`}:/\b(km|kilomet\w*|metres?|meters?|miles?|units?|convert|conversion|stadion|stadium)\b|how (long|big) (is|was) a stad/.test(t)?{text:`A stadion was a length measure. Its precise value here is disputed. Converting to kilometres requires choosing a value first.`,action:`sources`}:/\b(difference|differ\w*|disagree\w*|gap|discrepancy|both|two figures|which is right|why two|2000)\b/.test(t)?{text:`Two figures survive. The extra 2,000 stadia equal 0.8% of the shorter figure. Adjusting the arc can reproduce the gap, but its cause is unknown.`,action:`distance`}:/\b(distance|cities|how far|arc|scale|5000|adjust)\b/.test(t)?{text:`Keep the angle fixed. Every extra stadion between the cities adds fifty stadia to the circumference in this model.`,action:`distance`}:/\b(original|survive\w*|text|lost|quote|quotation|manuscript|treatise|writings?)\b/.test(t)?{text:`Eratosthenes’ treatise on measuring Earth is lost. We rely on later authors. The words here are modern summaries.`,action:`sources`}:/\b(strabo|cleomedes|accounts?|sources?|evidence|record\w*|wrote|reported|250000|252000|eratosthenes|attribution)\b/.test(t)?{text:`Cleomedes describes the calculation yielding 250,000 stadia. Strabo gives 252,000. Both are later witnesses to the work of Eratosthenes.`,action:`sources`}:/\b(shadow\w*|sun\w*|angles?|circle|syene|aswan|gnomon|needle|geometry|diagram|fiftieth|solstice|parallel|rays?|meridian|circumference|noon)\b|7\.2/.test(t)?{text:`Imagine parallel sunlight at solstice noon and both cities on one meridian. The Sun stands overhead at Syene. In Alexandria the angle from vertical equals the angle between the cities at Earth’s centre.`,action:`diagram`}:{text:`The local catalogue has no entry for that. Try the shadow, the two accounts or the distance between the cities.`,action:`none`}}var E6=Math.PI*2,eb=E6*(S6/C6(b6,x6).circumference-1),tb=60,nb=`#332517`,rb=`#ffde91`,ib=`#103940`;function ab(e,t,n){let r=document.createElement(`canvas`);r.width=r.height=t;let i=r.getContext(`2d`);i.translate(t/2,t/2),i.scale(t/(2*e),t/(2*e)),n(i);let a=277,o=()=>(a=Math.imul(a,1664525)+0x3c6ef35f>>>0)/4294967296;i.resetTransform(),i.globalCompositeOperation=`source-atop`,i.fillStyle=`#240e0526`;for(let e=0;e<(t>=512?5e3:0);e++)i.fillRect(o()*t,o()*t,.9,1.4);let s=new pl(r);return s.colorSpace=on,s.anisotropy=4,new ys({map:s,toneMapped:!1})}function ob(e,t,n,r=1,i=0,a=E6){e.beginPath(),e.arc(0,0,t,i,a),e.strokeStyle=n,e.lineWidth=r,e.stroke()}function sb(e,t,n){if(e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,E6),e.fill(),!(e.canvas.width<512))for(let n=.5;n<t;n+=t/560)ob(e,n,Math.sin(n*275)>0?`#3c150c16`:`#ffd79217`,t/910)}function cb(e){return e.onBeforeCompile=e=>{e.vertexShader=`varying vec3 dialPoint; varying vec2 dialRadius;
`+e.vertexShader.replace(`#include <project_vertex>`,`
        #include <project_vertex>
        dialPoint = (modelMatrix * vec4(transformed,1.)).xyz;
        dialRadius = mat3(modelMatrix)[0].xz * transformed.x + mat3(modelMatrix)[2].xz * transformed.z;`),e.fragmentShader=`varying vec3 dialPoint; varying vec2 dialRadius;
`+e.fragmentShader.replace(`#include <opaque_fragment>`,`
        vec3 eye = normalize(cameraPosition - dialPoint);
        vec2 radial = dialRadius * inversesqrt(max(1e-7, dot(dialRadius,dialRadius)));
        vec2 grain = vec2(-radial.y,radial.x);
        vec3 halfRay = normalize(eye + normalize(vec3(-1.,.75,-.6)));
        float across = dot(grain,halfRay.xz);
        float along = dot(radial,halfRay.xz);
        float slot = exp2(-125.*across*across - 3.*along*along);
        float over = dot(grain,eye.xz);
        float iris = exp2(-58.*over*over - 3.5*dot(eye.xz,eye.xz));
        float grazing = pow(1.-clamp(eye.y,0.,1.),5.);
        float brass = smoothstep(.04,.34,outgoingLight.r-outgoingLight.b);
        float gloss = slot*.77 + iris*.55;
        vec3 gold = outgoingLight*(.76 + gloss*.87) + vec3(.22,.23,.19)*gloss;
        vec3 glaze = outgoingLight*(.84 + .5*slot) + vec3(.006,.015,.018)*iris;
        outgoingLight = mix(glaze,gold,brass) + grazing*vec3(.07,.066,.06);
        #include <opaque_fragment>`)},e}function lb(e,t,n){e.save();for(let r=0;r<t;r++)n(r),e.rotate(E6/t);e.restore()}function ub(e,t){sb(e,t,`#cf9147`)}function db(e){ub(e,808),ob(e,695,`#1d464a`,146);for(let t of[778,765,759,646,640,602,582,541,510])ob(e,t+2,nb,4),ob(e,t,rb,2);lb(e,96,t=>{e.strokeStyle=t%2?`#d8a35a`:rb,e.lineWidth=2.5,e.beginPath(),e.moveTo(0,-657),e.bezierCurveTo(-28,-686,-17,-720,0,-746),e.bezierCurveTo(17,-720,28,-686,0,-657),e.moveTo(0,-657),e.lineTo(0,-725),e.stroke(),e.fillStyle=nb,e.fillRect(-2,-636,4,t%4?14:27)}),sb(e,500,`#13414a`),ob(e,545,`#172930`,72),ob(e,545,`#c79452`,1.8);for(let t of[530,560])ob(e,t,`#050f19`,18);lb(e,50,t=>{e.fillStyle=rb,e.fillRect(-1.7,-497,3.4,t%5?35:51),e.font=`26px Georgia,serif`,e.textAlign=`center`,e.fillText(String(t||50),0,-409),e.fillRect(-2,-581,4,70)});for(let t of[390,386,315,282,231])ob(e,t,`#cc9655`,2);lb(e,8,()=>{e.strokeStyle=`#cfab66`,e.lineWidth=2,e.beginPath(),e.moveTo(-18,-185),e.lineTo(0,-378),e.lineTo(18,-185),e.stroke(),e.lineTo(0,-185),e.fillStyle=`#bc9251`,e.fill(),e.beginPath(),e.moveTo(0,-185),e.lineTo(-18,-185),e.lineTo(0,-378),e.fillStyle=`#fae2a0`,e.fill(),e.beginPath(),e.arc(0,-368,148,.5,Math.PI-.5),e.strokeStyle=`#dba76189`,e.lineWidth=1.5,e.stroke()}),e.beginPath(),e.moveTo(168.5,0),e.lineTo(192,-11),e.lineTo(192,11),e.fillStyle=`#fff3cb`,e.fill()}function fb(e){ub(e,170),ob(e,140,ib,30),ob(e,166,nb),ob(e,161,rb,1.3),ob(e,152,`#deac66`),ob(e,108,`#59381b`,2),ob(e,106,rb),e.rotate(Math.PI/2),lb(e,240,t=>{e.fillStyle=`#553115`,e.fillRect(-.34,-125,.68,t%4==0?15:7),t%4||(e.fillStyle=rb,e.fillRect(-.36,-152,.72,5),t%20||(e.font=`10px Georgia,serif`,e.textAlign=`center`,e.fillText(String(t/4),0,-135)))})}function pb(e){let t=e.createRadialGradient(-38,-25,13,0,0,98);t.addColorStop(0,`#ffedbc`),t.addColorStop(.84,`#e7c288`),t.addColorStop(1,`#997040`),e.fillStyle=t,e.fillRect(-100,-100,200,200);for(let t of[97,93,91,75])ob(e,t,`#75522a`,.56);for(let t=10;t<61;t+=10)ob(e,t,`#79512650`,.16,.47,E6-.43);lb(e,120,t=>{e.fillStyle=`#684a29`,e.fillRect(-.15,-91,.3,t%5==0?12:4)}),e.beginPath(),e.moveTo(-53,0),e.lineTo(-39,-2.6),e.lineTo(-35,-10),e.lineTo(-31,-2.6),e.lineTo(-17,0),e.lineTo(-31,2.6),e.lineTo(-35,10),e.lineTo(-39,2.6),e.closePath(),e.strokeStyle=`#9c7138`,e.lineWidth=.4,e.stroke(),e.font=`5px Georgia,serif`,e.textAlign=`center`,e.fillStyle=nb,e.fillText(`A L E X A N D R I A`,0,41),e.font=`3.6px Georgia,serif`,e.fillText(`M E R I D I A N`,0,48),e.fillRect(0,-2.2,60,.23),e.fillStyle=`#271207`;for(let t=0;t<=60;t++){let n=t%10==0?5:t%5==0?3.2:1.5;e.fillRect(t-.09,-2.2-n,.18,n),t%10==0&&e.fillText(String(t),t,-8.5)}e.fillText(`mm`,68,-8.5)}function mb(e,t,n,r,i=0){let a=new Y((i?new lf(i,t,144):new vl(t,144)).rotateX(-Math.PI/2),r);return a.position.y=n,e.add(a),a}function hb(e,t=96){return new sf(e.map(e=>new U(e[0],e[1])),t)}function gb(e,t,n,r=112){let i=new Y(hb(n,r),t);return e.add(i),i}function _b(e,t,n){let r=new lf(t-.006,t+.006,500,1,Math.PI/2);r.rotateX(-Math.PI/2),r.rotateZ(Math.PI),r.translate(0,.001,0);let i=new ys({color:n,side:2,toneMapped:!1});return e.add(new Y(r,i)),e=>r.setDrawRange(0,Math.round(500*e)*6)}function vb(t){let n=new ia;n.name=`Meridian • local noon`,n.position.set(0,e.tableY,e.tableZ),t.add(n);let r=mb(n,1.36,-e.tableY+.002,ab(100,64,e=>{let t=e.createRadialGradient(0,0,42,0,0,100);t.addColorStop(0,`#301206c0`),t.addColorStop(.21,`#30120672`),t.addColorStop(.41,`#30120636`),t.addColorStop(1,`#30120600`),e.fillStyle=t,e.fillRect(-100,-100,200,200)}));r.material.transparent=!0,r.material.depthWrite=!1;let i=new Tf({color:0xce8a40,roughness:.32,metalness:.38,emissive:3940617}),a=ab(100,256,e=>{e.fillStyle=`#ece0ce`,e.fillRect(-100,-100,200,200);for(let t=0;t<55;t++){let n=-140+5*t+8*Math.sin(t*1213);e.beginPath(),e.moveTo(-100,n),e.bezierCurveTo(-68,n+9+18*Math.cos(t*205),-12,n-27,25,n+12),e.bezierCurveTo(66,n+16*Math.cos(t*825),85,n-8,100,n),e.strokeStyle=t%8?`#60341812`:`#814c2929`,e.lineWidth=t%6?.68:2.8,e.stroke()}});a.map.repeat.x=4,a.map.wrapS=S;let o=new Tf({map:a.map,roughness:.53}),s=new Tf({color:1394504,roughness:.5}),c=gb(n,o,[[.67,-e.tableY],[.67,-.85],[.64,-.803],[.57,-.79],[.52,-.69],[.49,-.32],[.52,-.25],[.66,-.19],[.8,-.158],[e.radius,-.134],[e.radius,-.066],[.812,-.05]],168),l=c.geometry.getAttribute(`position`),u=new bo(new Float32Array(l.count*3),3);for(let e=0;e<l.count;e++){let t=l.getX(e),n=l.getY(e),r=l.getZ(e),i=(.5-.5*Math.cos(24*Math.atan2(t,r)))**.6,a=n>-.7&&n<-.3,o=a?1-i*.054:1;l.setXYZ(e,t*o,n,r*o);let s=a?(n>-.5?.49:.93)*(1-.34*i):1;u.setXYZ(e,s,s,s)}c.geometry.setAttribute(`color`,u),c.geometry.computeVertexNormals(),o.vertexColors=!0;let d=l4([hb([[.673,-.86],[.673,-.83],[.645,-.801],[.616,-.786],[.593,-.747]]),hb([[.545,-.709],[.545,-.681],[.527,-.667],[.523,-.659]]),hb([[.512,-.318],[.512,-.292],[.548,-.267],[.548,-.242],[.581,-.225]]),hb([[.814,-.07],[.834,-.056],[.834,-.032],[.819,-.021],[.815,-.005],[.808,-.001],[.795,-.001]]),hb([[.836,-.045],[.839,-.037],[.833,-.032],[.827,-.028]]),hb([[.814,-.003],[.812,.001],[.808,.004],[.804,.003],[.802,-.0017]]),hb([[.17,-.002],[.17,.001],[.169,.002],[.167,.001],[.166,-.001]]),hb([[.101,-.002],[.1,.001],[.099,.0016],[.098,0]]),hb([[.0024,0],[.002,.002],[.00155,.005],[.0011,.216],[.0014,.22],[.0014,.222],[0,e.needle]],28)]);n.add(new Y(d,i)),gb(n,s,[[.825,-.116],[.833,-.108],[.833,-.087],[.825,-.079]]);let f=ab(808,256,e=>{e.fillStyle=`#bb853e`,e.fillRect(-808,-808,1616,1616),ob(e,695,`#1d464a`,146),ob(e,545,`#172930`,72),ob(e,334,`#13414a`,328),ob(e,50,`#e8c488`,100),lb(e,96,()=>{e.fillStyle=rb,e.fillRect(-7,-735,14,74)})}),p=mb(n,.808,-.0011,f);p.name=`Meridian • distant face`;let m=new ia;n.add(m);let h=0,g;function _(e){if(h===0&&e<13){let e=cb(ab(808,1536,db));mb(n,.808,-.0011,e,.169),p.geometry.dispose(),p.geometry=new vl(.169,72).rotateX(-Math.PI/2),f.map.repeat.setScalar(.169/.808),f.map.offset.setScalar((1-.169/.808)/2),h=1}h===1&&e<9&&(mb(m,.169,-6e-4,cb(ab(169,768,fb)),.1),p.geometry.dispose(),p.geometry=new vl(.1,72).rotateX(-Math.PI/2),f.map.repeat.setScalar(.1/.808),f.map.offset.setScalar((1-.1/.808)/2),h=2),h===2&&e<6&&(mb(n,.1,0,ab(100,1024,pb)),n.remove(p),p.geometry.dispose(),f.map.dispose(),f.dispose(),g=yb(n,m),h=3)}return{update(t,n,r,i,a=x6,o=e.tableZ){_(n?0:Math.abs(o-e.tableZ)),m.rotation.y=E6*t/tb,g?.(t,n,r,i,a)}}}function yb(e,t){let n=new ys({color:0xffdd89,toneMapped:!1}),r=new ss().setFromPoints(Array.from({length:241},(e,t)=>{let n=t/240;return new W(.001*tb*n*Math.cos(E6*n),6e-5,.001*tb*n*Math.sin(E6*n))}));t.add(new rl(r,new Sc({color:0x9f7742,opacity:.52,transparent:!0})));let i=new vu;i.moveTo(0,-.0021),i.lineTo(b6/1e3,-65e-5),i.lineTo(b6/1e3,65e-5),i.lineTo(0,.0021),i.closePath();let a=new Y(new uf(i).rotateX(-Math.PI/2),new ys({color:1445130,side:2}));a.position.y=1e-4,e.add(a),gb(e,n,[[.00135,.218],[.00165,.22],[.00135,.222]],16);let o=new ia;e.add(o);let s=new vu;s.moveTo(0,0),s.lineTo(.004,-.009),s.lineTo(0,-.015),s.lineTo(-.004,-.009),s.closePath();let c=new Y(new nf(s,{depth:.001,bevelSize:32e-5,bevelThickness:3e-4,bevelSegments:2}).rotateX(-Math.PI/2),new ys({color:1205107,toneMapped:!1}));o.add(c),mb(o,.0012,.00131,n).position.z=.009;let l=_b(e,.56,7137248),u=_b(e,.53,0xffde87),d=new lf(.545,.575,20,1,Math.PI/2,eb).rotateX(-Math.PI/2).rotateZ(Math.PI).translate(0,.0015,0),f=new Y(d,new ys({color:0xfef7de,side:2,toneMapped:!1}));f.name=`Meridian • 2.88 degree extension`,e.add(f);let p=new ia;p.name=`Meridian • signed trial index`,e.add(p);function m(e,t,n,r){let i=new vu;i.moveTo(0,t),i.lineTo(e,.612),i.lineTo(0,.638),i.lineTo(-e,.612),i.closePath();let a=new uf(i).rotateX(-Math.PI/2).translate(0,n,0);p.add(new Y(a,new ys({color:r,toneMapped:!1})))}m(.025,.557,.0025,1256756),m(.018,.56,.003,0xff6443),mb(p,.006,.0035,n).position.z=-.612,o.name=`Lapis • radial cursor`;let h;return(e,t,n,r,i)=>{o.position.set(e/1e3,5e-4,0),t?h??=n:h=void 0;let a=h===void 0?0:r?2:Math.max(n-h,0),s=Math.min(1,a/1.35);u(s),l(s);let c=cr.smoothstep(a,1.35,1.68);d.setDrawRange(0,Math.round(c*20)*6),p.visible=t,p.rotation.y=-E6*(i-x6)/x6}}function bb(n){let r=new ay({canvas:n,antialias:!0,powerPreference:`high-performance`});r.toneMapping=4;let i=new cm(52,1,.015,260);i.rotation.order=`YXZ`;let a=new pa,o=d2(a),s=x2(a),c=_6(a),l=S3(a),u=vy(a,l.root),d=vb(a),f=0,p=0,m=1,h=0,g=0,_=!0,v=0,y=0,b=1,x=-2;function S(e){b=e,r.setSize(f*m*b,p*m*b,!1)}function C(){_=!0,f=n.clientWidth||1,p=n.clientHeight||1,m=Math.min(devicePixelRatio||1,2,Math.sqrt(21e5/(f*p))),i.aspect=f/p,S(1)}C();let w=new cm;w.rotation.order=`YXZ`;let{clamp:T,lerp:E,smoothstep:D}=cr,O=Math.atan((e.eye-t.arrival.look[1])/(e.approachZ-t.arrival.look[2])),k=Math.atan((e.eye-t.table.look[1])/(e.approachZ-e.length-e.tableZ)),A=new Em,j=new W(4.54,1.477,-14.05);return{render:function(n,m,C=!1){if(!f||!p)return;let A=!n.shelf&&(n.phase===`measure`||n.phase===`compare`);n.distance!==v&&(v=n.distance,x=n.time,y=m>1/26?Math.min(9,y+1):Math.max(0,y-1),!A&&!C&&y>=5&&b===1&&S(m>.09?.58:.8)),b!==1&&(A||C||n.time-x>.38)&&(y=0,S(1));let j=f<760&&p>500,M=T((1.2-f/p)/.7,0,1),N=_||n.reduced||C?1:1-Math.exp(-m*8.5);_=!1;let P=n.phase===`compare`,ee=A?(P?57:39)+(j?(P?33:16)*M:0):54+17*M;if(A){let e=P?t.compare:t.measure;w.position.set(...e.eye),w.lookAt(...e.look)}else if(n.shelf)w.position.set(1.55,e.eye,-10),w.lookAt(4.55,1.47,-14);else{let t=n.distance;w.position.set(0,e.eye,e.approachZ-t);let r=1-D(t,4,11),i=E(.068+(O-.068)*r,k,D(t,17,e.length));w.rotation.set(T(n.pitch-i,-1.4,1.36),-n.yaw-.15*r*M,0)}i.position.lerp(w.position,N),i.quaternion.slerp(w.quaternion,N),i.fov=E(i.fov,ee,N),h=E(h,A&&!j?.186:0,N),g=E(g,A&&j?.19:0,N),i.near=A?.015:.065,i.setViewOffset(f,p,f*h,p*g,f,p),o(n.time,n.distance-e.approachZ,n.reduced),s(n.time,n.reduced),c(n.time,n.reduced),l.update(n.readerTime,m,n.reduced),u(n.bounce),d.update(n.mm,P,n.time,n.reduced,n.trial,i.position.z),r.render(a,i)},resize:C,dragLength:function(t){let n=new W(0,e.tableY,e.tableZ).project(i),r=(new W(.06,e.tableY,e.tableZ).project(i).x-n.x)*f*.5;return r>1?t*60/r:0},pickShelf:function(e,t){let r=j.clone().project(i),o=n.getBoundingClientRect();if(r.z>1||r.z<-1||Math.abs(r.x)>1||Math.abs(r.y)>1||Math.hypot(e-o.left-f*(.5+.5*r.x),t-o.top-p*(.5-.5*r.y))>39)return!1;for(let e of[-13.96675,-14.13475]){let t=new W(4.54,1.4765,e).project(i);if(A.setFromCamera(new U(t.x,t.y),i),A.intersectObjects(a.children,!0).find(e=>e.object instanceof Y&&e.object.visible&&!e.object.material.transparent&&e.distance>0)?.object.name===`Cataloguing slips`)return!0}return!1}}}var xb=`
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
</svg>`,Q=e=>document.getElementById(e),Sb=e=>Math.round(e).toLocaleString(`en-US`);performance.mark(`alex:module`);var Cb=Q(`view`),wb=Q(`guide`),Tb=Q(`dial`),Eb=Q(`reduce`),e8=Q(`compareBtn`),t8=Q(`visit`),n8=function(){let e=Q(`comparison`),t=Array.from(Q(`topics`).querySelectorAll(`button`)),n=Q(`arc`),r=Q(`reply`),i=Q(`question`);Q(`answer`).textContent=Sb(C6(b6).circumference),Q(`record`).textContent=Sb(S6),Q(`gap`).innerHTML=function(){let e=360*(S6/C6(b6).circumference-1),t=560*e*Math.PI/180;return`<svg viewBox="0 0 340 68" width="100%" role="img" aria-label="Magnified difference of ${e.toFixed(2)} degrees">
    <path d="M0 37h137" stroke="#ffde87" stroke-width="3"/>
    <path d="M0 54h307" stroke="#82d6d5" stroke-width="3"/>
    <path d="M137 60V20h170v40" stroke="#ecdec3" fill="none" stroke-dasharray="2 3"/>
    <g font-size="12" fill="#fbe7bf"><text x="142" y="14">+${e.toFixed(2)}° · ${t.toFixed(2)} mm at rim</text>
    <text x="0" y="20">Gap enlarged</text></g></svg>`}(),Q(`diagram`).innerHTML=xb,Q(`sources`).innerHTML=w6.map(e=>`<a href="${e.url}" target="_blank" rel="noreferrer">${e.name}</a><p>${e.detail}</p>`).join(``)+`<p class="note">These are modern summaries. The table and adjustable arc are imagined for this visit.</p>`;function a(){let e=n.valueAsNumber;Q(`model`).textContent=Sb(e)+` stadia`,Q(`result`).textContent=Sb(e)+` × 50 = `+Sb(C6(b6,e).circumference)+` stadia`,n.setAttribute(`aria-valuetext`,Q(`model`).textContent)}function o(e,n=!0){for(let n of t){let t=n.dataset.key;n.setAttribute(`aria-pressed`,String(t===e)),n.setAttribute(`aria-controls`,t),Q(t).hidden=t!==e}r.hidden=!0,n&&Q(`topics`).scrollIntoView({block:`nearest`})}for(let e of t)e.onclick=()=>o(e.dataset.key);return Q(`inspect`).onclick=()=>{o(`distance`),Q(`gap`).scrollIntoView({block:`nearest`}),n.focus({preventScroll:!0})},Q(`search`).onsubmit=e=>{e.preventDefault();let t=i.value.trim();if(!t){i.focus();return}let n=T6(t);n.action!==`none`&&o(n.action,!1),r.textContent=n.text,r.hidden=!1,r.scrollIntoView({block:`nearest`})},n.oninput=a,(t=!1)=>{t&&(n.value=String(x6)),a(),i.value=``,o(`diagram`,!1),e.scrollTop=0}}(),r8=function(){let e,t=!1,n=0,r=()=>e?.volume(t&&!document.hidden);return document.addEventListener(`visibilitychange`,r),{toggle:async function(){let r=++n,i=!t;t=i;try{e??=Ey(new AudioContext),i&&await e.context.resume(),r===n&&(t=i&&e.context.state===`running`,e.volume(t&&!document.hidden))}catch{r===n&&(t=!1)}return t},update(n,r,i,a,o){t&&!document.hidden&&e?.update(n,r,i,a,o)},rub(){t&&e?.rub()},dial(){t&&e?.dial()},chime(){t&&e?.chime()},dispose(){document.removeEventListener(`visibilitychange`,r),e&&e.context.close()}}}(),i8=matchMedia(`(prefers-reduced-motion: reduce)`),$={phase:`arrival`,bounce:!0,trial:5e3,shelf:!1,distance:0,mm:0,yaw:0,pitch:0,reduced:i8.matches,time:0,readerTime:0},a8=(e,t,n)=>Math.max(t,Math.min(n,e)),o8=0,s8=!1,c8=!0,l8=!0,u8,d8=0,f8=()=>$.phase===`compare`||$.phase===`measure`,p8=()=>!$.shelf&&!f8()&&!wb.open&&!Q(`study`).open,m8=()=>!u8||$.reduced,h8=()=>Cb.focus({preventScroll:!0}),g8=Q(`discover`),_8=Q(`indirect`),v8=Q(`arc`);v8.addEventListener(`input`,()=>{$.trial=v8.valueAsNumber,C8()}),_8.onchange=()=>{$.bounce=_8.checked,C8()},window.addEventListener(`keydown`,e=>{e.key.toLowerCase()!==`g`||e.repeat||e.ctrlKey||e.metaKey||e.altKey||$.shelf||wb.open||f8()||Q(`study`).matches(`[open]`)||e.target instanceof HTMLInputElement||_8.click()});function y8(){g8.hidden=f8()||$.phase===`arrival`||$.phase!==`table`&&($.distance<10.75||$.distance>17.7)}var b8,x8=function(e,t,n){let r=document.createElement(`section`);r.id=`lostRoll`,r.hidden=!0,r.setAttribute(`aria-labelledby`,`rollTitle`),r.innerHTML=`
    <div class="rollEdges">
      <button class="link" id="rollExit">Return</button>
      <a href="https://www.attalus.org/old/athenaeus6b.html#244" target="_blank" rel="noreferrer">Athenaeus 6.43</a>
    </div>
    <div class="rollInner">
      <div class="kicker">Catalogue of lost knowledge</div>
      <h2 id="rollTitle">Chaerephon’s book on feasts</h2>
      <p id="rollWords" aria-live="polite">Lift the first tag to read the opening.</p>
      <canvas id="rollPaper" aria-hidden="true"></canvas>
      <div class="rollHands">
        <button id="rollFirst" aria-pressed="false">Lift the tag</button>
        <input id="rollExtent" type="range" aria-label="Unroll the papyrus" min="0" max="375" value="0" step="1">
        <button id="rollTurn">Unroll</button>
      </div>
      <p id="rollCount">Drag the paper to the right. Each mark stands for a line.</p>
      <p id="rollLesson" role="status"></p>
      <p class="rollSource">Athenaeus cites a list by Callimachus. The English is a modern rendering. The tags are imagined.</p>
    </div>`,e.append(r);let i=e=>r.querySelector(`#`+e),a=i(`rollPaper`),o=i(`rollExtent`),s=i(`rollFirst`),c=i(`rollTurn`),l=i(`rollWords`),u=i(`rollCount`),d=i(`rollLesson`),f=()=>!!e.querySelector(`#reduce`)?.checked||matchMedia(`(prefers-reduced-motion:reduce)`).matches,p=0,m=!1,h=!1,g=0,_=-100,v,y,b=[];function x(){let e=performance.now();e-_>=45&&(n?.(),_=e)}function S(){let e=p===by;e&&!h&&(h=!0,d.textContent=`The catalogue remembers 375 lines. It cannot tell us what followed the opening.`),o.value=String(p),o.setAttribute(`aria-valuetext`,p+(p===1?` mark`:` marks`)+` revealed out of 375`),c.textContent=e?`Wind back`:`Unroll`,s.textContent=m?`Lower tag`:`Lift the tag`,s.setAttribute(`aria-pressed`,String(m));let t=m?`“Since you have written to me so often…”`:`Lift the first tag to read the opening.`;l.textContent!==t&&(l.textContent=t),l.classList.toggle(`raised`,m),u.textContent=p?p+(p===1?` mark`:` marks`)+` · one per reported line`:h?`375 lines recorded`:`Drag the paper to the right. Each mark stands for a line.`,v?.(p,m)}function C(){r.hidden||(a.width=Math.round(Math.min(a.clientWidth*Math.min(devicePixelRatio,2),1600)),a.height=Math.round(a.width*.42),S())}function w(e){let t=Math.round(xy(e/by)*by);t!==p&&(p=t,x(),S())}function T(e){if(cancelAnimationFrame(g),f()||e===p){w(e);return}let t=p,n=performance.now(),r=250+480*Math.abs(e-p)/by;function i(a){let o=xy((a-n)/r);w(t+(e-t)*o*o*(3-2*o)),o<1&&(g=requestAnimationFrame(i))}g=requestAnimationFrame(i)}function E(){if(!y)return;let e=y.id;y=void 0,a.hasPointerCapture(e)&&a.releasePointerCapture(e),T(0)}function D(){E(),cancelAnimationFrame(g)}s.onclick=()=>{m=!m,x(),S()},c.onclick=()=>{D(),T(p===by?0:by)},o.oninput=()=>{D(),w(o.valueAsNumber)},a.onpointerdown=e=>{!e.isPrimary||e.button||y||(D(),a.setPointerCapture(e.pointerId),y={id:e.pointerId,x:e.clientX,from:p,width:a.clientWidth*.276})},a.onpointermove=e=>{y?.id===e.pointerId&&w(y.from+by*(e.clientX-y.x)/y.width)},a.onpointerup=a.onpointercancel=a.onlostpointercapture=e=>{y?.id===e.pointerId&&E()};function O(){D(),C()}function k(){if(!r.hidden){D(),window.removeEventListener(`resize`,O),window.removeEventListener(`blur`,D),document.removeEventListener(`visibilitychange`,D),r.hidden=!0,a.width=a.height=1;for(let e of b)e.inert=!1;b=[],t()}}return i(`rollExit`).onclick=k,{open(){if(r.hidden){b=Array.from(e.children).filter(e=>e instanceof HTMLElement&&e!==r&&!e.inert);for(let e of b)e.inert=!0;r.hidden=!1,v??=Cy(a),r.scrollTop=0,C(),window.addEventListener(`resize`,O),window.addEventListener(`blur`,D),document.addEventListener(`visibilitychange`,D),s.focus({preventScroll:!0})}},close:k,reset(){D(),m=h=!1,p=0,d.textContent=``,S()}}}(t8,()=>{$.shelf=!1,C8($.reduced),T8(),b8&&!b8.hidden?b8.focus({preventScroll:!0}):h8()},r8.rub);function S8(e){b8=e,ex(),$.shelf=!0,C8($.reduced),x8.open()}g8.onclick=()=>S8(g8),Q(`toRoll`).onclick=()=>{wb.close(),S8(Q(`help`))};function C8(e=!1){c8=!0,l8||=e,d8=$.time+.95}function w8(){$.yaw=$.pitch=0,C8(),T8()}function T8(){y8();let t=$.phase===`table`,n=o8!==0,r=$.phase===`arrival`,i=!u8;t8.dataset.phase=$.phase,Q(`approach`).hidden=f8(),Q(`intro`).hidden=!r,Q(`go`).classList.toggle(`walking`,n),Q(`landing`).hidden=!t,Q(`go`).textContent=t?`Measure the shadow`:n?`Stop walking`:r?m8()?`Visit the table`:`Enter the library`:`Continue walking`,Q(`direct`).hidden=t||m8()&&r,Q(`back`).hidden=r||n||$.distance===0,Q(`back`).textContent=m8()?`Return to entrance`:`Walk back`,Q(`centre`).hidden=i||!$.yaw&&!$.pitch,Q(`measure`).hidden=$.phase!==`measure`,Q(`comparison`).hidden=Q(`inspect`).hidden=$.phase!==`compare`,Q(`location`).textContent=f8()?`The solar dial`:t?`Meridian table`:`Meridian Hall`,Cb.setAttribute(`aria-label`,$.phase===`measure`?`Drag to adjust the marker`:f8()?`Two engraved measurements of Earth`:`Meridian Hall. Tap to walk or stop. Drag to look around.`),Q(`progress`).style.width=100*$.distance/e.length+`%`}function E8(e){$.phase=e,e===`compare`&&n8(),T8(),C8()}function ex(){o8=0,f8()||($.distance===0?$.phase=`arrival`:$.distance===e.length&&($.phase=`table`)),T8()}function tx(t){p8()&&u8&&(t?t<0&&$.distance<=0||t>0&&$.distance>=e.length||(s8=!0,o8=t,E8(t>0?`approach`:`return`)):ex())}function nx(e=!0){o8=0,$.distance=0,e&&($.readerTime=0,s8=!1,ox=0,$.trial=5e3,n8(!0),x8.reset(),ax(0,!1)),w8(),E8(`arrival`),C8(!0),h8()}function rx(){o8=0,$.distance=e.length,s8=!0,$.readerTime=Math.max(x.settled,$.readerTime),w8(),E8(`table`),C8(!0),h8()}function ix(){ex(),w8(),E8(`measure`),Q(`measure`).scrollTop=0,Tb.focus({preventScroll:!0})}function ax(e,t=!0){let n=$.mm,r=a8(e,0,60),i=Math.abs(r-b6)<.95;$.mm=i?b6:r,Tb.value=String($.mm);let a=$.mm.toFixed(2);Q(`length`).textContent=a;let o=C6($.mm).angle;Q(`degrees`).textContent=o.toFixed(2)+`°`,Tb.setAttribute(`aria-valuetext`,a+` millimetres, `+o.toFixed(2)+` degrees`);let s=i?`Aligned · One fiftieth of a turn`:$.mm===0?`Move right to find the shadow tip`:$.mm<b6?`Move right · The shadow extends farther`:`Move left · You passed the tip`;Q(`hint`).textContent!==s&&(Q(`hint`).textContent=s),e8.disabled=!i,document.getElementById(`pointer`).setAttribute(`transform`,`translate(`+$.mm+` 0)`),t&&n!==$.mm&&(i?r8.chime():r8.dial()),C8()}var ox=0;function sx(e){ox=a8(e,0,60),ax(ox)}function cx(){$.mm===b6&&(E8(`compare`),Q(`topics`).querySelector(`button`).focus({preventScroll:!0}),d8=$.time+1.8)}function lx(){if(!(wb.open||$.shelf)){if($.phase===`table`)return ix();if($.phase===`measure`)return cx();if(!f8()){if(m8()&&$.phase===`arrival`)return rx();o8?ex():tx(1)}}}var ux=function(e,t){let n=new Set,r=new AbortController,i={signal:r.signal},a=e.style.touchAction;e.style.touchAction=`none`;let o=0,s=(e,t)=>Number(n.has(e)||n.has(t));function c(){let e=s(`w`,`arrowup`)-s(`s`,`arrowdown`);o!==e&&(o=e,t.move(e))}function l(){n.clear(),c()}window.addEventListener(`keydown`,e=>{if(e.isComposing||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return;let r=e.key.toLowerCase();r===`escape`?e.repeat||(l(),t.escape()):Ty(e.target)||(r===` `||r===`enter`?(e.preventDefault(),e.repeat||t.action()):t.canWalk()&&wy.includes(r)&&(e.preventDefault(),e.repeat||(n.add(r),c())))},i),window.addEventListener(`keyup`,e=>{n.delete(e.key.toLowerCase())&&c()},i),document.addEventListener(`focusin`,e=>{Ty(e.target)&&l()},i);let u;function d(){let t=u?.id;u=void 0,t!==void 0&&e.hasPointerCapture(t)&&e.releasePointerCapture(t)}e.addEventListener(`pointerdown`,n=>{if(!n.isPrimary||n.button!==0||u)return;let r=t.canScrub();(r||t.canWalk())&&(e.setPointerCapture(n.pointerId),u={id:n.pointerId,x:n.clientX,y:n.clientY,dragged:!1,dial:r})},i);function f(n){if(!u||n.pointerId!==u.id)return;if(!(u.dial?t.canScrub():t.canWalk()))return d();let r=n.clientX-u.x,i=n.clientY-u.y;if(r===0&&i===0||!u.dragged&&Math.hypot(r,i)<(n.pointerType===`touch`?7:3))return;let a=Math.max(1,Math.min(e.clientWidth,e.clientHeight));u.dragged=!0,u.x=n.clientX,u.y=n.clientY,u.dial?r&&t.scrub(r):t.look(2.4*r/a,-1.8*i/a)}e.addEventListener(`pointermove`,f,i),e.addEventListener(`pointerup`,e=>{if(u?.id!==e.pointerId)return;f(e);let n=u&&!u.dragged&&!u.dial&&t.canWalk();d(),n&&t.toggleWalk(e.clientX,e.clientY)},i);let p=e=>{e.pointerId===u?.id&&d()};e.addEventListener(`pointercancel`,p,i),e.addEventListener(`lostpointercapture`,p,i);function m(){d(),l(),t.stop()}return window.addEventListener(`blur`,m,i),document.addEventListener(`visibilitychange`,()=>{document.hidden&&m()},i),{update(e){if(!t.canWalk()){n.size&&l();return}let r=s(`d`,`arrowright`)-s(`a`,`arrowleft`);r&&t.look(r*1.55*e,0)},dispose(){r.abort(),m(),e.style.touchAction=a}}}(Cb,{canWalk:()=>p8()&&!!u8,move:tx,look:function(e,t){p8()&&($.yaw=($.yaw+e)%(Math.PI*2),$.pitch=a8($.pitch+t,-1.14,1.24),T8(),C8())},action:lx,escape:function(){$.shelf?x8.close():wb.open?wb.close():$.phase===`compare`?ix():$.phase===`measure`?rx():(ex(),w8(),h8())},stop:ex,toggleWalk:(e,t)=>{!g8.hidden&&u8?.pickShelf(e,t)?S8(g8):lx()},canScrub:()=>!$.shelf&&$.phase===`measure`&&!wb.open,scrub:e=>sx(ox+(u8?.dragLength(e)??0))});Q(`go`).onclick=()=>{h8(),lx()},Q(`direct`).onclick=rx,Q(`centre`).onclick=()=>{w8(),h8()},Q(`back`).onclick=()=>{m8()?nx(!1):(h8(),w8(),tx(-1))},Q(`leave`).onclick=rx,Q(`exit`).onclick=rx,Q(`again`).onclick=()=>{sx(0),ix()},Q(`reset`).onclick=()=>{sx(0),Tb.focus({preventScroll:!0})},Q(`minus`).onclick=()=>sx($.mm-1),Q(`plus`).onclick=()=>sx($.mm+1),e8.onclick=cx,Tb.oninput=()=>sx(Tb.valueAsNumber),Tb.onkeydown=e=>{e.key===`Enter`&&!e8.disabled&&(e.preventDefault(),cx()),(e.key===`ArrowRight`||e.key===`ArrowLeft`||e.key===`ArrowUp`||e.key===`ArrowDown`)&&(e.preventDefault(),sx($.mm+([`ArrowRight`,`ArrowUp`].includes(e.key)?1:-1)))},Q(`help`).onclick=()=>{ex(),wb.showModal()},Q(`resume`).onclick=()=>wb.close(),Q(`restart`).onclick=()=>{wb.close(),nx()},wb.onclose=()=>{!f8()&&!$.shelf&&h8()},Eb.checked=$.reduced;function dx(e){Eb.checked=$.reduced=e,u8||(Eb.checked=$.reduced=!0),ex(),C8(!0)}Eb.onchange=()=>dx(Eb.checked),i8.onchange=e=>dx(e.matches),Q(`sound`).onclick=async()=>{let e=await r8.toggle();Q(`sound`).setAttribute(`aria-pressed`,String(e)),Q(`sound`).querySelector(`span`).textContent=e?`Sound on`:`Sound off`},Q(`full`).hidden=!document.fullscreenEnabled,Q(`full`).onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{Q(`full`).hidden=!0}},document.onfullscreenchange=()=>Q(`full`).setAttribute(`aria-label`,document.fullscreenElement?`Exit full screen`:`Full screen`),document.getElementById(`rays`).innerHTML=Array.from({length:17},(e,t)=>`<path d="M0 -8V-`+(t%2?13:17)+`" transform="rotate(`+(t-8)*10+`,0,3)"/>`).join(``),document.getElementById(`projection`).setAttribute(`d`,`M0 -2L`+b6+` 0L0 2Z`);function fx(){u8=void 0,o8=0,!f8()&&$.phase!==`arrival`&&($.phase=`table`),t8.classList.add(`flat`),Q(`flat`).hidden=!1,Eb.disabled=_8.disabled=!0,dx(!0),T8()}Cb.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),fx()}),window.addEventListener(`resize`,()=>{u8?.resize(),C8(!0)});var px=0,mx=-1,hx=!1;function gx(){Q(`loading`).hidden||(Cb.tabIndex=0,Q(`loading`).hidden=!0,t8.dispatchEvent(new Event(`alex:ready`)),performance.mark(u8?`alex:interactive`:`alex:illustrated`),requestAnimationFrame(()=>performance.mark(`alex:next`)))}function _x(t){let n=px?a8((t-px)/1e3,0,.4):0;if(px=t,!document.hidden&&!wb.open){$.time+=n,ux.update(n),s8&&($.readerTime+=n),o8&&($.distance=a8($.distance+o8*e.speed*n,0,e.length),y8(),Q(`progress`).style.width=$.distance/e.length*100+`%`,o8===1&&$.distance===e.length?(ex(),E8(`table`)):o8===-1&&$.distance===0&&nx(!1),C8()),r8.update(n,$.distance,$.readerTime,$.yaw,$.phase);let t=$.time<d8||!f8()&&$.time-mx>=1/30;u8&&(c8||!$.reduced&&t)&&(u8.render($,n,l8||$.reduced),mx===-1&&(performance.mark(`alex:draw`),gx()),!hx&&$.phase===`approach`&&$.distance>0&&(hx=!0,performance.mark(`alex:motion`)),mx=$.time,c8=l8=!1)}requestAnimationFrame(_x)}document.addEventListener(`visibilitychange`,()=>{px=0});async function vx(){try{Cb.getContext(`webgl2`,{antialias:devicePixelRatio<1.5,powerPreference:`high-performance`})?(await Promise.all([hy(),ly()]),u8=bb(Cb)):fx(),performance.mark(`alex:constructed`),ax(0,!1),T8(),t8.dataset.intent===`direct`?rx():t8.dataset.intent===`go`&&(h8(),lx()),_x(performance.now())}catch(e){console.error(e),fx(),t8.dataset.intent&&$.phase===`arrival`&&rx()}u8||gx()}requestAnimationFrame(()=>requestAnimationFrame(vx));