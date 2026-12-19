import sys, numpy as np, cv2
def post(src, dst, night=False, w=None, q=90):
    im = cv2.imread(src).astype(np.float32)/255.
    med = cv2.medianBlur((im*255).astype(np.uint8),11).astype(np.float32)/255.
    l, lm = im.max(axis=2), med.max(axis=2); ff = (l - lm) > 0.07
    n, lab, st, _ = cv2.connectedComponentsWithStats(ff.astype(np.uint8), 8)
    small = np.zeros(n, bool); k = im.shape[1] / 1920; small[1:] = (st[1:, cv2.CC_STAT_AREA] <= 60 * k * k) & (st[1:, cv2.CC_STAT_WIDTH] <= 10 * k) & (st[1:, cv2.CC_STAT_HEIGHT] <= 10 * k)
    ff = cv2.dilate(small[lab].astype(np.uint8), np.ones((5,5),np.uint8)) > 0; im[ff] = med[ff]
    if w: im = cv2.resize(im,(w,int(im.shape[0]*w/im.shape[1])),interpolation=cv2.INTER_AREA)
    h,wd = im.shape[:2]
    lum = im.max(axis=2, keepdims=True)
    hi = np.clip((lum-(0.72 if not night else 0.55))/0.28,0,1)*im
    bl = cv2.GaussianBlur(cv2.resize(hi,(wd//4,h//4)),(0,0),6); bl = cv2.resize(bl,(wd,h))
    bl2 = cv2.GaussianBlur(cv2.resize(hi,(wd//8,h//8)),(0,0),8); bl2 = cv2.resize(bl2,(wd,h))
    im = 1-(1-im)*(1-np.clip(bl*0.35+bl2*(0.45 if night else 0.25),0,1))
    yy,xx = np.mgrid[0:h,0:wd]; r = np.sqrt(((xx-wd/2)/(wd/2))**2+((yy-h/2)/(h/2))**2)
    im *= (1-0.22*np.clip(r-0.35,0,1)**1.6)[...,None]
    im = np.clip(im,0,1)
    # leve curva S y tono cálido en medios
    im = im + 0.06*np.sin(np.pi*im)*(im-0.5)*2
    im[...,2] *= 1.012; im[...,0] *= 0.99
    g = np.random.default_rng(1).normal(0,0.012,(h,wd,1)).astype(np.float32)
    im = np.clip(im+g,0,1)
    cv2.imwrite(dst,(im*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_PROGRESSIVE,1])
if __name__=="__main__": post(sys.argv[1],sys.argv[2],sys.argv[3]=="night" if len(sys.argv)>3 else False)
