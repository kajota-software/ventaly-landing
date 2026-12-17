# Agrega el símbolo ₡ a Geist y guarda las copias con otro nombre (licencia OFL)
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
import os,sys
origen,destino=sys.argv[1],sys.argv[2]
os.makedirs(destino,exist_ok=True)
archivos=[f'{origen}/geist-sans/Geist-{p}.ttf' for p in ('Regular','Medium','SemiBold')]+[f'{origen}/geist-mono/GeistMono-Medium.ttf']
for f in archivos:
    t=TTFont(f);gs=t.getGlyphSet();cm=t.getBestCmap();c=cm[ord('C')]
    bp=BoundsPen(gs);gs[c].draw(bp);x0,y0,x1,y1=bp.bounds;adv=gs[c].width
    w={'Regular':52,'Medium':62,'SemiBold':74}.get(f.split('-')[-1][:-4],60)
    if 'Mono' in f: w=58
    pen=TTGlyphPen(gs);r=DecomposingRecordingPen(gs);gs[c].draw(r);r.replay(pen)
    h=y1-y0;a=y0-h*.13;b=y1+h*.13;sl=(b-a)*.2;mid=(x0+x1)/2
    for dx in (-w*1.05,w*1.05):
        l=mid+dx-sl/2-w/2
        pen.moveTo((round(l),round(a)));pen.lineTo((round(l+sl),round(b)));pen.lineTo((round(l+sl+w),round(b)));pen.lineTo((round(l+w),round(a)));pen.closePath()
    n='colonsign.ventaly';t.setGlyphOrder(t.getGlyphOrder()+[n]) if n not in t.getGlyphOrder() else None
    t['glyf'].glyphs[n]=pen.glyph();t['glyf'][n].recalcBounds(t['glyf']);t['hmtx'][n]=(adv,t['glyf'][n].xMin)
    for s in t['cmap'].tables:
        if s.isUnicode(): s.cmap[0x20A1]=n
    for rec in t['name'].names:
        if rec.nameID in(1,3,4,6,16): rec.string=rec.toUnicode().replace('GeistMono','VentalyMono').replace('Geist Mono','Ventaly Mono').replace('Geist','VentalySans')
    if 'post' in t: t['post'].formatType=3.0
    out=destino+'/'+os.path.basename(f).replace('GeistMono','VentalyMono').replace('Geist','VentalySans');t.save(out);print(out,0x20A1 in TTFont(out).getBestCmap())
