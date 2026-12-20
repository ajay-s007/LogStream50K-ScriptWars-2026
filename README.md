LogStream 50K

High-Performance Virtualized Log Inspector

Built for SCRIPT WARS 2026 – Task 04

🔗 Live Demo: https://logstream50k-scriptwars-2026.netlify.app
📦 GitHub Repository: https://github.com/ajay-s007/LogStream50K-ScriptWars-2026

## Overview

LogStream 50K is a browser-based log inspector built using pure HTML, CSS, and Vanilla JavaScript.

It handles 50,000 initial log records and continuously streams 25 new records per second while maintaining a strict maximum of 60 rendered ".log-row" DOM elements.

## Features

- Loads 50,000 initial log records.
- Streams 25 new log records per second.
- Virtual scrolling with a fixed pool of 60 DOM rows.
- Strict maximum DOM limit of 60 ".log-row" elements.
- INFO, WARN, ERROR, and DEBUG level filters.
- Keyword search with highlighted matches.
- Next Match and Previous Match navigation.
- Pause and Resume live streaming.
- Sticky auto-scroll when pinned to the bottom.
- Jump to Latest button when browsing history.
- Live statistics:
  - Total Logs
  - Filtered Count
  - Active DOM Nodes
  - Ingest Rate
- Safe DOM rendering using "textContent".
- Responsive terminal interface.

## Technical Implementation

Virtual Scrolling

The application calculates the visible log range using:

"getVisibleRange(scrollTop, viewportHeight, rowHeight, totalCount, overscan)"

Only the required visible records are rendered. A fixed pool of 60 ".log-row" elements is reused instead of creating new DOM elements during scrolling.

The visible range is positioned using a spacer and calculated vertical offset.

## Live Streaming

The application generates 25 new log records per second. Rendering updates are batched using "requestAnimationFrame" to reduce unnecessary DOM operations.

## Filtering and Search

Level filters and keyword search operate on the log dataset. Search matches are highlighted, and Next/Previous navigation moves the virtual viewport to the selected matching record.

## README Questions

Q1. How does the application update ".log-row" elements on scroll, and how is the 60-node limit guaranteed?

The application uses a fixed pool of 60 ".log-row" elements. On scrolling, it calculates the visible range and updates the existing row elements instead of appending new elements.

Each row is recycled by updating its content and position. The pool size never changes, so scrolling, filtering, and zooming cannot increase the number of ".log-row" elements beyond 60.

Q2. How does the application distinguish user scrolling from auto-scroll? How does Next Match calculate the target position after filtering?

The application tracks "lastScrollTop" and uses a "programmaticScroll" flag around its own "scrollTop" assignments.

User scrolling is distinguished from programmatic scrolling. When the user scrolls upward, "pinnedToBottom" becomes false and the Jump to Latest button appears. When the user returns to the bottom, automatic scrolling is re-enabled.

New incoming logs trigger auto-scroll only when the viewport is pinned to the bottom.

Filtering rebuilds "filteredIndices", which stores the original log-array index for every record in the filtered view. Search matches are stored as positions within that filtered view.

Next/Previous Match calculates the target scroll position using:

const targetTop = Math.max(
  0,
  filteredPosition * ROW_HEIGHT -
  Math.floor(viewport.clientHeight / 2)
);

This uses the filtered position rather than the original unfiltered log index, ensuring that navigation reaches the correct matching record after applying a level filter.

## Evidence

Add actual screenshots or a short screen recording showing:

- Dashboard with 50,000+ total logs.
- Active DOM Nodes staying at or below 60.
- INFO, WARN, ERROR, and DEBUG filtering.
- Keyword search and highlighted matches.
- Next Match and Previous Match navigation.
- Pause and Resume functionality.
- Jump to Latest functionality.
- Live streaming at 25 records per second.

## Example screenshot:

"![LogStream 50K dashboard](screenshots/logstream-dashboard.png)"

Data Generator Note

The challenge brief refers to a provided "generator.js" starter file. The project materials used for this implementation did not include the organizer-provided starter file.

Therefore, this repository includes a locally implemented "generator.js" that generates 50,000 initial demo logs and 25 additional demo logs per second.

If the organizers provide the original starter generator, it can be integrated while keeping the virtualization renderer unchanged.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Virtual Scrolling
- requestAnimationFrame
- DOM Recycling
- Broadcast-free local log generation
- Safe DOM APIs

---

Built for SCRIPT WARS 2026 – Task 04: LogStream 50K
