<!--
  Draft. Read it through in your own voice before you share it.
  Every claim here is checked against the code and the live site as of
  November 2026; update the "What I'd change next" list as you ship fixes.
-->

# Graze AVL: designing a map people can trust

**A live map of where Asheville's food trucks are right now.** Solo project, designed and built on my own time.

[Live site](https://www.graze-avl.com) · [Code](https://github.com/julbateman/graze-avl)

<p>
  <img src="case-study/map.jpg" alt="The Graze map on a phone, with muted pins for scheduled trucks" width="260">
  <img src="case-study/truck-drawer.jpg" alt="A truck's details drawer" width="260">
</p>

## The problem

In Asheville, a food truck's whereabouts live in an Instagram story, a brewery's Facebook post, or word of mouth. Customers miss the trucks they love. Trucks lose foot traffic from people who would have come if they'd known. Breweries arrange bookings over DMs with no shared record.

Every source is partial, so nobody trusts any of them. That shaped the core design principle: **a sparse map people believe beats a full map they don't.** One wasted trip to an empty parking lot, and a customer stops opening the app.

## Who it's for

- **Customers**, usually on a phone: "Is there a truck near me right now, and is it really there?"
- **Truck owners**, mid-shift with greasy hands: "Tell people where I am without it becoming a second job."
- **Venues** such as breweries (later): "Show people who's here tonight." Venue records exist from day one, built up whenever a truck tags a location.

## Constraints

- **One person, evenings and weekends.** Every feature had to justify its upkeep.
- **Free tiers.** Vercel Hobby and Supabase free. These shaped real decisions: Vercel Hobby only runs scheduled jobs once a day, so session cleanup runs from GitHub Actions instead.
- **Mobile first.** The main moment of use is someone standing on a sidewalk.
- **Deliberately narrow.** No ordering, no menus, no reviews. The product has to earn trust in the map before it earns anything else.

## Three design decisions

### 1. A schedule is a prediction, not proof

Many trucks keep a weekly routine, so owners can set recurring slots. The tempting design is to show those trucks as open when the slot starts. An early version did exactly that, and it recreated the problem the product exists to solve: a pin saying "here" for a truck that had a flat tire.

**Now there are two visibly different states.** A scheduled truck appears as a muted pin labeled *Opens 4:00 PM*. Only the owner tapping **Go Live** turns it into a live pin. The "Live now" filter shows only those confirmed trucks.

Ended trucks disappear on two layers. A scheduled job closes them in the database, and the map also hides any session past its end time on its own, so a missed job never leaves a stale pin behind. The "N trucks live now" strip counts the same sessions as the pins, so the two can't disagree.

<img src="case-study/live-now.jpg" alt="Live now filter showing 'Nothing live right now' while three trucks are scheduled" width="260">

*Mid-morning: three trucks are scheduled for later, none have confirmed, so "Live now" is honestly empty.*

### 2. Make the honest action the easy one

Decision 1 only works if owners actually confirm. A truck owner won't do data entry mid-service, so the target was going live in two taps.

- **Owners with a schedule** see today's slot on their dashboard and tap **Go Live** once.
- **Spontaneous owners** tap Go Live Now, pick one of their recent venues (up to five, shown first), and pick a duration. The note step is optional.
- **Forgetting to close is fine.** Sessions end on their own at the time the owner chose, so the honest state is also the default.

The spontaneous flow is three to four taps today, not two. Collapsing it is first on my list.

### 3. Applause, not grades

Star ratings feel punitive to a two-person business, and written reviews need moderation I can't provide. The design instead uses a single **recommend** signal, shown as a growing count ("243 people recommend this truck") and never as a percentage, which reads like a grade.

To keep it honest without receipts, recommending requires being within 300 m of the truck while it's live. Customers can also privately flag a truck that isn't there; flags go to admin review and never appear publicly.

## Map design notes

- **The map recedes; the trucks don't.** A custom muted Mapbox style in the brand's cream, so pins are the only saturated thing on screen.
- **Group by venue, then by distance.** Three trucks at one brewery become one pin with a count. Nearby venues then merge into clusters that show how many trucks are live inside.
- **A list view for people who don't think in maps.** It shows the same data and the same rules as the map.

<img src="case-study/list.jpg" alt="List view of today's trucks" width="260">

## How I'd validate it

I haven't run user research yet. Before adding features, these are the three questions I'd test, in order:

1. **Do customers read a muted pin as "not here yet"?** The whole trust model depends on it. Five-second tests with the map screenshot, then a short task: "Where can you eat right now?"
2. **Will owners confirm?** Track the share of scheduled sessions that get a Go Live tap, per owner, over two weeks. If it's low, the problem is the prompt, not the owners.
3. **Does the list or the map get used first?** Simple event counts on the toggle.

## What I'd change next

From reviewing the live app on a phone:

- **Overlapping pins at street zoom.** Two trucks at neighboring venues can stack, since clustering stops at zoom 14. Clustering should continue further, or pins should nudge apart.
- **A dead-end empty state.** "Nothing live right now" suggests browsing today's trucks but offers no button to do it.
- **Ambiguous times in the list.** "8:00 PM" is the closing time, but nothing says so, and the list doesn't show live or scheduled at all.
- **"0 people recommend this truck."** Against the encouraging tone. Hide the count until a truck has its first recommend.
- **Two-tap go-live for spontaneous owners.** Default the duration to the owner's usual shift, and drop the note step from the main path.

## How it's built

Next.js and TypeScript, Mapbox GL, and Supabase (Postgres with row-level security, Auth, Realtime), hosted on Vercel. The rules above (session windows, visibility, clustering) live in plain, unit-tested modules. A Playwright suite checks on every push that a stale or hidden truck never reaches the map. See the [README](../README.md) for details.
