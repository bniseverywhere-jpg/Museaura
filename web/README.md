# museaura web (Next.js + TypeScript)

    npm install
    npm run dev      # http://localhost:3000
    npm run build && npm start

The page markup is `content/body.html`, the look is `public/v5.css` + `public/inline.css`, the motion is the scripts in `public/`.
Backend: route handlers under `app/api/*` and `app/admin` (forms -> MongoDB, password-protected admin with CSV). Put MONGODB_URI and MUSEAURA_ADMIN_PASSWORD (12+ characters) in `.env.local`. `npm test` runs the form tests.
