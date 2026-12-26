"""Base cartográfica em metros da mesma grelha usada pelo relevo."""
import json
from PIL import Image, ImageDraw


def map_layer(root, buildings):
    image = Image.new("RGB", (2300, 2300), "#20252b")
    draw = ImageDraw.Draw(image)

    def coordinates(ring):
        return [(round(x+1250), round(z+850)) for x,z in ring]

    for rings in json.loads((root / "terrain/gardens.json").read_bytes()):
        draw.polygon(coordinates(rings[0]), "#35493f")
        for hole in rings[1:]:
            draw.polygon(coordinates(hole), "#20252b")
    for shape in buildings:
        draw.polygon(coordinates(shape.exterior.coords), "#393e43")
        for hole in shape.interiors:
            draw.polygon(coordinates(hole.coords), "#20252b")
    image.save(root / "blocks.png", optimize=True)
