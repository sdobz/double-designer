#!/usr/bin/env python3
"""Dump design inputs from a FreeCAD .FCStd file as JSON. Stdlib only; FreeCAD not required.

usage: tools/actuator/extract-fcstd.py FILE.FCStd > designs/NAME.raw.json

Spreadsheets: cell formulas exactly as authored (they are not evaluated).
Gears: evaluated scalar properties, as last computed by FreeCAD.
"""
import json
import sys
import xml.etree.ElementTree as ET
import zipfile


def scalar(text):
    if text in ("true", "false"):
        return text == "true"
    try:
        return float(text)
    except ValueError:
        return text


def extract(path):
    with zipfile.ZipFile(path) as archive:
        root = ET.fromstring(archive.read("Document.xml"))
    sheets, gears = {}, {}
    for obj in root.find("ObjectData"):
        name = obj.get("name")
        props = {p.get("name"): p for p in obj.iter("Property")}
        cells = {
            c.get("address"): {k: c.get(k) for k in ("alias", "content") if c.get(k)}
            for c in obj.iter("Cell")
            if c.get("content")
        }
        if cells:
            label = props["Label"][0].get("value") if "Label" in props else name
            sheets[name] = {"label": label, "cells": cells}
        if "num_teeth" in props and "pressure_angle" in props:
            gears[name] = {
                key: scalar(p[0].get("value"))
                for key, p in sorted(props.items())
                if len(p) and p[0].tag in ("Float", "Integer", "Bool")
            }
    return {"spreadsheets": sheets, "gears": gears}


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    json.dump(extract(sys.argv[1]), sys.stdout, indent=2)
    print()
