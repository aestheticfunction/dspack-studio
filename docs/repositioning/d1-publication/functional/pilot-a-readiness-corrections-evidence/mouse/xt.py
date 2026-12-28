"""Real pointer events through the X server's XTEST extension: xt.py click X Y"""
import ctypes, sys, time
X, T = ctypes.CDLL("libX11.so.6"), ctypes.CDLL("libXtst.so.6")
X.XOpenDisplay.restype = ctypes.c_void_p
d = ctypes.c_void_p(X.XOpenDisplay(None)); assert d
x, y = int(float(sys.argv[2])), int(float(sys.argv[3]))
T.XTestFakeMotionEvent(d, -1, x, y, 0); X.XFlush(d); time.sleep(.12)
for down in (1, 0): T.XTestFakeButtonEvent(d, 1, down, 0); X.XFlush(d); time.sleep(.06)
X.XSync(d, 0)
