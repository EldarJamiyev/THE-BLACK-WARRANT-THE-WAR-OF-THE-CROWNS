# DOCX source conversions

This directory contains Markdown renditions of the repository's original Word documents and machine-readable conversion audits.

- Original DOCX files remain in their existing locations and are never changed.
- Markdown output is generated at docs/source-documents/<document-name>.md.
- Each audit JSON records the source SHA-256, byte sizes, word-token counts, embedded-media count, and text-preservation result.
- The converter checks that every source OOXML text token is represented in Markdown. It includes body content, tables, headers, footers, footnotes, endnotes, comments, tracked-deletion text, and additional XML text.
- Embedded media is inventoried by original package path. Complex Word page layout is not claimed to be reproduced exactly.

Run locally:

    python scripts/convert_docx_to_markdown.py --input The_Black_Warrant_The_War_of_the_Crowns.docx --output docs/source-documents/The_Black_Warrant_The_War_of_the_Crowns.md --report docs/source-documents/The_Black_Warrant_The_War_of_the_Crowns.audit.json

GitHub Actions repeats the conversion whenever a DOCX source or the converter changes on main, and can also be started manually from the Actions tab.
