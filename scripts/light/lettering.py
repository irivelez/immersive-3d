"""Optional maintenance of the display subset using the prepared FontTools.

The OFL original stays alongside the small WOFF. Use for titles and numbers,
never for body copy, Greek witnesses or the free-text question.
"""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

path=Path(__file__).resolve().parents[2]/'apps/web/src/fonts'
font=TTFont(path/'Display.woff',recalcTimestamp=False)
options=subset.Options()
options.hinting=False
job=subset.Subsetter(options=options)
letters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
signs=".,!?“”’‘'\" :;·+×=–—-°…áéíóúñÁÉÍÓÚÑ"
job.populate(text=letters+signs)
job.subset(font)
for nameID,value in [(1,'Meridian Hall Display'),(3,'Meridian Hall Display Regular'),
                     (4,'Meridian Hall Display'),(6,'MeridianHallDisplay-Regular')]:
    font['name'].setName(value,nameID,3,1,1033)
assert set(map(ord,letters+'í°.,?“”’…'))<=set(font.getBestCmap())
font.save(path/'Display-hall.woff')
