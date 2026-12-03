"""Scene selection and checks shared by the portable and hosted builds."""
import math
import re

THEMES = {"editorial", "keynote", "swiss", "atelier"}
TYPES = {"hero", "metric", "focus", "benchmark", "curve", "compare", "stack", "flow", "video", "image", "closing"}


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def text(value):
    return isinstance(value, str) and bool(value.strip())


def check_theme(deck):
    theme = deck.setdefault("theme", "keynote")
    if theme not in THEMES:
        raise ValueError(f"Unknown deck theme: {theme}")
    if "accent" in deck and not re.fullmatch(r"#[0-9a-fA-F]{6}", str(deck["accent"])):
        raise ValueError("accent must be a six-digit hex colour")


def scene_mode(scene):
    explicit = scene.get("type")
    if explicit and explicit != "auto":
        if explicit not in TYPES:
            raise ValueError(f"Unknown scene type: {explicit}")
        return explicit
    fields = {"pair": "compare", "series": "curve", "values": "benchmark",
              "frames": "stack", "video": "video", "regions": "focus", "nodes": "flow"}
    modes = [kind for field, kind in fields.items() if scene.get(field)]
    if len(modes) > 1:
        raise ValueError("Ambiguous evidence; choose the scene type or split the evidence")
    if modes:
        return modes[0]
    if scene.get("image"):
        return "image"
    raise ValueError("Select hero/closing, or supply media, flow nodes or numeric evidence")


def validate_chart(scene, kind):
    if kind in {"benchmark", "metric"}:
        if not text(scene.get("unit")) or not text(scene.get("condition")) or not scene.get("values"):
            raise ValueError("A comparison requires its unit, common condition and values")
        for row in scene["values"]:
            if not text(row.get("label")) or not finite(row.get("value")) or row.get("bound", "") not in {"", "<", ">", "≤", "≥"}:
                raise ValueError("Invalid comparison observation")
            if "error" in row and (not finite(row["error"]) or row["error"] < 0):
                raise ValueError("Error bars require nonnegative absolute errors in the shared unit")
        return
    if not text(scene.get("xLabel")) or not text(scene.get("yLabel")) or not scene.get("series"):
        raise ValueError("A curve requires labeled axes and data")
    for series in scene["series"]:
        points = series.get("points", [])
        if not text(series.get("label")) or len(points) < 2 or not all(isinstance(pt, list) and len(pt) == 2 and all(finite(n) for n in pt) for pt in points):
            raise ValueError("Each curve requires a label and at least two finite (x,y) pairs")
        if any(a[0] >= b[0] for a, b in zip(points, points[1:])):
            raise ValueError("Supply separate ascending sweeps for the shared x cursor")


def validate_regions(scene):
    if not scene.get("regions"):
        raise ValueError("Focus requires labeled source-image regions")
    for region in scene["regions"]:
        box = region.get("box", [])
        if len(box) != 4 or not all(finite(n) for n in box):
            raise ValueError("Expected four finite region coordinates")
        x, y, w, h = box
        if min(x, y) < 0 or min(w, h) <= 0 or max(x + w, y + h) > 1.000001 or not text(region.get("label")):
            raise ValueError("Invalid normalized image region")


def validate_flow(scene):
    nodes, edges, steps = (scene.get(key) for key in ("nodes", "edges", "steps"))
    if not isinstance(nodes, list) or not nodes or not isinstance(edges, list) or not isinstance(steps, list):
        raise ValueError("Flow requires nodes, edges and steps")
    ids = {node.get("id") for node in nodes}
    if len(ids) != len(nodes) or not all(text(node.get("id")) and text(node.get("label")) for node in nodes):
        raise ValueError("Flow nodes require distinct IDs and labels")
    if any(edge.get("from") not in ids or edge.get("to") not in ids for edge in edges):
        raise ValueError("An edge refers to an unknown node")
    if len(steps) != len(scene["notes"]):
        raise ValueError("Each flow step needs one speaker note")
    for step in steps:
        active = step.get("active")
        if not isinstance(active, list) or not active or any(key not in ids for key in active):
            raise ValueError("A step must activate one or more existing nodes")


def validate_annotations(scene):
    for cue in scene.get("annotations", []):
        start, end = cue.get("start"), cue.get("end")
        if not finite(start) or not finite(end) or start < 0 or end <= start or not text(cue.get("label")):
            raise ValueError("Video cues require a label and increasing nonnegative times in seconds")
