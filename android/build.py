#!/usr/bin/env python3
"""Builds SameRow.apk from the web app one folder up. Run: python3 android/build.py"""
import os,re,secrets,shutil,subprocess,zipfile
A=os.path.dirname(os.path.abspath(__file__));W=os.path.dirname(A);O=os.path.join(A,'build')
SDK=os.path.expanduser('~/Library/Android/sdk');BT=SDK+'/build-tools/34.0.0/';JAR=SDK+'/platforms/android-34/android.jar'
JH='/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home';ENV={**os.environ,'JAVA_HOME':JH,'PATH':JH+'/bin:'+os.environ['PATH']}
CODE,NAME=12,'1.11'
def run(*c):
    r=subprocess.run(c,env=ENV,capture_output=True,text=True)
    if r.returncode:raise SystemExit(f'{os.path.basename(c[0])} failed:\n{r.stdout}\n{r.stderr}')
    return r.stdout
def rd(p):return open(p,encoding='utf-8').read()
def wr(p,s):os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w',encoding='utf-8').write(s)
shutil.rmtree(O,ignore_errors=True);S=O+'/assets';os.makedirs(S)
# web files, adapted for the phone
h=rd(W+'/index.html');h,n=re.subn(r'<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>\n','',h);assert n==3
assert h.count('<link rel="stylesheet"')==1;wr(S+'/index.html',h.replace('<link rel="stylesheet"','<script src="native.js"></script>\n<link rel="stylesheet"'))
c=rd(W+'/style.css');c,n=re.subn(r'@media\(min-width:500px\)\{#phone\{.*\}\}\n','',c);assert n==1
for a,b in(('env(safe-area-inset-top)','var(--sat,0px)'),('env(safe-area-inset-bottom)','var(--sab,0px)')):assert a in c,a;c=c.replace(a,b)
wr(S+'/style.css',c)
for f in('app.js','items.js','letterboxd.js','firebase.js','cloud.js','login.js','trend.js','share.js','watch.js'):shutil.copy(W+'/'+f,S)
shutil.copy(A+'/extra/native.js',S);shutil.copytree(W+'/fonts',S+'/fonts')
os.makedirs(S+'/icon');shutil.copy(W+'/icon/icon.svg',S+'/icon/icon.svg')
# icon, from the same shapes as icon/icon.svg
def rr(x,y,w,h,r):return f'M{x+r},{y}h{w-2*r}a{r},{r} 0 0 1 {r},{r}v{h-2*r}a{r},{r} 0 0 1 -{r},{r}h-{w-2*r}a{r},{r} 0 0 1 -{r},-{r}v-{h-2*r}a{r},{r} 0 0 1 {r},-{r}z'
def seat(x):return rr(x,164,368,478,108)+rr(x-16,670,400,184,68)
def arm(x):return rr(x,486,68,414,34)
def vec(ps):k=72/1024;return f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><group android:scaleX="{k}" android:scaleY="{k}" android:translateX="18" android:translateY="18">'+''.join(f'<path android:fillColor="{f}" android:pathData="{d}"/>' for f,d in ps)+'</group></vector>'
R=O+'/res';shutil.copytree(A+'/res',R)
wr(R+'/drawable/icon_fg.xml',vec([('#7A120E',''.join(seat(328+488*k) for k in(-2,-1,1,2))),('#FFE9CF',seat(328)),('#4A0806',''.join(arm(234+488*k) for k in(-1,0,1,2)))]))
wr(R+'/drawable/icon_mono.xml',vec([('#FFFFFF',seat(328)+arm(234)+arm(722))]))
wr(R+'/drawable/icon_bg.xml','<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="#A8201A"/></shape>')
# Google's sign-in library: unpack, collect code and resources
L=A+'/libs';jars=[];resz=[];pk=[];X=O+'/libs'
for f in sorted(os.listdir(L)):
    if f.endswith('.jar'):jars.append(L+'/'+f)
    if not f.endswith('.aar'):continue
    d=X+'/'+f[:-4];zipfile.ZipFile(L+'/'+f).extractall(d);pk.append(re.search(r'package="([^"]+)"',rd(d+'/AndroidManifest.xml'))[1])
    if os.path.exists(d+'/classes.jar'):shutil.move(d+'/classes.jar',d+'.jar');jars.append(d+'.jar')
    if os.path.isdir(d+'/res') and any(fs for _,_,fs in os.walk(d+'/res')):run(BT+'aapt2','compile','--dir',d+'/res','-o',d+'.zip');resz.append(d+'.zip')
# compile, pack, sign
run(BT+'aapt2','compile','--dir',R,'-o',O+'/res.zip')
run(BT+'aapt2','link','-I',JAR,'--manifest',A+'/AndroidManifest.xml','-A',S,'--java',O+'/gen','--min-sdk-version','26','--target-sdk-version','34','--version-code',str(CODE),'--version-name',NAME,'--auto-add-overlay','--no-version-vectors','--extra-packages',':'.join(sorted(set(pk))),'-o',O+'/base.apk',*sum((['-R',z] for z in resz+[O+'/res.zip']),[]))
src=[os.path.join(d,f) for r in(A+'/src',O+'/gen') for d,_,fs in os.walk(r) for f in fs if f.endswith('.java')]
os.makedirs(O+'/cls');run(JH+'/bin/javac','-nowarn','-source','11','-target','11','-classpath',':'.join([JAR]+jars),'-encoding','UTF-8','-d',O+'/cls',*src)
run(BT+'d8','--release','--min-api','26','--lib',JAR,'--output',O,*[os.path.join(d,f) for d,_,fs in os.walk(O+'/cls') for f in fs],*jars)
with zipfile.ZipFile(O+'/base.apk','a',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(os.listdir(O)):
        if re.fullmatch(r'classes\d*\.dex',f):z.write(O+'/'+f,f)
    for j in jars:
        for n in zipfile.ZipFile(j).namelist():
            if n.startswith('META-INF/services/') and not n.endswith('/') and n not in z.namelist():z.writestr(n,zipfile.ZipFile(j).read(n))
run(BT+'zipalign','-f','-p','4',O+'/base.apk',O+'/aligned.apk')
K=A+'/signing';ks=K+'/samerow.jks';pw=K+'/password.txt'
if not os.path.exists(ks):
    os.makedirs(K,mode=0o700,exist_ok=True);fd=os.open(pw,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600);os.write(fd,secrets.token_urlsafe(24).encode());os.close(fd)
    run(JH+'/bin/keytool','-genkeypair','-keystore',ks,'-storepass:file',pw,'-alias','samerow','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Same Row');os.chmod(ks,0o600)
run(BT+'apksigner','sign','--ks',ks,'--ks-pass','file:'+pw,'--ks-key-alias','samerow','--out',W+'/SameRow.apk',O+'/aligned.apk')
for x in('/SameRow.apk.idsig',):
    if os.path.exists(W+x):os.remove(W+x)
print(run(BT+'apksigner','verify','--verbose',W+'/SameRow.apk').split('\n')[0],os.path.getsize(W+'/SameRow.apk')//1024,'KB')
