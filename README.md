# Bro - Github CMS

This is a CMS for Bro-managed websites in GitHub repositories.

> Bro recognizes non-empty sites with valid `/bro/config.json` and empty repositories ready for initialization.

## Bro Repository Layout

Bro configuration lives at `/bro/config.json`. The following paths are reserved for future Bro working files; their formats and behavior are not yet defined:

- `/bro/pages.json`
- `/bro/pages/`
- `/bro/navigation.json`
- `/bro/redirects.json`
- `/bro/assets.json`
- `/bro/assets/`

## Next steps

- cache repository list and allow user to manually refresh it
- design a schema for `/bro/config.json`, containing CMS and website configuration
- allow user to create and delete pages
- manage assets (i.e.: upload images)
