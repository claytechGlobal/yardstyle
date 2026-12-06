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
  and the admin-only Manage section now work on your own website
  (https://www.yardstylefoodtour.com/): data is stored in the private
  claytechGlobal/yardstyle-data GitHub repo through the serverless api/
  functions. See SETUP.md for the two environment variables that switch
  this on (one-time setup).
- Until that setup is done the site runs in preview mode: the Manage tab
  works, but changes are saved only in that browser and orders don't reach
  the owner.
- The site still falls back to the same behavior when opened as a plain
  local file (no server): design, menu and calendar layout show, but no
  data is shared.
