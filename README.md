<p align="center"><img src="icons/128.png" width="80" height="80" alt=""></p>
<h1 align="center">Stillframe for YouTube</h1>
<p align="center">Hide Shorts, quiet your feed, and take timed breaks from YouTube.</p>

Stillframe is a Chrome extension that hides Shorts by default and redirects direct Shorts links to Subscriptions. Its toolbar popup also gives you feed filters, player settings, and a weekly watch-time view.

## Screenshots

<p align="center">
  <img src="docs/images/focus.png" width="310" alt="Focus tab with a 25-minute break timer and quick controls">
  <img src="docs/images/filters.png" width="310" alt="Filters tab with feed toggles and a hidden channel">
</p>
<p align="center">
  <img src="docs/images/studio.png" width="310" alt="Studio tab with theme, seek bar, layout, and playback settings">
  <img src="docs/images/activity.png" width="310" alt="Activity tab with a seven-day watch-time chart">
</p>

Screenshots show the extension popup with sample settings and watch history.

## Install on desktop Chrome

1. Download this repository using **Code → Download ZIP** and extract it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.
4. Refresh any open YouTube tabs. Pin **Stillframe for YouTube** from Chrome’s Extensions menu.

Stillframe requires Chrome 111 or later. There are no dependencies to install and no build step. After editing the source, click **Reload** on the extension card and refresh YouTube.

## What you can control

| Tab | Controls |
| --- | --- |
| **Focus** | Start a 15-, 25-, 50-, or 90-minute break across your YouTube tabs. End it early from the popup or break screen. Toggle Shorts hiding and ad filtering. |
| **Filters** | Hide comments, the home feed, recommendations, and end screens. Hide channels by exact display name or `@handle` where YouTube exposes channel information. |
| **Studio** | Choose a theme, change the seek bar color and handle, and enable compact cards in supported desktop feeds. Use picture-in-picture and volume amplification up to 300% on supported players. |
| **Activity** | See today’s watch time and daily totals for the past seven days. Pause tracking or clear your totals. Overlapping playback counts once. |

For a quieter study session, leave Shorts hidden and turn on **Hide recommendations** and **Hide comments**. Search and subscriptions remain available.

## Site coverage and privacy

- Stillframe runs on the main and mobile YouTube websites in desktop Chrome. Its coverage excludes native mobile apps, YouTube Music, and players embedded on other sites.
- Ad filtering covers known ad requests and supported sponsored placements. In-stream or server-inserted ads may still play. If playback fails, turn off **Filter ads** and reload the video page.
- Feed filters depend on YouTube’s layout and available channel information. Picture-in-picture and volume amplification depend on player and media support.
- Watch time covers playback on visible pages or in picture-in-picture. It excludes paused, buffering, and detected ad playback. Totals follow your local calendar days. Closing a tab abruptly can lose the last few seconds.
- Settings, watch-time totals, and overlap detection data stay in local browser storage. Stillframe sends no analytics and stores no video titles, watch URLs, or account details.
