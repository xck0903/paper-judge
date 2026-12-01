"""Resolve a visual treatment from the evidence supplied by the author."""
import math

def finite(value):
    return isinstance(value,(int,float)) and not isinstance(value,bool) and math.isfinite(value)

def scene_mode(scene):
    explicit = scene.get("type")
    if explicit and explicit != "auto":
        return explicit
    signals = [(key,mode) for key,mode in (("pair","compare"),("series","curve"),("values","benchmark"),("frames","stack"),("video","video"),("regions","focus")) if scene.get(key)]
    if len(signals)>1:
        raise ValueError("Ambiguous evidence; set type for the scientific question or split the scene")
    if signals:
        return signals[0][1]
    if scene.get("image"):
        return "image"
    raise ValueError("Supply a local visual, ordered slices, or numeric data")

def validate_chart(scene,kind):
    if kind=="benchmark":
        if not scene.get("unit") or not scene.get("condition") or not scene.get("values"):
            raise ValueError("Comparison requires a common unit, condition and observations")
        for row in scene["values"]:
            if not row.get("label") or not finite(row.get("value")) or row.get("bound","") not in ("","<",">"):
                raise ValueError("Invalid comparison observation")
    else:
        if not scene.get("xLabel") or not scene.get("yLabel") or not scene.get("series"):
            raise ValueError("Curve requires labeled axes and data")
        for series in scene["series"]:
            if not series.get("label") or len(series.get("points",[]))<2 or not all(len(pt)==2 and all(finite(n) for n in pt) for pt in series["points"]):
                raise ValueError("Expected at least two finite (x,y) points per curve")
def validate_regions(scene):
    if not scene.get("regions"):
        raise ValueError("Focus requires labeled source-image regions")
    for region in scene["regions"]:
        x,y,w,h=region["box"]
        if not all(finite(n) for n in (x,y,w,h)) or x<0 or y<0 or w<=0 or h<=0 or x+w>1.000001 or y+h>1.000001 or not region.get("label"):
            raise ValueError("Invalid normalized image region")
