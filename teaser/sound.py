"""Original stereo cue. Mechanical transients, tonal air, and a short closing chord."""
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR=48000
TAU=2*np.pi

def make(path):
    mix=np.zeros((SR*10,2))
    rng=np.random.default_rng(43)
    def time(d): return np.arange(round(SR*d))/SR
    def put(at,y,vol,pan=0):
        i=round(at*SR)
        n=min(len(y),len(mix)-i)
        mix[i:i+n] += (vol*y[:n,None])*np.sqrt([1-pan,1+pan])
    def noise(t,lo,hi):
        buf=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'),rng.standard_normal(len(t)))
        return buf/np.std(buf)
    def hit(at,vol,pitch,pan):
        t=time(.165)
        for d,v,p in [(0,1,1),(.017,.34,1.75),(.071,.15,1.35)]:
            q=pitch*p
            tok=sum(np.sin(TAU*freq*t*q)*a*np.exp(-t*rate) for freq,a,rate in [(235,.9,76),(497,.45,102),(1320,.34,133),(2960,.18,177)])
            grit=noise(t,1300,7800)*np.exp(-t*400)*.46
            put(at+d,(tok+grit)*(1-np.exp(-t*4500)),vol*v,pan)
    def bass(at,f,vol):
        t=time(1.65)
        w=TAU*(f*t+1.8*(1-np.exp(-t*32)))
        put(at,(np.sin(w)+.26*np.sin(2*w)+.09*np.sin(3*w))*(1-np.exp(-t*115))*np.exp(-t*4.8),vol)
    def pluck(at,f,vol,pan,decay=3):
        t=time(3.1)
        tone=(np.sin(TAU*f*t)+.3*np.sin(TAU*f*2.003*t)*np.exp(-5*t)+.11*np.sin(TAU*f*4.02*t)*np.exp(-14*t))
        sig=tone*(1-np.exp(-t*155))*np.exp(-t*decay)
        for d,v,side in [(0,1,pan),(.154,.14,-.55),(.295,.07,.55),(.435,.04,-pan)]:
            put(at+d,sig,vol*v,side)
    def sweep(at,d,vol,pan):
        t=time(d); u=t/d
        env=np.sin(np.pi*u)**3
        sig=(.72*noise(t,130,720)+.28*noise(t,900,4400))*env
        put(at,sig,vol,pan);put(at+.011,sig,vol*.58,-pan)
    # Suspended D with a subtle stereo beating fifth.
    t=time(10)
    for i,(f,amp) in enumerate([(73.416,.039),(110,.026),(146.83,.024),(220,.019),(329.63,.013)]):
        for sign in [-1,1]:
            y=np.sin(TAU*t*(f+.12*sign)+i*.82)
            env=np.minimum(1,t*2)*(.5+.22*np.sin(t*1.87+i)+.25*np.cos(t*.85))
            put(0,y*env,amp,sign*.8)
    sweep(0,.51,.038,-.32)
    for k,at in enumerate([.42,.82,1.22]):
        hit(at,.30,1+.11*k,-.36+.36*k)
        pluck(at,[293.66,329.63,440][k],.044,k*.23-.25,4)
    bass(1.22,55,.31)
    for at,d,v,pan in [(1.43,.6,.073,.4),(3.03,.58,.033,-.3),(4.54,.6,.039,.35),(5.91,.82,.075,-.5),(6.94,.55,.044,.52)]:
        sweep(at,d,v,pan)
    bass(1.9,73.42,.25)
    for i in range(7):
        hit(1.86+abs(i-3)*.089+rng.random()*.021,.08,1.5+rng.random(),(i-3)*.22)
        for at in [3.12,4.61]:
            hit(at+.055*i+.17,.075,1.9+rng.random(),(i-3)*.23)
            hit(at+.055*i+.354,.115,1.3+rng.random(),(i-3)*.24)
        hit(6.16+.065*i,.092,1.75-.11*i,(3-i)*.22)
    bass(3.35,61.74,.18)
    bass(4.91,55,.26)
    pluck(5.24,440,.069,.17)
    pluck(5.38,659.25,.046,-.2)
    bass(6.68,73.42,.39)
    hit(6.70,.18,.91,.04)
    for at,freq,level,pan in [(6.72,146.83,.085,0),(6.81,220,.068,-.28),(7.22,293.66,.097,.23),(7.37,440,.063,-.17),(7.57,659.25,.049,.21)]:
        pluck(at,freq,level,pan,1.65)
    mix*=np.clip((10-t)*1.1,0,1)[:,None]*np.clip(t*150,0,1)[:,None]
    mix=np.tanh(mix*1.95)
    wavfile.write(path,SR,(mix/np.max(abs(mix))*27400).astype(np.int16))
if __name__=='__main__': make('/private/tmp/stateflip-audio.wav')
