"""Check inline Markdown links and Preprod transaction references offline."""
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit


def check_document(root, document):
    errors = []
    count = 0
    for number, line in enumerate(document.read_text(encoding="utf-8").splitlines(), 1):
        for link in re.findall(r"\]\(([^)]+)\)", line):
            count += 1
            location = f"{document.relative_to(root)}:{number}"
            parts = urlsplit(link)
            if not parts.scheme and not parts.netloc and parts.path:
                target = (document.parent / unquote(parts.path)).resolve()
                if not target.is_relative_to(root) or not target.exists():
                    errors.append(f"{location}: missing local target {link}")
            if parts.hostname == "preprod.cardanoscan.io":
                if not re.fullmatch(r"/transaction/[0-9a-f]{64}", parts.path):
                    errors.append(f"{location}: malformed transaction link {link}")
    if document == root / "README.md" and not count:
        errors.append("No README links found")
    return count, errors


def main():
    root = Path(__file__).resolve().parents[1]
    documents = [root / "README.md", root / "frontend/README.md",
                 root / "devnet/README.md", *sorted((root / "spec").glob("*.md"))]
    errors = []
    total = 0
    for document in documents:
        count, failures = check_document(root, document)
        errors.extend(failures)
        total += count
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {total} references in {len(documents)} documents offline")


if __name__ == "__main__":
    main()
