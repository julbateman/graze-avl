<!--
  Facts here match the code and the live site as of November 2026.
  The best way to make this sound like you is the "Why I built it" note below:
  one or two real sentences that only you could write.
-->

# Graze AVL

A live map of where Asheville's food trucks are right now. A hobby project, designed and built on nights and weekends.

[Live site](https://www.graze-avl.com) · [Code](https://github.com/julbateman/graze-avl)

<p>
  <img src="case-study/map.jpg" alt="The Graze map on a phone, with muted pins for scheduled trucks" width="260">
  <img src="case-study/truck-drawer.jpg" alt="A truck's details drawer" width="260">
</p>

## Why I built it

<!-- Add your own reason here: a truck you kept missing, someone you know who runs one, a wasted trip. Keep it short and true. -->

To find a food truck in Asheville, you check Instagram stories or a brewery's Facebook page, or you ask someone. Each of those covers part of the picture, and you can't tell which parts are out of date. After a trip or two to a parking lot with no truck in it, most people stop checking.

So what I cared about most was that the map is right, even if that means it sometimes shows less.

## Who it's for

Mostly customers, on their phones, trying to work out what's open near them right now. Then truck owners, who need to update their location in the middle of a shift without it turning into another chore. Breweries and other venues come later. For now, the app keeps a record of every location a truck tags, so venue pages will have something to start from.

## Constraints

I built this alone, in my spare time, on the free tiers of Vercel and Supabase. That ruled some things out. Vercel's free plan only runs scheduled jobs once a day, for example, and I needed one every ten minutes to close out finished sessions, so that job runs from GitHub Actions instead.

I also left out ordering, menus and reviews on purpose. I wanted to get the map right first.

## Decisions

### Scheduled and live are different things

A lot of trucks follow a weekly routine, so owners can save their regular slots. My first version showed a truck as open as soon as its slot started. That brought back the exact problem I was trying to fix: if the truck had a flat tire, the map still said it was there.

Now a scheduled truck gets a muted pin that says when it opens, like "Opens 4:00 PM". It only turns into a live pin when the owner taps **Go Live**, and the "Live now" filter shows only those.

Finished sessions get removed in two places. The scheduled job closes them in the database, and the map also hides anything past its end time, so a missed job doesn't leave an old pin up. The count at the top ("2 trucks live now") comes from the same sessions as the pins, so the two always match.

<img src="case-study/live-now.jpg" alt="Live now filter showing 'Nothing live right now' while three trucks are scheduled" width="260">

*In the morning, three trucks are scheduled for later and none have gone live yet, so "Live now" is empty.*

### Going live has to be quick

All of that depends on owners actually tapping Go Live, and nobody wants to fill in a form during a lunch rush. I aimed for two taps.

Owners with a schedule see today's slot on their dashboard and tap Go Live. Owners who just turn up somewhere tap Go Live Now, choose from their five most recent venues, pick how long they'll stay, and can add a note if they want. They don't have to remember to close, because the session ends at the time they picked.

That second path takes three or four taps right now. Getting it down to two is the first thing I'd change.

### Recommends instead of ratings

I didn't want star ratings. For a two-person business, a 3.8 can feel like a punishment, and written reviews need moderating, which I can't do on my own. Instead, customers can recommend a truck, and its profile shows the total ("243 people recommend this truck"). I show a count rather than a percentage, because a percentage reads like a grade.

You have to be within 300 meters of a truck while it's live to recommend it, which keeps things fairly honest without asking for receipts. If a truck isn't where the map says it is, customers can flag it. Flags come to me for review and are never shown publicly.

## The brand

<img src="case-study/logo.png" alt="The Graze AVL logo: the word Graze in sage green, filled with topographic contour lines, with AVL and 'follow the trucks' hand-lettered beneath" width="420">

I drew the logo by hand. The word "Graze" is filled with the topographic lines of Asheville's River Arts District, so the name of a map app is itself made from a map of a real Asheville neighborhood.

I also chose the fonts and the colors: cream, charcoal, sage and amber, with no pure white or black anywhere, so the app feels warm and local instead of like a generic tech product. The map style and the truck pins are my designs too.

## The map

I made a custom Mapbox style in the app's cream and muted colors, so the truck pins are the most noticeable thing on screen. When several trucks are at the same brewery, they share one pin with a number on it, and nearby venues merge into clusters as you zoom out. There's also a list view with the same data, for people who'd rather scan a list than read a map.

<img src="case-study/list.jpg" alt="List view of today's trucks" width="260">

## What I haven't tested

I haven't done any user research on this yet. If I did, I'd start with these questions:

1. Do people understand that a muted pin means the truck isn't there yet? Everything depends on that. I'd run a five-second test with a screenshot, then ask "Where could you get food right now?"
2. Do owners actually tap Go Live? I'd track what share of scheduled sessions get confirmed, per owner, over a couple of weeks. If the number is low, I'd look at the prompt before blaming the owners.
3. Do people use the map or the list more? Counting taps on the toggle would answer that.

## What I'd fix next

I went through the live app on my phone and wrote down what bugged me:

- At street level, trucks at neighboring venues can overlap, because clustering stops at zoom 14. Clustering should go further, or the pins should spread apart.
- When nothing is live, the message suggests looking at today's trucks but doesn't give you a button to do it.
- The list shows a time like "8:00 PM" without saying it's the closing time, and it doesn't show whether a truck is live or scheduled.
- A new truck shows "0 people recommend this truck", which is a bit sad. The count should stay hidden until the first recommend.
- Going live without a schedule should take two taps. I'd default the duration to the owner's usual shift and move the note out of the way.

## How it's built

Next.js and TypeScript, Mapbox GL, and Supabase (Postgres with row-level security, auth and realtime), hosted on Vercel. The rules described above, like session windows, visibility and clustering, live in small modules with unit tests. A Playwright test runs on every push to check that a stale or hidden truck never shows up on the map. There's more in the [README](../README.md).
