"""Check local documentation links and Preprod transaction references offline."""
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

root = Path(__file__).resolve().parents[1]
readme = root / "README.md"
source = readme.read_text(encoding="utf-8")
errors = []
links = re.findall(r"\]\(([^)]+)\)", source)
for link in links:
    parts = urlsplit(link)
    if not parts.scheme and parts.path:
        path = (root / unquote(parts.path)).resolve()
        if root not in path.parents or not path.exists():
            errors.append(f"Missing local target {link}")
    if parts.hostname == "preprod.cardanoscan.io":
        if not re.fullmatch(r"/transaction/[0-9a-f]{64}", parts.path):
            errors.append(f"Malformed transaction link {link}")
if not links:
    errors.append("No README links found")
if errors:
    raise SystemExit("\n".join(errors))
print(f"Checked {len(links)} README references offline")
