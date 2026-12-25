# khuôn mặt theo ảnh mẫu 3D: x px=(x+.34)*1000, y px=(.25-z)*1000
import subprocess
def eye(cx,cy,s,hl):
    return f'''<g transform="translate({cx} {cy})"><g transform="scale({-s} 1)">
 <path id="w{s}" d="M54,-18 C46,-52 16,-64 -16,-61 C-46,-56 -68,-28 -74,4 C-66,34 -40,58 -4,61 C34,62 56,28 54,-18Z" fill="#fbeff0"/><clipPath id="c{s}"><use href="#w{s}"/></clipPath>
 <g clip-path="url(#c{s})"><ellipse cx="0" cy="0" rx="52" ry="64" fill="#2c144c"/><ellipse cx="0" cy="3" rx="47" ry="59" fill="url(#ir)"/>
  <ellipse cx="0" cy="40" rx="34" ry="17" fill="#b98be0" opacity=".75" filter="url(#b6)"/><ellipse cx="0" cy="-6" rx="19" ry="25" fill="#230d42" opacity=".85" filter="url(#b2)"/>
  <path d="M-90,-80 H80 V-34 C30,-56 -40,-52 -90,-14Z" fill="#241038" opacity=".55" filter="url(#b6)"/></g>
 <path d="M60,-12 C50,-60 20,-80 -18,-76 C-56,-70 -84,-34 -108,4 C-98,2 -92,2 -88,4 C-92,12 -94,18 -94,26 C-82,14 -70,-14 -50,-34 C-24,-56 24,-56 60,-12Z" fill="#3d1f2c"/>
 <path d="M-70,22 C-62,42 -46,56 -26,63" fill="none" stroke="#9a5a58" stroke-width="4.5" stroke-linecap="round"/>
 <path d="M40,-82 C14,-100 -30,-98 -62,-72" fill="none" stroke="#c98a7c" stroke-width="4.5" stroke-linecap="round"/>
 <path d="M44,-134 C16,-148 -28,-142 -58,-116" fill="none" stroke="#5e3a86" stroke-width="7" stroke-linecap="round"/></g>
 <rect x="{hl-13}" y="-46" width="27" height="29" rx="9" fill="#fff"/><circle cx="{hl-34 if hl>-8 else hl+30}" cy="-22" r="5" fill="#fff" opacity=".9"/><circle cx="-26" cy="44" r="6" fill="#fff" opacity=".85"/><circle cx="24" cy="36" r="4" fill="#fff" opacity=".7"/></g>'''
M="M-41,-19 C-20,-26 18,-27 40,-22 C42,4 26,28 2,29 C-24,29 -42,6 -41,-19Z"
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="2040" height="1560" viewBox="0 0 680 520"><defs>
 <linearGradient id="ir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#36185c"/><stop offset=".5" stop-color="#5b2f8f"/><stop offset="1" stop-color="#9c66cc"/></linearGradient>
 <radialGradient id="bl"><stop offset="0" stop-color="#f0776f" stop-opacity=".55"/><stop offset="1" stop-color="#f08a80" stop-opacity="0"/></radialGradient>
 <linearGradient id="mo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b04a4c"/><stop offset=".45" stop-color="#da716c"/><stop offset="1" stop-color="#ee918a"/></linearGradient>
 <filter id="b6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter><filter id="b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>
 <ellipse cx="196" cy="386" rx="66" ry="40" fill="url(#bl)"/><ellipse cx="478" cy="386" rx="66" ry="40" fill="url(#bl)"/>
 {eye(207,300,-1,6)}{eye(462,300,1,-22)}
 <ellipse cx="328" cy="365" rx="6" ry="4" fill="#d98a78" opacity=".65"/>
 <g transform="translate(330 420) rotate(-7)"><path d="{M}" fill="url(#mo)" stroke="#a9524f" stroke-width="3"/><path d="M-41,-19 C-20,-26 18,-27 40,-22" fill="none" stroke="#7d3338" stroke-width="5" stroke-linecap="round"/></g></svg>'''
open('face.svg','w').write(svg)
open('/tmp/f.js','w').write('''const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:2040,height:1560}});await p.setContent('<style>body{margin:0}svg{display:block}</style>'+require('fs').readFileSync('face.svg','utf8'));await p.screenshot({path:'face.png',omitBackground:true});await b.close()})()''')
subprocess.run(['node','/tmp/f.js'],check=True)
