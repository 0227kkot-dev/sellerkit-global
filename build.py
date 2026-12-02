#!/usr/bin/env python3
"""Concatenate parts/ into the single-file index.html (no build tools needed)."""
import os, re, pathlib

HERE = pathlib.Path(__file__).parent
P = HERE / "parts"

def read(name):
    return (P / name).read_text(encoding="utf-8")

fonts = read("fonts.css")
css = read("01_style.css")
body = read("02_body.html")
scripts = [read("03_i18n.js"), read("04_app_core.js"), read("05_tools_a.js"),
           read("06_tools_b.js"), read("07_init.js")]

FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
           "%3Crect width='32' height='32' rx='9' fill='%231E4B3A'/%3E"
           "%3Crect x='7' y='7' width='7.4' height='7.4' rx='1.4' fill='%23fff'/%3E"
           "%3Crect x='17.6' y='7' width='7.4' height='7.4' rx='1.4' fill='%23fff' opacity='.45'/%3E"
           "%3Crect x='7' y='17.6' width='7.4' height='7.4' rx='1.4' fill='%23fff' opacity='.45'/%3E"
           "%3Crect x='17.6' y='17.6' width='7.4' height='7.4' rx='1.4' fill='%23fff'/%3E%3C/svg%3E")

head = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SellerKit Global | Five tools for marketplace sellers</title>
<meta name="description" content="Print packs, eBay/Etsy to Shopify CSV conversion, shop QR thank-you cards, size and care cards and batch photo sorting. Five tools that run entirely in your browser, in English or Korean.">
<meta name="theme-color" content="#FAF7F1">
<link rel="icon" href="{FAVICON}">
<style>
{fonts}
{css}
</style>
</head>
<body>
"""

tail = "\n".join(f"<script>\n{s}\n</script>" for s in scripts) + "\n</body>\n</html>\n"
out = head + body + tail
(HERE / "index.html").write_text(out, encoding="utf-8")
print("built", HERE / "index.html", len(out), "chars")
