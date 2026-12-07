"""Merge the upstream asset index back into the one get-app rewrote."""
import json

base = json.load(open("assets/assets.json"))
new = json.load(open("sites/assets/assets.json"))
base.update(new)
json.dump(base, open("sites/assets/assets.json", "w"), indent=1)
print("asset index:", len(base), "bundles")
