YARD STYLE STREET FOOD - CODE FILES
===================================

site/
  index.html   The pop-up pre-order site (calendar, menu, pre-order, my orders, manage).
  logo.webp    Logo used in the header.
  crab.webp    Running crab animation image.
  Keep these three files together in one folder.

yardstyle-preorder-standalone.html
  The same site as ONE file with the logo and crab built in.

menu-design/
  Source files for the printable Catering + Daily Orders menu
  (canvas.json, Main.dc.html = Catering page, Daily.dc.html = Daily Orders page).
  These are made for the Claude Design canvas format.

IMPORTANT
- Saving data (pop-up locations, photos, flyers, prices, availability, orders)
  and the admin-only Manage section only work on the Claude-hosted link:
  https://claude.ai/artifact/CeBY1vywXCUTT3ytMCvke7
- Opened anywhere else, the page shows the design, menu and calendar layout,
  but the calendar is empty and orders are not saved. To run it on your own
  website, a developer needs to connect it to a database (e.g. Firebase or
  Supabase) and file storage for photos/flyers, replacing the claude.use("db"),
  claude.use("user") and claude.use("assets") calls in index.html.
- Your saved data (locations, flyers, orders) lives in the Claude-hosted site's
  database, not in these files.
