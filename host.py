from pathlib import Path
import hashlib,re,sys,json,base64
out=Path(sys.argv[1])
for mode in ['game','slides']:
    s=Path('dist/'+mode+'.html').read_text()
    def split(m):
        data=base64.b64decode(m[0])
        key=hashlib.sha256(data).hexdigest()[:24]
        (out/(key+'.bin')).write_bytes(data)
        return '@payload-'+key+'@'
    page=re.sub('[A-Za-z0-9+/]{4096,}={0,2}',split,s)
    (out/(mode+'.txt')).write_text(page)
    html='''<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chạng Vạng</title>
<style>body{margin:0;background:#080d18;color:white;display:grid;place-content:center;height:100dvh;font:600 18px system-ui;text-align:center}strong{color:#ffd54a;letter-spacing:.12em;font-size:28px}progress{accent-color:#ffbe41;width:min(70vw,380px);height:9px}</style>
<strong>CHẠNG VẠNG</strong><p id="statusLine">Đang tải…</p><progress id="meter"></progress>
<script>
(async()=>{
const note=document.getElementById('statusLine'),meter=document.getElementById('meter');
try{
if(Date.now()>=Date.parse('2027-01-21T09:00:00+07:00')){meter.remove();note.textContent='Đã hết thời gian trải nghiệm trực tuyến.';return}
async function load(path){const r=await fetch('./'+path);if(!r.ok)throw Error(path);return r}
const page=await (await load('MODE.txt')).text(), keys=[...new Set(page.match(/@payload-[a-f0-9]+@/g))], data=new Map();
meter.max=keys.length;meter.value=0;
async function loadPart(){
while(keys.length){
const key=keys.shift(),blob=await (await load(key.slice(9,-1)+'.bin')).blob()
const reader=new FileReader()
const uri=await new Promise((ok,fail)=>{reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(blob)})
data.set(key,uri.slice(uri.indexOf(',')+1));meter.value=data.size;note.textContent='Đang tải LABEL · '+Math.round(100*meter.value/meter.max)+'%'
}}
await Promise.all(Array.from({length:5},loadPart))
const markup=page.replace(/@payload-[a-f0-9]+@/g,key=>data.get(key))
data.clear();document.open();document.write(markup);document.close()
}catch(e){meter.remove();note.textContent='Không tải được dữ liệu. Hãy tải lại trang.';console.error(e)}
})()
</script></html>'''.replace('MODE',mode).replace('LABEL','đường đua' if mode=='game' else 'trình chiếu')
    (out/('index.html' if mode=='game' else 'slides.html')).write_text(html)
