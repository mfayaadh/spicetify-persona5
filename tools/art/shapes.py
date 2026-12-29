import math, random, urllib.parse, json
def uri(svg): return 'url("data:image/svg+xml,' + urllib.parse.quote(svg, safe="=:/ ,'()-.%") + '")'
out={}
# ---- P5 pattern: nested irregular angular stars, wrapped seamlessly ----
def pattern(seed, A, B, S, T=320):
    rnd=random.Random(seed); shapes=[]
    centers=[(rnd.uniform(0,T),rnd.uniform(0,T)) for _ in range(6)]
    for (cx,cy) in centers:
        n=rnd.choice([4,5,5,6]); R=rnd.uniform(90,140); rot=rnd.uniform(0,6.28)
        ang=[rot+k*math.pi/n+rnd.uniform(-.32,.32) for k in range(2*n)]
        rad=[(1 if k%2==0 else rnd.uniform(.3,.62))*rnd.uniform(.75,1.15) for k in range(2*n)]
        for li,sc in enumerate([1,.8,.6,.42,.24]):
            pts=" ".join(f"{cx+R*sc*r*math.cos(a):.1f},{cy+R*sc*r*math.sin(a):.1f}" for a,r in zip(ang,rad))
            fill=A if li%2==0 else B
            shapes.append(f"<polygon points='{pts}' fill='{fill}'/>")
    body="".join(shapes)
    tiles="".join(f"<use href='%23s' x='{dx}' y='{dy}'/>" for dx in (-T,0,T) for dy in (-T,0,T))
    svg=f"<svg xmlns='http://www.w3.org/2000/svg' width='{T}' height='{T}'><defs><g id='s'>{body}</g></defs><rect width='{T}' height='{T}' fill='{B}'/><g stroke='{S}' stroke-width='7' stroke-linejoin='miter'>{tiles}</g></svg>"
    return uri(svg)
out["pat-phantom"]=pattern(5,"#d8001c","#7a000e","#0b0a0c")
out["pat-mementos"]=pattern(8,"#55000f","#26000a","#000000")
out["pat-velvet"]=pattern(3,"#2546cc","#0f1f6e","#050a26")
out["pat-card"]=pattern(11,"#f4f1ec","#1a171a","#000000")
# ---- sticker stars ----
P="50,3 62,35 97,36 69,57 80,92 50,72 20,92 31,57 3,36 38,35"
out["star-white"]=uri(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='-8 -8 116 116'><polygon points='{P}' fill='#fff' stroke='#000' stroke-width='8' stroke-linejoin='round'/></svg>")
out["star-red"]=uri(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='-12 -12 124 124'><polygon points='{P}' fill='#000' stroke='#000' stroke-width='22' stroke-linejoin='round'/><polygon points='{P}' fill='#fff' stroke='#fff' stroke-width='14' stroke-linejoin='round'/><polygon points='{P}' fill='#e3001b'/></svg>")
out["star-ink"]=uri(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='-12 -12 124 124'><polygon points='{P}' fill='#fff' stroke='#fff' stroke-width='16' stroke-linejoin='round'/><polygon points='{P}' fill='#0b0a0c'/><polygon points='50,26 56,42 73,43 59,53 64,70 50,60 36,70 41,53 27,43 44,42' fill='#fff'/></svg>")
# ---- jagged ring polygon (px jags, any size) ----
def jag(seed, amp, step_pct=2.5):
    rnd=random.Random(seed); pts=[]
    def j(): return rnd.choice([0, amp*.35, amp*.7, amp])
    p=0.0
    while p<100: pts.append(f"{p:.1f}% {j():.0f}px"); p+=rnd.uniform(step_pct*.6,step_pct*1.6)
    p=0.0
    while p<100: pts.append(f"calc(100% - {j():.0f}px) {p:.1f}%"); p+=rnd.uniform(step_pct*.6,step_pct*1.6)
    p=100.0
    while p>0: pts.append(f"{p:.1f}% calc(100% - {j():.0f}px)"); p-=rnd.uniform(step_pct*.6,step_pct*1.6)
    p=100.0
    while p>0: pts.append(f"{j():.0f}px {p:.1f}%"); p-=rnd.uniform(step_pct*.6,step_pct*1.6)
    return "polygon("+", ".join(pts)+")"
out["jag-main"]=jag(1,14,4); out["jag-left"]=jag(2,14,6); out["jag-small"]=jag(3,5,9)
# torn paper: ragged top/bottom only
def torn(seed, amp=6, step=1.6):
    rnd=random.Random(seed); pts=[]; p=0.0
    while p<=100: pts.append(f"{p:.1f}% {rnd.uniform(0,amp):.0f}px"); p+=rnd.uniform(step*.5,step*1.5)
    pts.append(f"100% {rnd.uniform(0,amp):.0f}px"); p=100.0
    while p>=0: pts.append(f"{p:.1f}% calc(100% - {rnd.uniform(0,amp):.0f}px)"); p-=rnd.uniform(step*.5,step*1.5)
    pts.append(f"0% calc(100% - {rnd.uniform(0,amp):.0f}px)")
    return "polygon("+", ".join(pts)+")"
out["torn"]=torn(4); out["torn-b"]=torn(9,9,2.2)
open("vars.css","w").write("\n".join(f"  --p5-{k}: {v};" for k,v in out.items())+"\n")
print({k:len(v) for k,v in out.items()})
# ---- concentric 5-point stars, black / white / grey (calling-card scene) ----
def stars(seed, T=420, dark=False):
    rnd=random.Random(seed); body=[]
    for _ in range(16):
        cx,cy=rnd.uniform(0,T),rnd.uniform(0,T); R=rnd.uniform(55,140); rot=rnd.uniform(0,6.28)
        grey=rnd.random()<0.3
        if dark: a,b=("#141216","#2a272c") if grey else ("#09080a","#211e23")
        else: a,b=("#8a8a8a","#f2f2f2") if grey else ("#0b0a0c","#f7f7f7")
        n=int(R//13)
        for k in range(n):
            r=R*(1-k/n)
            pts=" ".join(f"{cx+r*(1 if j%2==0 else .42)*math.cos(rot+j*math.pi/5):.1f},{cy+r*(1 if j%2==0 else .42)*math.sin(rot+j*math.pi/5):.1f}" for j in range(10))
            body.append(f"<polygon points='{pts}' fill='{a if k%2==0 else b}'/>")
    tiles="".join(f"<use href='%23s' x='{dx}' y='{dy}'/>" for dx in (-T,0,T) for dy in (-T,0,T))
    svg=f"<svg xmlns='http://www.w3.org/2000/svg' width='{T}' height='{T}'><defs><g id='s' stroke='{"#050405" if dark else "#0b0a0c"}' stroke-width='2' stroke-linejoin='miter'>{''.join(body)}</g></defs><rect width='{T}' height='{T}' fill='{"#18161a" if dark else "#f7f7f7"}'/>{tiles}</svg>"
    return uri(svg)
out["pat-stars"]=stars(21)
out["pat-stars-dark"]=stars(21, dark=True)
open("vars.css","w").write("\n".join(f"  --p5-{k}: {v};" for k,v in out.items())+"\n")
print("stars", len(out["pat-stars"]))
# ---- the P5 cut-in rip: torn red strip with a ragged white paper edge ----
def rip(seed):
    rnd=random.Random(seed); W,H=1600,600
    def edge(base, sign):
        pts=[]; x=-20.0
        ph1,ph2=rnd.uniform(0,6),rnd.uniform(0,6)
        while x<W+20:
            lo=26*math.sin(x/260+ph1)+12*math.sin(x/97+ph2)
            red=base+lo+rnd.uniform(-5,5)
            if rnd.random()<0.07: red+=sign*rnd.uniform(10,26)        # a bite out of the red
            paper=rnd.uniform(3,10)+(rnd.uniform(12,30) if rnd.random()<0.12 else 0)
            pts.append((x,red,red-sign*paper))
            x+=rnd.uniform(7,24)
        return pts
    top=edge(190,1); bot=edge(410,-1)
    redp=" ".join(f"{x:.0f},{r:.0f}" for x,r,_ in top)+" "+" ".join(f"{x:.0f},{r:.0f}" for x,r,_ in reversed(bot))
    whitep=" ".join(f"{x:.0f},{p:.0f}" for x,_,p in top)+" "+" ".join(f"{x:.0f},{p:.0f}" for x,_,p in reversed(bot))
    flecks=[]
    for _ in range(9):
        side=rnd.choice([1,-1]); cx=rnd.uniform(40,W-40); cy=(150 if side==1 else 450)+side*-rnd.uniform(8,60)
        s=rnd.uniform(6,22); a=rnd.uniform(0,6.28)
        flecks.append(" ".join(f"{cx+s*math.cos(a+k*2.2+rnd.uniform(-.4,.4)):.0f},{cy+s*0.5*math.sin(a+k*2.2):.0f}" for k in range(3)))
    white=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' preserveAspectRatio='none'><polygon points='{whitep}'/>"+"".join(f"<polygon points='{f}'/>" for f in flecks)+"</svg>"
    red=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' preserveAspectRatio='none'><polygon points='{redp}'/></svg>"
    return uri(white), uri(red)
out["rip-paper"], out["rip-red"] = rip(31)
open("vars.css","w").write("\n".join(f"  --p5-{k}: {v};" for k,v in out.items())+"\n")
print("rip", len(out["rip-paper"]), len(out["rip-red"]))
# ---- weakness-hit cut-in (traced from the in-game timing/shape, drawn fresh) ----
# full-screen 1600x900. The strip is a wedge: thin on the left, wide on the right.
def weak(seed):
    rnd=random.Random(seed); W,H=1600,900
    def line(y0,y1,x): return y0+(y1-y0)*x/W
    TOP=(470,215); BOT=(600,545)
    xs=[]; x=-30.0
    while x<W+30: xs.append(x); x+=rnd.uniform(10,30)
    def edge(ends, sign, amp):
        out=[]
        for x in xs:
            y=line(*ends,x)+rnd.uniform(-amp,amp)+(sign*rnd.uniform(8,28) if rnd.random()<0.09 else 0)
            out.append((x,y))
        return out
    top=edge(TOP,1,6); bot=edge(BOT,-1,6)
    def poly(t,b,grow):
        pts=[(x,y-grow*rnd.uniform(0.6,1.6)) for x,y in t]+[(x,y+grow*rnd.uniform(0.6,1.6)) for x,y in reversed(b)]
        return " ".join(f"{x:.0f},{y:.0f}" for x,y in pts)
    paper=poly(top,bot,16); ink=poly(top,bot,6); img=poly(top,bot,0)
    flecks=[]
    for _ in range(16):
        x=rnd.uniform(40,W-200); side=rnd.choice((TOP,BOT)); s=-1 if side is TOP else 1
        y=line(*side,x)+s*rnd.uniform(24,90); L=rnd.uniform(18,70); h=rnd.uniform(4,12); a=math.atan2(side[1]-side[0],W)
        pts=[(x,y),(x+L*math.cos(a),y+L*math.sin(a)-h),(x+L*1.1*math.cos(a),y+L*math.sin(a)+h*0.3)]
        flecks.append(" ".join(f"{px:.0f},{py:.0f}" for px,py in pts))
    # the opening slash: a thin jagged line along the strip's middle
    mid=[(x,(line(*TOP,x)+line(*BOT,x))/2+rnd.uniform(-7,7)) for x in xs]
    slash=" ".join(f"{x:.0f},{y-rnd.uniform(3,9):.0f}" for x,y in mid)+" "+" ".join(f"{x:.0f},{y+rnd.uniform(3,9):.0f}" for x,y in reversed(mid))
    def svg(body): return uri(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' preserveAspectRatio='none'>{body}</svg>")
    return {
      "wh-paper": svg(f"<polygon points='{paper}'/>"+"".join(f"<polygon points='{f}'/>" for f in flecks)),
      "wh-ink": svg(f"<polygon points='{ink}'/>"),
      "wh-img": svg(f"<polygon points='{img}'/>"),
      "wh-slash": svg(f"<polygon points='{slash}'/>"),
    }
out.update(weak(53))
# "!!": two slanted bars and dots, white with a thick black rim (drawn as plain SVG, used as an image)
bang="".join(f"<g transform='translate({dx} 0) skewX(-14)'><polygon points='60,20 150,0 120,560 70,570' /><polygon points='72,640 128,630 132,700 70,712'/></g>" for dx in (0,170))
out["wh-bang"]=uri("<svg xmlns='http://www.w3.org/2000/svg' viewBox='-60 -30 520 780'><g fill='#fff' stroke='#0b0a0c' stroke-width='26' stroke-linejoin='miter' paint-order='stroke'>"+bang+"</g></svg>")
open("vars.css","w").write("\n".join(f"  --p5-{k}: {v};" for k,v in out.items())+"\n")
print("weak", sum(len(out[k]) for k in out if k.startswith("wh-")))
