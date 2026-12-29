# vectorise a red/black/white sticker icon into a clean 3-layer SVG
import cv2, numpy as np, sys
def paths(mask, eps):
    cs,h=cv2.findContours(mask,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    d=[]
    for c in cs:
        if cv2.contourArea(c)<30: continue
        a=cv2.approxPolyDP(c,eps,True).reshape(-1,2)
        if len(a)<3: continue
        d.append("M"+" L".join(f"{x} {y}" for x,y in a)+"Z")
    return " ".join(d)
def trace(src,out,eps=1.6,ws=0):
    im=cv2.imread(src).astype(int); b,g,r=im[...,0],im[...,1],im[...,2]
    red=((r>120)&(g<110)&(b<110)&(r-g>60)).astype(np.uint8)*255
    white=((r>170)&(g>170)&(b>170)).astype(np.uint8)*255
    k=np.ones((5,5),np.uint8)
    redc=cv2.morphologyEx(red|white,cv2.MORPH_CLOSE,k,iterations=3)
    cs,_=cv2.findContours(redc,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    full=np.zeros_like(red); cv2.drawContours(full,[max(cs,key=cv2.contourArea)],-1,255,-1)
    inner=cv2.erode(full,np.ones((3,3),np.uint8))&cv2.bitwise_not(cv2.dilate(red,np.ones((3,3),np.uint8)))
    cs,_=cv2.findContours(inner,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    blk=np.zeros_like(red); cv2.drawContours(blk,[max(cs,key=cv2.contourArea)],-1,255,-1)
    white=cv2.morphologyEx(white,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    x,y,w,h=cv2.boundingRect(full); p=10+int(ws); s=max(w,h)+2*p
    vb=f"{x-p-(s-w-2*p)//2} {y-p-(s-h-2*p)//2} {s} {s}"
    W=paths(white,eps)
    if ws:   # rebuild the outline from the white shape: red knock-down, black rim, white
        o=ws*0.45
        svg=(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{vb}'><g stroke-linejoin='round'>"
             f"<path fill='#e3001b' stroke='#e3001b' stroke-width='{ws*1.5}' transform='translate({o} {o*1.2})' d='{W}'/>"
             f"<path fill='#0b0a0c' stroke='#0b0a0c' stroke-width='{ws}' d='{W}'/>"
             f"<path fill='#f6f3ee' fill-rule='evenodd' d='{W}'/></g></svg>")
    else:
        svg=(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{vb}'>"
             f"<path fill='#e3001b' d='{paths(full,eps)}'/>"
             f"<path fill='#0b0a0c' d='{paths(blk,eps)}'/>"
             f"<path fill='#f6f3ee' fill-rule='evenodd' d='{W}'/></svg>")
    open(out,"w").write(svg); print(out,len(svg),"bytes")
if __name__=="__main__": trace(sys.argv[1],sys.argv[2],ws=float(sys.argv[3]) if len(sys.argv)>3 else 0)
