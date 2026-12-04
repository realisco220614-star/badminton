# bundle.py — public/ 을 파일 하나(블록배드민턴.html)로 묶는다: css·js·그림(data: 주소)을 모두 안에 넣는다
import re, os, base64
R=os.path.join(os.path.dirname(__file__),'..','public')
rd=lambda p:open(os.path.join(R,p),encoding='utf-8').read()
uri=lambda p:'data:image/webp;base64,'+base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
h=rd('index.html')
h=re.sub(r'<link rel="stylesheet" href="css/style.css(\?v=[^"]*)?">',lambda m:'<style>'+rd('css/style.css')+'</style>',h)
imgs={f[:-5]:uri('img/'+f) for f in sorted(os.listdir(os.path.join(R,'img'))) if f.endswith('.webp')}
imgs.update({'p/'+f[:-5]:uri('img/p/'+f) for f in sorted(os.listdir(os.path.join(R,'img','p'))) if f.endswith('.webp')})
h=re.sub(r'src="img/logo.webp(\?v=[^"]*)?"',lambda m:'src="'+imgs['logo']+'"',h)
src='<script>window.ASSET_SRC='+'{'+','.join(f'"{k}":"{v}"' for k,v in imgs.items())+'};</script>'
h=re.sub(r'<script src="(js/[^"?]+)(?:\?v=[^"]*)?"></script>',lambda m:'<script>'+rd(m.group(1))+'</script>',h)
h=h.replace('<script>// sprites.js',src+'\n<script>// sprites.js',1)
assert 'src="js/' not in h and 'css/style.css' not in h and 'window.ASSET_SRC' in h
out=os.path.join(R,'..','블록배드민턴.html');open(out,'w',encoding='utf-8').write(h);print(out,len(h))
