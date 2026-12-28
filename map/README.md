# Shahdadpur Plot Map

A mobile-friendly progressive web app for marking plots in Shahdadpur, Sindh.

## Use

1. Serve this folder on an HTTPS website, or run it locally for testing.
2. Open the app in a modern browser. On supported browsers, use **Install app** or the browser's install / Add to Home Screen menu.
3. Choose **Mark pin** and tap a location, or **Draw boundary** and tap at least three corners, then choose **Finish**.
4. Enter a plot name, locality, status and optional notes. Save the plot.
5. Use **View**, **Edit** and **Delete** on saved plots. Export a JSON backup and import it on another device if needed.

## Run locally

From this folder, with Python installed:

    python -m http.server 8000

Open http://localhost:8000 in your browser. Installation and location access generally require HTTPS or localhost. For a phone on a network, deploy to HTTPS to use these features.

## Data and map

Plot data is stored in the current browser on the current device. There is no account, server database or automatic cross-device sync. Export backups before clearing browser data. Import merges plots by ID and skips existing IDs.

The basemap uses OpenStreetMap tiles and needs an internet connection. The app shell is cached after the first successful visit, and saved plot details remain available offline. The map may be blank offline. The map and calculated areas are approximate and do not establish legal property boundaries.

Map data © OpenStreetMap contributors. See https://www.openstreetmap.org/copyright.
