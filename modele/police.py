"""Fige la police variable Anybody (gras 900, largeur 114) en TTF lisible par Blender,
contours fusionnés (sinon les jambages ressortent en 3D). Demande : pip install fonttools brotli skia-pathops"""
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import OverlapMode, instantiateVariableFont
f = TTFont(sys.argv[1]); print({a.axisTag: (a.minValue, a.maxValue) for a in f['fvar'].axes})
f = instantiateVariableFont(f, {'wght': 900, 'wdth': 114}, overlap=OverlapMode.REMOVE); f.flavor = None
assert all(ord(c) in f.getBestCmap() for c in 'Ouıeboum'); f.save(sys.argv[2])
