# Approved public notices

Fatma Hospital approved the English and Hindi versions of all three documents on 29 December 2026. All three took effect on 29 December 2026.

| Document | Public route |
| --- | --- |
| Privacy Policy | /privacy-policy |
| Terms and Conditions | /terms-and-conditions |
| Data Deletion Instructions | /data-deletion |

The [approved copy](../src/components/legal/notices.ts) supplies the main website and static pages. All three routes allow signed-out access and appear in the footer and sitemap. The older /privacy and /terms routes retain their separate CMS content when available. Development previews continue to block indexing.

The deletion instructions explain how to contact the hospital. There is no automatic deletion API.

## Standalone Netlify package

The deployment folder is `netlify-public-notices/`. The archive `fatma-public-notices-netlify.zip` contains the landing page at its root, three policy directories, local CSS, JavaScript and the hospital logo. No server or environment variables are required.

To refresh the HTML and logo from the repository root, use Node 24 and run `node scripts/export-notices.mjs`. Keep the existing stylesheet and language script in assets. The exporter uses a snapshot of the public contact details. Compare them with the website before regenerating. Rebuild the ZIP from the folder contents with the following command.

```powershell
tar.exe -a -cf fatma-public-notices-netlify.zip -C netlify-public-notices index.html privacy-policy terms-and-conditions data-deletion assets
```

Publication is manual. After publication, check each permanent HTTPS route, footer link and language switch in a signed-out browser.
