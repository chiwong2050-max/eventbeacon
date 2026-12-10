# Uploaded files

These are the files your app stored with Anything, such as images and documents your users uploaded. Anything stops hosting them on March 4, 2027.

Your web app now serves them itself, with no separate file host: they are in `apps/web/public/anything-uploads/`, so once your app is deployed each file is at `<APP_URL>/anything-uploads/<file name>`. Links to them in the web app's browser code already point at `/anything-uploads/`. Server and mobile code needs full URLs, so links there that were a whole string now read your app's address from `NEXT_PUBLIC_APP_URL` (set from `APP_URL`) or `EXPO_PUBLIC_APP_URL`.

Your database still holds the old URLs. After restoring it, run `rewrite-urls.sql` with `NEW_BASE_URL=<APP_URL>/anything-uploads`, your app's public address followed by `/anything-uploads`. Open the script for instructions; it previews the change before applying it.

The files keep their random names, so as on Anything, your deployed app doesn't list them, but anyone with a link can open one.

**Warning:** the files become part of your app's code, so they go wherever your code goes. If you push it to a public GitHub repository, anyone can browse and download every one of these files. Keep the repository private, or, if any uploads are sensitive, move them to separate storage before you push.

To keep them on other storage instead (such as Amazon S3 or Cloudflare R2), upload the contents of `apps/web/public/anything-uploads/` there, delete that folder, run `rewrite-urls.sql` with `NEW_BASE_URL` set to the new location, and replace `/anything-uploads/` in your code with it.

`manifest.json` lists every file, the old URLs it replaces, and any file that could not be exported.

## Links to update

These files link to files at Anything's addresses, which stop working on March 4, 2027:

- `https://raw.createusercontent.com`
- `https://ucarecdn.com`
- `https://dtvoeevhaseb5.cloudfront.net`
- `https://create-flux-file-upload-production.s3.amazonaws.com`

Replace each link in these files with `/anything-uploads/<file name>`, using `manifest.json` to find each old URL's file name. Server code (API routes, server actions and the files they import, emails, responses read by the mobile app) needs a full URL, so use `${process.env.NEXT_PUBLIC_APP_URL}/anything-uploads/<file name>` there, as the export already did for links that were a whole string (`next.config.js` sets `NEXT_PUBLIC_APP_URL` from `APP_URL`):

- `history/chat.md`
