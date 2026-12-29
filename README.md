# UNKNOWN — Anonymous Journey Platform

A responsive web prototype for an anonymous, real-world companionship and conversation booking concept.

**Product idea:** People discover one another through an illustrated avatar and a one-line life description—not public photographs or real names. They can request a time-limited journey, and after a mutually confirmed completed journey, each person may publish their own journal entry.

## Prototype sections

- **Discover:** Sample anonymous profiles with one-line descriptions and interest filters.
- **Book a Journey:** A demo request dialog with duration and activity choices.
- **Journey Journal:** Public-style sample entries and a local-only journal publishing interaction.
- **Priority:** Illustrative levels based on completed journeys, with reliability and safety as requirements.
- **Safety:** Adults-only direction, private verification, public meeting places, reporting and blocking.

## Important: prototype only

This repository currently contains a front-end demonstration. Sample profiles are fictional. Booking requests are not transmitted, no people are matched, and no payment is collected. Journal entries created in the demo are saved only in the visitor's browser.

Do not use this prototype to arrange real-world meetings.

## Before a real launch

A production service needs a secure backend and database, private age/identity verification, consent and booking state management, abuse reporting and moderation, emergency support, secure messaging, privacy controls, and auditable completion confirmation. Never expose real names, phone numbers, exact live locations, identity documents or private conversation content on public profiles or journal entries.

Priority must not be purchasable or based on popularity. Only mutually confirmed, eligible completed journeys should count, with safeguards against fake bookings, coercion and retaliation.

## Files

- `index.html` — app structure and page content
- `style.css` — responsive visual design
- `app.js` — sample profile rendering, demo booking interaction and local journal publishing

## Deployment

The project can be previewed as a static site. GitHub Pages deployment should be enabled only after reviewing the branch and confirming the desired production domain and repository settings.