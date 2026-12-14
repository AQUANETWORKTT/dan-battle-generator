# Team leaderboard downloads

Automatic agency-wide preparation is disabled. Uploads and template changes do not render posters. Owner downloads at `/data/team-diamonds-yesterday` generate selected posters on click; owners can still collect their selection into a ZIP.

Each signed-in manager has `/manager/team-leaderboard`. `/api/manager-portal/team-leaderboards?view=manager` requires a manager session even when the browser also has an owner cookie. It returns the latest saved preset for the manager's assigned source and any junior sources in their current assignment tree and group. Unrelated teams and collective group posters are not returned. Removing a junior assignment removes its download permission on the next server check.

The manager page immediately displays the returned team cards with their recruitment leaderboard themes, using the shared `managerLeaderboardTheme` mapping. Cards start greyed out and load one poster at a time. Waiting cards have empty yellow tracks. The active card has a sweeping indeterminate yellow bar while rendering, then real byte progress if the response has Content-Length. Reduced-motion preferences disable the sweeping animation. Each card becomes a direct downloadable PNG only after the image decodes. Failed teams have individual retry controls and do not block other teams. Normal managers also see their single poster preview.

Manager pages have no Download all, ZIP or Share controls. Clicking a ready card uses the already loaded file without a new render or network request. Browser download destinations are controlled by iOS/Android/browser settings; automatic placement into a phone gallery is not guaranteed.

A browser-memory cache shares completed and in-flight files across portal tab navigation, keyed by authenticated account, source, template revision, reporting date and upload/assignment cache revision. Metadata is rechecked on entry. Upload invalidation changes the revision even for a replacement of the same reporting date. The new source is rendered when required; unchanged images reuse their cached bytes.

POST validates the requested preset against current server permissions before reading its inputs or rendering it. The poster uses yesterday's uploaded data, current manager assignments and manual transfers. Missing reporting-day data is reported rather than downloading an old file. PNG responses have a file attachment name and byte length.

Executive poster access does not extend unmanaged access: unmanaged reads/writes stay private to each manager. The master shared unmanaged list requires an explicit, signed owner request.

Checks: `scripts/test-team-leaderboard-downloads.cjs`, `scripts/test-leaderboard-image-progress.cjs`, `scripts/test-manager-leaderboard-file-cache.cjs`, `scripts/test-unmanaged-manager-scope.cjs`, and `npm run build`. Physical iPhone/Android testing remains outstanding.
