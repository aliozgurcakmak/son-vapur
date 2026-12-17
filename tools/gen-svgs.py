"""Generates the original SVG illustration family for SON VAPUR (deterministic)."""
import math, random, os, sys
OUT = sys.argv[1]
W, H = 1600, 900

def defs(seed=3, extra=""):
    return f'''<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#02080d"/><stop offset=".55" stop-color="#0a1c28"/><stop offset="1" stop-color="#10262f"/>
  </linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0d222b"/><stop offset="1" stop-color="#03090d"/>
  </linearGradient>
  <linearGradient id="leftdark" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#07131C" stop-opacity=".92"/><stop offset=".33" stop-color="#07131C" stop-opacity=".55"/><stop offset=".5" stop-color="#07131C" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="vig" cx=".6" cy=".5" r=".75">
    <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/>
  </radialGradient>
  <radialGradient id="amberglow" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#f0c27e" stop-opacity=".9"/><stop offset=".25" stop-color="#C89B5E" stop-opacity=".45"/><stop offset="1" stop-color="#C89B5E" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a1f17"/><stop offset="1" stop-color="#140e0a"/>
  </linearGradient>
  <linearGradient id="rust" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#5b2e27"/><stop offset=".6" stop-color="#3a1d19"/><stop offset="1" stop-color="#1c0f0d"/>
  </linearGradient>
  <filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="blur30"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="{seed}" result="n"/>
    <feColorMatrix type="matrix" values="0 0 0 0 .9  0 0 0 0 .85  0 0 0 0 .75  0 0 0 .5 0"/>
  </filter>
  {extra}
</defs>'''

def finish(body, seed=3, extra="", title="", desc=""):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="t d">
<title id="t">{title}</title><desc id="d">{desc}</desc>
{defs(seed, extra)}
{body}
<rect width="{W}" height="{H}" fill="url(#leftdark)"/>
<rect width="{W}" height="{H}" fill="url(#vig)"/>
<rect width="{W}" height="{H}" filter="url(#grain)" opacity=".10"/>
</svg>'''

def rain(r, n, x0=0, x1=W, y0=0, y1=H, color="#9fb4b8", op=.18, slant=-0.18, lmin=18, lmax=46):
    s = []
    for _ in range(n):
        x = r.uniform(x0, x1); y = r.uniform(y0, y1); l = r.uniform(lmin, lmax)
        s.append(f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{x+l*slant:.0f}" y2="{y+l:.0f}"/>')
    return f'<g stroke="{color}" stroke-width="1.2" opacity="{op}" stroke-linecap="round">{"".join(s)}</g>'

def ripples(r, n, y0, y1, x0=0, x1=W, color="#C89B5E", op=.35):
    s = []
    for _ in range(n):
        y = r.uniform(y0, y1); x = r.uniform(x0, x1); w = r.uniform(20, 120) * (0.4 + (y - y0) / max(1, (y1 - y0)))
        s.append(f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{x+w:.0f}" y2="{y:.0f}"/>')
    return f'<g stroke="{color}" stroke-width="2" opacity="{op}" stroke-linecap="round">{"".join(s)}</g>'

def fog(r, n, y0, y1, op=.12, color="#8fa7a8"):
    s = []
    for _ in range(n):
        s.append(f'<ellipse cx="{r.uniform(0,W):.0f}" cy="{r.uniform(y0,y1):.0f}" rx="{r.uniform(200,520):.0f}" ry="{r.uniform(30,80):.0f}"/>')
    return f'<g fill="{color}" opacity="{op}" filter="url(#blur30)">{"".join(s)}</g>'

def planks_perspective(y_top, y_bot, vx, n=14, color="#1e1611", line="#0b0806"):
    s = [f'<polygon points="0,{y_top} {W},{y_top} {W},{y_bot} 0,{y_bot}" fill="{color}"/>']
    for i in range(n + 1):
        xb = -600 + i * (W + 1200) / n
        s.append(f'<line x1="{vx}" y1="{y_top}" x2="{xb:.0f}" y2="{y_bot}" stroke="{line}" stroke-width="3" opacity=".7"/>')
    for k in range(1, 7):
        t = (k / 7) ** 1.8; y = y_top + (y_bot - y_top) * t
        s.append(f'<line x1="0" y1="{y:.0f}" x2="{W}" y2="{y:.0f}" stroke="{line}" stroke-width="2" opacity=".35"/>')
    return "".join(s)

def chair(x, y, s=1.0, fill="#3b2a1b", op=1):
    return f'''<g transform="translate({x},{y}) scale({s})" fill="{fill}" opacity="{op}">
<rect x="-34" y="-150" width="10" height="150"/><rect x="24" y="-150" width="10" height="150"/>
<rect x="-34" y="-150" width="68" height="14" rx="3"/><rect x="-34" y="-118" width="68" height="8"/>
<rect x="-40" y="-62" width="80" height="12" rx="2"/><rect x="-36" y="-50" width="8" height="50"/><rect x="28" y="-50" width="8" height="50"/>
</g>'''

# ---------- 1 cover ferry ----------
def cover():
    r = random.Random(11)
    b = [f'<rect width="{W}" height="{H}" fill="url(#sky)"/>']
    # distant city
    xs = 0
    city = []
    while xs < W:
        w = r.uniform(18, 60); h = r.uniform(8, 50)
        city.append(f'<rect x="{xs:.0f}" y="{560-h:.0f}" width="{w:.0f}" height="{h:.0f}"/>'); xs += w + r.uniform(0, 8)
    b.append(f'<g fill="#0c1a22">{"".join(city)}</g>')
    b.append('<g fill="#C89B5E" opacity=".5">' + "".join(f'<circle cx="{r.uniform(0,W):.0f}" cy="{r.uniform(520,558):.0f}" r="{r.uniform(.8,1.8):.1f}"/>' for _ in range(70)) + '</g>')
    b.append(f'<rect y="560" width="{W}" height="340" fill="url(#sea)"/>')
    b.append(fog(r, 8, 480, 600, .16))
    # ferry
    b.append('''<g transform="translate(820,400)">
<path d="M-40 160 L560 160 L600 120 L620 120 L600 175 Q590 200 560 205 L-10 205 Q-40 200 -50 175 Z" fill="#0a1218"/>
<path d="M-30 160 L560 160 L590 128 L-50 128 Z" fill="#101b22"/>
<rect x="20" y="70" width="480" height="60" fill="#0e171e"/>
<rect x="80" y="30" width="330" height="42" fill="#0c151b"/>
<rect x="210" y="-60" width="46" height="92" fill="#13110f"/><rect x="206" y="-70" width="54" height="14" fill="#1a1512"/>
<path d="M-50 128 L-30 110 L580 110 L600 128" fill="none" stroke="#1e2a30" stroke-width="3"/>
<g fill="#1a252c">''' + "".join(f'<rect x="{40+i*42}" y="84" width="24" height="26" rx="4"/>' for i in range(11)) + '''</g>
<rect x="334" y="84" width="24" height="26" rx="4" fill="#f0c27e"/>
<ellipse cx="346" cy="97" rx="90" ry="70" fill="url(#amberglow)" opacity=".7"/>
<g fill="#151f25">''' + "".join(f'<circle cx="{20+i*40}" cy="145" r="6"/>' for i in range(14)) + '''</g>
<line x1="233" y1="-70" x2="233" y2="-130" stroke="#1a1a1a" stroke-width="3"/>
</g>''')
    # reflection of amber light
    b.append('<g stroke="#C89B5E" stroke-linecap="round" opacity=".55">' + "".join(
        f'<line x1="{1166 - w/2 + r.uniform(-10,10):.0f}" y1="{y}" x2="{1166 + w/2:.0f}" y2="{y}" stroke-width="{r.uniform(1.5,3):.1f}"/>'
        for y, w in [(620, 30), (640, 44), (662, 26), (690, 60), (720, 38), (760, 80), (800, 50), (850, 100)]) + '</g>')
    b.append(ripples(r, 90, 580, 900, op=.12, color="#6f8a8c"))
    # pier foreground right
    b.append('<g fill="#0b0907">' + "".join(f'<rect x="{1240+i*70}" y="{600-i*4}" width="22" height="{320+i*6}"/>' for i in range(6)) + '</g>')
    b.append('<polygon points="1180,640 1600,600 1600,660 1180,670" fill="#17110c"/>')
    b.append('<rect x="1500" y="380" width="8" height="230" fill="#0d0b09"/><rect x="1484" y="370" width="40" height="18" rx="3" fill="#1b1712"/>')
    b.append('<circle cx="1504" cy="394" r="9" fill="#f0c27e"/><circle cx="1504" cy="394" r="120" fill="url(#amberglow)" opacity=".55"/>')
    b.append(rain(r, 520, op=.16))
    b.append(fog(r, 6, 760, 900, .10))
    return finish("".join(b), 4, title="Kapak: son vapur", desc="Gece, yağmurlu, boş bir iskelede bekleyen eski bir yolcu vapuru; tek bir amber kamara ışığı.")

# ---------- 2 ferry salon ----------
def salon():
    r = random.Random(22)
    b = ['<rect width="1600" height="900" fill="#0b1318"/>']
    # back wall panels
    b.append('<rect y="0" width="1600" height="560" fill="#141210"/>')
    b.append('<g stroke="#0a0806" stroke-width="4" opacity=".8">' + "".join(f'<line x1="{x}" y1="0" x2="{x}" y2="560"/>' for x in range(0, 1601, 80)) + '</g>')
    # windows
    for i, x in enumerate(range(520, 1600, 260)):
        b.append(f'<rect x="{x}" y="140" width="190" height="230" rx="40" fill="#050b10" stroke="#3a2d20" stroke-width="10"/>')
        b.append(f'<rect x="{x+10}" y="150" width="170" height="210" rx="32" fill="url(#sky)" opacity=".9"/>')
        b.append('<g fill="#9fb4b8" opacity=".25">' + "".join(f'<ellipse cx="{x+r.uniform(25,165):.0f}" cy="{r.uniform(165,345):.0f}" rx="2" ry="{r.uniform(3,7):.0f}"/>' for _ in range(16)) + '</g>')
    b.append('<rect x="1430" y="110" width="150" height="440" fill="#1f160e" stroke="#3a2d20" stroke-width="10"/><rect x="1450" y="140" width="110" height="160" fill="#140e09"/><rect x="1450" y="320" width="110" height="200" fill="#140e09"/><circle cx="1452" cy="340" r="7" fill="#8c6a3c"/><rect x="1430" y="540" width="150" height="5" fill="#C89B5E" opacity=".35"/>')
    b.append('<rect y="545" width="1600" height="18" fill="#2c2118"/>')
    b.append(planks_perspective(560, 900, 1050, 18, "#1c140e"))
    # ceiling lamp
    b.append('<line x1="1050" y1="0" x2="1050" y2="90" stroke="#1d1914" stroke-width="4"/><path d="M1010 90 L1090 90 L1070 120 L1030 120 Z" fill="#3a2d20"/>')
    b.append('<ellipse cx="1050" cy="140" rx="300" ry="200" fill="url(#amberglow)" opacity=".5"/>')
    b.append('<polygon points="1030,120 1070,120 1260,700 840,700" fill="#C89B5E" opacity=".07"/>')
    # table
    b.append('<ellipse cx="1050" cy="705" rx="190" ry="40" fill="#2a1d13"/><ellipse cx="1050" cy="698" rx="190" ry="40" fill="#3a2919"/>')
    b.append('<rect x="1040" y="735" width="20" height="110" fill="#1e150d"/><ellipse cx="1050" cy="848" rx="70" ry="12" fill="#120c08"/>')
    # envelope
    b.append('<g transform="translate(1010,680) rotate(-8)"><rect width="96" height="58" fill="#E7DCC4"/><path d="M0 0 L48 32 L96 0" fill="none" stroke="#a89a80" stroke-width="2"/><rect x="18" y="38" width="40" height="3" fill="#59766F"/></g>')
    # four chairs
    b.append(chair(800, 760, 1.15)); b.append(chair(1310, 760, 1.15)); b.append(chair(920, 690, .8, op=.9)); b.append(chair(1190, 690, .8, op=.9))
    # wet footprints
    fp = []
    for i in range(9):
        x = 640 + i * 48 + (12 if i % 2 else -12); y = 880 - i * 26; s = 1 - i * 0.06
        fp.append(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{11*s:.1f}" ry="{20*s:.1f}" transform="rotate(-25 {x} {y})"/>')
    b.append(f'<g fill="#7d9799" opacity=".22">{"".join(fp)}</g>')
    b.append(fog(r, 4, 700, 900, .06))
    return finish("".join(b), 5, title="Vapur salonu", desc="Boş ahşap vapur salonu; dört sandalye, masada bir zarf, ıslak ayak izleri, karanlık camlar.")

# ---------- 3 kinaliada ----------
def kinali():
    r = random.Random(33)
    b = ['<rect width="1600" height="900" fill="url(#sky)"/>']
    b.append('<rect y="520" width="1600" height="380" fill="url(#sea)"/>')
    b.append(fog(r, 6, 420, 560, .14))
    # booth
    b.append('''<g transform="translate(760,170)">
<path d="M-30 40 L340 40 L370 0 L-60 0 Z" fill="#2a1512"/>
<rect x="0" y="40" width="310" height="380" fill="url(#rust)"/>
<g stroke="#6b3a30" stroke-width="2" opacity=".5">''' + "".join(f'<line x1="{x}" y1="40" x2="{x}" y2="420"/>' for x in range(20, 310, 30)) + '''</g>
<g fill="#8A443B" opacity=".55">''' + "".join(f'<path d="M{r.uniform(10,300):.0f} {r.uniform(50,150):.0f} q3 {r.uniform(40,140):.0f} -2 {r.uniform(60,200):.0f}" stroke="#8A443B" stroke-width="{r.uniform(2,5):.0f}" fill="none"/>' for _ in range(14)) + '''</g>
<rect x="40" y="110" width="230" height="150" fill="#0b0f12" stroke="#1b0f0c" stroke-width="10"/>
<g stroke="#3d2420" stroke-width="9">''' + "".join(f'<line x1="44" y1="{y}" x2="266" y2="{y}"/>' for y in range(122, 256, 16)) + '''</g>
<rect x="20" y="280" width="270" height="20" fill="#24130f"/>
<g transform="translate(220,262)"><path d="M-22 18 Q-22 -8 0 -10 Q22 -8 22 18 Z" fill="#8c6a3c"/><rect x="-26" y="16" width="52" height="5" fill="#5a4426"/><circle cx="0" cy="-13" r="4" fill="#a8844f"/></g>
</g>''')
    # side window with curtain (left of booth? right side)
    b.append('''<g transform="translate(1140,250)"><rect width="150" height="190" fill="#0a0e11" stroke="#2b1713" stroke-width="10"/>
<path d="M8 6 Q40 90 20 184 L74 184 Q90 90 70 6 Z" fill="#3b2a22" opacity=".9"/><path d="M142 6 Q110 100 128 184 L80 184 Q72 90 84 6 Z" fill="#2e2019" opacity=".85"/></g>''')
    # timetable board nailed
    b.append('''<g transform="translate(600,230) rotate(-3)"><rect width="130" height="170" fill="#cdbf9f"/><rect width="130" height="170" fill="#5b2e27" opacity=".25"/>
<g fill="#4a3b2c" opacity=".7">''' + "".join(f'<rect x="14" y="{24+i*20}" width="{r.uniform(50,100):.0f}" height="5"/>' for i in range(7)) + '''</g>
<circle cx="10" cy="10" r="4" fill="#2a1d14"/><circle cx="120" cy="10" r="4" fill="#2a1d14"/></g>''')
    b.append('<rect x="612" y="400" width="12" height="190" fill="#160e0b"/><rect x="706" y="396" width="12" height="194" fill="#160e0b"/>')
    # pier deck
    b.append(planks_perspective(590, 900, 900, 16, "#1f120e", "#0c0605"))
    # crimson reflections on wet deck
    b.append('<g opacity=".4" filter="url(#blur3)">' + "".join(
        f'<rect x="{r.uniform(760,1080):.0f}" y="{r.uniform(600,880):.0f}" width="{r.uniform(4,14):.0f}" height="{r.uniform(20,90):.0f}" fill="{r.choice(["#8A443B","#a85a48","#C89B5E"])}"/>' for _ in range(40)) + '</g>')
    b.append('<ellipse cx="980" cy="740" rx="260" ry="40" fill="#8A443B" opacity=".12" filter="url(#blur8)"/>')
    b.append(rain(r, 600, color="#c08a7a", op=.17))
    return finish("".join(b), 6, title="Kınalıada iskelesi", desc="Hayalî, pas lekeli bir bilet gişesi; kapalı kepenk, masa zili, duvara çivilenmiş tarife ve ıslak tahtalarda kızıl yansımalar.")

# ---------- 4 burgazada ----------
def burgaz():
    r = random.Random(44)
    b = ['<rect width="1600" height="900" fill="#12100d"/>']
    b.append('<g stroke="#0a0806" stroke-width="3" opacity=".6">' + "".join(f'<line x1="0" y1="{y}" x2="1600" y2="{y}"/>' for y in range(0, 600, 36)) + '</g>')
    # window with bench outside
    b.append('<g transform="translate(1120,140)"><rect width="340" height="260" fill="#050a0e" stroke="#2f2419" stroke-width="14"/>')
    b.append('<rect x="7" y="7" width="326" height="246" fill="url(#sky)"/>')
    b.append('<rect x="7" y="190" width="326" height="63" fill="#0a1419"/>')
    b.append('<rect x="250" y="60" width="5" height="140" fill="#0b0d0e"/><circle cx="252" cy="58" r="6" fill="#d8b47a"/><circle cx="252" cy="58" r="80" fill="url(#amberglow)" opacity=".4"/>')
    b.append('<g fill="#1a1d1d"><rect x="90" y="170" width="140" height="10"/><rect x="90" y="150" width="140" height="8"/><rect x="98" y="180" width="6" height="22"/><rect x="216" y="180" width="6" height="22"/></g>')
    b.append('<path d="M140 168 Q160 160 182 168" stroke="#2b3133" stroke-width="5" fill="none"/>')  # depression
    b.append('<line x1="170" y1="7" x2="170" y2="253" stroke="#2f2419" stroke-width="8"/><line x1="7" y1="130" x2="333" y2="130" stroke="#2f2419" stroke-width="8"/></g>')
    # wall clock stopped
    b.append('''<g transform="translate(840,200)"><circle r="78" fill="#2b2016"/><circle r="66" fill="#d8ccb0"/><circle r="66" fill="#5b4a33" opacity=".25"/>
<g stroke="#3a2d20" stroke-width="3">''' + "".join(f'<line x1="{58*math.sin(a*math.pi/6):.1f}" y1="{-58*math.cos(a*math.pi/6):.1f}" x2="{50*math.sin(a*math.pi/6):.1f}" y2="{-50*math.cos(a*math.pi/6):.1f}"/>' for a in range(12)) + '''</g>
<line x1="0" y1="0" x2="-14" y2="-36" stroke="#1a130d" stroke-width="6" stroke-linecap="round"/><line x1="0" y1="0" x2="49" y2="-15" stroke="#1a130d" stroke-width="3" stroke-linecap="round"/><circle r="5" fill="#1a130d"/></g>''')
    # desk
    b.append('<polygon points="560,560 1500,560 1560,640 500,640" fill="#3a2919"/><rect x="500" y="640" width="1060" height="30" fill="#24180f"/>')
    b.append('<rect x="560" y="670" width="20" height="230" fill="#1c130c"/><rect x="1480" y="670" width="20" height="230" fill="#1c130c"/>')
    # drawer
    b.append('<rect x="880" y="672" width="300" height="110" fill="#2a1d13" stroke="#140d08" stroke-width="5"/><rect x="1005" y="715" width="50" height="14" rx="4" fill="#8c6a3c"/><circle cx="1030" cy="752" r="9" fill="#5a4426"/>')
    # three blank cards
    for i, (x, a) in enumerate([(700, -6), (850, 3), (1000, -2)]):
        b.append(f'<g transform="translate({x},585) rotate({a})"><rect width="120" height="44" fill="#E7DCC4"/><rect x="10" y="10" width="50" height="5" fill="#8a7b60" opacity=".6"/></g>')
    # amber lamp
    b.append('<g transform="translate(1340,560)"><rect x="-4" y="-150" width="8" height="150" fill="#1c1610"/><path d="M-60 -150 L60 -150 L36 -200 L-36 -200 Z" fill="#6d4f2a"/><ellipse cy="-150" rx="60" ry="10" fill="#f0c27e"/></g>')
    b.append('<circle cx="1340" cy="440" r="330" fill="url(#amberglow)" opacity=".45"/>')
    b.append('<polygon points="1280,410 1400,410 1600,640 1000,640" fill="#C89B5E" opacity=".08"/>')
    b.append('<rect y="670" width="1600" height="230" fill="#0d0a08" opacity=".55"/>')
    b.append(fog(r, 3, 760, 900, .05))
    return finish("".join(b), 7, title="Burgazada bekçi kulübesi", desc="Hayalî bekçi kulübesi; masada üç boş kart, duran bir duvar saati, mühürlü çekmece, amber lamba ve boş banka bakan pencere.")

# ---------- 5 heybeliada ----------
def heybeli():
    r = random.Random(55)
    b = ['<rect width="1600" height="900" fill="#110e0b"/>']
    # big window frame
    b.append('<rect x="460" y="90" width="1060" height="470" fill="url(#sky)"/>')
    # left part pines
    pines = []
    for i in range(16):
        x = 470 + i * 34 + r.uniform(-10, 10); h = r.uniform(180, 330); base = 560
        pines.append(f'<path d="M{x:.0f} {base-h:.0f} L{x-42:.0f} {base} L{x+42:.0f} {base} Z"/>')
    b.append(f'<g fill="#07100f">{"".join(pines)}</g>')
    b.append('<g fill="#0b1716">' + "".join(f'<path d="M{470+i*55:.0f} {560-r.uniform(100,200):.0f} l-38 {200:.0f} l76 0 Z"/>' for i in range(10)) + '</g>')
    # right part sea
    b.append('<rect x="1000" y="400" width="520" height="160" fill="url(#sea)"/>')
    b.append('<line x1="1000" y1="400" x2="1520" y2="400" stroke="#2a4248" stroke-width="2"/>')
    b.append(ripples(r, 40, 410, 555, 1010, 1500, color="#6f8a8c", op=.25))
    b.append('<ellipse cx="1300" cy="330" rx="80" ry="30" fill="#8fa7a8" opacity=".08" filter="url(#blur30)"/>')
    # mullions
    b.append('<g fill="#2b2016"><rect x="450" y="80" width="1080" height="18"/><rect x="450" y="552" width="1080" height="18"/><rect x="450" y="80" width="18" height="490"/><rect x="1512" y="80" width="18" height="490"/><rect x="990" y="80" width="16" height="490"/><rect x="450" y="316" width="1080" height="10"/></g>')
    # reflection in glass: faint shape
    b.append('<ellipse cx="1180" cy="300" rx="40" ry="110" fill="#8fa7a8" opacity=".05" filter="url(#blur8)"/>')
    # timber walls
    b.append('<g stroke="#0a0705" stroke-width="3" opacity=".6">' + "".join(f'<line x1="{x}" y1="0" x2="{x}" y2="90"/>' for x in range(0, 1600, 60)) + '</g>')
    b.append(planks_perspective(600, 900, 1000, 16, "#1d140d"))
    b.append('<rect y="570" width="1600" height="30" fill="#2b2016"/>')
    # pedestal + compass under glass dome
    b.append('''<g transform="translate(1000,620)">
<path d="M-70 0 L70 0 L50 200 L-50 200 Z" fill="#2c1f14"/><rect x="-90" y="-14" width="180" height="20" fill="#3d2b1b"/>
<ellipse cx="0" cy="-20" rx="80" ry="18" fill="#6e5530"/>
<ellipse cx="0" cy="-26" rx="66" ry="14" fill="#C89B5E"/><ellipse cx="0" cy="-26" rx="54" ry="11" fill="#2a2116"/>
<path d="M0 -34 L-6 -26 L0 -18 L6 -26 Z" fill="#E7DCC4"/><path d="M-40 -26 L0 -29 L40 -26 L0 -23 Z" fill="#8A443B"/>
<path d="M-72 -22 Q-72 -150 0 -150 Q72 -150 72 -22" fill="#8fa7a8" opacity=".12" stroke="#bcd0d0" stroke-opacity=".3" stroke-width="2"/>
<path d="M-44 -110 Q-50 -70 -40 -40" stroke="#E7DCC4" stroke-opacity=".3" stroke-width="5" fill="none" stroke-linecap="round"/>
</g>''')
    b.append('<circle cx="1000" cy="560" r="260" fill="url(#amberglow)" opacity=".28"/>')
    b.append('<g transform="translate(300,190) rotate(-2)"><rect width="140" height="140" fill="#cdbf9f" opacity=".75"/><line x1="70" y1="18" x2="70" y2="122" stroke="#4a3b2c" stroke-width="2"/><line x1="18" y1="70" x2="122" y2="70" stroke="#4a3b2c" stroke-width="2"/><circle cx="70" cy="70" r="6" fill="none" stroke="#4a3b2c" stroke-width="2"/><circle cx="8" cy="8" r="3" fill="#2a1d14"/><circle cx="132" cy="8" r="3" fill="#2a1d14"/></g>')
    b.append('<g transform="translate(1180,578)"><rect width="150" height="46" fill="#5b2e27"/><rect width="150" height="46" fill="url(#rust)" opacity=".8"/><rect x="14" y="14" width="90" height="5" fill="#2a1512" opacity=".6"/><rect x="14" y="26" width="110" height="5" fill="#2a1512" opacity=".6"/></g>')
    # door on right (arrow points sometimes to door)
    b.append('<rect x="1540" y="200" width="60" height="400" fill="#0b0806"/>')
    return finish("".join(b), 8, title="Heybeliada pusula odası", desc="Hayalî ahşap seyir odası; cam fanus altında pirinç pusula, bir yanda çam silüetleri, öbür yanda kara deniz.")

# ---------- 6 buyukada ----------
def buyuk():
    r = random.Random(66)
    b = ['<rect width="1600" height="900" fill="#0f0d0b"/>']
    vx, vy = 1050, 380
    # receding walls/floor/ceiling
    b.append(f'<polygon points="0,0 1600,0 {vx+160},{vy-130} {vx-160},{vy-130}" fill="#161310"/>')
    b.append(f'<polygon points="0,900 1600,900 {vx+160},{vy+130} {vx-160},{vy+130}" fill="#1b140e"/>')
    b.append(f'<polygon points="0,0 {vx-160},{vy-130} {vx-160},{vy+130} 0,900" fill="#13100d"/>')
    b.append(f'<polygon points="1600,0 {vx+160},{vy-130} {vx+160},{vy+130} 1600,900" fill="#110e0b"/>')
    b.append(f'<rect x="{vx-160}" y="{vy-130}" width="320" height="260" fill="#050a0e"/>')
    b.append(f'<rect x="{vx-150}" y="{vy-120}" width="300" height="240" fill="url(#sky)" opacity=".7"/>')
    b.append('<g stroke="#0a0806" stroke-width="2" opacity=".7">' + "".join(
        f'<line x1="{vx-160+i*40}" y1="{vy+130}" x2="{-800+i*300}" y2="900"/>' for i in range(9)) + '</g>')
    # hanging tags
    tags = []
    for _ in range(260):
        depth = r.random() ** 1.4
        s = 0.25 + 0.95 * (1 - depth)
        x = vx + (r.uniform(-1, 1)) * (180 + 900 * (1 - depth))
        top = vy - 130 - (vy - 130) * (1 - depth) * 1.0
        ln = r.uniform(30, 380) * s
        rot = r.uniform(-14, 14)
        op = 0.35 + 0.6 * (1 - depth)
        tags.append(f'<g opacity="{op:.2f}"><line x1="{x:.0f}" y1="{max(0,top-300*s):.0f}" x2="{x:.0f}" y2="{top+ln:.0f}" stroke="#4d4234" stroke-width="{max(.5,1.4*s):.1f}"/>'
                    f'<rect x="{x-11*s:.1f}" y="{top+ln:.1f}" width="{22*s:.1f}" height="{34*s:.1f}" fill="#d9cdb2" transform="rotate({rot:.0f} {x:.0f} {top+ln:.0f})"/></g>')
    b.append("".join(tags))
    # table
    b.append('<polygon points="620,640 1440,640 1520,720 560,720" fill="#3a2919"/><rect x="560" y="720" width="960" height="26" fill="#22170e"/>')
    b.append('<rect x="590" y="746" width="18" height="154" fill="#1a110a"/><rect x="1480" y="746" width="18" height="154" fill="#1a110a"/>')
    # ledger open
    b.append('<g transform="translate(720,600)"><path d="M0 40 Q80 20 160 40 L160 100 Q80 80 0 100 Z" fill="#E7DCC4"/><path d="M160 40 Q240 20 320 40 L320 100 Q240 80 160 100 Z" fill="#d6caae"/><line x1="160" y1="40" x2="160" y2="100" stroke="#8a7b60" stroke-width="2"/>'
             + "".join(f'<line x1="{20+(k//5)*160}" y1="{52+(k%5)*9}" x2="{130+(k//5)*160}" y2="{50+(k%5)*9}" stroke="#a89a80" stroke-width="1.5"/>' for k in range(10)) + '</g>')
    # chest
    b.append('''<g transform="translate(1160,560)"><rect width="220" height="120" fill="#3d2a19" stroke="#1a110a" stroke-width="6"/><path d="M0 0 Q110 -50 220 0" fill="#4a331e" stroke="#1a110a" stroke-width="6"/>
<rect x="0" y="34" width="220" height="10" fill="#6e5530"/><rect x="90" y="40" width="40" height="50" rx="5" fill="#8c6a3c"/>
<g fill="#2a2116">''' + "".join(f'<rect x="{96+i*8}" y="54" width="5" height="22" rx="1"/>' for i in range(4)) + '''</g></g>''')
    b.append('<g transform="translate(1050,664)"><rect width="100" height="36" fill="#6e5530"/><rect x="6" y="6" width="88" height="24" fill="#2a2116"/><rect x="16" y="15" width="60" height="5" fill="#C89B5E" opacity=".7"/></g>')
    b.append('<g transform="translate(560,676)"><rect width="200" height="24" fill="#E7DCC4" opacity=".85"/><g fill="#59766F">' + "".join(f'<circle cx="{25+i*50}" cy="12" r="5"/>' for i in range(4)) + '</g><line x1="25" y1="12" x2="175" y2="12" stroke="#59766F" stroke-width="2"/></g>')
    b.append('<circle cx="1050" cy="560" r="380" fill="url(#amberglow)" opacity=".22"/>')
    b.append(fog(r, 4, 300, 500, .06))
    return finish("".join(b), 9, title="Büyükada kayıt köşkü", desc="Hayalî kıyı kayıt salonu; tavandan sarkan yüzlerce boş kâğıt etiket, kilitli ahşap sandık ve açık boş defter; derinliğe kaçan perspektif.")

# ---------- 7 fifth pier ----------
def fifth():
    r = random.Random(77)
    b = ['<linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050c12"/><stop offset=".5" stop-color="#1a2a30"/><stop offset=".53" stop-color="#C89B5E" stop-opacity=".8"/><stop offset=".56" stop-color="#20333a"/><stop offset="1" stop-color="#060c10"/></linearGradient>']
    body = [f'<rect width="{W}" height="{H}" fill="url(#dawn)"/>']
    body.append('<rect y="480" width="1600" height="4" fill="#e6c48e" opacity=".7" filter="url(#blur3)"/>')
    body.append(fog(r, 14, 300, 700, .22, "#9fb1b0"))
    # pier receding
    body.append('<polygon points="1020,478 1060,478 1500,900 560,900" fill="#1a130d"/>')
    body.append('<g stroke="#0b0705" stroke-width="2">' + "".join(f'<line x1="{1020+i*4}" y1="478" x2="{560+i*94}" y2="900"/>' for i in range(11)) + '</g>')
    for k in range(10):
        t = (k / 10) ** 2; y = 478 + 422 * t; xl = 1020 - 460 * t; xr = 1060 + 440 * t
        body.append(f'<line x1="{xl:.0f}" y1="{y:.0f}" x2="{xr:.0f}" y2="{y:.0f}" stroke="#0b0705" stroke-width="{1+3*t:.1f}" opacity=".6"/>')
    # posts
    for k in range(1, 9):
        t = (k / 9) ** 2; y = 478 + 422 * t
        for side in (-1, 1):
            x = (1020 - 470 * t) if side < 0 else (1060 + 450 * t)
            body.append(f'<rect x="{x-4-6*t:.0f}" y="{y-20-80*t:.0f}" width="{8+12*t:.0f}" height="{20+80*t:.0f}" fill="#0d0907"/>')
    # lamp and blank sign
    body.append('<rect x="1180" y="330" width="10" height="400" fill="#0d0a08"/><circle cx="1185" cy="322" r="10" fill="#f6d498"/><circle cx="1185" cy="322" r="160" fill="url(#amberglow)" opacity=".6"/>')
    body.append('<rect x="1100" y="420" width="170" height="64" fill="#1e1a15" stroke="#3a2d20" stroke-width="5"/>')
    body.append(fog(r, 8, 700, 900, .14, "#9fb1b0"))
    return finish("".join(body), 10, extra=b[0], title="Beşinci iskele", desc="Sisten çıkan imkânsız boş bir iskele; ufukta incecik şafak çizgisi, tek bir lamba ve boş bir tabela.")

# ---------- 8 faceless shadow (transparent) ----------
def shadow():
    return '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" role="img" aria-labelledby="t"><title id="t">Yüzsüz karaltı</title>
<defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020507"/><stop offset=".7" stop-color="#05090c" stop-opacity=".95"/><stop offset="1" stop-color="#05090c" stop-opacity="0"/></linearGradient>
<radialGradient id="hood" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#0a1014"/></radialGradient></defs>
<g filter="url(#soft)">
<path d="M200 40 C140 40 112 90 112 150 C112 180 118 200 128 214 C80 240 58 300 52 380 C46 450 40 520 30 600 L370 600 C360 520 354 450 348 380 C342 300 320 240 272 214 C282 200 288 180 288 150 C288 90 260 40 200 40 Z" fill="url(#g)"/>
<ellipse cx="200" cy="150" rx="58" ry="72" fill="url(#hood)"/>
<path d="M128 214 C150 236 250 236 272 214" stroke="#141c21" stroke-width="6" fill="none"/>
<path d="M110 300 C100 380 104 460 96 560" stroke="#0e161b" stroke-width="5" fill="none"/>
<path d="M290 300 C300 380 296 460 304 560" stroke="#0e161b" stroke-width="5" fill="none"/>
</g></svg>'''

# ---------- 9 items ----------
def item(kind):
    head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-labelledby="t">'
    bg = '<rect width="200" height="200" rx="18" fill="#0d1b24"/><rect x="6" y="6" width="188" height="188" rx="14" fill="none" stroke="#C89B5E" stroke-opacity=".35" stroke-width="2"/>'
    if kind == "ticket":
        t = "Yırtık dönüş bileti"
        g = '<g transform="rotate(-10 100 100)"><path d="M30 64 H170 V88 a12 12 0 0 0 0 24 V136 H96 l-6 -8 -6 8 -6 -8 -6 8 -6 -8 -6 8 -6 -8 -6 8 -6 -8 -6 8 H30 V112 a12 12 0 0 0 0 -24 Z" fill="#E7DCC4"/><line x1="128" y1="70" x2="128" y2="132" stroke="#8a7b60" stroke-dasharray="5 5" stroke-width="2"/><rect x="44" y="80" width="60" height="6" fill="#59766F" opacity=".7"/><rect x="44" y="96" width="40" height="5" fill="#8a7b60" opacity=".6"/><rect x="138" y="86" width="20" height="26" fill="#8A443B" opacity=".6"/></g>'
    elif kind == "ledger":
        t = "Seyir defteri sayfası"
        g = '<g transform="rotate(6 100 100)"><path d="M48 30 H150 L160 40 V170 H48 Z" fill="#E7DCC4"/><path d="M150 30 V40 H160" fill="#c9bc9e"/>' + "".join(f'<line x1="60" y1="{54+i*14}" x2="{140 - (i%3)*14}" y2="{54+i*14}" stroke="#8a7b60" stroke-width="2"/>' for i in range(8)) + '<path d="M48 150 Q70 140 90 156 Q110 170 160 150 V170 H48 Z" fill="#59766F" opacity=".35"/></g>'
    elif kind == "needle":
        t = "Pirinç pusula iğnesi"
        g = '<circle cx="100" cy="100" r="62" fill="none" stroke="#6e5530" stroke-width="6"/><path d="M100 28 L114 100 L100 172 L86 100 Z" fill="#C89B5E"/><path d="M100 28 L114 100 L86 100 Z" fill="#8A443B"/><circle cx="100" cy="100" r="9" fill="#E7DCC4"/>'
    else:
        t = "Ahşap isim mührü"
        g = '<rect x="80" y="36" width="40" height="70" rx="16" fill="#5a3f26"/><ellipse cx="100" cy="40" rx="22" ry="12" fill="#6e4d2e"/><rect x="58" y="104" width="84" height="18" rx="4" fill="#3d2a19"/><rect x="52" y="122" width="96" height="34" rx="4" fill="#2a1d13"/><rect x="58" y="156" width="84" height="8" fill="#8A443B" opacity=".8"/>'
    return f'{head}<title id="t">{t}</title>{bg}{g}</svg>'

files = {
  "cover-ferry.svg": cover(), "ferry-salon.svg": salon(), "kinaliada-pier.svg": kinali(),
  "burgazada-archive.svg": burgaz(), "heybeliada-compass.svg": heybeli(), "buyukada-registry.svg": buyuk(),
  "fifth-pier.svg": fifth(), "faceless-shadow.svg": shadow(),
  "item-ticket.svg": item("ticket"), "item-ledger.svg": item("ledger"), "item-needle.svg": item("needle"), "item-stamp.svg": item("stamp"),
}
for n, c in files.items():
    with open(os.path.join(OUT, n), "w", encoding="utf-8") as f: f.write(c)
    print(n, len(c))
