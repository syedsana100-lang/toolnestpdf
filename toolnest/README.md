# ToolNest (Next.js 16 + React 19 + TypeScript)

## Run locally
```
npm install
npm run dev      # http://localhost:3000
```

## Deploy on Vercel with your domain
1. Push this folder to a GitHub repo.
2. Vercel → Add New → Project → import the repo (framework: Next.js is auto-detected). Deploy.
3. Project → Settings → Environment Variables: add `NEXT_PUBLIC_SITE_URL` = `https://yourdomain.com`, then Redeploy.
4. Project → Settings → Domains → add `yourdomain.com` and `www.yourdomain.com`.
5. At your domain registrar, set the DNS records exactly as Vercel shows
   (usually an A record for the root domain and a CNAME for `www`). SSL is automatic.

## Edit content
- Tools, services and blog posts: `lib/data.ts`
- Colors and layout: `app/globals.css`
- Tool logic (EMI, SIP, GST, PDF, image, QR): `components/ToolUI.tsx`

## Before launch (AdSense)
Replace the dummy text on About, Privacy, Terms and blog posts with real, original content.
The contact form is a demo; connect it to an email service or API route.

## Tools (42)
PDF (30): merge, split, remove/extract/organize pages, scan to PDF, compress, repair, OCR, JPG/Word/PowerPoint/Excel/HTML to PDF,
PDF to JPG/Word/PowerPoint/Excel/Markdown, rotate, page numbers, watermark, crop, edit (add text), flatten forms,
unlock, protect (password), sign, redact, compare.
Image (8): compress, resize, upscale, crop, rotate/flip, photo editor, watermark, convert.
Calculators: EMI, SIP, GST and a QR generator.
Everything runs in the browser. Word/PowerPoint/Excel/HTML to PDF and PDF to Word/Excel convert text only (layout is not kept).
Not included (needs a server or AI): PDF to PDF/A, AI summarizer, translate PDF, full visual PDF editor.

## SEO
Every page has a title, meta description, canonical URL, one H1 and H2 sections. Tool pages also include FAQ, breadcrumb and
WebApplication structured data. `/sitemap.xml` and `/robots.txt` are generated automatically from `lib/data.ts`.
Set `NEXT_PUBLIC_SITE_URL` to your real domain so canonical URLs and the sitemap are correct.

## Social links
Edit the `social` list in `lib/data.ts` to set your real social media URLs (shown in the footer).

## Blog images
Each post in `lib/data.ts` has `image` and `alt`. Put your own picture in `public/blog/` (JPG or PNG, 1200x630 works best,
and use JPG/PNG if you want it to show when shared on social media) and change the `image` path. Remove `image` to hide it.

## Contact form
Set `CONTACT_EMAIL` in `lib/data.ts`. The form opens the visitor's email app with the message ready to send to that address.
