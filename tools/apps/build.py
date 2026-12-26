# Builds the Windows, Mac and Android apps. Run: python3 tools/apps/build.py <version> <out folder>
import os,sys,shutil,subprocess as sp,zipfile,plistlib,json,secrets
ver,out=sys.argv[1],os.path.abspath(sys.argv[2]); ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..')); HERE=ROOT+'/tools/apps'; TK=os.path.expanduser('~/.openclaw/toolkit-local'); DK=TK+'/desk'; AN=TK+'/android'; CR=os.path.join(ROOT,'../.openclaw/credentials')
shutil.rmtree(out,ignore_errors=True); os.makedirs(out); run=lambda *a,**k: sp.run(a,check=True,**k)
WWW=out+'/www'
for d in ['js','lib','fonts','icons','assets']: shutil.copytree(f'{ROOT}/{d}',f'{WWW}/{d}')
for f in ['index.html','hall.html','audio.js','autoupdate.js','manifest.webmanifest']: shutil.copy(f'{ROOT}/{f}',WWW)
def unzip(z,to):
    f=zipfile.ZipFile(z)
    for i in f.infolist():
        m=i.external_attr>>16; p=os.path.join(to,i.filename)
        if (m&0o170000)==0o120000: os.makedirs(os.path.dirname(p),exist_ok=True); os.symlink(f.read(i).decode(),p)
        else:
            f.extract(i,to)
            if m and not i.is_dir(): os.chmod(p,m&0o777)
def pack(src,z):
    with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as f:
        base=os.path.dirname(src)
        for r,ds,fs in os.walk(src):
            for n in fs+[d for d in ds if os.path.islink(os.path.join(r,d))]:
                p=os.path.join(r,n);a=os.path.relpath(p,base)
                if os.path.islink(p): i=zipfile.ZipInfo(a);i.create_system=3;i.external_attr=0o120755<<16;f.writestr(i,os.readlink(p))
                else: f.write(p,a)
def appdir(res):
    os.path.exists(res+'/default_app.asar') and os.remove(res+'/default_app.asar'); shutil.copytree(WWW,res+'/app/www'); shutil.copy(HERE+'/main.js',res+'/app/main.js'); json.dump({'name':'keep-it-lit','productName':'Keep It Lit','version':ver,'main':'main.js'},open(res+'/app/package.json','w'))
open(DK+'/icons.js','w').write('''const fs=require('fs'),p=require('png2icons'),[,,png,out]=process.argv,b=fs.readFileSync(png);fs.writeFileSync(out+'/icon.icns',p.createICNS(b,p.BICUBIC2,0));fs.writeFileSync(out+'/icon.ico',p.createICO(b,p.BICUBIC2,0,true));''')
run('node',DK+'/icons.js',ROOT+'/icons/icon-1024.png',out)
open(DK+'/res.mjs','w').write('''import fs from 'fs';import * as R from 'resedit';const [,,exe,ico,ver]=process.argv,x=R.NtExecutable.from(fs.readFileSync(exe),{ignoreCert:true}),r=R.NtExecutableResource.from(x),i=R.Data.IconFile.from(fs.readFileSync(ico));R.Resource.IconGroupEntry.replaceIconsForResource(r.entries,R.Resource.IconGroupEntry.fromEntries(r.entries)[0].id,1033,i.icons.map(q=>q.data));const v=R.Resource.VersionInfo.fromEntries(r.entries)[0],n=ver.split('.').map(Number);v.setFileVersion(...n,0,1033);v.setProductVersion(...n,0,1033);v.setStringValues({lang:1033,codepage:1200},{ProductName:'Keep It Lit',FileDescription:'Keep It Lit',CompanyName:'Treyblade',LegalCopyright:'',OriginalFilename:'Keep It Lit.exe',InternalName:'Keep It Lit'});v.outputToResourceEntries(r.entries);r.outputResource(x);fs.writeFileSync(exe,Buffer.from(x.generate()));''')
# windows
W=out+'/Keep It Lit'; unzip(DK+'/win32-x64.zip',W); os.rename(W+'/electron.exe',W+'/Keep It Lit.exe'); appdir(W+'/resources'); [os.remove(f'{W}/locales/{l}') for l in os.listdir(W+'/locales') if l!='en-US.pak']
run('node',DK+'/res.mjs',W+'/Keep It Lit.exe',out+'/icon.ico',ver); pack(W,out+'/KeepItLit-Windows.zip'); shutil.rmtree(W)
# mac
for a,n in [('arm64','KeepItLit-Mac.zip'),('x64','KeepItLit-Mac-Intel.zip')]:
    M=out+'/mac'; unzip(f'{DK}/darwin-{a}.zip',M); A=M+'/Keep It Lit.app'; os.rename(M+'/Electron.app',A); C=A+'/Contents'; appdir(C+'/Resources'); shutil.copy(out+'/icon.icns',C+'/Resources/electron.icns')
    p=plistlib.load(open(C+'/Info.plist','rb')); p.pop('ElectronAsarIntegrity',None); p.update(CFBundleIdentifier='io.github.treyblade.keepitlit',CFBundleName='Keep It Lit',CFBundleDisplayName='Keep It Lit',CFBundleShortVersionString=ver,CFBundleVersion=ver); plistlib.dump(p,open(C+'/Info.plist','wb'))
    run(DK+'/rcodesign','sign',A,stdout=sp.DEVNULL,stderr=sp.DEVNULL); pack(A,out+'/'+n); shutil.rmtree(M)
# android
T=out+'/apk'; BT=AN+'/android-15'; J=AN+'/jdk/bin'; env=dict(os.environ,JAVA_HOME=AN+'/jdk',PATH=J+':'+os.environ['PATH']); PF=AN+'/android-35/android.jar'
os.makedirs(T+'/res/mipmap-xxxhdpi'); os.makedirs(T+'/cls'); os.makedirs(T+'/assets'); shutil.copy(ROOT+'/icons/icon-192.png',T+'/res/mipmap-xxxhdpi/icon.png'); os.makedirs(T+'/res/drawable-nodpi'); os.makedirs(T+'/res/mipmap-anydpi-v26'); shutil.copy(ROOT+'/icons/icon-round.png',T+'/res/drawable-nodpi/icon_art.png'); open(T+'/res/mipmap-anydpi-v26/icon.xml','w').write('<?xml version="1.0" encoding="utf-8"?><adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@drawable/icon_art"/><foreground android:drawable="@android:color/transparent"/></adaptive-icon>'); os.rename(WWW,T+'/assets/www')
run(BT+'/aapt2','compile','--dir',T+'/res','-o',T+'/res.zip'); n=[int(x) for x in ver.split('.')]
run(BT+'/aapt2','link','-o',T+'/a.apk','-I',PF,'--manifest',HERE+'/android/AndroidManifest.xml','-A',T+'/assets','--min-sdk-version','24','--target-sdk-version','35','--version-code',str(n[0]*10000+n[1]*100+n[2]),'--version-name',ver,T+'/res.zip')
run(J+'/javac','-source','8','-target','8','-nowarn','-cp',PF,'-d',T+'/cls',HERE+'/android/MainActivity.java',stderr=sp.DEVNULL)
cl=[os.path.join(r,f) for r,_,fs in os.walk(T+'/cls') for f in fs]; run(BT+'/d8','--min-api','24','--lib',PF,'--output',T,*cl,env=env)
with zipfile.ZipFile(T+'/a.apk','a',zipfile.ZIP_DEFLATED) as z: z.write(T+'/classes.dex','classes.dex')
run(BT+'/zipalign','-f','4',T+'/a.apk',T+'/b.apk')
# keep this key: updates only install over the old app if they are signed with the same one
ks,pf=CR+'/keepitlit-android.jks',CR+'/keepitlit-android.pass'
if not os.path.exists(ks):
    fd=os.open(pf,os.O_WRONLY|os.O_CREAT,0o600); os.write(fd,secrets.token_urlsafe(24).encode()); os.close(fd)
    run(J+'/keytool','-genkeypair','-keystore',ks,'-alias','kil','-keyalg','RSA','-keysize','3072','-validity','12000','-dname','CN=Treyblade','-storepass:file',pf,'-keypass:file',pf,stderr=sp.DEVNULL); os.chmod(ks,0o600)
run(BT+'/apksigner','sign','--ks',ks,'--ks-pass','file:'+pf,'--out',out+'/KeepItLit-Android.apk',T+'/b.apk',env=env); run(BT+'/apksigner','verify','--verbose','--min-sdk-version','24',out+'/KeepItLit-Android.apk',env=env)
run(BT+'/aapt2','dump','badging',out+'/KeepItLit-Android.apk'); shutil.rmtree(T)
