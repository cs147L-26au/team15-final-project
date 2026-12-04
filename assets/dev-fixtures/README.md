# Development fixture photos

These images exist only for visual review of the photography-first design. They are bundled
only when the app is started with `EXPO_PUBLIC_UI_FIXTURES=1` (see `src/dev/ui-fixtures.ts`
and DESIGN_SYSTEM.md, "Visual testing"). They never reach Supabase and never appear in
production builds or in the live marketplace.

Source: Odoo demo product images (https://github.com/odoo/odoo, `addons/product`,
`addons/point_of_sale` and `addons/website_sale`), licensed LGPL-3.0. Some were resized,
and the cut-out product shots (`bomber`, `led-lamp`, `rocking-chair`, `shelf`,
`side-table`, `sweater`) were composited onto plain backgrounds with added grain to
imitate phone photos. `jean-jacket` and `sneakers` are kept small and landscape on purpose,
to test low-resolution and wide images.
