# Hospital review before Hostinger publication

Review both languages in [the notice copy](../src/components/legal/notices.ts) on the three public routes. The English and Hindi versions use the same public contact settings as the website. The footer links and routes work without sign-in.

| Page | Route |
| --- | --- |
| Privacy Policy | /privacy-policy |
| Terms and Conditions | /terms-and-conditions |
| Data Deletion | /data-deletion |

1. Confirm the displayed phone, email and address with the hospital. Confirm who receives and handles requests for access, corrections, withdrawal of consent and deletion.
2. Check the descriptions against the production services, including staff follow-up, WhatsApp usage, Supabase, hosting logs, backups and any additional tracking on the host. Confirm record-specific retention and deletion procedures before adding time periods or promises.
3. Have the hospital review the wording and Hindi translation. Confirm any effective date and keep the approval record. Check for separate CMS content on the older /privacy and /terms routes before release.
4. After approval, remove the draft label in NoticeBody, review indexing for all three page metadata files and include the approved URLs in the sitemap. Confirm SITE_URL matches the actual HTTPS origin.
5. Use the existing Hostinger release process. Test each deployed URL in a signed-out browser on mobile and desktop, including the language switch, contact links and footer. Use the permanent HTTPS privacy and deletion links in Meta after confirming they load publicly.

The deletion page provides instructions for contacting the hospital. It does not implement an automatic data deletion API.
