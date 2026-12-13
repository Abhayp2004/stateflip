"""StateFlip | 10 second motion ident. All distances in 1920x1080 stage coordinates."""
import math, sys, subprocess, io, tempfile
from pathlib import Path
from functools import lru_cache
import numpy as np
import skia as sk
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE=Path(__file__).resolve().parent
FONT=HERE.parent/'site/node_modules/next/dist/next-devtools/server/font'
W,H,FPS=1920,1080,60
PI=math.pi
BG=0x0a0a09
CREAM=0xedeae3
FIRE=0xff4d14
ORANGE=0xff693b
MUTED=0x9a968d
clamp=lambda x:max(0,min(1,x))
def smooth(t,a,b):
    p=clamp((t-a)/(b-a))
    return p*p*(3-2*p)
def quart(t,a,b):
    p=clamp((t-a)/(b-a))
    return 8*p**4 if p<.5 else 1-8*(1-p)**4
def out(t,a,b): return 1-(1-clamp((t-a)/(b-a)))**4
def mix(a,b,k): return a+(b-a)*k
def blend(a,b,k):
    return sum(round(mix((a>>i)&255,(b>>i)&255,k))<<i for i in [0,8,16])
def col(rgb,alpha=1): return (round(255*clamp(alpha))<<24)|rgb
def ink(color,alpha=1,stroke=0):
    p=sk.Paint(AntiAlias=True, Color=col(color,alpha))
    if stroke:
        p.setStyle(sk.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
        p.setStrokeCap(sk.Paint.kRound_Cap)
    return p
def gradient(a,b,colors,pos=None,alpha=1):
    p=ink(0,alpha)
    p.setShader(sk.GradientShader.MakeLinear([a,b],[col(i) for i in colors],pos))
    return p
def box(x,y,w,h,r,p):
    c.drawRoundRect(sk.Rect.MakeXYWH(x-w/2,y-h/2,w,h),r,r,p)
def glow(x,y,rx,ry,color,opacity):
    if opacity<.003:return
    c.save();c.translate(x,y);c.scale(rx,ry)
    p=ink(color)
    p.setShader(sk.GradientShader.MakeRadial((0,0),1,[col(color,opacity*i) for i in (1,.62,.17,0)],[0,.27,.65,1]))
    c.drawCircle(0,0,1,p);c.restore()

@lru_cache(None)
def face(weight):
    if weight=='it':
        return sk.Typeface.MakeFromFile('/System/Library/Fonts/Supplemental/Georgia Italic.ttf')
    f=TTFont(FONT/'geist-latin.woff2')
    instantiateVariableFont(f,{'wght':weight},inplace=True)
    f.flavor=None
    buf=io.BytesIO(); f.save(buf)
    return sk.Typeface.MakeFromData(sk.Data.MakeWithCopy(buf.getvalue()))
@lru_cache(None)
def font(size,weight):
    obj=sk.Font(face(weight),size)
    obj.setSubpixel(True);obj.setHinting(sk.FontHinting.kNone)
    obj.setLinearMetrics(True)
    obj.setEdging(sk.Font.Edging.kAntiAlias)
    return obj
def label(s,x,base,size,weight,track,color,alpha=1,measure=False):
    f=font(size,weight)
    widths=f.getWidths(f.textToGlyphs(s))
    span=sum(widths)+(len(s)-1)*track
    if measure:return span
    left=x-span/2
    brush=ink(color,alpha)
    for ch,width in zip(s,widths):
        c.drawString(ch,left,base,f,brush)
        left+=width+track

def plane(x,y,scale,tilt=0,yaw=0,roll=0,dist=1900):
    # Set a local perspective camera for the key beds and the hinged faces.
    ca,sa=math.cos(tilt),math.sin(tilt)
    cb,sb=math.cos(yaw),math.sin(yaw)
    c.translate(x,y);c.rotate(roll)
    c.concat(sk.Matrix.MakeAll(scale*cb,scale*sa*sb,0,0,scale*ca,0,sb*scale/dist,-sa*cb*scale/dist,1))
def path(points,brush):
    p=sk.Path();p.moveTo(*points[0])
    for v in points[1:]:p.lineTo(*v)
    p.close();c.drawPath(p,brush)

def base_layer():
    # Low contrast studio grain, the website's dot field and a gentle falloff.
    y,x=np.ogrid[-1:1:complex(H),-1:1:complex(W)]
    q=np.exp(-2.8*x*x-2.3*y*y)
    grain=np.random.default_rng(43).normal(0,1.7,(H,W))
    pixels=np.empty((H,W,4),np.uint8)
    for i,(v,l) in enumerate([(10,9),(10,8),(9,7)]):
        pixels[:,:,i]=np.clip(v+q*l+grain,0,255)
    pixels[:,:,3]=255
    return sk.Image.fromarray(pixels,colorType=sk.ColorType.kRGBA_8888_ColorType)
bg=base_layer()
def background(t):
    c.drawImage(bg,0,0)
    finish=smooth(t,6.3,7.65)
    energy=sum(math.exp(-((t-at)/w)**2)*k for at,w,k in [
        (.44,.22,.25),(.83,.2,.32),(1.24,.24,.57),(1.88,.27,1),(3.53,.25,.45),
        (4.98,.22,.54),(6.65,.34,.92),(7.26,.25,.45)])
    glow(1150,530,1260,750,FIRE,.021+.07*energy)
    c.save();c.translate(960,540)
    # Fine orange contours, moving in response to each mechanical action.
    for side in [1,-1]:
        c.save();c.scale(side,side)
        phase=t*.67+side*.42
        c.translate(0,finish*66-26*energy)
        glow(930,200+110*math.sin(phase),560,510,FIRE,.048+.044*energy)
        for j in range(36):
            u=j/35
            p=sk.Path()
            p.moveTo(-1160,610+u*260)
            p.cubicTo(-450,540+160*u, -40,970-230*u,429+85*math.sin(phase+u),436+160*u)
            p.cubicTo(760-140*u,84+104*math.sin(phase+u), 787+45*math.cos(phase)-60*u,60+470*u,1150,-200+u*540+65*math.sin(phase))
            c.drawPath(p,ink(FIRE,(.31+.20*energy-.10*finish)*(1-u)**1.25,1.33))
        c.restore()
    c.restore()
    c.drawPoints(sk.Canvas.kPoints_PointMode,points,ink(MUTED,.16-.06*finish,1.75))

points=[(x,y) for x in range(0,W,40) for y in range(20,H,40)]
def keycap(width,caption,hit,t,lit):
    # Extruded graphite caps with varying edge reflections.
    press=smooth(t,hit-.085,hit)-smooth(t,hit+.12,hit+.34)
    light=(out(t,hit-.065,hit+.03))*(1-smooth(t,1.45,1.68))
    h=244
    w=width
    y=26*press
    glow(0,40,w*.95,h*1.16,FIRE,(.15+.28*press)*light)
    glow(0,40,w*.95,h*.85,0,.8)
    box(0,32,w+22,h+16,43,ink(0x050504))
    box(0,31,w+22,h+16,43,ink(blend(0x383835,FIRE,light),1,2.5))
    box(0,22,w+9,h+20,37,gradient((-w/2,0),(w/2,0),[0x171715,0x343432,0x20201f,0x292927,0x11110f],[0,.1,.25,.86,1]))
    c.save();c.translate(0,y)
    hot=light*lit
    box(0,5,w+2,h+5,36,gradient((-w/2,0),(w/2,0),[blend(v,FIRE,hot) for v in [0x464541,0x272724,0x353532,0x252523]]))
    box(0,0,w,h,34,gradient((-w/3,-130),(w/3,122),[blend(a,b,hot) for a,b in zip([0x343432,0x20201e,0x151514],[0xff8257,ORANGE,FIRE])]))
    box(0,0,w-2,h-2,34,gradient((-20,-125),(15,122),[blend(v,ORANGE,hot) for v in [0x817e76,0x474640,0x30302d]]))
    box(0,1,w-6,h-6,32,gradient((-w/3,-130),(w/3,122),[blend(a,b,hot) for a,b in zip([0x343432,0x20201e,0x171715],[0xff865e,ORANGE,FIRE])]))
    label(caption,0,33,94,530,-4.5,blend(blend(CREAM,ORANGE,light),BG,hot))
    c.restore()

def keys(t):
    pull=1.0+1.30*(1-out(t,-.055,.94))+.038*math.sin(t*3)
    fold=quart(t,1.42,1.925)
    c.save()
    plane(960+(1-out(t,-.02,.90))*720,503+37*fold,pull*(1-.42*fold),
          -.26-.42*(1-out(t,0,.9))+.35*smooth(t,.87,1.52),.32*(1-out(t,0,1.26)), -14*(1-out(t,-.1,1.32)))
    for idx,(x,w,ch,trigger) in enumerate([(-432,310,'Ctrl',.42),(6,370,'Shift',.82),(432,282,'U',1.22)]):
        c.save()
        c.translate(x*(1-fold),fold*(idx-1)*15)
        if fold<.15 and idx<2:
            px=w*.5+48
            c.drawLine(px-15,12,px+15,12,ink(MUTED,.7*(1-fold*7),4))
            c.drawLine(px,-3,px,27,ink(MUTED,.7*(1-fold*7),4))
        c.scale(1,1-fold*.985)
        keycap(w,ch,trigger,t,1 if idx==2 else 0)
        c.restore()
    c.restore()

WORDS=['LOADING',' EMPTY ','SUCCESS']
CHANGES=[3.12,4.61]
def half(letter,upper,lit,shade=0,opacity=1):
    c.save()
    c.clipRect(sk.Rect.MakeXYWH(-98,-155 if upper else 1.5,196,153.5))
    colors=[0x2c2c29,0x21211e,0x1c1c19,0x151514]
    if lit: colors=[0xff754a,0xff5722,0xfe4d15,0xe44010]
    box(0,0,178,268,18,gradient((0,-134),(0,134),colors,[0,.499,.501,1]))
    box(0,0,176,266,17,ink(0xffdfcd if lit else CREAM,.21 if upper else .09,1.6))
    if letter.strip():
        label(letter,0,62,174,570,0,BG if lit else CREAM,opacity)
    if shade:
        box(0,0,180,270,18,ink(0,shade))
    c.restore()

def flap(i,t):
    # Top of the outgoing letter rotates down, showing the incoming lower face.
    prev=0
    state=0
    angle=0
    for j,at in enumerate(CHANGES):
        b=at+i*.055
        if t>=b:
            state=j+1
            angle=smooth(t,b,b+.36)*PI
            prev=j if angle<PI else state
    old,new=WORDS[prev][i], WORDS[state][i]
    lit=state==2
    box(0,4,185,280,21,ink(0x080807))
    box(0,5,185,280,21,ink(0x403e38,.68,1.2))
    opacity=smooth(t,1.84,2.08)*(1-smooth(t,6.12,6.39))
    half(new,True,lit,opacity=opacity)
    half(old,False,prev==2,.28*math.sin(angle),opacity)
    if prev!=state:
        top=angle<PI/2
        c.save()
        plane(0,0,1,(-angle if top else PI-angle),dist=780)
        half(old if top else new,top,(prev if top else state)==2,.52*math.sin(angle))
        c.restore()
    c.drawLine(-89,0,89,0,ink(0x060605,.89,3.4))
    for x in (-84,84):
        box(x,0,9,24,3,ink(0x070706))
        box(x,0,5,18,2,gradient((0,-9),(0,9),[0x32312d,0x73706a,0x181816,0x32312e],[0,.36,.55,1]))

def board(t):
    enter=out(t,1.725,2.37)
    leave=smooth(t,5.98,6.68)
    c.save()
    drift=(t-2)/4.5
    plane(960,540+68*(1-enter),(.96+.075*drift)*(1-.14*leave),
          .24*(1-enter)+.042*math.sin(t*1.8),.095-.19*drift,2.7*(1-enter)-1.5*drift)
    for i in [0,6,1,5,2,4,3]:
        d=abs(i-3)
        opening=out(t,1.73+d*.045,2.27+d*.055)
        close=quart(t,5.94+(3-d)*.07,6.58+(3-d)*.05)
        if opening<=0 or close>=1:continue
        x=(i-3)*198*enter*(1-close)
        y=-(i-3)*17*math.sin(close*PI)
        c.save()
        plane(x,y,1,-(1-opening)*1.566+close*1.565,roll=(i-3)*math.sin(close*PI)*-2)
        glow(0,0,168,260,FIRE,.1*smooth(t,4.68+i*.055,5.1+i*.055))
        flap(i,t)
        c.restore()
    c.restore()

def reveal(t):
    # Seven panels settle into the same two paths used by the site's SVG mark.
    appear=out(t,6.45,6.93)
    release=quart(t,6.91,7.51)
    settle=out(t,6.81,7.65)
    scale=215*(1-release)+154*release
    width=label('StateFlip',0,0,162,615,-8.2,CREAM,measure=True)
    gap=32
    x=960-(width+gap)*.5*release
    y=540-49*release
    glow(x,y,440,280,FIRE,appear*(.22*(1-settle)+.035))
    c.save()
    c.translate(x,y)
    c.scale(scale/28,scale/28)
    for sign in [1,-1]:
        c.save()
        c.scale(sign,sign)
        c.translate(-14*(1-appear),-2)
        c.scale(1+.45*(1-appear),max(.005,appear))
        path([(-14,-10),(14,-10),(7,0),(-14,0)],ink(FIRE,appear))
        c.restore()
    c.restore()
    if release:
        c.save()
        c.clipRect(sk.Rect.MakeXYWH(x+scale/2+12,270,1200,385))
        label('StateFlip',x+scale/2+gap+width/2-(1-release)*width,y+55,162,615,-8.2,CREAM,release)
        c.restore()
    a=out(t,7.32,7.86); b=out(t,7.49,8.03)
    line1='Every UI state.'; line2='One shortcut.'
    l=label(line1,0,0,51,450,-2.0,CREAM,measure=True)
    r=label(line2,0,0,57,'it',-1.9,ORANGE,measure=True)
    c.save()
    c.clipRect(sk.Rect.MakeXYWH(100,580,1720,101))
    label(line1,960-(r+16)/2,652+63*(1-a),51,450,-2.0,CREAM,a)
    label(line2,960+(l+16)/2,652+63*(1-b),57,'it',-1.9,ORANGE,b)
    c.restore()

def frame(t,scale=1):
    global c
    surf=sk.Surface(int(W*scale),int(H*scale))
    c=surf.getCanvas();c.scale(scale,scale)
    background(t)
    if t<1.88:keys(t)
    if 1.73<t<6.74:board(t)
    if t>6.45:reveal(t)
    return surf.makeImageSnapshot()

def proof():
    surf=sk.Surface(1440,1620)
    for i,t in enumerate([0,.5,1.35,1.78,1.98,2.68,3.43,4.21,5.,5.68,6.29,6.50,6.61,6.88,7.31,7.78,8.3,9.1]):
        surf.getCanvas().drawImage(frame(t,.25),(i%3)*480,(i//3)*270)
    surf.makeImageSnapshot().save('/private/tmp/flip-proof.png',sk.kPNG)

def render():
    import sound
    sound.make('/private/tmp/stateflip-audio.wav')
    cmd=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-s','1920x1080','-pix_fmt','bgra','-r',str(FPS),'-i','-',
         '-i','/private/tmp/stateflip-audio.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
         '-c:v','libx264','-preset','fast','-crf','15','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
         '-af','volume=-2.5dB','-c:a','aac','-b:a','224k','-movflags','+faststart',str(HERE/'StateFlip.mp4')]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
        for i in range(10*FPS):
            im=frame(i/FPS)
            enc.stdin.write(im.toarray(colorType=sk.ColorType.kBGRA_8888_ColorType).tobytes())
            if i%60==0:print(i,flush=True)
        enc.stdin.close()
        if enc.wait():raise RuntimeError("Encoding failed")
if __name__=='__main__':
    if 'proof' in sys.argv: proof()
    else: render()
