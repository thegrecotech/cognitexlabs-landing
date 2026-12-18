# Astro Starter Kit: Minimal

```sh
bun create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `bun install`             | Installs dependencies                            |
| `bun run dev`             | Starts local dev server at `localhost:4321`      |
| `bun run build`           | Build your production site to `./dist/`          |
| `bun run preview`         | Preview your build locally, before deploying     |
| `bun run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `bun run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## Formulario de contacto y captcha (Cloudflare Turnstile)

La sección `#contacto` (`src/components/Contact.astro`) es un formulario (nombre, correo, mensaje) protegido con
[Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/), con el mismo patrón de las landings de Treboly
y Grecotech. Al enviar, el cliente hace un `fetch` a `/api/contact` (`src/pages/api/contact.ts`), la única ruta no
estática del sitio: corre como función serverless de Vercel gracias a `@astrojs/vercel`. La función verifica el
token contra la API `siteverify` de Cloudflare y, si es válido, envía el mensaje por correo con
[Resend](https://resend.com) (con `reply_to` apuntando al correo de quien escribe).

Variables (en local en `.env`, copiando `.env.example`; en producción en Vercel > Settings > Environment Variables):

| Variable | Tipo en Vercel | Valor |
| :-- | :-- | :-- |
| `TURNSTILE_SITE_KEY` | Config | site key del widget Turnstile de Cognitex Labs |
| `TURNSTILE_SECRET_KEY` | Secret | secret key del mismo widget |
| `RESEND_API_KEY` | Secret | API key de Resend |
| `CONTACT_TO_EMAIL` | Config | `support@cognitexlabs.net` |
| `CONTACT_FROM_EMAIL` | Config | `Cognitex Labs <support@cognitexlabs.net>` |

`TURNSTILE_SITE_KEY` se lee en tiempo de build: después de cambiarla hay que redeployar. En local se usan las claves
de prueba de Cloudflare (site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`).
