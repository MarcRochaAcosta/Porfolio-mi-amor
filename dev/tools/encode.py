import sys,os,glob
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from post import post
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..")); R=ROOT+"/assets/recorrido"; os.makedirs(R+"/m",exist_ok=True)
for f in sorted(glob.glob("/tmp/frames/r*.jpg")):
    i=os.path.basename(f)[1:4]
    post(f,f"{R}/f{i}.jpg",False,1440,72); post(f,f"{R}/m/f{i}.jpg",False,1280,64)
print("ok")
